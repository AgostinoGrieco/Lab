// Una notte intera: 12 ore dal tramonto all'alba. Lo stato è un oggetto semplice che si salva così com'è.
import { BELLS, BELL_KINDS } from './bells.ts'
import { CHARMS, CHARM_IDS, MAX_CHARMS } from './charms.ts'
import { pull } from './ring.ts'
import { hashSeed, int, makeRng, next, pick, shuffle, weighted, type Rng } from './rng.ts'
import { TOWERS, type TowerId } from './tower.ts'
import type { Bell, BellKind, CharmId, OmenId, Pull, Scene } from './types.ts'

export const HOURS = 12
export const ROPES = 3
export const COST = { reroll: 1, move: 1, tune: 1, another: 3, rope: 4 }
/** Ore con un imprevisto e ore dopo le quali si sceglie un talismano. */
export const OMEN_HOURS = [4, 8, 12]
const OMENS: Record<number, OmenId[]> = {
  4: ['fog', 'frost', 'crows', 'stiff'],
  8: ['frost', 'crows', 'brokenrope', 'icytop', 'hush', 'upside'],
  12: ['fog', 'brokenrope', 'icytop', 'upside', 'frost', 'hush'],
}

/** Obiettivi del primo livello, ora per ora. Disegnati sulla forza misurata dai bot (tools/bots.ts --curve). */
const TARGETS = [100, 300, 800, 1400, 2200, 3600, 6000, 9500, 14000, 20000, 30000, 44000]
/** Nelle ore con un imprevisto si chiede meno, in proporzione a quanto pesa: fino all'ora 6, e dopo. Misurato con i bot. */
export const OMEN_EASE: Record<OmenId, [number, number]> = {
  fog: [0.95, 0.65], frost: [0.65, 0.6], crows: [0.65, 0.65], stiff: [0.85, 0.85],
  brokenrope: [0.7, 0.7], icytop: [0.8, 0.8], upside: [0.75, 0.75], hush: [0.9, 0.9],
}

/** Livelli di difficoltà: ognuno tiene anche le regole dei precedenti. */
export interface Rules { target: number; moves: number; bronze: number; omens: number[]; start: number }
export const LEVELS = 8
export function rulesFor(level: number): Rules {
  const r: Rules = { target: 1, moves: 2, bronze: 1, omens: [...OMEN_HOURS], start: 4 }
  if (level >= 2) r.target = 1.25
  if (level >= 3) r.omens = [3, 6, 9, 12]
  if (level >= 4) r.bronze = 0
  if (level >= 5) r.target = 1.6
  if (level >= 6) r.start = 3
  if (level >= 7) r.moves = 1
  if (level >= 8) r.target = 2
  return r
}

export interface Run {
  v: 1
  seed: string
  tower: TowerId
  level: number
  /** Data della sfida del giorno, se è quella. */
  daily: string | null
  rng: Rng
  pool: { bells: BellKind[]; charms: CharmId[] }
  phase: 'play' | 'charm' | 'won' | 'lost'
  endless: boolean
  hour: number
  target: number
  score: number
  slots: (Bell | null)[]
  charms: CharmId[]
  bronze: number
  offer: (Bell | null)[]
  /** Campane gratis ancora da prendere in quest'ora. */
  free: number
  charmOffer: CharmId[]
  moves: number
  /** Corde già tirate in quest'ora. */
  pulled: number[]
  omen: OmenId | null
  omens: Partial<Record<number, OmenId>>
  frozen: number
  crows: number[]
  nextId: number
  stats: Stats
  /** Questa alba ha aperto un livello nuovo. */
  levelUp?: boolean
}

export interface Stats {
  total: number
  best: number
  bestRings: { note: number; kind: BellKind }[]
  longest: number
  topMult: number
  pulls: number
  rings: number
  moves: number
  melted: number
  /** Ore finite con una corda sola. */
  oneRope: number
  spent: number
}

