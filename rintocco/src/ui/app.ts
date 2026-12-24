// Tiene insieme tutto: scena, suono, salvataggi, schermate aperte e il battito dei fotogrammi.
import { Sound } from '../audio/audio.ts'
import { dailyNight, dayKey, newProfile, record, startNight, type Prize, type Profile } from '../core/meta.ts'
import { goOn, randomSeed, type Run } from '../core/run.ts'
import { goodRun, mendProfile } from '../core/save.ts'
import type { TowerId } from '../core/tower.ts'
import type { BellKind } from '../core/types.ts'
import { onBack, onSleep, setHaptics, slowPress, store, touch, type Buzz } from '../native.ts'
import { Stage } from '../view/stage.ts'
import { h, wait } from './dom.ts'
import { Game } from './game.ts'
import { setLang, systemLang, t, type Lang } from './i18n.ts'
import { confirmScreen, endScreen, pauseScreen, prizeArt, prizeName, settingsScreen, setupScreen, titleScreen } from './screens.ts'

export interface Settings { sfx: number; music: number; haptics: Buzz; fast: boolean; calm: boolean; lang: Lang }

const TITLE: { kind: BellKind; x: number }[] = [{ kind: 'plain', x: 0.115 }, { kind: 'vane', x: 0.325 }, { kind: 'hour', x: 0.525 }, { kind: 'crystal', x: 0.71 }, { kind: 'silver', x: 0.88 }]

export class App {
  root: HTMLElement
  stage: Stage
  sound = new Sound()
  /** Si salva solo ciò che il giocatore ha scelto: lingua e movimento, se non li tocca, seguono il telefono. */
  private chosen: Partial<Settings> = {}
  private lessMotion = matchMedia('(prefers-reduced-motion: reduce)')
  settings!: Settings
  profile: Profile = newProfile()
  saved: Run | null = null
  private game: Game | null = null
  private base: HTMLElement
  private layer: HTMLElement
  private toasts: HTMLElement
  private stack: { el: HTMLElement; closable: boolean; onBack?: (() => void) | undefined }[] = []
  /** Dove stava la tastiera prima di aprire la prima schermata. */
  private opener: Element | null = null
  private portraits = new Map<string, HTMLCanvasElement>()
  private dpr = Math.min(window.devicePixelRatio || 1, 2.5)
  private last = 0
  private idle = 0
  private awake = true
  private song = 0

  constructor(root: HTMLElement) {
    this.root = root
    const canvas = h('canvas', { class: 'stage', 'aria-hidden': true })
    this.base = h('main', { class: 'base' })
    this.layer = h('div', { class: 'layer' })
    this.toasts = h('div', { class: 'toasts', 'aria-live': 'polite' })
    root.replaceChildren(canvas, this.base, this.layer, this.toasts)
    this.stage = new Stage(canvas)
    this.stage.onRestore = () => this.portraits.clear()
  }

