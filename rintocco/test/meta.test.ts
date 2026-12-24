import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BELLS, BELL_KINDS } from '../src/core/bells.ts'
import { CHARMS, CHARM_IDS } from '../src/core/charms.ts'
import { award, dailyNight, dailyTower, dawn, dayKey, FEATS, isTower, melodyDots, newProfile, ownsBell, record, startNight } from '../src/core/meta.ts'
import { ring } from '../src/core/run.ts'
import { TOWER_IDS } from '../src/core/tower.ts'

test('ogni cosa chiusa ha una e una sola impresa che la apre', () => {
  const locked = [...BELL_KINDS.filter((k) => !BELLS[k].start), ...CHARM_IDS.filter((c) => !CHARMS[c].start), ...TOWER_IDS.filter((t) => t !== 'campanile')]
  assert.deepEqual([...FEATS.map((f) => f.prize)].sort(), [...locked].sort())
})

test('le imprese scattano una volta sola e aprono davvero', () => {
  const p = newProfile(), run = startNight(p, 'PROVA', 'campanile', 1)
  assert.ok(!run.pool.bells.includes('hour'))
  run.hour = 3
  assert.deepEqual(award(p, run, null), ['hour'])
  assert.deepEqual(award(p, run, null), [])
  assert.ok(ownsBell(p, 'hour'))
  assert.ok(startNight(p, 'PROVA2', 'campanile', 1).pool.bells.includes('hour'))
})

test('imprese legate a una tirata', () => {
  const p = newProfile(), run = startNight(p, 'SCALA', 'campanile', 1)
  run.slots.fill(null)
  // Fila bassa 5 4 3 2, poi un 1 poco sopra: cinque note in discesa.
  const put = (notes: Record<number, number>) => { run.slots.fill(null); for (const [h, note] of Object.entries(notes)) run.slots[+h] = { id: 100 + +h, kind: 'plain', note, grown: 0, rings: 0 } }
  run.free = 0
  run.target = 1e9
  put({ 23: 5, 24: 4, 25: 3, 26: 2 })
  const four = ring(run, 0)!
  assert.deepEqual(four.rings.map((r) => r.note), [5, 4, 3, 2])
  assert.deepEqual([four.hour, four.cleared], [1, false])
  assert.ok(!award(p, run, four).includes('descent'), 'quattro campane non bastano')
  put({ 23: 5, 24: 4, 25: 3, 26: 2, 22: 1 })
  run.pulled = []
  assert.ok(award(p, run, ring(run, 0)).includes('descent'))
})

test("l'alba apre i livelli uno alla volta, mai con la notte del giorno", () => {
  const p = newProfile(), run = startNight(p, 'ALBA', 'campanile', 1)
  assert.equal(dawn(p, run), true)
  assert.equal(p.level, 2)
  assert.equal(dawn(p, run), false, 'rivincere il primo livello non ne apre altri')
  const day = dailyNight(p, '2026-12-24')
  assert.equal(dawn(p, day), false)
  assert.equal(p.dawns, 3)
  assert.equal(dawn(p, dailyNight(p, '2026-12-24')), false)
  assert.equal(p.dawns, 3, 'la stessa notte del giorno vinta due volte conta una volta sola')
  dawn(p, dailyNight(p, '2026-12-25'))
  assert.equal(p.dawns, 4)
})

test('la notte del giorno è uguale per tutti e cambia ogni giorno', () => {
  const a = dailyNight(newProfile(), '2026-12-24'), b = dailyNight(newProfile(), '2026-12-24'), c = dailyNight(newProfile(), '2026-12-25')
  assert.deepEqual(a, b)
  assert.notDeepEqual(a.offer, c.offer)
  assert.equal(a.pool.bells.length, BELL_KINDS.length)
  assert.equal(new Set(['24', '25', '26', '27'].map((g) => dailyTower(`2026-12-${g}`))).size, TOWER_IDS.length)
  assert.equal(dayKey(new Date(2026, 0, 5)), '2026-01-05')
})

test('i primati si aggiornano solo quando migliorano', () => {
  const p = newProfile(), run = dailyNight(p, '2026-12-24')
  run.stats.total = 500
  assert.ok(record(p, run).includes('score'))
  run.stats.total = 400
  assert.ok(!record(p, run).includes('score'))
  assert.equal(p.daily['2026-12-24']!.score, 500)
  assert.equal(melodyDots([{ note: 1 }, { note: 5 }, { note: 6 }]), '🔴🟣⭐')
  assert.ok(isTower('faro') && !isTower('plain'))
})