export interface NewRun {
  seed: string
  tower?: TowerId
  level?: number
  daily?: string | null
  bells?: BellKind[]
  charms?: CharmId[]
}

export function newRun(o: NewRun): Run {
  const level = o.level ?? 1
  const rules = rulesFor(level)
  const tower = o.tower ?? 'campanile'
  const rng = makeRng(hashSeed(`${o.seed}|${tower}|${level}`))
  const omens: Run['omens'] = {}
  const seen: OmenId[] = []
  for (const h of rules.omens) {
    const list = (OMENS[h] ?? (h < 6 ? OMENS[4]! : OMENS[8]!)).filter((x) => !seen.includes(x))
    const omen = pick(rng, list)
    omens[h] = omen
    seen.push(omen)
  }
  const run: Run = {
    v: 1, seed: o.seed, tower, level, daily: o.daily ?? null, rng,
    pool: { bells: o.bells ?? BELL_KINDS.filter((k) => BELLS[k].start), charms: o.charms ?? CHARM_IDS.filter((c) => CHARMS[c].start) },
    phase: 'play', endless: false, hour: 0, target: 0, score: 0,
    slots: TOWERS[tower].hooks.map(() => null), charms: [], bronze: 3, offer: [], free: 0, charmOffer: [], moves: 0, pulled: [],
    omen: null, omens, frozen: 1, crows: [], nextId: 1,
    stats: { total: 0, best: 0, bestRings: [], longest: 0, topMult: 0, pulls: 0, rings: 0, moves: 0, melted: 0, oneRope: 0, spent: 0 },
  }
  // Si parte con poche campane semplici in basso, vicino alle corde: la prima tirata suona subito qualcosa.
  const { hooks, rows } = TOWERS[tower]
  const low = shuffle(rng, hooks.map((_, i) => i).filter((i) => hooks[i]!.row >= rows - 2))
  const notes = shuffle(rng, [1, 2, 3, 4, 5])
  for (let i = 0; i < rules.start; i++) run.slots[low[i]!] = makeBell(run, 'plain', notes[i]!)
  startHour(run)
  return run
}

function makeBell(run: Run, kind: BellKind, note: number): Bell {
  return { id: run.nextId++, kind, note, grown: 0, rings: 0 }
}

export function targetFor(level: number, hour: number, omen: OmenId | null = null): number {
  let t = rulesFor(level).target * TARGETS[Math.min(hour, HOURS) - 1]! * (omen ? OMEN_EASE[omen][hour > 6 ? 1 : 0] : 1)
  // Dopo l'alba la salita diventa sempre più ripida: prima o poi si cade.
  for (let h = HOURS + 1; h <= hour; h++) t *= 1.4 + 0.1 * (h - HOURS)
  const step = 10 ** Math.max(1, Math.floor(Math.log10(t)) - 1)
  return Math.round(t / step) * step
}

function startHour(run: Run): void {
  const rules = rulesFor(run.level)
  run.hour++
  run.phase = 'play'
  run.score = 0
  run.pulled = []
  run.omen = run.omens[run.hour] ?? null
  if (run.endless && run.hour % 3 === 0) run.omen = pick(run.rng, OMENS[12]!)
  run.target = targetFor(run.level, run.hour, run.omen)
  run.frozen = 1 + int(run.rng, 5)
  run.crows = []
  if (run.omen === 'crows') {
    // Un corvo ogni quattro campane, da 2 a 4: uno stormo fisso all'inizio zittirebbe mezza torre.
    const hung = shuffle(run.rng, run.slots.flatMap((b, i) => (b ? [i] : [])))
    run.crows = hung.slice(0, Math.min(4, Math.max(2, Math.round(hung.length / 4)))).sort((a, b) => a - b)
  }
  run.moves = run.omen === 'stiff' ? 0 : rules.moves + (run.charms.includes('craft') ? CHARMS.craft.k : 0)
  run.free = 1
  deal(run)
}

