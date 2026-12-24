import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { POLICY } from '../src/ui/privacy.ts'
// @ts-expect-error è uno script senza tipi
import { page } from '../tools/privacy.mjs'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('la pagina web della privacy dice le stesse cose del gioco', () => {
  assert.equal(read('docs/privacy/index.html'), page(JSON.parse(read('publisher.json'))), 'rifai la pagina con: node tools/privacy.mjs')
  assert.equal(POLICY.it.parts.length, POLICY.en.parts.length)
})

test('nome ed email finiscono nella pagina, senza segnaposto', () => {
  const html = page({ name: 'Nome <Prova>', email: 'prova@example.com' }) as string
  assert.match(html, /Nome &lt;Prova&gt;/)
  assert.match(html, /mailto:prova@example\.com/)
  assert.doesNotMatch(html, /<mark>|%[A-Z_]+%/)
})
