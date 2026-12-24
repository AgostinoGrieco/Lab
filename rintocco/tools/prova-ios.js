// Solo per la prova automatica nel simulatore iOS, che non sa toccare lo schermo: gioca la prima ora con un dito finto
// e scrive nel registro come va. L'app che si pubblica non lo contiene.
(() => {
  const say = (...a) => console.log('PROVA', (performance.now() / 1000).toFixed(1) + 's', ...a)
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
  addEventListener('error', (e) => say('ERRORE', e.message, e.filename, e.lineno))
  addEventListener('unhandledrejection', (e) => say('ERRORE', String(e.reason?.stack ?? e.reason)))
  say('pagina', innerWidth, innerHeight, devicePixelRatio, navigator.userAgent)

  // Le chiamate alla scheda grafica che durano troppo.
  const proto = WebGL2RenderingContext.prototype, spent = {}
  for (const k of Object.getOwnPropertyNames(proto)) {
    const d = Object.getOwnPropertyDescriptor(proto, k)
    if (typeof d.value !== 'function') continue
    proto[k] = function (...a) {
      const t = performance.now(), v = d.value.apply(this, a), ms = performance.now() - t
      spent[k] = (spent[k] ?? 0) + ms
      if (ms > 200) say('lenta', k, Math.round(ms) + 'ms')
      return v
    }
  }
  let frames = 0, seen = 0
  const beat = () => { frames++; if (frames < 4) say('fotogramma', frames); requestAnimationFrame(beat) }
  requestAnimationFrame(beat)
  setInterval(() => {
    const top = Object.entries(spent).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round(v)}ms`).join(', ')
    say('fotogrammi negli ultimi 5 secondi:', frames - seen, '| grafica:', top)
    seen = frames
  }, 5000)

  const until = async (what, css) => { for (let i = 0; i < 480; i++) { const el = document.querySelector(css); if (el) return el; await wait(250) } throw new Error('Tempo scaduto: ' + what) }
  const finger = async (from, to, ms) => {
    const el = document.elementFromPoint(...from), fire = (type, [x, y]) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y }))
    fire('pointerdown', from)
    for (let k = 1; k <= 10; k++) { await wait(ms / 10); fire('pointermove', [0, 1].map((i) => from[i] + ((to[i] - from[i]) * k) / 10)) }
    fire('pointerup', to)
  }
  const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
  ;(async () => {
    const play = await until('titolo', '.title .btn.gold')
    say('titolo pronto')
    await wait(20000)
    play.click()
    await until('torre', '.hud')
    say('torre pronta')
    await wait(12000)
    const places = [...document.querySelectorAll('.reader button')], empty = places.slice(0, -3).filter((e) => /(vuoto|empty)$/.test(e.getAttribute('aria-label')))
    const [x, y] = mid(empty.at(-1))
    await finger(mid(document.querySelector('.card')), [x, y + 46], 900)
    say('campana appesa:', empty.at(-1).getAttribute('aria-label'))
    await wait(6000)
    const rope = places.at(-2), [rx, ry] = mid(rope)
    say('corda:', rope.getAttribute('aria-label'))
    await finger([rx, ry - 8], [rx, ry + 80], 500)
    await wait(8000)
    say('fine:', document.querySelector('.when b')?.textContent, '|', document.querySelector('.score')?.textContent, '|', document.querySelector('.spoken')?.textContent)
  })().catch((e) => say('ERRORE', e.message))
})()