/** Tre campane con tre numeri diversi e tre tipi diversi: c'è sempre una scelta vera. */
function deal(run: Run): void {
  const notes = shuffle(run.rng, [1, 2, 3, 4, 5])
  const kinds: BellKind[] = []
  const late = Math.min(run.hour, HOURS) / HOURS
  while (kinds.length < 3) {
    const list = run.pool.bells.filter((k) => !kinds.includes(k))
    kinds.push(weighted(run.rng, list, (k) => (k === 'plain' ? 14 - 8 * late : [0, 8 - 2 * late, 4 + 2 * late, 1 + 3 * late][BELLS[k].rarity]!)))
  }
  run.offer = kinds.map((k, i) => makeBell(run, k, notes[i]!))
}

export function scene(run: Run): Scene {
  return {
    tower: TOWERS[run.tower], slots: run.slots, charms: run.charms, omen: run.omen, frozen: run.frozen, crows: run.crows,
    hour: run.hour, pulled: run.pulled.length, moves: run.moves, bronze: run.bronze,
  }
}

const pay = (run: Run, n: number) => { run.bronze -= n; run.stats.spent += n }

/** Finite le corde gratis, il bronzo per ritirarne una non si può spendere in altro: altrimenti si resterebbe bloccati. */
export function canSpend(run: Run, cost: number): boolean {
  if (cost === 0) return true
  let spare = false
  for (let r = 0; r < ROPES; r++) if (!run.pulled.includes(r) && !(run.omen === 'brokenrope' && r === 1)) spare = true
  return run.bronze - cost >= (spare ? 0 : COST.rope)
}

/** Prezzo per prendere una campana dell'offerta: la prima è gratis. */
export function offerCost(run: Run): number {
  return run.free > 0 ? 0 : COST.another
}

export function canHang(run: Run, i: number, hook: number): boolean {
  return run.phase === 'play' && !!run.offer[i] && hook >= 0 && hook < run.slots.length && canSpend(run, offerCost(run))
}

/** Appende una campana dell'offerta. Se il gancio è occupato, quella vecchia viene fusa. */
export function hang(run: Run, i: number, hook: number): boolean {
  if (!canHang(run, i, hook)) return false
  pay(run, offerCost(run))
  if (run.free > 0) run.free--
  if (run.slots[hook]) { run.bronze++; run.stats.melted++ }
  run.slots[hook] = run.offer[i]!
  run.offer[i] = null
  return true
}

/** Rinuncia alla campana gratis in cambio di bronzo. */
export function skip(run: Run): boolean {
  if (run.phase !== 'play' || run.free < 1) return false
  run.free--
  run.bronze++
  return true
}

export function reroll(run: Run): boolean {
  if (run.phase !== 'play' || !canSpend(run, COST.reroll)) return false
  pay(run, COST.reroll)
  deal(run)
  return true
}

/** Una mossa costa bronzo quando quelle dell'ora sono finite. Con le corde rigide non si può proprio. */
export function moveCost(run: Run): number {
  return run.moves > 0 ? 0 : run.omen === 'stiff' ? Infinity : COST.move
}

export function canMove(run: Run, from: number, to: number): boolean {
  return run.phase === 'play' && from !== to && !!run.slots[from] && to >= 0 && to < run.slots.length && canSpend(run, moveCost(run))
}

/** Sposta una campana; se il gancio è occupato, le due si scambiano. */
export function move(run: Run, from: number, to: number): boolean {
  if (!canMove(run, from, to)) return false
  if (run.moves > 0) run.moves--
  else pay(run, COST.move)
  const b = run.slots[to]!
  run.slots[to] = run.slots[from]!
  run.slots[from] = b
  run.stats.moves++
  return true
}

export function canTune(run: Run, hook: number, by: 1 | -1): boolean {
  const b = run.slots[hook]
  return run.phase === 'play' && !!b && b.kind !== 'fork' && b.note + by >= 1 && b.note + by <= 5 && canSpend(run, COST.tune)
}

