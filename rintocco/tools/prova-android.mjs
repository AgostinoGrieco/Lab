// Installa l'app in un emulatore Android già acceso e gioca le prime ore toccando lo schermo come un dito.
// Uso: node tools/prova-android.mjs <file.apk> <cartella delle foto> [ore]
// Con una WebView troppo vecchia controlla solo che l'app spieghi cosa aggiornare.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const APP = 'app.rintocco.game', PORT = 9333, OLDEST = 111
const [apk, out = 'out', hours = '4'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const run = (args, encoding = 'utf8', timeout = 90000) => execFileSync('adb', args, { encoding, maxBuffer: 1e8, timeout })
const shell = (...args) => run(['shell', ...args])
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms))
let shots = 0
const photo = (name) => writeFileSync(`${out}/${String(++shots).padStart(2, '0')}-${name}.png`, run(['exec-out', 'screencap', '-p'], 'buffer'))
const soon = async (test, seconds) => { for (let i = 0; i < seconds * 4; i++) { const v = await test(); if (v) return v; await sleep(250) } }
const until = async (what, test, seconds = 30) => {
  const v = await soon(test, seconds)
  if (v) return v
  photo('fermo')
  throw new Error(`Tempo scaduto: ${what}`)
}

/** Ciò che TalkBack troverebbe sullo schermo: testo e rettangolo. */
function spoken() {
  try {
    shell('uiautomator', 'dump', '/sdcard/ui.xml')
    return [...run(['exec-out', 'cat', '/sdcard/ui.xml']).matchAll(/<node [^>]*>/g)].map(([s]) => {
      const get = (k) => s.match(new RegExp(` ${k}="([^"]*)"`))?.[1] ?? ''
      return { text: get('text') || get('content-desc'), type: get('class'), box: (get('bounds').match(/-?\d+/g) ?? []).map(Number) }
    })
  } catch { return [] }
}

// Un telefono finto appena acceso ha ancora molto da fare: la prima installazione può essere lenta.
run(['install', '-r', '-t', apk], 'utf8', 300000)
shell('logcat', '-c')
console.log(shell('am', 'start', '-W', '-n', `${APP}/.MainActivity`).match(/TotalTime: \d+/)?.[0] ?? '')
const version = Number(shell('dumpsys', 'webviewupdate').match(/Current WebView package[^\n]*, (\d+)\./)?.[1] ?? 0)
console.log(`Android ${shell('getprop', 'ro.build.version.release').trim()}, WebView ${version}`)

if (version && version < OLDEST) {
  await sleep(6000)
  photo('webview-vecchia')
  const texts = (await until('avviso', () => { const t = spoken().map((e) => e.text).filter(Boolean); return t.length && t }, 20))
  console.log('Avviso:', texts.join(' | '))
  if (!/WebView/.test(texts.join())) throw new Error('Manca la spiegazione su cosa aggiornare')
  process.exit(0)
}

// La pagina si legge con gli strumenti di Chrome (solo nella versione di prova); i tocchi passano invece dallo schermo.
await until('pagina', () => { try { return shell('cat', '/proc/net/unix').match(/@(webview_devtools_remote_\d+)/)?.[1] } catch { return '' } })
  .then((socket) => run(['forward', `tcp:${PORT}`, `localabstract:${socket}`]))
const page = await until('strumenti', async () => { try { return (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((p) => p.type === 'page') } catch { return null } })
const ws = new WebSocket(page.webSocketDebuggerUrl.replace('localhost', '127.0.0.1')), wait = new Map(), errors = []
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no })
ws.onclose = () => { console.log('Collegamento perso: l\'app si è chiusa o il telefono si è spento'); process.exit(1) }
let id = 0
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data)
  if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '))
}
const send = (method, params = {}) => new Promise((ok) => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params })) })
const js = async (code) => {
  const { result } = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? code)
  return result.result.value
}
await send('Runtime.enable')
await until('inizio', () => js(`!!document.querySelector('.title .btn')`))
await sleep(2500)
photo('inizio')
console.log('Schermo', await js('JSON.stringify([innerWidth, innerHeight, devicePixelRatio, getComputedStyle(document.documentElement).getPropertyValue("--top"), navigator.language])'))

