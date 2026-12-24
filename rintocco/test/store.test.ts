// Ciò che va ai negozi: testi entro i limiti, icona della misura giusta, un solo numero di versione.
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { BELL_KINDS } from '../src/core/bells.ts'
import { CHARM_IDS } from '../src/core/charms.ts'
import { LEVELS } from '../src/core/run.ts'
import { TOWER_IDS } from '../src/core/tower.ts'

const path = (file: string) => new URL(`../${file}`, import.meta.url)
const read = (file: string) => readFileSync(path(file), 'utf8')

/** I campi di ogni scheda, nell'ordine del file, con i limiti ufficiali. */
const LIMITS = {
  'google-play': ['30 caratteri', '80 caratteri', '4000 caratteri'],
  'app-store': ['30 caratteri', '30 caratteri', '170 caratteri', '100 byte', '4000 caratteri'],
}

for (const [shop, limits] of Object.entries(LIMITS)) for (const lang of ['it', 'en']) {
  test(`scheda ${shop} ${lang}`, () => {
    const fields = [...read(`store/listing/${shop}-${lang}.md`).matchAll(/^## (.+) \(max (.+)\)\n\n```text\n([^`]+)\n```$/gm)]
    assert.deepEqual(fields.map((f) => f[2]), limits)
    for (const [, name = '', limit = '', text = ''] of fields) {
      const size = limit.endsWith('byte') ? Buffer.byteLength(text) : [...text].length
      assert.ok(size <= parseInt(limit), `${name}: ${size}, il massimo è ${limit}`)
      assert.doesNotMatch(text, /\p{Extended_Pictographic}|\b\p{Lu}{4,}\b/u, `${name}: niente emoji né parole tutte maiuscole`)
      if (limit.endsWith('byte')) {
        const words = text.split(',')
        assert.equal(new Set(words).size, words.length, 'parole chiave ripetute')
        assert.ok(words.every((w) => w.length > 2 && w === w.trim()), 'parole chiave troppo corte o con spazi')
      }
      if (limit.startsWith('4000')) for (const n of [BELL_KINDS.length, CHARM_IDS.length, TOWER_IDS.length, LEVELS]) {
        assert.match(text, new RegExp(`\\b${n}\\b`), `${name}: manca il numero ${n}. Sono cambiate campane, talismani, torri o livelli?`)
      }
    }
  })
}

test('icona di Google Play', () => {
  const png = readFileSync(path('store/play-icon-512.png'))
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [512, 512])
  assert.ok(statSync(path('store/play-icon-512.png')).size <= 1024 * 1024)
})

test('stessa versione ovunque', () => {
  const { version } = JSON.parse(read('package.json')) as { version: string }
  const gradle = read('android/app/build.gradle').match(/versionName = '(.+)'/)?.[1]
  const xcode = [...read('ios/App/App.xcodeproj/project.pbxproj').matchAll(/MARKETING_VERSION = (.+);/g)].map((m) => m[1])
  assert.deepEqual([gradle, ...xcode], [version, version, version])
})
