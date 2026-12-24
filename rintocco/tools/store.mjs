// Le immagini per i negozi: il gioco vero, fotografato nelle misure richieste, con una riga di testo sopra.
// Uso: node tools/store.mjs [play|apple|banner ...] [--lang it,en] [--only 1,3]   (serve Playwright con Chromium)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'vite'
import { BELL_KINDS } from '../src/core/bells.ts'
import { CHARM_IDS } from '../src/core/charms.ts'
import { play } from './bots.ts'

const { chromium } = createRequire(import.meta.url)('playwright')
const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args[i + 1].split(',') }
const groups = args.filter((a) => /^(play|apple|banner)$/.test(a)), langs = flag('lang') ?? ['it', 'en'], only = flag('only')?.map(Number)
const root = new URL('../', import.meta.url), data = (file, type) => `data:${type};base64,${readFileSync(new URL(file, root)).toString('base64')}`

/** Misure ufficiali: Google Play 9:16; App Store schermo grande. Quello medio, quasi uguale di forma, si ricava rimpicciolendo. */
const SIZES = {
  play: { w: 1080, h: 1920, text: 300, side: 78, foot: 0, title: 82 },
  apple: { w: 1320, h: 2868, text: 470, side: 86, foot: 90, title: 112 },
}

// Una notte vera giocata dal bot più bravo: ogni foto parte da un suo momento.
const nights = {}
function moment(seed, tower, when, hour) {
  const key = seed + tower
  if (!nights[key]) {
    nights[key] = {}
    play('esperto', { seed, tower, level: 1, bells: [...BELL_KINDS], charms: [...CHARM_IDS] }, false, (run, w) => { nights[key][`${w}${run.hour}`] ??= JSON.stringify(run) })
  }
  const found = nights[key][`${when}${hour}`]
  if (!found) throw new Error(`manca il momento ${key} ${when}${hour}`)
  return JSON.parse(found)
}

const enter = async (page) => {
  await page.click('.btn.gold'); await page.waitForSelector('.hud'); await page.waitForTimeout(1500)
  const omen = page.locator('.omen-card .btn'); if (await omen.count()) { await omen.click(); await page.waitForTimeout(500) }
}
const spots = (page) => page.evaluate(() => { const s = window.rintocco.stage; return { hooks: s.tower.hooks.map((_, i) => s.center(i)), ropes: s.tower.ropes.map((_, i) => [s.ropeX(i), s.ropeTop() + 46]), cards: s.f.cards } })
async function drag(page, [ax, ay], [bx, by], release = true) {
  const cdp = await page.context().newCDPSession(page), send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await send('touchStart', ax, ay)
  for (let i = 1; i <= 8; i++) { await send('touchMove', ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8); await page.waitForTimeout(20) }
  if (release) await send('touchEnd')
}
const pullRope = async (page, r) => { const [x, y] = (await spots(page)).ropes[r]; await drag(page, [x, y], [x, y + 70]) }
const rung = (page, n) => page.waitForFunction((k) => window.rintocco.game.show.seen >= k, n, { timeout: 40000, polling: 20 })

