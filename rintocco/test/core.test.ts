import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BELLS, BELL_KINDS } from '../src/core/bells.ts'
import { CHARM_IDS } from '../src/core/charms.ts'
import { FOG_LIMIT, pull, worth } from '../src/core/ring.ts'
import { int, makeRng, next, pick, shuffle } from '../src/core/rng.ts'
import * as R from '../src/core/run.ts'
import { TOWERS, TOWER_IDS } from '../src/core/tower.ts'
import type { Bell, BellKind, CharmId, OmenId, Scene } from '../src/core/types.ts'

const T = TOWERS.campanile
/** Ganci per riga: 0-4, 5-8, 9-13, 14-17, 18-22, 23-26. La corda 0 sta sotto il gancio 23. */
let id = 1
const bell = (note: number, kind: BellKind = 'plain'): Bell => ({ id: id++, kind, note, grown: 0, rings: 0 })
function make(map: Record<number, Bell>, o: Partial<Scene> = {}): Scene {
  const slots: (Bell | null)[] = T.hooks.map(() => null)
  for (const [h, b] of Object.entries(map)) slots[+h] = b
  return { tower: T, slots, charms: [], omen: null, frozen: 1, crows: [], hour: 1, pulled: 0, moves: 0, bronze: 0, ...o }
}
const notes = (s: Scene, rope = 0) => pull(s, rope).rings.map((r) => r.note).join('')
const hooks = (s: Scene, rope = 0) => pull(s, rope).rings.map((r) => r.hook)

test('le torri: ganci unici, corde vicine a un gancio, passo 1', () => {
  for (const t of TOWER_IDS) {
    const { hooks: h, near, ropeDist } = TOWERS[t]
    assert.ok(h.length >= 20 && h.length <= 27, `${t}: ${h.length} ganci`)
    for (let i = 0; i < h.length; i++) {
      assert.ok(near[i]!.length > 0, `${t}: gancio ${i} isolato`)
      for (const j of near[i]!) assert.ok(near[j]!.includes(i))
    }
    for (const d of ropeDist) assert.ok(Math.min(...d) < 1.2)
  }
})

test('suona la più vicina; a pari distanza il numero subito più alto', () => {
  // Riga in basso: 23 24 25 26. Da 23 è raggiungibile solo 24, poi 25.
  assert.deepEqual(hooks(make({ 23: bell(3), 24: bell(1), 25: bell(2) })), [23, 24, 25])
  // Dal gancio 23 (numero 2) sono alla stessa distanza 18, 19 e 24.
  assert.deepEqual(hooks(make({ 23: bell(2), 18: bell(5), 19: bell(3), 24: bell(1) })).slice(0, 2), [23, 19])
  // Nessuno più alto: si riparte dal più basso.
  assert.deepEqual(hooks(make({ 23: bell(5), 18: bell(4), 19: bell(2), 24: bell(3) })).slice(0, 2), [23, 19])
  // Stesso numero: prima la più in alto, poi quella a sinistra.
  assert.deepEqual(hooks(make({ 23: bell(1), 18: bell(2), 19: bell(2), 24: bell(2) })).slice(0, 2), [23, 18])
})

test('il moltiplicatore sale di 1 a ogni salita e il punteggio è somma × moltiplicatore', () => {
  const p = pull(make({ 23: bell(1), 24: bell(2), 25: bell(3), 26: bell(1) }), 0)
  assert.equal(p.rings.map((r) => r.note).join(''), '1231')
  assert.equal(p.sum, 40)
  assert.equal(p.mult, 3)
  assert.equal(p.score, 120)
  assert.deepEqual(p.rings.map((r) => r.climb), [false, true, true, false])
})

test('il suono si ferma quando non c’è niente a portata', () => {
  const p = pull(make({ 23: bell(1), 25: bell(2) }), 0)
  assert.equal(p.rings.length, 1)
  assert.equal(p.tails.length, 1)
  assert.equal(pull(make({}), 1).score, 0)
  // La campana grande arriva due ganci più in là.
  assert.equal(notes(make({ 23: bell(1, 'big'), 25: bell(2) })), '12')
})

