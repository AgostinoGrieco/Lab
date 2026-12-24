// Il cuore del gioco: dato chi è appeso e quale corda si tira, dice quali campane suonano, in che ordine e per quanti punti.
// Funzione pura: non cambia la scena. La usano la partita, l'anteprima mentre si trascina e i bot di bilanciamento.
import { BELLS, bellReach, bellValue } from './bells.ts'
import { CHARMS } from './charms.ts'
import { EPS } from './tower.ts'
import type { Bell, BellKind, CharmId, Pull, Ring, Scene } from './types.ts'

export const ROPE_REACH = 2
/** Quante campane si sentono nella nebbia. */
export const FOG_LIMIT = 10
/** Un salto lunghissimo (carillon) non deve far aspettare. */
const MAX_WAIT = 1.6
const FORK = 6

interface Voice {
  hook: number
  rope: number
  reach: number
  t0: number
  note: number
  first: boolean
  /** Dopo il pendolo contano le discese. */
  down: boolean
  /** Dopo il carillon il suono cerca il numero successivo ovunque sia. */
  seek: boolean
  echo: boolean
  alive: boolean
}

/** Più è basso, prima risponde: prima il numero subito più alto, poi si ricomincia dal più basso. */
function order(note: number, v: Voice): number {
  if (v.down) return note < v.note && note !== FORK ? v.note - note : 20 - note
  return note > v.note ? note : note + 10
}

export function noteOf(b: Bell): number {
  return b.kind === 'fork' ? FORK : b.note
}

/** Quanto vale una campana al suo posto, talismani compresi. `more` = ciò che ha guadagnato lungo la catena; in `lit` finiscono i talismani scattati. */
export function worth(b: Bell, hook: number, s: Scene, more = 0, lit?: CharmId[]): number {
  const { row } = s.tower.hooks[hook]!
  let v = bellValue(b, hook, s) + more
  const add = (id: CharmId, on: boolean) => { if (!on || !s.charms.includes(id)) return false; lit?.push(id); return true }
  if (add('lows', noteOf(b) === 1)) v += CHARMS.lows.k
  if (add('cellar', row === s.tower.rows - 1)) v += CHARMS.cellar.k
  if (add('nocturne', s.hour >= 7)) v += CHARMS.nocturne.k
  if (add('summit', row < 2)) v *= CHARMS.summit.k
  return v
}