const SHOTS = [
  { text: ['Una corda sola,\nuna melodia intera', 'One rope,\na whole melody'], run: () => ({ ...moment('F1', 'campanile', 'pull', 9), free: 0 }), go: async (p) => { await enter(p); await pullRope(p, 1); await rung(p, 12) } },
  { text: ['Appendi le campane\nal posto giusto', 'Hang each bell\nin the right place'], run: () => moment('F1', 'campanile', 'hour', 5), go: async (p) => {
    await enter(p)
    const s = await spots(p), run = JSON.parse(await p.evaluate(() => JSON.stringify(window.rintocco.game.run)))
    const free = run.slots.flatMap((b, i) => (b ? [] : [i])).sort((a, b) => Math.abs(s.hooks[a][0] - 195) + Math.abs(s.hooks[a][1] - s.cards[0].y * 0.62) - Math.abs(s.hooks[b][0] - 195) - Math.abs(s.hooks[b][1] - s.cards[0].y * 0.62))
    const c = s.cards[0]; await drag(p, [c.x + c.w / 2, c.y + c.h / 2], [s.hooks[free[0]][0], s.hooks[free[0]][1] + 46], false); await p.waitForTimeout(700)
  } },
  { text: ['24 talismani\ncambiano le regole', '24 charms\nbend the rules'], run: () => moment('F2', 'mulino', 'charm', 8), go: async (p) => { await p.click('.btn.gold'); await p.waitForSelector('.low-sheet'); await p.waitForTimeout(1300); await p.locator('.pick').nth(1).click(); await p.waitForTimeout(400) } },
  { text: ['Ogni notte\nha le sue sorprese', 'Every night\nhas its surprises'], run: () => ({ ...moment('F2', 'mulino', 'pull', 8), free: 0 }), go: async (p) => { await enter(p); await pullRope(p, 0); await rung(p, 6) } },
  { text: ['Dal tramonto\nall’alba', 'From dusk\nto dawn'], run: () => ({ ...moment('F1', 'campanile', 'pull', 12), free: 0, omen: null }), go: async (p) => { await enter(p); await p.evaluate(() => { window.rintocco.stage.moodTo = 0.97; window.rintocco.stage.litTo = 1 }); await p.waitForTimeout(1800); await pullRope(p, 1); await rung(p, 14) } },
  { text: ['4 torri, 21 campane,\n8 livelli', '4 towers, 21 bells,\n8 levels'], run: () => null, go: async (p, it) => { await p.getByText(it ? 'Gioca' : 'Play', { exact: true }).click(); await p.waitForTimeout(700); await p.locator('.tower').nth(1).click(); await p.waitForTimeout(400) } },
]

const server = await createServer({ root: root.pathname, logLevel: 'error', server: { port: 0, hmr: false, watch: null } })
await server.listen()
const base = `http://localhost:${server.httpServer.address().port}/`
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })

/** Il gioco in un telefono largo 390, alla definizione che serve. */
async function photo(shot, it, w, h, scale) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, hasTouch: true, isMobile: true, locale: it ? 'it-IT' : 'en-GB' }), page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('ERRORE', e.message))
  const run = shot.run(), profile = { v: 1, got: ['faro', 'mulino', 'teatro'], fresh: [], seen: [...BELL_KINDS], tips: ['hang', 'ropes', 'move', 'tap', 'bronze', 'pull', 'climb', 'spare'], dawns: 5, nights: 20, level: 4, won: { campanile: 3, faro: 2 }, best: { score: 0, chain: 0, mult: 0, pull: 0, hour: 12 }, daily: {}, last: { tower: 'faro', level: 3 }, tonight: [] }
  await page.addInitScript((d) => { for (const [k, v] of Object.entries(d)) if (v) localStorage.setItem(k, v) }, { run: run && JSON.stringify(run), profile: JSON.stringify(profile), settings: JSON.stringify({ sfx: 0, music: 0, haptics: 0, fast: false, calm: false, lang: it ? 'it' : 'en' }) })
  await page.goto(base); await page.waitForSelector('.title', { timeout: 30000 })
  // Qui disegna il processore, lento: la definizione resta piena lo stesso.
  await page.evaluate((s) => { const a = window.rintocco; a.steady = true; a.dpr = s; a.resize() }, scale)
  await page.waitForTimeout(400)
  await shot.go(page, it)
  const png = await page.screenshot()
  await ctx.close()
  return `data:image/png;base64,${png.toString('base64')}`
}