test('pull non cambia la scena', () => {
  const s = make({ 23: bell(1, 'cow'), 24: bell(2, 'cracked'), 25: bell(3, 'alarm') })
  const before = JSON.stringify(s.slots)
  pull(s, 0)
  assert.equal(JSON.stringify(s.slots), before)
})

test('ogni campana speciale fa quello che dice', () => {
  const one = (k: BellKind, extra: Record<number, Bell> = {}, o: Partial<Scene> = {}) => pull(make({ 23: bell(2, k), ...extra }, o), 0)
  assert.equal(one('gold').sum, BELLS.gold.value)
  const cow = make({ 23: bell(1, 'cow') })
  assert.equal(pull(cow, 0).grown.get(cow.slots[23]!.id), BELLS.cow.k)
  assert.equal(one('cluster', { 24: bell(3), 18: bell(3) }).rings[0]!.gain, 4 + 7 * 2)
  assert.equal(one('hermit').rings[0]!.gain, 70)
  assert.equal(one('hermit', { 24: bell(3) }).rings[0]!.gain, 6)
  assert.equal(one('vane').rings[0]!.gain, 6)
  assert.equal(one('choir', { 26: bell(2), 0: bell(2) }).rings[0]!.gain, 9 * 3)
  assert.equal(one('hour', {}, { hour: 7 }).rings[0]!.gain, BELLS.hour.k * 7)
  assert.equal(one('silver').mult, 3)
  assert.equal(pull(make({ 23: bell(1), 24: bell(1), 25: bell(1), 26: bell(1, 'crystal') }), 0).mult, 2)
  assert.equal(one('echo', { 24: bell(3) }).rings.filter((r) => r.hook === 24).length, 2)
  // Diapason: è sempre una salita, e lo è anche la campana dopo.
  assert.equal(pull(make({ 23: bell(5), 24: bell(1, 'fork'), 25: bell(1) }), 0).mult, 3)
  // Gemella: il suono si divide in due.
  assert.equal(pull(make({ 23: bell(1, 'twin'), 18: bell(2), 24: bell(3), 14: bell(4), 25: bell(5) }), 0).rings.length, 5)
  // Sveglia: risveglia le vicine già suonate, una volta sola.
  assert.deepEqual(hooks(make({ 23: bell(1), 24: bell(2, 'alarm') })), [23, 24, 23])
  // Carillon: salta al numero successivo ovunque sia.
  assert.deepEqual(hooks(make({ 23: bell(1, 'musicbox'), 0: bell(2), 24: bell(5) })).slice(0, 2), [23, 0])
  // Canne: suona tutta la fila, dal basso in alto.
  assert.deepEqual(hooks(make({ 23: bell(1, 'chimes'), 24: bell(5), 25: bell(2), 26: bell(3) })), [23, 25, 26, 24])
  assert.equal(pull(make({ 23: bell(1, 'bowl'), 24: bell(1) }), 0).rings[1]!.gain, 10 + BELLS.bowl.k)
  // Gong: raddoppia e ferma il suono.
  const g = pull(make({ 23: bell(1), 24: bell(2, 'gong'), 25: bell(3) }), 0)
  assert.equal(g.rings.length, 2)
  assert.equal(g.mult, 4)
  const old = bell(1, 'cracked')
  old.rings = BELLS.cracked.k - 1
  assert.deepEqual(pull(make({ 23: old }), 0).broken, [old.id])
  // Pendolo: da lì in poi contano le discese.
  assert.equal(pull(make({ 23: bell(5, 'pendulum'), 24: bell(4), 25: bell(3) }), 0).mult, 3)
})