// Quanto sono lisci i fotogrammi, in millisecondi: la metà e il 5% peggiore. Con la grafica fatta a programma sono sempre lenti.
const frames = async (where, n) => console.log(`Millisecondi fra un fotogramma e l'altro, ${where} (metà, peggiori 5%):`, await js(`new Promise((ok) => { const d = []; let p = performance.now(); const f = (n) => { d.push(n - p); p = n; d.length < ${n} ? requestAnimationFrame(f) : ok(d.slice(5).sort((a, b) => a - b).filter((_, i, l) => i === l.length >> 1 || i === Math.floor(l.length * 0.95)).map((v) => v.toFixed(1)).join(', ')) }; requestAnimationFrame(f) })`))
await frames('all\'inizio', 40)

// Dove comincia la pagina sullo schermo: si tocca un punto vuoto e si chiede alla pagina dove l'ha sentito.
const dpr = await js('devicePixelRatio'), [W, H] = shell('wm', 'size').match(/(\d+)x(\d+)/).slice(1).map(Number)
await js(`addEventListener('pointerdown', (e) => { window.sentito = [e.clientX, e.clientY] }, { capture: true, once: true })`)
shell('input', 'tap', `${W / 2}`, `${H / 2}`)
const felt = await until('primo tocco', () => js('window.sentito')), web = [W / 2 - felt[0] * dpr, H / 2 - felt[1] * dpr]
console.log('La pagina comincia a', web.map(Math.round).join(', '))
const at = (x, y) => [Math.round(web[0] + x * dpr), Math.round(web[1] + y * dpr)]
const tap = async (x, y) => { shell('input', 'tap', ...at(x, y).map(String)); await sleep(700) }
const swipe = (a, b, ms) => shell('input', 'swipe', ...[...at(...a), ...at(...b), ms].map(String))
const boxes = (css) => js(`[...document.querySelectorAll(${JSON.stringify(css)})].filter((e) => e.offsetWidth && !e.closest('[inert]')).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, text: e.getAttribute('aria-label') ?? e.innerText } })`)
const press = async (css, n = 0) => { const b = (await boxes(css))[n]; if (!b) return false; await tap(b.x, b.y); return true }
const rings = (label) => Number(label.match(/: (\d+)/)?.[1] ?? 0)

// Che cosa ha sentito davvero la pagina: se un gesto non riesce si capisce se l'ha perso il telefono o se non risponde il gioco.
await js(`(() => {
  const g = window.gesti = [], on = (t, f) => addEventListener(t, f, true)
  on('pointerdown', (e) => g.push({ y: e.clientY, mosse: 0, giu: 0, fine: 'mai' }))
  on('pointermove', (e) => { const l = g.at(-1); if (l?.fine === 'mai') { l.mosse++; l.giu = Math.round(e.clientY - l.y) } })
  for (const t of ['pointerup', 'pointercancel']) on(t, (e) => { const l = g.at(-1); if (l) { l.fine = t; if (t === 'pointerup') l.giu = Math.round(e.clientY - l.y) } })
})()`)
const heard = () => js('({ n: window.gesti.length, ...window.gesti.at(-1) })')

// Un telefono finto lentissimo può perdere un tocco: si riprova come farebbe una persona, ma lo si scrive.
const started = () => js(`!!document.querySelector('.hud')`)
for (let i = 1; !await started(); i++) {
  if (i > 3) { photo('fermo'); throw new Error('Il pulsante per giocare non risponde') }
  if (i > 1) console.log(`Il pulsante per giocare non ha risposto: tentativo ${i}`)
  await press('.title .btn.gold')
  await soon(started, 15)
}
await sleep(1800)
photo('torre')

// Un passo alla volta, guardando lo schermo come farebbe una persona.
const state = () => js(`(() => { const top = [...document.querySelectorAll('.over:not(.bye)')].at(-1), on = (q) => !!document.querySelector(q); return {
  now: on('.sheet.end') ? 'fine' : top?.querySelector('.omen-card') ? 'imprevisto' : top?.querySelector('.pick') ? 'talismano' : on('.calculating') ? 'melodia' : on('.tool.skip:not(.off)') ? 'appendi' : 'tira',
  hour: Number(document.querySelector('.when b')?.textContent.match(/\\d+/)?.[0] ?? 0), score: document.querySelector('.score')?.textContent } })()`)