const FONT = `@font-face{font-family:C;src:url(${data('public/fonts/caprasimo.woff2', 'font/woff2')})}`
const SKY = ['#3d1f78, #8f3a8a 42%, #f0705f 74%, #ffb866', '#33205f, #7a3b8c 50%, #e58a7a', '#241a5c, #5a3f96 55%, #b07ab8', '#1a1a52, #44409a 60%, #8a6cb8', '#234487, #cf96b6 55%, #ffdca4', '#3d1f78, #8f3a8a 50%, #f0705f']
const MEDIUM = [1206, 2622]
async function compose(html, w, h, file, medium) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  await page.setContent(`<style>${FONT}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;font-family:C;color:#fff3dc;text-align:center}</style>${html}`)
  await page.evaluate(() => Promise.all([document.fonts.load('40px C'), ...[...document.images].map((i) => i.decode())]))
  const save = async (to) => {
    mkdirSync(new URL('.', to), { recursive: true })
    writeFileSync(to, await page.screenshot({ type: 'jpeg', quality: 90 }))
    console.log(to.pathname.slice(root.pathname.length))
  }
  await save(file)
  if (medium) {
    await page.setViewportSize({ width: MEDIUM[0], height: MEDIUM[1] })
    await page.evaluate((z) => { document.documentElement.style.zoom = z }, MEDIUM[1] / h)
    await save(medium)
  }
  await page.close()
}

async function card(group, lang, n) {
  const z = SIZES[group], it = lang === 'it', shot = SHOTS[n], fw = z.w - 2 * z.side, fh = z.h - z.text - z.foot, scale = fw / 390
  const img = await photo(shot, it, 390, Math.round(fh / scale), scale), r = Math.round(fw * 0.075)
  const html = `<body style="background:linear-gradient(${SKY[n]})"><h1 style="height:${z.text}px;display:grid;place-items:center;font-size:${z.title}px;font-weight:400;line-height:1.12;white-space:pre-line;text-shadow:0 .05em 0 #b4501e,0 .1em .3em #1c0a3088">${shot.text[it ? 0 : 1]}</h1>
    <img src="${img}" style="position:absolute;left:${z.side}px;top:${z.text}px;width:${fw}px;height:${fh}px;object-fit:cover;object-position:top;border-radius:${r}px ${r}px ${z.foot ? `${r}px ${r}px` : '0 0'};box-shadow:0 0 0 10px #2a1440,0 0 0 13px #f0bd5a,0 24px 80px #14042699">`
  const file = (folder) => new URL(`store/shots/${folder}/${lang}/${n + 1}.jpg`, root)
  await compose(html, z.w, z.h, file(group), group === 'apple' && file('apple-medium'))
}

const jobs = []
for (const g of groups.length ? groups : ['play', 'apple', 'banner']) for (const l of g === 'banner' ? ['it'] : langs) {
  if (g !== 'banner') { SHOTS.forEach((_, n) => { if (!only || only.includes(n + 1)) jobs.push(() => card(g, l, n)) }); continue }
  // La fascia di Google Play: 1024x500, senza scritte oltre al nome, così vale per tutte le lingue.
  jobs.push(async () => {
    const front = data('store/art/icon-front.png', 'image/png')
    const ring = (r, a) => `<circle cx="778" cy="262" r="${r}" fill="none" stroke="#ffe28c" stroke-opacity="${a}" stroke-width="7"/>`
    await compose(`<body style="background:linear-gradient(#3d1f78,#8f3a8a 42%,#f0705f 76%,#ffb866)"><svg width="1024" height="500" style="position:absolute;inset:0">${ring(170, 0.9)}${ring(240, 0.5)}${ring(320, 0.28)}${ring(410, 0.15)}</svg><img src="${front}" style="position:absolute;left:424px;top:-104px;width:708px"><h1 style="position:absolute;left:58px;top:178px;font-size:108px;font-weight:400;line-height:1.1;text-shadow:0 5px 0 #e08a2a,0 9px 0 #8a3d1c,0 14px 34px #1c0a3099">Rintocco</h1>`, 1024, 500, new URL('store/feature-graphic.jpg', root))
  })
}
// Due alla volta: più di così il processore rallenta e le foto escono sfasate.
await Promise.all([0, 1].map(async () => { while (jobs.length) await jobs.shift()() }))
await browser.close()
await server.close()