test('ogni talismano fa quello che dice', () => {
  const line = () => ({ 23: bell(1), 24: bell(2), 25: bell(3), 26: bell(4) })
  const base = pull(make(line()), 0)
  assert.equal(base.mult, 4)
  const w = (c: CharmId, map: Record<number, Bell> = line(), o: Partial<Scene> = {}) => pull(make(map, { charms: [c], ...o }), 0)
  assert.equal(w('wind', { 23: bell(1), 25: bell(2) }).rings.length, 2)
  assert.equal(w('octave', { 23: bell(5), 24: bell(1) }).mult, 2)
  assert.equal(w('unison', { 23: bell(2), 24: bell(2) }).mult, 2)
  assert.equal(w('staircase', { 23: bell(1), 24: bell(2), 25: bell(3), 26: bell(4), 22: bell(5) }).mult, 5 + 4)
  assert.equal(w('firstrope').mult, 4 + 6)
  assert.equal(w('firstrope', line(), { pulled: 1 }).mult, 4)
  assert.equal(w('lastrope', line(), { pulled: 2 }).mult, 8)
  assert.equal(w('fullhouse').mult, 8)
  assert.equal(w('fullhouse', { ...line(), 0: bell(1) }).mult, 4)
  assert.equal(w('lows').sum, 52)
  assert.equal(w('highs', { 23: bell(5) }).mult, 2)
  assert.equal(w('space').mult, 4 + 5)
  assert.equal(w('crowd').mult, 5)
  assert.equal(w('steady', line(), { moves: 2 }).mult, 8)
  assert.equal(w('thrift', line(), { bronze: 7 }).mult, 6)
  assert.equal(w('cellar').sum, 80)
  assert.equal(w('summit', { 23: bell(1, 'musicbox'), 0: bell(2) }).sum, BELLS.musicbox.value + 30)
  assert.equal(w('valley').sum, 60)
  assert.equal(w('overture').rings.length, 6)
  assert.equal(w('nocturne', line(), { hour: 7 }).sum, 72)
  assert.equal(w('nocturne', line(), { hour: 6 }).sum, 40)
  assert.equal(w('collector', { 23: bell(1), 24: bell(1, 'gold') }).mult, 3)
  assert.equal(w('descent', { 23: bell(3), 24: bell(1) }).sum, 28)
  // Vale per ogni numero che scende, anche quando le discese contano come salite.
  assert.equal(w('descent', { 23: bell(3), 24: bell(1) }, { omen: 'upside' }).sum, 28)
  assert.equal(w('descent', { 23: bell(1), 24: bell(3) }, { omen: 'upside' }).sum, 20)
  assert.equal(w('descent', { 23: bell(5, 'pendulum'), 24: bell(3) }).rings[1]!.gain, 18)
  assert.equal(w('twins', { 23: bell(1, 'twin') }).mult, 2)
  // Assolo: quattro campane su otto bastano, quattro su sette no.
  const far = { 0: bell(1), 1: bell(1), 2: bell(1) }
  assert.equal(w('solo', { ...line(), ...far, 3: bell(1) }).mult, 12)
  assert.equal(w('solo', { ...line(), ...far }).mult, 4)
  const ten = Object.fromEntries([18, 19, 20, 21, 22, 23, 24, 25, 26, 14].map((h) => [h, bell(1)]))
  assert.equal(w('marathon', ten).rings.length, 10)
  assert.equal(w('marathon', ten).mult, 2)
})

test('ogni imprevisto fa quello che dice', () => {
  const line = () => ({ 23: bell(1), 24: bell(2), 25: bell(3), 26: bell(4) })
  const w = (omen: OmenId, o: Partial<Scene> = {}, map: Record<number, Bell> = line()) => pull(make(map, { omen, ...o }), 0)
  assert.equal(w('frost', { frozen: 1 }).rings[0]!.note, 2)
  assert.equal(w('crows', { crows: [24] }).rings.length, 1)
  assert.equal(w('hush').mult, 3)
  assert.equal(w('upside', {}, { 23: bell(3), 24: bell(2), 25: bell(1) }).mult, 3)
  assert.equal(w('icytop', {}, { 23: bell(1, 'musicbox'), 0: bell(2) }).rings.length, 1)
  const full = Object.fromEntries(T.hooks.map((_, h) => [h, bell(1 + (h % 5))]))
  assert.equal(w('fog', {}, full).rings.length, FOG_LIMIT)
  assert.equal(w('fog', {}, Object.fromEntries(T.hooks.map((_, h) => [h, bell(1 + (h % 5), 'echo')]))).rings.length, FOG_LIMIT, 'anche con le campane che suonano due volte')
})