export function tune(run: Run, hook: number, by: 1 | -1): boolean {
  if (!canTune(run, hook, by)) return false
  pay(run, COST.tune)
  run.slots[hook]!.note += by
  return true
}

export function melt(run: Run, hook: number): boolean {
  if (run.phase !== 'play' || !run.slots[hook]) return false
  run.slots[hook] = null
  run.bronze++
  run.stats.melted++
  return true
}

export function ropeCount(run: Run): number {
  return run.omen === 'brokenrope' ? ROPES - 1 : ROPES
}

/** 0 = si può tirare, >0 = va pagata (già usata), Infinity = non si può. */
export function ropeCost(run: Run, rope: number): number {
  if (run.phase !== 'play' || run.free > 0 || rope < 0 || rope >= ROPES) return Infinity
  if (run.omen === 'brokenrope' && rope === 1) return Infinity
  return run.pulled.includes(rope) ? COST.rope : 0
}

/** Tira una corda. Restituisce il suono da mostrare; la partita è già aggiornata. */
export function ring(run: Run, rope: number): Pull | null {
  const cost = ropeCost(run, rope)
  if (cost > run.bronze) return null
  pay(run, cost)
  const p = pull(scene(run), rope)
  const byId = new Map<number, Bell>()
  for (const b of run.slots) if (b) byId.set(b.id, b)
  for (const [id, by] of p.grown) byId.get(id)!.grown += by
  for (const [id, by] of p.rung) byId.get(id)!.rings += by
  const st = run.stats
  if (p.score > st.best) {
    st.best = p.score
    st.bestRings = p.rings.map((r) => ({ note: r.note, kind: run.slots[r.hook]!.kind }))
  }
  for (let i = 0; i < run.slots.length; i++) if (p.broken.includes(run.slots[i]?.id ?? -1)) run.slots[i] = null
  run.pulled.push(rope)
  run.score += p.score
  st.total += p.score
  st.longest = Math.max(st.longest, p.rings.length)
  st.topMult = Math.max(st.topMult, p.mult)
  st.pulls++
  st.rings += p.rings.length
  p.cleared = run.score >= run.target
  if (p.cleared) finishHour(run)
  else if (!hopes(run)) run.phase = 'lost'
  return p
}

/** Finite le corde, quanto bronzo manca per tirarne una di nuovo. 0 = una corda si può ancora tirare. */
export function stranded(run: Run): number {
  if (run.phase !== 'play' || run.free > 0) return 0
  for (let r = 0; r < ROPES; r++) if (ropeCost(run, r) <= run.bronze) return 0
  return COST.rope - run.bronze
}

/** Finite le corde, una strada per farcela ancora: che cosa spostare gratis, che cosa fondere, quale corda tirare. */
export interface Rescue { moves: [number, number][]; melt: number[]; rope: number }

/**
 * Finite le corde, il traguardo si raggiunge ancora? Prima si prova a fondere e basta; poi a spostare con le mosse gratis e a fondere
 * ciò che la melodia non tocca. Si guarda un numero fisso di strade, le più promettenti: la risposta è la stessa su ogni telefono.
 */
