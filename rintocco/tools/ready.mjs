// Che cosa manca prima di inviare il gioco agli store. Uso: npm run ready
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const path = (p) => new URL(`../${p}`, import.meta.url)
const { name, email, privacyUrl } = JSON.parse(readFileSync(path('publisher.json'), 'utf8'))
const pictures = (dir) => (existsSync(path(dir)) ? readdirSync(path(dir), { recursive: true }).filter((f) => /\.(png|jpg)$/.test(f)).length : 0)

const missing = [
  !name && 'Il nome da mostrare: scrivilo in publisher.json.',
  !email && 'L’email per le domande: scrivila in publisher.json.',
  !privacyUrl && 'L’indirizzo della pagina privacy: mettila online e scrivilo in publisher.json.',
  privacyUrl && !privacyUrl.startsWith('https://') && 'L’indirizzo della pagina privacy deve cominciare con https://.',
  !existsSync(path('android/keystore.properties')) && 'La chiave per firmare il pacchetto Android: vedi docs/PUBBLICARE.md, punto 4.',
  pictures('store/shots/play') < 4 && 'Le schermate per Google Play: node tools/store.mjs play.',
  pictures('store/shots/apple') < 4 && 'Le schermate per l’App Store: node tools/store.mjs apple.',
].filter(Boolean)

console.log(missing.length ? `\nPrima di inviare mancano:\n${missing.map((m) => `  • ${m}`).join('\n')}` : '\nTutto pronto per l’invio.')
process.exitCode = missing.length ? 1 : 0