test('prova a tappeto: 6000 torri casuali, nessun giro infinito, solo numeri interi', () => {
  const rng = makeRng('tappeto')
  const omens: (OmenId | null)[] = [null, null, 'fog', 'frost', 'crows', 'icytop', 'upside', 'hush']
  for (let n = 0; n < 6000; n++) {
    const tower = TOWERS[pick(rng, TOWER_IDS)]
    const fill = next(rng)
    const s: Scene = {
      tower, slots: tower.hooks.map(() => (next(rng) < fill ? bell(1 + int(rng, 5), pick(rng, BELL_KINDS)) : null)),
      charms: shuffle(rng, [...CHARM_IDS]).slice(0, int(rng, 6)), omen: pick(rng, omens), frozen: 1 + int(rng, 5), crows: [int(rng, 20)],
      hour: 1 + int(rng, 14), pulled: int(rng, 3), moves: int(rng, 3), bronze: int(rng, 20),
    }
    const p = pull(s, int(rng, 3))
    assert.ok(p.rings.length <= 220, `${p.rings.length} rintocchi`)
    assert.ok(Number.isSafeInteger(p.score) && p.score >= 0, String(p.score))
    let t = 0
    for (const r of p.rings) {
      assert.ok(s.slots[r.hook], 'suona un gancio vuoto')
      assert.ok(r.t >= t - 1.4, 'il tempo torna indietro')
      t = Math.max(t, r.t)
    }
  }
})

function playRandom(seed: string, stopAt = 20000): R.Run {
  let run = R.newRun({ seed, bells: BELL_KINDS, charms: CHARM_IDS })
  const rng = makeRng(seed + '!')
  let steps = 0
  while ((run.phase === 'play' || run.phase === 'charm') && steps++ < stopAt) {
    if (run.phase === 'charm') { assert.ok(R.takeCharm(run, int(rng, run.charmOffer.length))); continue }
    const x = next(rng)
    if (run.free) { if (x < 0.1) R.skip(run); else R.hang(run, int(rng, 3), int(rng, run.slots.length)) }
    else if (x < 0.2) R.move(run, int(rng, run.slots.length), int(rng, run.slots.length))
    else if (x < 0.25) R.tune(run, int(rng, run.slots.length), x < 0.22 ? 1 : -1)
    else if (x < 0.28) R.melt(run, int(rng, run.slots.length))
    else if (x < 0.32) R.reroll(run)
    else if (x < 0.36) R.hang(run, int(rng, 3), int(rng, run.slots.length))
    else R.ring(run, int(rng, 3))
    assert.ok(run.bronze >= 0 && run.moves >= 0)
    // La partita sopravvive al salvataggio in qualunque momento.
    if (steps % 7 === 0) run = JSON.parse(JSON.stringify(run)) as R.Run
  }
  assert.ok(steps < stopAt, 'partita bloccata')
  return run
}

test('stesso seme e stesse scelte: stessa identica partita, anche salvando e ricaricando', () => {
  for (let i = 0; i < 60; i++) assert.equal(JSON.stringify(playRandom(`s${i}`)), JSON.stringify(playRandom(`s${i}`)))
})

test('le offerte hanno sempre tre tipi e tre numeri diversi', () => {
  for (let i = 0; i < 200; i++) {
    const run = R.newRun({ seed: `o${i}` })
    assert.equal(new Set(run.offer.map((b) => b!.kind)).size, 3)
    assert.equal(new Set(run.offer.map((b) => b!.note)).size, 3)
  }
})