export function pull(s: Scene, rope: number): Pull {
  const { tower, slots } = s
  const n = tower.hooks.length
  const has = (id: CharmId) => s.charms.includes(id)
  const silent = new Uint8Array(n)
  const everRang = new Uint8Array(n)
  let playable = 0
  for (let i = 0; i < n; i++) {
    const b = slots[i]
    if (!b) continue
    if (s.crows.includes(i)) continue
    if (s.omen === 'frost' && b.note === s.frozen && b.kind !== 'fork') continue
    if (s.omen === 'icytop' && tower.hooks[i]!.row < 2) continue
    silent[i] = 1
    playable++
  }

  const rings: Ring[] = []
  const grown = new Map<number, number>()
  const rung = new Map<number, number>()
  const tails: Pull['tails'] = []
  const usedAlarm = new Set<number>()
  const kinds = new Set<BellKind>()
  const limit = s.omen === 'fog' ? FOG_LIMIT : Infinity
  const octave = has('octave'), unison = has('unison'), descent = has('descent'), wind = has('wind') ? CHARMS.wind.k : 0
  let sum = 0
  let mult = s.omen === 'hush' ? 0 : 1
  let aura = 0
  let now = 0
  let stair = 0
  let distinct = 0

  const voices: Voice[] = [{
    hook: -1, rope, reach: ROPE_REACH, t0: 0, note: 0,
    first: true, down: s.omen === 'upside', seek: false, echo: false, alive: true,
  }]
  if (has('firstrope') && s.pulled === 0) mult += CHARMS.firstrope.k
  if (has('steady')) mult += CHARMS.steady.k * s.moves
  if (has('space')) mult += Math.floor(slots.filter((b) => !b).length / CHARMS.space.k)
  if (has('crowd')) mult += Math.floor(slots.filter(Boolean).length / CHARMS.crowd.k)
  if (has('thrift')) mult += Math.floor(s.bronze / CHARMS.thrift.k)

  const target = (v: Voice): number => {
    const row = v.hook < 0 ? tower.ropeDist[v.rope]! : tower.dist[v.hook]!
    let best = -1, bestD = Infinity, bestKey = Infinity
    if (v.seek) {
      for (let i = 0; i < n; i++) {
        if (!silent[i]) continue
        const note = noteOf(slots[i]!)
        if (v.down ? note >= v.note : note <= v.note) continue
        const key = order(note, v)
        if (key < bestKey || (key === bestKey && row[i]! < bestD - EPS)) { best = i; bestKey = key; bestD = row[i]! }
      }
      if (best >= 0) return best
      bestD = bestKey = Infinity
    }
    for (let i = 0; i < n; i++) {
      if (!silent[i]) continue
      const d = row[i]!
      if (d > v.reach + EPS || d > bestD + EPS) continue
      const key = order(noteOf(slots[i]!), v)
      // I ganci sono già ordinati dall'alto e da sinistra: a parità vince il primo.
      if (d < bestD - EPS || key < bestKey) { best = i; bestD = d; bestKey = key }
    }
    return best
  }

  const isClimb = (v: Voice, note: number): boolean => {
    if (v.first) return false
    if (note === FORK) return true
    if (note === v.note) return unison
    if (v.down) return note < v.note || (octave && v.note === 1 && note === 5)
    return note > v.note || (octave && v.note === 5 && note === 1)
  }

  const strike = (h: number, v: Voice, from: number): void => {
    const b = slots[h]!
    const info = BELLS[b.kind]
    const note = noteOf(b)
    silent[h] = 0
    if (!everRang[h]) { everRang[h] = 1; distinct++ }
    const climb = isClimb(v, note)
    // Scende davvero di numero, qualunque verso conti in quel momento. Dopo il diapason non c'è un numero da cui scendere.
    const fall = !v.first && v.note >= 1 && v.note <= 5 && note < v.note
    let times = 1
    const lit: CharmId[] = []
    if (v.echo) { times++; v.echo = false }
    if (rings.length === 0 && has('overture')) { times += CHARMS.overture.k; lit.push('overture') }
    if (climb) { mult++; stair++ } else stair = 0
    if (climb && stair >= 4 && has('staircase') && stair % 4 === 0) { mult += CHARMS.staircase.k; lit.push('staircase') }

    for (let k = 0; k < times && rings.length < limit; k++) {
      const before = mult
      let gain = worth(b, h, s, (grown.get(b.id) ?? 0) + aura, k ? undefined : lit)
      if (fall && descent && !k) { gain += CHARMS.descent.k; lit.push('descent') }
      let by = 1
      if (b.kind === 'silver') mult += info.k
      if (b.kind === 'crystal') mult += Math.floor(rings.length / info.k)
      if (b.kind === 'gong' || b.kind === 'cracked') by = 2
      if (note === 5 && has('highs')) { mult += CHARMS.highs.k; if (!k) lit.push('highs') }
      if (has('marathon') && rings.length >= CHARMS.marathon.k - 1) { mult++; if (!k) lit.push('marathon') }
      if (has('collector') && !kinds.has(b.kind)) { mult += CHARMS.collector.k; lit.push('collector') }
      kinds.add(b.kind)
      const plus = mult - before
      mult *= by
      sum += gain
      if (b.kind === 'cow') grown.set(b.id, (grown.get(b.id) ?? 0) + info.k)
      rung.set(b.id, (rung.get(b.id) ?? 0) + 1)
      rings.push({
        t: now + k * 0.45, hook: h, from: k ? h : from, voice: voices.indexOf(v), note,
        climb: climb && !k, gain, sum, mult, plus, times: by, charms: k ? [] : lit, again: k > 0,
      })
    }

    v.hook = h
    v.t0 = now + (times - 1) * 0.45
    v.reach = bellReach(b) + wind
    v.note = note === FORK ? (v.down ? 6 : 0) : note
    v.first = false
    v.seek = b.kind === 'musicbox'
    if (b.kind === 'pendulum') v.down = !v.down
    if (b.kind === 'echo') v.echo = true
    if (b.kind === 'bowl') aura += info.k
    if (b.kind === 'gong') v.alive = false
    if (b.kind === 'alarm' && !usedAlarm.has(h)) {
      usedAlarm.add(h)
      for (const j of tower.near[h]!) if (everRang[j] && slots[j]) silent[j] = 1
    }
    if (b.kind === 'twin') voices.push({ ...v })
    if (b.kind === 'chimes') {
      // Tutta la fila risponde, in ordine di numero.
      const row = tower.hooks[h]!.row
      const line: number[] = []
      for (let i = 0; i < n; i++) if (silent[i] && tower.hooks[i]!.row === row) line.push(i)
      line.sort((a, z) => order(noteOf(slots[a]!), { ...v, note: 0 }) - order(noteOf(slots[z]!), { ...v, note: 0 }))
      let prev = h
      for (const i of line) {
        if (!silent[i] || !v.alive || rings.length >= limit) continue
        now = v.t0 + 0.4
        strike(i, v, prev)
        prev = i
      }
    }
  }

  while (rings.length < limit) {
    let who: Voice | null = null, when = Infinity, where = -1
    for (const v of voices) {
      if (!v.alive) continue
      const h = target(v)
      if (h < 0) {
        v.alive = false
        tails.push({ hook: v.hook < 0 ? -(v.rope + 1) : v.hook, reach: v.reach, t: v.t0 })
        continue
      }
      const d = v.hook < 0 ? tower.ropeDist[v.rope]![h]! : tower.dist[v.hook]![h]!
      const t = Math.max(now, v.t0 + Math.min(d, MAX_WAIT))
      if (t < when - EPS) { who = v; when = t; where = h }
    }
    if (!who) break
    now = when
    strike(where, who, who.hook < 0 ? -(who.rope + 1) : who.hook)
  }

  const endCharms: Pull['endCharms'] = []
  if (rings.length) {
    const last = rings[rings.length - 1]!
    if (has('valley')) {
      const again = CHARMS.valley.k
      sum += last.gain * again
      endCharms.push({ id: 'valley', plus: 0, times: 1 })
    }
    if (has('twins') && voices.length > 1) { mult *= CHARMS.twins.k; endCharms.push({ id: 'twins', plus: 0, times: CHARMS.twins.k }) }
    if (has('fullhouse') && playable > 0 && distinct >= playable) { mult *= CHARMS.fullhouse.k; endCharms.push({ id: 'fullhouse', plus: 0, times: CHARMS.fullhouse.k }) }
    if (has('lastrope') && s.pulled === 2) { mult *= CHARMS.lastrope.k; endCharms.push({ id: 'lastrope', plus: 0, times: CHARMS.lastrope.k }) }
    if (has('solo') && distinct * 2 <= slots.filter(Boolean).length) { mult *= CHARMS.solo.k; endCharms.push({ id: 'solo', plus: 0, times: CHARMS.solo.k }) }
  }
  const broken: number[] = []
  for (const b of slots) if (b?.kind === 'cracked' && b.rings + (rung.get(b.id) ?? 0) >= BELLS.cracked.k) broken.push(b.id)
  return { rope, rings, sum, mult, score: rings.length ? sum * mult : 0, bells: distinct, kinds: [...kinds], hour: s.hour, cleared: false, endCharms, grown, rung, broken, tails }
}
