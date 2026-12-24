// Che cosa manca prima di inviare il gioco agli store. Uso: npm run ready
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const path = (p) => new URL(`../${p}`, import.meta.url)
const { name, email, privacyUrl } = JSON.parse(readFileSync(path('publisher.json'), 'utf8'))
const pictures = (dir) => (existsSync(path(dir)) ? readdirSync(path(dir), { recursive: true }).filter((f) => /\.(png|jpg)$/.test(f)).length : 0)

/** La chiave c'è davvero? Il file, la chiave che nomina e tutte e quattro le voci. */
const key = () => {
  const file = path('android/keystore.properties')
  if (!existsSync(file)) return 'La chiave per firmare il pacchetto Android: vedi docs/PUBBLICARE.md, punto 4.'
  const have = Object.fromEntries(readFileSync(file, 'utf8').split('\n').map((l) => l.split(/=(.*)/).map((v) => v?.trim())))
  const empty = ['storeFile', 'storePassword', 'keyAlias', 'keyPassword'].filter((k) => !have[k] || /^(\.+|la tua password)$/.test(have[k]))
  if (empty.length) return `In android/keystore.properties manca il valore di: ${empty.join(', ')}.`
  return !existsSync(path(`android/${have.storeFile}`)) && `Il file della chiave android/${have.storeFile}: è scritto in keystore.properties, ma non c'è.`
}

const missing = [
  !name && 'Il nome da mostrare: scrivilo in publisher.json.',
  !email && 'L’email per le domande: scrivila in publisher.json.',
  !privacyUrl && 'L’indirizzo della pagina privacy: mettila online e scrivilo in publisher.json.',
  privacyUrl && !privacyUrl.startsWith('https://') && 'L’indirizzo della pagina privacy deve cominciare con https://.',
  key(),
  pictures('store/shots/play') < 4 && 'Le schermate per Google Play: node tools/store.mjs play.',
  pictures('store/shots/apple') < 4 && 'Le schermate per l’App Store: node tools/store.mjs apple.',
].filter(Boolean)

console.log(missing.length ? `\nPrima di inviare mancano:\n${missing.map((m) => `  • ${m}`).join('\n')}` : '\nTutto pronto per l’invio.')
process.exitCode = missing.length ? 1 : 0