test('una partita: corde bloccate finché non si sceglie, vittoria, notte infinita', () => {
  const run = R.newRun({ seed: 'vittoria' })
  assert.equal(R.ring(run, 0), null)
  assert.ok(R.hang(run, 0, run.slots.findIndex((b) => !b)))
  for (let h = 1; h <= R.HOURS; h++) {
    assert.equal(run.hour, h)
    run.target = 0
    if (run.free) R.skip(run)
    assert.ok(R.ring(run, 0))
    if ((run.phase as string) === 'charm') R.takeCharm(run, 0)
  }
  assert.equal(run.phase, 'won')
  assert.equal(run.charms.length, 5)
  assert.ok(R.goOn(run))
  assert.equal(run.hour, 13)
  assert.ok(run.target > R.targetFor(1, 12))
})

test('si perde quando le corde sono finite e il bronzo non basta', () => {
  const run = R.newRun({ seed: 'persa' })
  run.slots.fill(null)
  R.skip(run)
  run.bronze = 0
  R.ring(run, 0)
  R.ring(run, 1)
  assert.equal(run.phase, 'play')
  R.ring(run, 2)
  assert.equal(run.phase, 'lost')
  const rich = R.newRun({ seed: 'persa' })
  rich.slots.fill(null)
  R.skip(rich)
  rich.bronze = R.COST.rope
  for (const r of [0, 1, 2]) R.ring(rich, r)
  assert.equal(rich.phase, 'play', 'con il bronzo si può ritirare una corda')
  assert.ok(!R.reroll(rich) && !R.canSpend(rich, 1), 'la riserva non si spende in altro')
  R.ring(rich, 1)
  assert.equal(rich.phase, 'lost')
})

test('il valore mostrato è quello che suona, talismani compresi', () => {
  const s = make({ 23: bell(1), 24: bell(2, 'vane'), 0: bell(1, 'choir') }, { charms: ['lows', 'cellar', 'nocturne', 'summit'], hour: 8 })
  assert.equal(pull(s, 0).rings[0]!.gain, worth(s.slots[23]!, 23, s))
  assert.equal(worth(s.slots[23]!, 23, s), 10 + 12 + 10 + 8)
  assert.equal(worth(s.slots[0]!, 0, s), (9 * 2 + 12 + 8) * 3)
})

test('finite le corde si può fondere per tirarne ancora una, ma solo se può bastare', () => {
  const at = (target: number) => {
    const run = R.newRun({ seed: 'ultima' })
    run.slots.fill(null)
    for (const [h, b] of Object.entries({ 23: bell(1), 24: bell(2), 25: bell(3), 0: bell(1), 4: bell(1) })) run.slots[+h] = b
    run.free = 0
    run.bronze = 2
    run.target = target
    for (const rope of [0, 1, 2]) R.ring(run, rope)
    return run
  }
  const done = at(1e6)
  assert.equal(done.phase, 'lost', 'troppo lontano: la notte finisce subito')
  const run = at(done.score + 90)
  assert.equal(run.phase, 'play')
  assert.equal(R.stranded(run), 2)
  assert.equal(R.ring(run, 0), null)
  // Le due campane lontane in alto non servono alla corda di sinistra.
  assert.deepEqual(R.rescue(run), { moves: [], melt: [0, 4], rope: 0 }, 'basta fondere quelle che la melodia non tocca')
  R.melt(run, 0)
  R.melt(run, 4)
  assert.equal(R.stranded(run), 0)
  assert.ok(R.ring(run, 0)!.cleared)
  const tired = at(done.score + 90)
  assert.ok(R.surrender(tired))
  assert.equal(tired.phase, 'lost')
  assert.ok(!R.surrender(R.newRun({ seed: 'ultima' })), 'con le corde ancora da tirare non ci si arrende')
})

test('la notte non è persa se una mossa gratis e una campana fusa bastano ancora', () => {
  const run = R.newRun({ seed: 'ultima' })
  run.slots.fill(null)
  for (const [h, b] of Object.entries({ 23: bell(1), 24: bell(2), 26: bell(3), 0: bell(4) })) run.slots[+h] = b
  Object.assign(run, { free: 0, bronze: 3, moves: 2, target: 160 })
  for (const rope of [0, 1, 2]) R.ring(run, rope)
  assert.equal(run.phase, 'play', 'si può ancora: non finisce qui')
  const way = R.rescue(run)!
  assert.equal(way.moves.length, 1)
  assert.equal(way.melt.length, 1)
  const still = structuredClone(run)
  still.moves = 0
  assert.equal(R.rescue(still), null, 'senza mosse gratis non ci sarebbe modo')
})