function search(run: Run, need: number): Rescue | null {
  type Way = Rescue & { slots: Run['slots']; score: number }
  const goal = run.target - run.score, s: Scene = { ...scene(run), bronze: 0 }
  const way = (slots: Run['slots'], moves: Rescue['moves'], melt: number[]): Way => {
    const w: Way = { slots, moves, melt, rope: 0, score: -1 }
    s.slots = slots
    s.moves = run.moves - moves.length
    for (let r = 0; r < ROPES; r++) {
      if (run.omen === 'brokenrope' && r === 1) continue
      const { score } = pull(s, r)
      if (score > w.score) { w.score = score; w.rope = r }
    }
    return w
  }
  const best = (list: Way[], n: number) => list.sort((a, b) => b.score - a.score).slice(0, n)
  const melted = (from: Way, wide: number): Way | undefined => {
    let list = [from]
    for (let k = 0; k < need; k++) {
      const next = new Map<string, Way>()
      for (const w of list) w.slots.forEach((b, i) => {
        const melt = [...w.melt, i].sort((x, y) => x - y), key = melt.join()
        if (!b || next.has(key)) return
        const slots = [...w.slots]
        slots[i] = null
        next.set(key, way(slots, w.moves, melt))
      })
      list = best([...next.values()], wide)
    }
    return list[0]
  }
  const start = way(run.slots, [], []), plain = melted(start, 24)
  if (plain && plain.score >= goal) return plain
  let list = [start]
  for (let m = run.moves; m > 0; m--) {
    const w = list[0]!, next: Way[] = []
    for (let a = 0; a < w.slots.length; a++) for (let b = 0; b < w.slots.length; b++) {
      if (a === b || !w.slots[a] || (w.slots[b] && b < a)) continue
      const slots = [...w.slots]
      slots[a] = w.slots[b]!
      slots[b] = w.slots[a]!
      next.push(way(slots, [...w.moves, [a, b]], []))
    }
    list = best(next, 6)
    for (const x of list) {
      const done = x.score < goal * 0.8 ? undefined : melted(x, 4)
      if (done && done.score >= goal) return done
    }
    if (!list.length) break
  }
  return null
}

let asked = '', answer: Rescue | null = null
/** Il gioco lo chiede a ogni ritocco: finché la partita non cambia vale la risposta di prima. */
export function rescue(run: Run): Rescue | null {
  const need = stranded(run)
  if (!need) return null
  const now = JSON.stringify(run)
  if (now !== asked) {
    const way = search(run, need)
    answer = way && { moves: way.moves, melt: way.melt, rope: way.rope }
    asked = now
  }
  return answer
}

/** Si può andare avanti? Sì se una corda si può ancora tirare, oppure se il traguardo si raggiunge davvero trovando il bronzo per un'altra. */
export function hopes(run: Run): boolean {
  return !stranded(run) || !!rescue(run)
}

/** Chi non vuole fondere campane per un'ultima corda può chiudere qui la notte. */
export function surrender(run: Run): boolean {
  if (!stranded(run)) return false
  run.phase = 'lost'
  return true
}

/** Bronzo che si riceve finendo adesso l'ora. */
export function hourPay(run: Run): number {
  return rulesFor(run.level).bronze + Math.max(0, ropeCount(run) - run.pulled.length)
}

function finishHour(run: Run): void {
  if (run.pulled.length === 1) run.stats.oneRope++
  run.bronze += hourPay(run)
  if (run.hour === HOURS && !run.endless) { run.phase = 'won'; return }
  const left = run.pool.charms.filter((c) => !run.charms.includes(c))
  if (run.hour % 2 === 0 && run.charms.length < MAX_CHARMS && left.length) {
    run.phase = 'charm'
    run.charmOffer = []
    while (run.charmOffer.length < Math.min(3, left.length)) {
      const list = left.filter((c) => !run.charmOffer.includes(c))
      run.charmOffer.push(weighted(run.rng, list, (c) => [0, 6, 4, 2][CHARMS[c].rarity]!))
    }
  } else startHour(run)
}

export function takeCharm(run: Run, i: number): boolean {
  const c = run.charmOffer[i]
  if (run.phase !== 'charm' || !c) return false
  run.charms.push(c)
  run.charmOffer = []
  startHour(run)
  return true
}

/** Dopo l'alba si può andare avanti finché la torre regge. */
export function goOn(run: Run): boolean {
  if (run.phase !== 'won') return false
  run.endless = true
  startHour(run)
  return true
}

/** Seme leggibile da condividere: solo consonanti e vocali alternate, facile da dettare. */
export function randomSeed(random: () => number): string {
  const c = 'BCDFGLMNPRSTVZ', v = 'AEIOU'
  let out = ''
  for (let i = 0; i < 3; i++) out += c[Math.floor(random() * c.length)]! + v[Math.floor(random() * v.length)]!
  return out
}

export { next }
