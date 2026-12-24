// I testi: ogni impresa dice il suo numero, i prezzi sono quelli veri, i plurali sono giusti, le due lingue danno le stesse informazioni.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FEATS } from '../src/core/meta.ts'
import { COST, HOURS, LEVELS } from '../src/core/run.ts'
import { BELL_TEXT, type Both, CHARM_TEXT, GOAL_TEXT, LEVEL_TEXT, levelRules, OMEN_TEXT, say, setLang, TOWER_TEXT, UI } from '../src/ui/i18n.ts'

Object.assign(globalThis, { document: { documentElement: {} } })
const LANGS = ['it', 'en'] as const
const named = [BELL_TEXT, CHARM_TEXT, OMEN_TEXT, TOWER_TEXT].flatMap((x) => Object.values(x).flat())
const all: Both[] = [...Object.values(UI), ...Object.values(GOAL_TEXT), ...LEVEL_TEXT, ...named]

test('ogni impresa dice quanto serve', () => {
  for (const lang of LANGS) {
    setLang(lang)
    for (const { prize, goal } of FEATS) {
      const text = say(GOAL_TEXT[goal.type], { n: goal.n })
      assert.ok(goal.n === 1 ? !/\d/.test(text) : text.includes(String(goal.n)), `${prize}: «${text}»`)
    }
  }
})

test('i numeri scritti a mano sono quelli delle regole', () => {
  const written: [number, Both[]][] = [
    [COST.rope, [UI.keepRope, UI.again, UI.againNo, UI.againDrag, UI.tipPaid, UI.trick4]],
    [COST.move, [UI.movesText, UI.trick2]],
    [HOURS, [UI.hourOf, UI.how5]],
  ]
  for (const [n, texts] of written) for (const x of texts) for (const s of x) assert.match(s, new RegExp(`\\b${n}\\b`))
})

test('uno solo non è mai plurale, e tanti non sono mai uno', () => {
  const many = /(?<![\d.,])1 (rintocchi|salite|discese|mosse|corde|campane|punti|passi|bronzi|volte|ore|rings|climbs|drops|moves|ropes|bells|points|steps|times|hours)\b/
  const one = /\b2 (rintocco|salita|discesa|mossa|corda|campana|punto|passo|bronzo|volta|ora|ring|climb|drop|move|rope|bell|point|step|time|hour)\b/
  // «Fra {n} ore» si usa solo da 2 in su: per la prossima ora c'è una frase sua. Le altre imprese hanno sempre numeri più grandi.
  const texts = [...Object.values(UI).filter((x) => x !== UI.omenSoon), GOAL_TEXT.dawn]
  for (const lang of LANGS) {
    setLang(lang)
    for (const b of texts) for (const [v, wrong] of [[1, many], [2, one]] as const) {
      const text = say(b, { n: v, m: v, k: v, s: v, h: v })
      assert.doesNotMatch(text, wrong)
      assert.doesNotMatch(text, /[{}|#]/, 'segnaposto rimasto nel testo')
    }
  }
})

test('le due lingue parlano degli stessi valori', () => {
  const values = (s: string) => [...new Set([...s.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort()
  for (const [it, en] of all) assert.deepEqual(values(it), values(en), it)
})

test('le regole di un livello non si contraddicono', () => {
  setLang('it')
  for (let level = 1; level <= LEVELS; level++) {
    const rules = levelRules(level)
    assert.ok(rules.filter((r) => r.startsWith('Traguardi')).length <= 1, rules.join(' | '))
    assert.ok(rules.includes(LEVEL_TEXT[level - 1]![0]))
  }
})