test('quando il gioco dice che si può ancora, si può davvero; quando finisce, fondere non bastava', () => {
  const top = (run: R.Run, slots: R.Run['slots']) => Math.max(...[0, 1, 2].filter((r) => !(run.omen === 'brokenrope' && r === 1)).map((r) => pull({ ...R.scene(run), slots, bronze: 0 }, r).score))
  let saved = 0, moved = 0, ended = 0
  for (let n = 0; n < 160; n++) {
    const run = R.newRun({ seed: `via${n}` })
    while (run.phase === 'play' || run.phase === 'charm') {
      if (run.phase === 'charm') { R.takeCharm(run, n % run.charmOffer.length); continue }
      // Un giocatore frettoloso: appende dal basso, non sposta niente, tira tutto.
      while (run.free > 0) R.hang(run, (n + run.hour) % 3, run.slots.lastIndexOf(null))
      const rope = [0, 1, 2].find((r) => R.ropeCost(run, r) <= run.bronze)
      if (rope !== undefined) { R.ring(run, rope); continue }
      const way = R.rescue(run)
      assert.ok(way, `${run.seed}: ferma senza via d’uscita`)
      const g = structuredClone(run)
      for (const [a, b] of way.moves) assert.ok(R.move(g, a, b), 'la mossa indicata si può fare')
      for (const i of way.melt) assert.ok(R.melt(g, i), 'la campana indicata si può fondere')
      assert.ok(R.ring(g, way.rope)!.cleared, `${run.seed}, ora ${run.hour}: la via indicata non basta`)
      saved++
      if (way.moves.length) moved++
      R.surrender(run)
    }
    if (run.phase !== 'lost') continue
    const need = R.COST.rope - run.bronze
    if (R.rescue({ ...run, phase: 'play' })) continue
    ended++
    if (need > 2) continue
    run.slots.forEach((x, i) => {
      if (!x) return
      const one = run.slots.with(i, null)
      if (need === 1) { assert.ok(run.score + top(run, one) < run.target, `${run.seed}: bastava fondere ${i}`); return }
      one.forEach((y, k) => { if (y && k > i) assert.ok(run.score + top(run, one.with(k, null)) < run.target, `${run.seed}: bastava fondere ${i} e ${k}`) })
    })
  }
  assert.ok(saved > 5 && moved > 2 && ended > 20, `casi visti: ${saved} salvabili, ${moved} con una mossa, ${ended} finiti`)
})

test('ogni imprevisto abbassa il traguardo, anche oltre l’alba; i corvi sono in proporzione', () => {
  for (const o of ['fog', 'frost', 'crows', 'brokenrope', 'icytop', 'stiff', 'upside', 'hush'] as const) for (const h of [3, 4, 8, 12, 15, 18]) assert.ok(R.targetFor(1, h, o) < R.targetFor(1, h), `${o} all’ora ${h}`)
  for (let i = 0; i < 300; i++) {
    const run = R.newRun({ seed: `corvi${i}` })
    if (run.omens[4] !== 'crows') continue
    while (run.hour < 4) { run.target = 0; run.free = 0; R.ring(run, 0); if ((run.phase as string) === 'charm') R.takeCharm(run, 0) }
    assert.equal(run.crows.length, 2, 'poche campane, due corvi')
  }
})

test('gli obiettivi crescono e i livelli alti chiedono di più', () => {
  for (let l = 1; l <= R.LEVELS; l++) for (let h = 13; h < 24; h++) assert.ok(R.targetFor(l, h) > R.targetFor(l, h - 1))
  for (let h = 1; h <= 12; h++) assert.ok(R.targetFor(8, h) >= R.targetFor(1, h) * 1.3)
})
