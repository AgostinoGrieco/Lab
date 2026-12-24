import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newProfile, startNight } from '../src/core/meta.ts'
import { hang, ring, type Run } from '../src/core/run.ts'
import { goodRun, mendProfile } from '../src/core/save.ts'

const night = (): Run => {
  const run = startNight(newProfile(), 'PROVA', 'campanile', 1)
  const hook = run.slots.findIndex((b) => !b)
  hang(run, 0, hook)
  ring(run, 0)
  return JSON.parse(JSON.stringify(run)) as Run
}

test('una partita sana si riapre così com’è', () => {
  assert.equal(goodRun(night()), true)
  assert.equal(goodRun(null), false)
  assert.equal(goodRun('{}'), false)
})

test('una partita rovinata si scarta invece di bloccare il gioco', () => {
  const breaks: [string, (r: Record<string, any>) => void][] = [
    ['torre sconosciuta', (r) => { r.tower = 'duomo' }],
    ['livello fuori scala', (r) => { r.level = 40 }],
    ['punteggio che non è un numero', (r) => { r.score = null }],
    ['ganci mancanti', (r) => { r.slots.pop() }],
    ['campana di tipo ignoto', (r) => { r.slots.find((b: unknown) => b).kind = 'boh' }],
    ['numero 9', (r) => { r.slots.find((b: unknown) => b).note = 9 }],
    ['campana senza storia', (r) => { delete r.slots.find((b: unknown) => b).rings }],
    ['talismano ignoto', (r) => { r.charms = ['boh'] }],
    ['fase ignota', (r) => { r.phase = 'boh' }],
    ['statistiche mancanti', (r) => { delete r.stats }],
    ['caso mancante', (r) => { delete r.rng }],
    ['imprevisto ignoto', (r) => { r.omen = 'grandine' }],
    ['nomi ereditati', (r) => { r.tower = 'constructor' }],
  ]
  for (const [what, spoil] of breaks) {
    const r = night() as unknown as Record<string, any>
    spoil(r)
    assert.equal(goodRun(r), false, what)
  }
})

test('dal profilo si salva ciò che è sano', () => {
  const p = { ...newProfile(), level: 3, dawns: 2, got: ['fork'], tips: ['hang'], daily: { '2026-12-24': { hour: 12, score: 900, dawn: true, tries: 1 } } }
  assert.deepEqual(mendProfile(JSON.parse(JSON.stringify(p))), p)
  const bad = mendProfile({ ...p, level: 99, dawns: 'due', got: ['fork', 'fork', 7, 'boh'], best: { hour: null, score: 50 }, won: { campanile: 2, duomo: 3 }, daily: { x: null }, last: 'ieri' })
  assert.equal(bad.level, 1)
  assert.equal(bad.dawns, 0)
  assert.deepEqual(bad.got, ['fork'])
  assert.equal(bad.best.hour, 0)
  assert.equal(bad.best.score, 50)
  assert.deepEqual(bad.won, { campanile: 2 })
  assert.deepEqual(bad.daily, {})
  assert.deepEqual(bad.last, newProfile().last)
  for (const junk of [null, 3, 'ciao', [], { v: 2 }]) assert.deepEqual(mendProfile(junk), newProfile())
})