  async boot(): Promise<void> {
    const read = async <T>(key: string): Promise<T | null> => { try { return JSON.parse((await store.get(key)) ?? 'null') as T | null } catch { return null } }
    const [settings, profile, run] = await Promise.all([read<Partial<Settings>>('settings'), read('profile'), read('run')])
    const now = this.current()
    for (const k of Object.keys(now) as (keyof Settings)[]) if (typeof settings?.[k] === typeof now[k]) Object.assign(this.chosen, { [k]: settings![k] })
    this.profile = mendProfile(profile)
    if (goodRun(run)) this.saved = run
    this.applySettings()
    this.lessMotion.addEventListener('change', () => this.applySettings())
    this.home()
    window.addEventListener('resize', () => this.resize())
    window.addEventListener('pointerdown', () => { this.touched = performance.now(); this.sound.unlock() }, { capture: true })
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.back() })
    onBack(() => this.back())
    slowPress()
    onSleep(() => { this.awake = false; this.sound.pause() }, () => { this.awake = true; this.sound.resume() })
    requestAnimationFrame((now) => { this.last = now; this.loop(now) })
  }

  // ───────────── fotogrammi ─────────────

  private samples: number[] = []
  private trial: { dt: number; dpr: number } | null = null
  private steady = false
  private touched = 0
  private odd = false

  private loop = (now: number): void => {
    requestAnimationFrame(this.loop)
    // Nessuno tocca da un po': metà dei fotogrammi bastano, e la batteria ringrazia.
    const quiet = now - this.touched > 9000 && !this.game?.busy
    if (quiet && (this.odd = !this.odd)) return
    const took = (now - this.last) / 1000, dt = Math.min(0.1, took)
    this.last = now
    if (!this.awake || dt <= 0) return
    this.game?.tick(dt)
    if (!this.game) this.attract(dt)
    this.stage.frame(dt)
    if (!quiet) this.pace(took)
  }

  /** Se il telefono fatica si abbassa la definizione. Se non serve a niente (per esempio a 30 fotogrammi fissi) si torna indietro. */
  private pace(took: number): void {
    // I primi secondi non contano: il gioco si sta ancora preparando.
    if (this.steady || took > 2 || performance.now() < 3000) return
    this.samples.push(took)
    const n = this.samples.length
    // Ottanta fotogrammi; chi è lento decide prima, dopo due secondi e mezzo.
    if (n < 12 || (n < 80 && this.samples.reduce((a, b) => a + b) < 2.5)) return
    const mid = this.samples.sort((a, b) => a - b)[n >> 1]!
    this.samples = []
    if (this.trial) {
      if (mid > this.trial.dt * 0.88) { this.dpr = this.trial.dpr; this.steady = true; this.resize() }
      this.trial = null
      return
    }
    if (mid < 0.0225 || this.dpr <= 1.05) return
    this.trial = { dt: mid, dpr: this.dpr }
    // Si toglie quanto basta per arrivare a sessanta fotogrammi, senza scalini troppo piccoli né troppo grandi.
    this.dpr = Math.max(1, this.dpr * Math.min(0.72, Math.max(0.4, Math.sqrt(0.0167 / mid))))
    this.resize()
  }

  screen(): { w: number; h: number; dpr: number } { return { w: this.root.clientWidth, h: this.root.clientHeight, dpr: this.dpr } }

  private resize(): void {
    if (this.game) this.game.measure()
    else this.poseTitle()
  }

  // ───────────── inizio ─────────────

  private poseTitle(): void {
    const { w, h: H, dpr } = this.screen(), s = this.stage
    const wide = Math.min(w, 560), x0 = (w - wide) / 2, y = Math.max(34, H * 0.075)
    s.showTower = false
    s.wire = y
    s.layout({ w, h: H, dpr, hud: 0, tray: H * 0.8, cards: [] })
    s.pose(TITLE.map((b, i) => ({ bell: { id: -1 - i, kind: b.kind, note: i + 1, grown: 0, rings: 0 }, x: x0 + b.x * wide, y, size: Math.min(wide * 0.092, H * 0.052) * [1, 0.93, 0.87, 0.8, 0.74][i]! })))
  }

  /** Ogni tanto le campane dell'inizio suonano da sole; si possono anche toccare. */
  private attract(dt: number): void {
    this.idle += dt
    if (this.idle < 0.55) return
    this.idle = 0
    const step = this.song++ % 16, tune = [0, 1, 2, 3, 4, -1, 2, 4, -1, -1, -1, -1, -1, -1, -1, -1][step]!
    if (tune >= 0) this.stage.ringPose(-1 - tune)
  }

  home(clear = false): void {
    this.root.classList.remove('ended')
    if (this.game) { this.game.close(); this.game = null }
    if (clear) this.dropRun()
    this.closeAll()
    this.stage.wire = 0
    this.poseTitle()
    this.stage.moodTo = 0.06
    this.stage.litTo = 0.5
    this.sound.setMood(0.05)
    this.song = 0
    this.idle = -0.8
    const el = titleScreen(this)
    el.addEventListener('pointerdown', (e) => {
      if ((e.target as Element).closest('button')) return
      const hit = TITLE.map((b, i) => ({ b, i, d: this.stage.poseDistance(-1 - i, e.clientX, e.clientY) })).sort((a, z) => a.d - z.d)[0]!
      if (hit.d > 60) return
      this.sound.bell(hit.b.kind, hit.i + 1, { lift: 3 })
      this.stage.ringPose(-1 - hit.i)
      this.idle = -4
      touch('light')
    })
    this.base.replaceChildren(el)
  }

  setup(): void {
    this.sound.play('tap')
    if (this.profile.level === 1 && this.profile.got.every((p) => p !== 'faro')) this.startNew('campanile', 1)
    else this.push(setupScreen(this))
  }

  startNew(tower: TowerId, level: number): void {
    this.guard(() => this.begin(startNight(this.profile, this.profile.nights ? randomSeed(Math.random) : 'PRIMA', tower, level)))
  }
  daily(): void { this.guard(() => this.begin(dailyNight(this.profile, this.today()))) }
  again(run: Run, level = run.level): void { this.dropRun(); this.begin(startNight(this.profile, randomSeed(Math.random), run.tower, Math.min(level, this.profile.level))) }
  resume(): void { this.sound.play('tap'); if (this.saved) this.begin(this.saved) }
  today(): string { return dayKey(new Date()) }

  /** Una notte a metà non si butta senza chiedere. */
  private guard(go: () => void): void {
    const old = this.saved
    // Persa mentre il gioco si chiudeva: il risultato vale anche se la schermata finale non è mai comparsa.
    if (old?.phase === 'lost') record(this.profile, old)
    if (old && old.phase !== 'lost' && old.hour > 1) this.push(confirmScreen(this, t('overwrite'), t('startAnyway'), () => { record(this.profile, old); go() }))
    else go()
  }

  private begin(run: Run): void {
    this.closeAll()
    this.root.classList.remove('ended')
    this.saveRun(run)
    this.saveProfile()
    this.stage.wire = 0
    this.game = new Game(this)
    this.base.replaceChildren(this.game.el)
    // Una notte che non si riesce ad aprire non deve chiudere fuori dal gioco: si torna all'inizio.
    try { this.game.open(run) } catch (e) { console.error(e); this.home(true) }
  }

  onward(): void {
    if (!this.game) return
    const { run } = this.game
    if (!goOn(run)) return
    this.closeAll()
    this.begin(run)
  }

  giveUp(): void {
    const run = this.game?.run
    if (!run) return
    record(this.profile, run)
    this.saveProfile()
    this.home(true)
  }

  end(run: Run): void {
    const won = run.phase === 'won'
    this.root.classList.add('ended')
    // I premi sono elencati nella schermata finale: gli avvisi volanti la coprirebbero.
    this.hushNotes()
    // La prima notte tutto sarebbe un primato: non vuol dire niente.
    const records = record(this.profile, run), fresh = this.profile.nights > 1 ? records : []
    this.saveProfile()
    if (won) { this.stage.moodTo = 1; this.stage.litTo = 1; this.sound.setMood(1); this.sound.play('win'); this.stage.fireworks(7); touch('good') }
    else { this.dropRun(); this.sound.play('lose') }
    this.stage.plan = null
    const show = () => this.push(endScreen(this, run, won, fresh), false, () => this.home())
    if (won) wait(1700).then(() => { if (this.game?.run === run) show() })
    else show()
  }

  /** Riascolta la melodia migliore, un puntino alla volta. */
  async replay(rings: { note: number; kind: BellKind }[], dots: HTMLElement[]): Promise<void> {
    const mine = ++this.song
    for (const [i, r] of rings.entries()) {
      if (this.song !== mine || !dots[0]?.isConnected) return
      this.sound.bell(r.kind, r.note, { lift: i / 2 })
      touch('tick')
      const d = dots[i]
      if (d) { d.classList.remove('ring'); void d.offsetWidth; d.classList.add('ring') }
      await wait(Math.max(95, 240 * 0.965 ** i))
    }
  }

  // ───────────── schermate sopra le altre ─────────────

  /** `onBack` = che cosa fa il tasto indietro sulle schermate che non si possono semplicemente chiudere. */
  push(el: HTMLElement, closable = true, onBack?: () => void): void {
    const wrap = h('div', { class: 'over' }, el)
    if (closable) wrap.addEventListener('click', (e) => { if (e.target === wrap) this.back() })
    if (!this.stack.length) this.opener = document.activeElement
    this.stack.push({ el: wrap, closable, onBack })
    this.layer.append(wrap)
    this.focus()
  }
  pop(): void {
    const top = this.stack.pop()
    if (!top) return
    top.el.classList.add('bye')
    setTimeout(() => top.el.remove(), 180)
    this.focus()
  }
  /** Lettori dello schermo e tastiera restano dentro la schermata più in alto. */
  private focus(): void {
    const top = this.stack.at(-1)?.el
    this.base.inert = !!top
    for (const s of this.stack) s.el.inert = s.el !== top
    const box = top?.firstElementChild as HTMLElement | undefined
    if (box) { box.tabIndex = -1; box.focus({ preventScroll: true }) }
    else if (this.opener instanceof HTMLElement && this.opener.isConnected) this.opener.focus({ preventScroll: true })
  }
  private closeAll(): void { while (this.stack.length) this.pop() }

  /** Tasto indietro del telefono e freccia delle schermate. Falso = non c'era niente da chiudere. */
  back(): boolean {
    const top = this.stack.at(-1)
    if (top) {
      if (top.onBack) top.onBack()
      else if (top.closable) {
        this.sound.play('back')
        this.pop()
        if (!this.stack.length && !this.game) {
          // La schermata iniziale si rifà da capo (premi visti, lingua): chi usa la tastiera ritrova il pulsante di prima.
          const buttons = () => [...this.base.querySelectorAll('button')], nth = buttons().findIndex((b) => b === this.opener)
          this.home()
          buttons()[nth]?.focus({ preventScroll: true })
        }
      }
      return true
    }
    if (this.game) { this.game.back(); return true }
    return false
  }

  openPause(): void { this.sound.play('tap'); this.push(pauseScreen(this)) }

  // ───────────── avvisi ─────────────

  /** Gli avvisi passano uno alla volta, in cima: così punteggio e traguardo restano sempre in vista. */
  private notes: { el: HTMLElement; shown?: () => void }[] = []
  toast(text: string, icon?: string | HTMLElement, shown?: () => void): void {
    this.notes.push({ el: h('div', { class: 'toast' }, typeof icon === 'string' ? h('span', { class: 'ico', html: icon }) : icon, h('span', null, text)), shown })
    if (this.notes.length === 1) this.nextNote()
  }
  private nextNote(): void {
    const note = this.notes[0]
    if (!note) return
    const ms = this.notes.length > 1 ? 2000 : 2800
    note.el.style.setProperty('--ms', `${ms}ms`)
    this.toasts.replaceChildren(note.el)
    note.shown?.()
    setTimeout(() => { if (this.notes[0] !== note) return; note.el.remove(); this.notes.shift(); this.nextNote() }, ms)
  }
  private hushNotes(): void { this.notes = []; this.toasts.replaceChildren() }
  prizes(list: Prize[]): void {
    for (const p of list) this.toast(`${t('unlocked')}: ${prizeName(p)}`, prizeArt(this, p, 44), () => { this.sound.play('unlock'); touch('good') })
  }
  see(id: string): void { if (!this.profile.seen.includes(id)) { this.profile.seen.push(id); this.saveProfile() } }

  portrait(kind: BellKind, note: number, px: number, locked = false): HTMLCanvasElement {
    const key = `${kind}${note}${px}${locked}`
    let src = this.portraits.get(key)
    if (!src) { src = this.stage.portrait(kind, note, px, locked); if (!this.stage.lost) this.portraits.set(key, src) }
    const c = h('canvas', { width: src.width, height: src.height, class: 'portrait' })
    c.getContext('2d')!.drawImage(src, 0, 0)
    return c
  }

  // ───────────── salvataggi e preferenze ─────────────

  saveRun(run: Run): void { this.saved = run; store.set('run', JSON.stringify(run)) }
  private dropRun(): void { this.saved = null; store.remove('run') }
  saveProfile(): void { store.set('profile', JSON.stringify(this.profile)) }

  private current(): Settings {
    return { sfx: 0.9, music: 0.55, haptics: 2, fast: false, calm: this.lessMotion.matches, lang: systemLang(), ...this.chosen }
  }
  choose<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this.chosen[key] = value
    store.set('settings', JSON.stringify(this.chosen))
    this.applySettings()
  }
  private applySettings(): void {
    const s = (this.settings = this.current())
    setLang(s.lang)
    setHaptics(s.haptics)
    this.sound.setVolumes({ sfx: s.sfx, music: s.music })
    this.stage.calm = s.calm
    this.root.classList.toggle('calm', s.calm)
  }
  switchLang(l: Lang): void {
    this.choose('lang', l)
    const depth = this.stack.length, run = this.game?.run
    this.sound.play('tap')
    // Si ricostruisce tutto nella nuova lingua, restando dove si era.
    this.closeAll()
    if (run) { this.game!.close(); this.begin(run); if (depth > 1) this.openPause() } else this.home()
    this.push(settingsScreen(this))
  }
  erase(): void {
    this.profile = newProfile()
    this.dropRun()
    this.saveProfile()
    this.home()
  }
}