const isEmpty = (e) => /: (vuoto|empty)$/.test(e.text)
const seen = new Set(), once = (name) => { if (!seen.has(name)) { seen.add(name); photo(name) } }
let last = '', stuck = 0, lost = 0, before = 0
for (let step = 0; step < 90; step++) {
  const s = await state()
  if (s.now === 'fine' || s.hour > +hours) break
  if (s.now === 'imprevisto') { once('imprevisto'); await press('.omen-card .btn'); continue }
  if (s.now === 'talismano') { await sleep(900); once('talismano'); await press('.pick'); await press('.low-sheet .btn.gold'); continue }
  if (s.now === 'melodia') { await sleep(300); continue }
  const places = await boxes('.reader button'), hooks = places.slice(0, -3)
  const move = `${s.now} ${s.hour} ${s.score} ${hooks.filter(isEmpty).length}`
  const same = move === last, g = await heard()
  last = move
  if (!same) stuck = lost = 0
  else {
    // Il gesto intero è arrivato alla pagina e non è successo niente: è il gioco. Se no l'ha perso il telefono finto, che a volte disegna due fotogrammi al secondo.
    const whole = g.n > before && g.fine === 'pointerup' && (s.now === 'appendi' ? g.giu < -40 : g.giu >= 44)
    if (whole) stuck++
    else lost++
    console.log(`${whole ? 'Il gioco non ha risposto' : 'Il telefono ha perso il gesto'}: ${s.now}, ${g.n > before ? `finito con ${g.fine} dopo ${g.mosse} passaggi, spostamento ${g.giu}` : 'mai arrivato'}`)
  }
  before = g.n
  if (stuck > 2 || lost > 9) { photo('bloccato'); throw new Error(`Bloccato: ${move}`) }
  if (s.now === 'appendi') {
    // La prima campana va nel posto vuoto più vicino alle altre.
    const full = hooks.filter((e) => !isEmpty(e)), near = (e) => full.reduce((sum, f) => sum + 1 / (1 + ((e.x - f.x) ** 2 + (e.y - f.y) ** 2)), 0)
    const goal = hooks.filter(isEmpty).sort((a, b) => near(b) - near(a))[0], card = (await boxes('.card'))[0]
    const finger = (type, x, y) => shell('input', 'motionevent', type, ...at(x, y).map(String))
    finger('DOWN', card.x, card.y)
    for (let k = 1; k <= 5; k++) finger('MOVE', card.x + ((goal.x - card.x) * k) / 5, card.y + ((goal.y + 46 - card.y) * k) / 5)
    if (s.hour <= 2) { await sleep(400); once(`trascina-${s.hour}`) }
    finger('UP', goal.x, goal.y + 46)
    await sleep(500)
  } else {
    // Poi la corda con la melodia più lunga.
    const r = places.slice(-3).filter((e) => !/bronz/i.test(e.text)).sort((a, b) => rings(b.text) - rings(a.text))[0]
    if (!r) { console.log('Nessuna corda libera'); break }
    console.log(`Ora ${s.hour}, ${s.score} punti. ${r.text}`)
    swipe([r.x, r.y - r.h * 0.1], [r.x, r.y + 80], 450)
    await sleep(700)
    once(`melodia-${s.hour}`)
    await until('fine della melodia', async () => (await state()).now !== 'melodia', 25)
    await sleep(2600)
  }
}
const end = await state()
console.log(`Arrivato a: ${end.now}, ora ${end.hour}`)
photo('alla-fine')

// Fluidità, tasto indietro, uscita e ritorno: la partita deve essere ancora lì.
await frames('alla fine', 150)
const read = spoken(), labels = read.filter((e) => /^(Fila|Row|Tira|Pull) /.test(e.text))
console.log(read.length ? `TalkBack legge ${labels.length} elementi della torre, per esempio «${labels[0]?.text}»` : 'TalkBack non controllato: qui Android non dice che cosa c\'è sullo schermo')
if (!await js(`!!document.querySelector('.sheet.end')`)) {
  shell('input', 'keyevent', 'BACK')
  await until('pausa col tasto indietro', () => js(`!!document.querySelector('.over .btn.gold')`), 8)
  photo('pausa')
}
shell('input', 'keyevent', 'HOME')
await sleep(1500)
photo('icona')
ws.onclose = null
shell('am', 'force-stop', APP)
shell('am', 'start', '-W', '-n', `${APP}/.MainActivity`)
await sleep(6000)
photo('riaperta')
if (!shell('pidof', APP).trim()) throw new Error("L'app si è chiusa da sola")
const crash = run(['logcat', '-d']).split('\n').filter((l) => /FATAL EXCEPTION|ANR in app\.rintocco/.test(l))
if (crash.length || errors.length) throw new Error([...crash, ...errors].join('\n'))
console.log('Nessun errore')
process.exit(0)
