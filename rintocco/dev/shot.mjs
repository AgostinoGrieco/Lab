// Fotografa una pagina di prova. Uso: node dev/shot.mjs <percorso> <file.png> [larghezza] [altezza] [scala] [attesa ms]
import { createRequire } from 'node:module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const [, , path, out, w = 390, h = 844, dpr = 2, wait = 400] = process.argv
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr })
page.on('console', (m) => m.type() !== 'debug' && console.log('·', m.text()))
page.on('pageerror', (e) => console.log('ERRORE', e.message))
await page.goto(`http://localhost:5199/${path}`)
await page.waitForFunction(() => document.title !== '…' && document.title !== '', null, { timeout: 25000 }).catch(() => {})
await page.waitForTimeout(+wait)
console.log(await page.title())
await page.screenshot({ path: out })
await browser.close()
