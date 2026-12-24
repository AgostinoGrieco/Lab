// La scena: torre, campane vere in 3D, corde, onde sonore e scintille. Non conosce le regole: mostra quello che le si dice.
import { bellReach } from '../core/bells.ts'
import { noteOf } from '../core/ring.ts'
import { ropeCost, type Run } from '../core/run.ts'
import { ROW, TOWERS, type Tower } from '../core/tower.ts'
import type { Bell, BellKind, OmenId, Pull, Ring } from '../core/types.ts'
import { Backdrop } from './backdrop.ts'
import { Batch, light, solid } from './batch.ts'
import { BellPass, type BellDraw } from './bellpass.ts'
import type { GL, Rgb } from './gl.ts'
import { makeDigits, makeGlyphs } from './glyphs.ts'
import { moodAt, NEUTRAL, NOTE_FLAT, NOTE_RGB, srgb, type Mood } from './palette.ts'

export interface Rect { x: number; y: number; w: number; h: number }
/** Misure decise dall'interfaccia: dove finisce la barra in alto, dove comincia il vassoio, dove stanno le tre campane offerte. */
export interface Frame { w: number; h: number; dpr: number; hud: number; tray: number; cards: Rect[] }

/** Le campane acute sono più piccole, come quelle vere. */
const NOTE_SIZE = [1, 0.94, 0.87, 0.81, 0.75]
const noteSize = (b: { kind: BellKind; note: number }) => (b.kind === 'fork' ? 0.92 : NOTE_SIZE[b.note - 1]!)
/** Dal gancio al centro della campana, in passi. */
const DROP = 0.42
const CREAM = srgb('#fff3dc'), GOLD = srgb('#ffd34d'), BRASS = srgb('#e8a33a'), INK = srgb('#2a1240'), ICE = srgb('#cfeaff'), EMBER = srgb('#ff7a2e')
const GRIPS = [srgb('#e4556b'), srgb('#d99a1e'), srgb('#1f9e9a')]
const flatOf = (note: number): Rgb => NOTE_FLAT[note - 1] ?? CREAM
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const ease = (t: number) => t * t * (3 - 2 * t)

interface Actor {
  id: number; kind: BellKind; note: number
  /** Gancio (≥0) oppure -1. */
  hook: number
  /** Posto nel vassoio (≥0) oppure -1. */
  tray: number
  pose: { x: number; y: number; size: number } | null
  x: number; y: number; vx: number; vy: number; size: number; vs: number
  a: number; va: number; la: number; vla: number
  flash: number; mute: number; wait: number
  gone: '' | 'melt' | 'fall' | 'break'; age: number
}
interface Wave { x: number; y: number; r: number; max: number; v: number; c: Rgb }
interface Spark { x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; c: Rgb; star: boolean; g: number }
interface Floater { text: string; x: number; y: number; t: number; life: number; size: number; c: Rgb; vx: number }
interface Link { ax: number; ay: number; bx: number; by: number; c0: Rgb; c1: Rgb; t: number; dur: number; climb: boolean; fade: number }
interface Bird { x: number; y: number; hx: number; hy: number; vx: number; vy: number; fly: number; phase: number; dir: number; size: number; wait: number }

export type Spot = { type: 'hook' | 'offer' | 'rope'; i: number }

export class Stage {
  canvas: HTMLCanvasElement
  tower: Tower = TOWERS.campanile
  f: Frame = { w: 390, h: 844, dpr: 2, hud: 150, tray: 680, cards: [] }
  /** Distanza fra due ganci in pixel. */
  S = 70
  time = 0
  /** 0 = tramonto, 1 = alba. */
  mood = 0
  moodTo = 0
  /** Quanta città è accesa, 0..1. */
  lit = 0
  litTo = 0
  calm = false
  omen: OmenId | null = null
  showTower = true
  /** Altezza del filo della schermata iniziale; 0 = nessuno. */
  wire = 0
  ropes = [0, 1, 2].map(() => ({ y: 0, v: 0, sway: 0, vs: 0, cost: 0, held: false }))
  /** Corda di cui si mostra il percorso. */
  rope = 1
  plan: Pull | null = null
  picked = -1
  /** `melts` = viene dal vassoio: lasciata su un gancio occupato fonde la campana che c'era. */
  drag: { id: number; x: number; y: number; hook: number; reach: number; melts?: boolean } | null = null

  private gl!: GL
  private back!: Backdrop
  private bells!: BellPass
  private under!: Batch
  private over!: Batch
  private actors = new Map<number, Actor>()
  private waves: Wave[] = []
  private sparks: Spark[] = []
  private floats: Floater[] = []
  private links: Link[] = []
  private birds: Bird[] = []
  private strings: { q: Float32Array; v: Float32Array }[] = []
  private crows: number[] = []
  private x0 = 0
  private y0 = 0
  private planShow = 0
  private shake = 0
  private look!: Mood

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.start()
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
    canvas.addEventListener('webglcontextrestored', () => { this.start(); this.layout(this.f); this.onRestore() })
  }

  /** Il telefono si è ripreso la scheda grafica: finché non la ridà non si disegna niente. */
  get lost(): boolean { return this.gl.isContextLost() }
  onRestore = (): void => {}

  /** Crea tutto ciò che vive nella scheda grafica. Si ripete se il telefono la libera. */
  private start(): void {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'default', preserveDrawingBuffer: location.pathname.startsWith('/dev/') })
    if (!gl) throw new Error('webgl2')
    this.gl = gl
    this.back = new Backdrop(gl)
    this.bells = new BellPass(gl)
    this.bells.digits = makeDigits(gl)
    this.under = new Batch(gl)
    this.over = new Batch(gl)
    this.under.glyphs = this.over.glyphs = makeGlyphs(gl)
  }

  // ───────────── misure ─────────────

  layout(f: Frame): void {
    this.f = f
    const t = this.tower
    const cw = Math.round(f.w * f.dpr), ch = Math.round(f.h * f.dpr)
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch }
    const free = f.tray - f.hud, ropes = clamp(free * 0.2, 66, 124)
    const byWidth = (Math.min(f.w, 620) - 20) / (t.width + 0.98)
    const byHeight = (free - ropes - 6) / ((t.rows - 1) * ROW + 0.98)
    this.S = Math.min(byWidth, byHeight, 104)
    this.x0 = (f.w - t.width * this.S) / 2
    const spare = free - ropes - ((t.rows - 1) * ROW + 0.98) * this.S
    this.y0 = f.hud + 8 + Math.max(0, spare) * 0.35
    this.strings = Array.from({ length: t.rows }, (_, r) => this.strings[r] ?? { q: new Float32Array(3), v: new Float32Array(3) })
    const postW = clamp(this.S * 0.3, 14, 30), edge = this.S * 0.56
    this.back.build({ w: f.w, h: f.h, left: this.x0 - edge, right: this.x0 + t.width * this.S + edge, ground: Math.min(f.h - 60, f.tray - 34), postW, ropeY: this.ropeTop() })
    if (!this.birds.length) for (let i = 0; i < 4; i++) this.birds.push({ x: 0, y: 0, hx: 0, hy: 0, vx: 0, vy: 0, fly: 0, phase: i * 1.7, dir: i % 2 ? 1 : -1, size: 1, wait: 0 })
    this.birds.forEach((b, i) => {
      b.hx = [0.1, 0.17, 0.9, 0.82][i]! * f.w; b.hy = this.hangY(0, b.hx) - 1; b.size = this.S / 74
      if (!b.fly) { b.x = b.hx; b.y = b.hy }
    })
    for (const a of this.actors.values()) this.settle(a, true)
  }

  setTower(t: Tower): void {
    if (this.tower === t) return
    this.tower = t
    this.strings = []
    this.layout(this.f)
  }

  hookX(i: number): number { return this.x0 + this.tower.hooks[i]!.x * this.S }
  hookY(i: number): number { return this.hangY(this.tower.hooks[i]!.row, this.hookX(i)) }
  /** Centro della campana appesa al gancio: da qui parte il suono. */
  center(i: number): [number, number] { return i < 0 ? [this.ropeX(-i - 1), this.ropeTop()] : [this.hookX(i), this.hookY(i) + DROP * this.S] }
  ropeX(r: number): number { return this.x0 + this.tower.ropes[r]!.x * this.S }
  ropeTop(): number { return this.y0 + (this.tower.ropes[0]!.y + DROP) * this.S }
  private gripLen(): number { return clamp((this.f.tray - this.ropeTop()) * 0.46, 24, 62) }
  private gripTop(r: number): number { return this.ropeTop() + clamp((this.f.tray - this.ropeTop()) * 0.2, 9, 34) + this.ropes[r]!.y }
  /** Il capo libero sotto l'impugnatura: sugli schermi bassi si accorcia, per non finire sulla scritta. */
  private tailLen(): number { const z = this.f.tray - this.ropeTop(); return clamp(z - clamp(z * 0.2, 9, 34) - this.gripLen() - 8, 6, 16) }

  /** Altezza del cavo della fila r nel punto x: pende un po' e vibra come una corda vera. */
  private hangY(r: number, x: number): number {
    const u = clamp((x - (this.x0 - this.S * 0.56)) / ((this.tower.width + 1.12) * this.S), 0, 1)
    const s = this.strings[r]
    let y = this.y0 + r * ROW * this.S + 0.07 * this.S * 4 * u * (1 - u)
    if (s) for (let k = 0; k < 3; k++) y += s.q[k]! * Math.sin((k + 1) * Math.PI * u)
    return y
  }

  private pluck(r: number, x: number, power: number): void {
    const s = this.strings[r]
    if (!s) return
    const u = clamp((x - (this.x0 - this.S * 0.56)) / ((this.tower.width + 1.12) * this.S), 0, 1)
    for (let k = 0; k < 3; k++) s.v[k]! += power * Math.sin((k + 1) * Math.PI * u) * [1, 0.7, 0.45][k]!
  }

  // ───────────── cosa c'è in scena ─────────────

  /** Allinea la scena alla partita: chi c'è resta (e si sposta), chi non c'è più se ne va. */
  sync(run: Run, leave: 'melt' | 'fall' | 'break' = 'melt'): void {
    this.setTower(TOWERS[run.tower])
    this.omen = run.omen
    this.crows = run.crows
    const keep = new Set<number>()
    run.slots.forEach((b, i) => { if (b) { keep.add(b.id); this.put(b, i, -1) } })
    run.offer.forEach((b, i) => { if (b) { keep.add(b.id); this.put(b, -1, i) } })
    for (const a of this.actors.values()) if (!keep.has(a.id) && !a.gone) this.leave(a, a.tray >= 0 ? 'fall' : leave)
    for (const a of this.actors.values()) a.mute = a.hook >= 0 && !this.awake(run, a) ? 1 : 0
    this.ropes.forEach((r, i) => { r.cost = ropeCost(run, i) })
  }

  /** Campane libere per la schermata iniziale. */
  pose(list: { bell: Bell; x: number; y: number; size: number }[]): void {
    const keep = new Set(list.map((p) => p.bell.id))
    for (const a of [...this.actors.values()]) if (!keep.has(a.id)) this.actors.delete(a.id)
    this.crows = []
    this.omen = null
    list.forEach((p) => {
      const isNew = !this.actors.has(p.bell.id)
      const a = this.put(p.bell, -1, -1, { x: p.x, y: p.y, size: p.size })
      if (isNew) { this.settle(a, true); a.size = 0 }
    })
  }

  private awake(run: Run, a: Actor): boolean {
    if (run.crows.includes(a.hook)) return false
    if (run.omen === 'frost' && a.note === run.frozen && a.kind !== 'fork') return false
    return !(run.omen === 'icytop' && this.tower.hooks[a.hook]!.row < 2)
  }

  private put(b: Bell, hook: number, tray: number, pose: Actor['pose'] = null): Actor {
    let a = this.actors.get(b.id)
    if (!a || a.gone) {
      a = { id: b.id, kind: b.kind, note: b.note, hook, tray, pose, x: 0, y: 0, vx: 0, vy: 0, size: 0, vs: 0, a: 0, va: 0, la: 0, vla: 0, flash: 0, mute: 0, wait: tray >= 0 ? tray * 0.07 : 0, gone: '', age: 0 }
      this.actors.set(b.id, a)
      const p = this.home(a)
      a.x = p.x; a.y = p.y
      a.va = 3
    }
    if (hook >= 0 && (a.hook !== hook)) a.va += (Math.random() - 0.5) * 5
    a.hook = hook; a.tray = tray; a.note = b.note; a.kind = b.kind; a.pose = pose
    return a
  }

  private leave(a: Actor, how: Actor['gone']): void {
    a.gone = how; a.age = 0
    if (how === 'fall') { a.vy = -120; a.va = (Math.random() - 0.5) * 8 }
    else this.burst(a.x, a.y + DROP * this.S, how === 'break' ? CREAM : BRASS, 22, 1)
  }

  /** Dove deve stare una campana adesso. */
  private home(a: Actor): { x: number; y: number; size: number } {
    if (a.pose) return a.pose
    if (this.drag?.id === a.id) return { x: this.drag.x, y: this.drag.y - DROP * this.S, size: this.S * 0.44 * noteSize(a) }
    if (a.tray >= 0) {
      const c = this.f.cards[a.tray]
      if (!c) return { x: this.f.w / 2, y: this.f.h + 40, size: 20 }
      const size = Math.min(c.w * 0.37, (c.h - 30) / 2.3)
      return { x: c.x + c.w / 2, y: c.y + 7 + (this.picked === a.tray ? -3 : 0), size: size * (0.55 + 0.45 * noteSize(a)) * (this.picked === a.tray ? 1.06 : 1) }
    }
    return { x: this.hookX(a.hook), y: this.hookY(a.hook), size: this.S * 0.41 * noteSize(a) }
  }

  private settle(a: Actor, now = false): void {
    if (!now) return
    const p = this.home(a)
    a.x = p.x; a.y = p.y; a.vx = a.vy = 0
    if (a.size > 0) a.size = p.size
  }

  actorAt(hook: number): Actor | undefined {
    for (const a of this.actors.values()) if (a.hook === hook && !a.gone) return a
    return undefined
  }

  /** Colpetto a una campana, senza suono: tocco, arrivo sul gancio, schermata iniziale. */
  nudge(id: number, power = 1): void {
    const a = this.actors.get(id)
    if (a) { a.va += (a.a > 0 ? -1 : 1) * 6 * power; a.flash = Math.max(a.flash, 0.5 * power) }
  }
  /** Distanza del dito da una campana libera. */
  poseDistance(id: number, x: number, y: number): number {
    const a = this.actors.get(id)
    return a ? Math.max(0, Math.hypot(a.x - x, a.y + a.size * 1.2 - y) - a.size * 0.6) : Infinity
  }
  ringPose(id: number): void {
    const a = this.actors.get(id)
    if (!a) return
    this.nudge(id, 1.2)
    const c = flatOf(a.kind === 'fork' ? 6 : a.note), y = a.y + a.size * 1.2
    this.waves.push({ x: a.x, y, r: a.size * 0.8, max: a.size * 4.5, v: a.size * 6, c })
    this.burst(a.x, y, c, 8, 0.7)
  }

  // ───────────── tocchi ─────────────

  /** Che cosa c'è sotto il dito. */
  spotAt(x: number, y: number): Spot | null {
    const c = this.f.cards.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y - 6 && y <= r.y + r.h + 6)
    if (c >= 0) return { type: 'offer', i: c }
    const h = this.hookNear(x, y, 0.6)
    const top = this.ropeTop() - this.S * 0.12
    if (y > top && y < this.f.tray) {
      let best = -1, bestD = Math.max(34, this.S * 0.7)
      this.tower.ropes.forEach((_, r) => { const d = Math.abs(x - this.ropeX(r)); if (d < bestD) { best = r; bestD = d } })
      if (best >= 0) return { type: 'rope', i: best }
    }
    return h >= 0 ? { type: 'hook', i: h } : null
  }

  /** Gancio la cui campana ha il centro più vicino al punto. */
  /** Il gancio indicato col dito: vale il cerchio e vale l'anello dorato che gli sta sopra. */
  hookAt(x: number, y: number): number {
    let best = -1, bestD = 1
    for (let i = 0; i < this.tower.hooks.length; i++) {
      const [cx, cy] = this.center(i), d = Math.min(Math.hypot(cx - x, cy - y) / DROP, Math.hypot(cx - x, cy - DROP * this.S - y) / 0.28) / this.S
      if (d < bestD) { best = i; bestD = d }
    }
    return best
  }
  hookNear(x: number, y: number, within = 0.75): number {
    let best = -1, bestD = within * this.S
    for (let i = 0; i < this.tower.hooks.length; i++) {
      const [cx, cy] = this.center(i), d = Math.hypot(cx - x, cy - y)
      if (d < bestD) { best = i; bestD = d }
    }
    return best
  }

  // ───────────── regia di un rintocco ─────────────

  /** Il suono parte verso una campana: arriverà fra `dur` secondi. */
  travel(from: number, to: number, noteFrom: number, noteTo: number, climb: boolean, dur: number): void {
    const [ax, ay] = this.center(from), [bx, by] = this.center(to)
    this.links.push({ ax, ay, bx, by, c0: from < 0 ? CREAM : flatOf(noteFrom), c1: flatOf(noteTo), t: 0, dur: Math.max(0.03, dur), climb, fade: 1 })
  }

  launch(rope: number, stepTime: number, reach: number): void {
    const x = this.ropeX(rope), y = this.ropeTop()
    this.waves.push({ x, y, r: 4, max: reach * this.S, v: this.S / stepTime, c: CREAM })
    this.burst(x, y, CREAM, 10, 0.8)
  }

  strike(r: Ring, reach: number, stepTime: number): void {
    const a = this.actorAt(r.hook), [x, y] = this.center(r.hook), c = flatOf(r.note)
    if (a) {
      const from = r.from < 0 ? this.ropeX(-r.from - 1) : this.hookX(r.from)
      const dir = Math.abs(x - from) < 2 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(from - x)
      a.va += dir * (r.again ? 5 : 8.5)
      a.flash = 1
    }
    const row = this.tower.hooks[r.hook]!.row
    this.pluck(row, x, this.S * 1.25)
    if (reach > 0) this.waves.push({ x, y, r: this.S * 0.3, max: Math.max(1, reach) * this.S * 1.02, v: this.S / stepTime, c })
    else this.waves.push({ x, y, r: this.S * 0.3, max: this.S * 1.6, v: this.S * 5, c: GOLD })
    // Nelle catene veloci i numeri restano meno, altrimenti coprono le campane.
    const heat = Math.min(1, r.mult / 40), stay = clamp(stepTime / 0.25, 0.5, 1)
    this.burst(x, y, c, this.calm ? 4 : Math.round(7 + heat * 12), 0.75 + heat * 0.6)
    const side = this.hookX(r.hook) > this.f.w - this.S ? -1 : 1
    this.floats.push({ text: `+${r.gain}`, x: x - side * this.S * 0.12, y: y - this.S * 0.2, t: 0, life: 0.85 * stay, size: clamp(this.S * 0.27, 15, 24), c: CREAM, vx: -side * 6 })
    if (r.climb || r.plus > 0 || r.times > 1) this.floats.push({ text: `×${r.mult}`, x: x + side * this.S * 0.34, y: y + this.S * 0.1, t: 0, life: 0.8 * stay, size: clamp(this.S * (0.32 + heat * 0.16), 18, 34), c: GOLD, vx: side * 10 })
    for (const b of this.birds) if (!b.fly && Math.hypot(b.x - x, b.y - y) < this.S * 1.7) this.scare(b)
  }

  /** La scia della melodia sfuma. */
  fadeTrail(): void { for (const l of this.links) l.fade = Math.min(l.fade, 0.999) }
  quake(power: number): void { if (!this.calm) this.shake = Math.max(this.shake, power) }

  private scare(b: Bird): void {
    b.fly = 1; b.wait = 0
    b.vx = (b.hx < this.f.w / 2 ? -1 : 1) * (60 + Math.random() * 60) * (Math.random() < 0.25 ? -1 : 1)
    b.vy = -150 - Math.random() * 90
    b.dir = Math.sign(b.vx)
  }

  burst(x: number, y: number, c: Rgb, n: number, power: number): void {
    if (this.sparks.length > 420) return
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (40 + Math.random() * 150) * power * (this.S / 74)
      this.sparks.push({ x: x + Math.cos(a) * 10, y: y + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * power, t: 0, life: 0.35 + Math.random() * 0.6, size: 1.6 + Math.random() * 2.6, c: Math.random() < 0.35 ? CREAM : c, star: Math.random() < 0.3, g: 260 })
    }
  }

  /** Fuochi sopra i tetti quando il traguardo è raggiunto. */
  fireworks(n = 3): void {
    for (let k = 0; k < n; k++) {
      const x = this.f.w * (0.14 + Math.random() * 0.72), y = this.f.hud + (this.f.tray - this.f.hud) * (0.12 + Math.random() * 0.5), c = NOTE_FLAT[Math.floor(Math.random() * 5)]!
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2, v = 130 + Math.random() * 40
        this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: -k * 0.16, life: 0.9 + Math.random() * 0.5, size: 2.6, c: i % 3 ? c : CREAM, star: i % 4 === 0, g: 90 })
      }
    }
  }

  coinBurst(x: number, y: number): void { this.burst(x, y, BRASS, 8, 0.6) }

  // ───────────── un fotogramma ─────────────

  frame(dt: number): void {
    const d = Math.min(dt, 0.05)
    this.time += d
    this.mood += (this.moodTo - this.mood) * (1 - Math.exp(-d * 1.1))
    this.lit += (this.litTo - this.lit) * (1 - Math.exp(-d * 5))
    this.look = moodAt(this.mood)
    const steps = Math.max(1, Math.ceil(d / 0.0085)), h = d / steps
    for (let i = 0; i < steps; i++) this.physics(h)
    this.effects(d)
    this.draw()
    this.shake *= Math.exp(-d * 9)
    const s = this.shake > 0.3 ? this.shake : 0
    this.canvas.style.transform = s ? `translate(${(Math.sin(this.time * 71) * s).toFixed(1)}px, ${(Math.cos(this.time * 83) * s).toFixed(1)}px)` : ''
  }

  private physics(d: number): void {
    for (const s of this.strings) for (let k = 0; k < 3; k++) {
      const w = [21, 41, 60][k]!
      s.v[k]! += (-w * w * s.q[k]! - (3.2 + k * 1.6) * s.v[k]!) * d
      s.q[k]! += s.v[k]! * d
    }
    for (const a of this.actors.values()) {
      if (a.wait > 0) { a.wait -= d; continue }
      const held = this.drag?.id === a.id, before = a.vx
      if (a.gone) {
        a.age += d
        if (a.gone === 'fall') { a.vy += 1500 * d; a.y += a.vy * d; a.x += a.vx * d; a.a += a.va * d }
        continue
      }
      const p = this.home(a), k = held ? 900 : 260, c = held ? 46 : 26
      a.vx += ((p.x - a.x) * k - a.vx * c) * d
      a.vy += ((p.y - a.y) * k - a.vy * c) * d
      a.x += a.vx * d; a.y += a.vy * d
      a.vs += ((p.size - a.size) * 330 - a.vs * 21) * d
      a.size += a.vs * d
      // Pendolo: la campana resta indietro quando la si trascina, il batacchio resta indietro rispetto alla campana.
      const wind = this.calm ? 0 : Math.sin(this.time * 0.9 + a.x * 0.013 + a.y * 0.007) * 0.5
      const g = 74 / Math.max(0.6, a.size / 30)
      const aa = -g * Math.sin(a.a) - (held ? 5 : 2.1) * a.va - (a.vx - before) / d * 0.016 + wind
      a.va = clamp(a.va + aa * d, -22, 22); a.a = clamp(a.a + a.va * d, -1.15, 1.15)
      a.vla += (-150 * a.la - 3.4 * a.vla - aa * 0.95) * d
      a.la = clamp(a.la + a.vla * d, -0.62, 0.62)
      a.flash = Math.max(0, a.flash - d * 2.6)
    }
    for (const [i, r] of this.ropes.entries()) {
      if (!r.held) { r.v += (-420 * r.y - 15 * r.v) * d; r.y += r.v * d }
      r.vs += (-60 * r.sway - 2 * r.vs + (this.calm ? 0 : Math.sin(this.time * 0.8 + i * 2) * 1.2)) * d
      r.sway += r.vs * d
    }
  }

  private effects(d: number): void {
    for (const [id, a] of this.actors) if (a.gone && a.age > (a.gone === 'fall' ? 0.9 : 0.28)) this.actors.delete(id)
    for (const w of this.waves) w.r += w.v * d
    this.waves = this.waves.filter((w) => w.r < w.max)
    for (const s of this.sparks) {
      s.t += d
      if (s.t < 0) continue
      const k = Math.exp(-d * 2.6)
      s.vx *= k; s.vy = s.vy * k + s.g * d
      s.x += s.vx * d; s.y += s.vy * d
    }
    this.sparks = this.sparks.filter((s) => s.t < s.life)
    for (const f of this.floats) { f.t += d; f.y -= (62 - 40 * (f.t / f.life)) * d; f.x += f.vx * d }
    this.floats = this.floats.filter((f) => f.t < f.life)
    for (const l of this.links) { l.t += d; if (l.fade < 1) l.fade -= d * 1.7 }
    this.links = this.links.filter((l) => l.fade > 0)
    this.planShow += ((this.plan ? 1 : 0) - this.planShow) * (1 - Math.exp(-d * 14))
    for (const b of this.birds) {
      b.phase += d
      if (!b.fly) continue
      b.wait += d
      if (b.wait < 2.4) { b.vy += 34 * d; b.x += b.vx * d; b.y += b.vy * d; continue }
      if (b.wait < 7 || this.links.length) { if (b.wait - d < 2.4 + 1e-6) { b.x = b.hx + (b.hx < this.f.w / 2 ? -140 : 140); b.y = -40 } continue }
      // Torna al suo posto planando.
      const k = 1 - Math.exp(-d * 1.8)
      b.dir = Math.sign(b.hx - b.x) || b.dir
      b.x += (b.hx - b.x) * k; b.y += (b.hy - b.y) * k
      if (Math.hypot(b.hx - b.x, b.hy - b.y) < 1) { b.fly = 0; b.wait = 0 }
    }
  }

  private draw(): void {
    const { gl, f, look } = this
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.depthMask(true)
    gl.clearDepth(1)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    const m = this.mood
    // La luna passa sotto la barra in alto: dietro ai numeri li renderebbe illeggibili.
    this.back.draw(look, this.time, this.lit, [f.w * (0.94 - m * 0.88), f.hud + f.w * 0.09 + f.h * 0.12 * (1 - Math.sin(m * Math.PI))])
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (this.showTower) this.drawCables(this.under)
    if (this.wire) this.under.line([-10, this.wire - 9, f.w * 0.25, this.wire - 1, f.w * 0.5, this.wire + 1, f.w * 0.75, this.wire - 1, f.w + 10, this.wire - 9], 1.8, solid(this.look.post[0]!))
    this.drawSound(this.under)
    this.under.flush(f.w, f.h, INK)
    if (this.showTower) {
      this.back.drawPosts()
      this.drawTray(this.under)
      this.under.flush(f.w, f.h, INK)
    }
    this.bells.draw(this.bellList(), f.w, f.h, look.light)
    if (this.showTower) this.drawRopes(this.over)
    this.drawFront(this.over)
    this.over.flush(f.w, f.h, INK)
  }

  private bellList(): BellDraw[] {
    const list: BellDraw[] = [], inPlan = this.plan ? new Set(this.plan.rings.map((r) => r.hook)) : null
    for (const a of this.actors.values()) {
      if (a.wait > 0) continue
      let size = a.size, flash = a.flash * a.flash, tip = 0
      if (a.gone === 'melt' || a.gone === 'break') { const t = a.age / 0.28; size *= 1 - ease(t); flash = Math.min(1.6, t * 3) }
      if (a.gone === 'fall') size *= 1 - a.age * 0.3
      if (size < 1) continue
      const held = this.drag?.id === a.id
      const out = inPlan && a.hook >= 0 && !held && !inPlan.has(a.hook) ? 0.42 * this.planShow : 0
      const row = a.hook >= 0 ? this.tower.hooks[a.hook]!.row : 8
      list.push({
        kind: a.kind, x: a.x, y: a.y, size, depth: held ? 0.95 : a.tray >= 0 ? 0.75 : 0.1 + row * 0.06, swing: -a.a, tip, loose: clamp(-a.la, -0.62, 0.62),
        flash, mute: Math.max(a.mute, out), digit: a.kind === 'fork' ? 6 : a.note, ink: a.pose ? 1 : 1 / (a.tray >= 0 && !held ? 0.55 + 0.45 * noteSize(a) : noteSize(a)), color: a.kind === 'fork' ? NEUTRAL : NOTE_RGB[a.note - 1]!,
      })
    }
    return list
  }

  private drawCables(b: Batch): void {
    const { look, S, x0, tower } = this
    const L = x0 - S * 0.6, R = x0 + tower.width * S + S * 0.6
    const dark = look.post[0]!, rust = this.omen === 'stiff'
    const wire = rust ? srgb('#7a4326') : dark.map((v) => v * 0.75) as Rgb
    for (let r = 0; r < tower.rows; r++) {
      const p: number[] = []
      for (let k = 0; k <= 30; k++) { const x = L + ((R - L) * k) / 30; p.push(x, this.hangY(r, x)) }
      b.line(p, clamp(S * 0.024, 1.3, 2.2), solid(wire, 0.95))
      if (this.omen === 'icytop' && r < 2) this.icicles(b, L, R, r)
    }
    const hot = this.drag?.hook ?? -1
    for (let i = 0; i < tower.hooks.length; i++) {
      const x = this.hookX(i), y = this.hookY(i), rr = clamp(S * 0.062, 3.4, 6)
      b.ring(x, y, rr + 0.8, 3, solid(BRASS.map((v) => v * 0.55) as Rgb, 0.9))
      b.ring(x, y, rr, 1.9, solid(BRASS))
      if (this.drag || this.picked >= 0) {
        const [cx, cy] = this.center(i), on = i === hot, taken = !!this.actorAt(i)
        if (!taken || on) b.ring(cx, cy, S * (on ? 0.42 : 0.3) * (1 + 0.03 * Math.sin(this.time * 5 + i)), on ? (taken ? 3.4 : 2.4) : 1.3, solid(on ? (taken && this.drag?.melts ? EMBER : GOLD) : CREAM, on ? 0.95 : this.picked >= 0 ? 0.7 : 0.4))
        if (!taken) b.dot(cx, cy, S * (on ? 0.42 : 0.3), solid(CREAM, on ? 0.18 : 0.07))
      }
    }
    if (this.drag && hot >= 0 && this.drag.reach > 0) {
      const [cx, cy] = this.center(hot), rr = this.drag.reach * S
      b.dot(cx, cy, rr, solid(CREAM, 0.07))
      b.ring(cx, cy, rr, 1.4, solid(CREAM, 0.45))
    }
    for (const bird of this.birds) this.drawBird(b, bird.x, bird.y, bird.size * 15, bird.fly ? bird.phase * 22 : 0, bird.dir, look.post[0]!, look.post[1]!, bird.phase)
  }

  private icicles(b: Batch, L: number, R: number, r: number): void {
    for (let k = 0, x = L + 12; x < R - 8; k++, x += 9 + ((k * 7) % 5) * 2) {
      const len = this.S * (0.1 + ((k * 13) % 7) * 0.026), y = this.hangY(r, x)
      b.poly([x - 3, y, x + 3, y, x, y + len], (py) => solid(ICE, 0.95 - ((py - y) / len) * 0.45))
    }
  }

  private drawTray(b: Batch): void {
    for (const [i, c] of this.f.cards.entries()) {
      const on = this.picked === i, some = [...this.actors.values()].some((a) => a.tray === i && !a.gone)
      const k = some ? 1 : 0.45
      b.panel(c.x, c.y, c.w, c.h, 16, solid(srgb('#5b2f74'), 0.82 * k), solid(srgb('#2a1240'), 0.9 * k), { width: on ? 1.5 : 0.7, color: solid(on ? GOLD : CREAM, on ? 1 : 0.22 * k) })
      if (some) b.glow(c.x + c.w / 2, c.y + c.h * 0.42, c.w * 0.5, solid(srgb('#b06ac0'), 0.35))
    }
  }

  private drawSound(b: Batch): void {
    const { S } = this
    const p = this.plan
    if (p && this.planShow > 0.02) {
      const k = this.planShow, back = this.look.night > 0.5 ? 0.2 : 0.3
      p.rings.forEach((r, i) => {
        if (r.again) return
        const [ax, ay] = this.center(r.from), [bx, by] = this.center(r.hook)
        if (ax === bx && ay === by) return
        const c = r.climb ? CREAM : (this.look.sky[1]!.map((v) => v * 0.3 + 0.7) as Rgb)
        b.line([ax, ay, bx, by], S * 0.1, solid(INK, back * k), 1)
        b.line([ax, ay, bx, by], r.climb ? 2.1 : 1.1, solid(c, (r.climb ? 0.95 : 0.5) * k))
        // Puntini che scorrono nel verso del suono.
        const len = Math.hypot(bx - ax, by - ay), t = (this.time * 0.9 + 1 - ((i * 0.13) % 1)) % 1
        if (len > S * 0.5) b.dot(ax + (bx - ax) * t, ay + (by - ay) * t, r.climb ? 3.4 : 2.2, solid(r.climb ? GOLD : c, k * Math.sin(t * Math.PI)))
      })
      for (const r of p.rings) { const [x, y] = this.center(r.hook); b.glow(x, y, S * 0.62, light(r.climb ? GOLD : CREAM, (r.climb ? 0.3 : 0.16) * k)) }
    }
    for (const l of this.links) {
      const t = clamp(l.t / l.dur, 0, 1), k = l.fade * l.fade
      const ex = l.ax + (l.bx - l.ax) * t, ey = l.ay + (l.by - l.ay) * t
      const mix = (u: number): Rgb => [0, 1, 2].map((i) => l.c0[i]! + (l.c1[i]! - l.c0[i]!) * u) as Rgb
      b.line([l.ax, l.ay, ex, ey], l.climb ? S * 0.17 : S * 0.1, (u) => light(mix(u), (l.climb ? 0.75 : 0.4) * k), 1)
      b.line([l.ax, l.ay, ex, ey], l.climb ? 2.4 : 1.4, (u) => solid(mix(u).map((v) => v * 0.45 + 0.55) as Rgb, (l.climb ? 1 : 0.7) * k))
      if (t < 1) { b.glow(ex, ey, S * 0.3, light(CREAM, 0.9)); b.dot(ex, ey, 3.6, solid(CREAM)) }
    }
    for (const w of this.waves) {
      const u = w.r / w.max, a = (1 - u) ** 0.8
      b.ring(w.x, w.y, w.r, 2.4 + 2 * (1 - u), solid(w.c.map((v) => v * 0.5 + 0.5) as Rgb, 0.85 * a))
      b.ring(w.x, w.y, w.r, w.r * 0.45, light(w.c, 0.2 * a))
    }
  }

  private drawRopes(b: Batch): void {
    const y0 = this.ropeTop(), len = this.gripLen(), tail = this.tailLen(), W = clamp(this.S * 0.115, 7, 10.5)
    this.ropes.forEach((r, i) => {
      const x = this.ropeX(i), dead = r.cost === Infinity && this.omen === 'brokenrope' && i === 1
      const used = r.cost > 0 && r.cost < Infinity, sleepy = r.cost === Infinity && !dead
      b.dot(x, y0, W * 0.95, solid(INK, 0.85))
      b.ring(x, y0, W * 0.8, 2.6, solid(BRASS))
      b.dot(x, y0, 2.4, solid(BRASS.map((v) => Math.min(1, v * 1.25)) as Rgb))
      const rope = solid(srgb('#f3d9a8'), used ? 0.75 : 1)
      if (dead) {
        const e = y0 + len * 0.6
        b.line([x, y0, x + r.sway * 6, e], 2.4, rope, 5)
        for (const k of [-1, 0, 1]) b.line([x + r.sway * 6, e, x + r.sway * 7 + k * 5, e + 9 - Math.abs(k) * 3], 1, rope)
        return
      }
      // Una corda già usata pende più corta e spenta.
      const lift = used ? -8 : 0, gy = this.gripTop(i) + lift, sw = r.sway * 7
      const pts: number[] = [], grip: number[] = [], n = 22
      for (let k = 0; k <= 4; k++) { const t = k / 4; pts.push(x + sw * t * t * 0.4, y0 + (gy - y0) * t) }
      for (let k = 0; k <= n; k++) { const t = k / n; grip.push(x + sw * (0.4 + 0.6 * t), gy + len * t) }
      b.line(pts, 2.5, rope, 5)
      b.line([grip[n * 2]!, gy + len - 2, x + sw * 1.15, gy + len + tail - 1], 2.3, rope, 5, { from: 40 })
      b.dot(x + sw * 1.15, gy + len + tail, 3.4, rope)
      const chosen = this.rope === i && !sleepy
      if (chosen) b.line(grip, W * 2.6, light(GOLD, 0.35 + 0.12 * Math.sin(this.time * 4)), 1)
      const c = GRIPS[i]!, dim = used ? 0.5 : sleepy ? 0.8 : 1
      b.line(grip, (t) => { const e = Math.min(t, 1 - t) / 0.16; return W * (e < 1 ? Math.sqrt(1 - (1 - e) ** 2) * 0.86 + 0.14 : 1) }, solid(c.map((v) => v * dim) as Rgb), 6)
      if (chosen && !used && !r.held) {
        // Le frecce scendono ai lati: sotto la corda c'è la riga col piano della melodia.
        const t = (this.time * 0.8) % 1, ay = gy + len * (0.2 + 0.5 * t), c = solid(GOLD, Math.sin(t * Math.PI))
        for (const k of [-1, 1]) { const ax = x + k * W * 2.5; b.line([ax - 5, ay, ax, ay + 5, ax + 5, ay], 1.7, c) }
      }
    })
  }

  private drawFront(b: Batch): void {
    const { S, f, time } = this
    for (const h of this.crows) {
      const a = this.actorAt(h)
      if (a) this.drawBird(b, a.x, a.y + 2, S * 0.3, 0, h % 2 ? 1 : -1, srgb('#1a1030'), srgb('#4a3a72'), time + h, true)
    }
    if (this.omen === 'frost' || this.omen === 'icytop') for (const a of this.actors.values()) {
      if (a.mute < 1 || a.hook < 0) continue
      const [x, y] = this.center(a.hook)
      for (let k = 0; k < 3; k++) { const t = (time * 0.4 + k / 3 + a.id * 0.31) % 1; b.star(x + Math.sin(a.id * 5 + k * 2.4) * S * 0.36, y + (k - 1) * S * 0.2 - t * 6, S * 0.09 * Math.sin(t * Math.PI), solid(ICE, 0.95)) }
    }
    if (this.omen === 'fog') for (let k = 0; k < 9; k++) {
      const span = f.w + 360, x = ((k * 173 + time * (7 + (k % 3) * 4)) % span) - 180, y = f.hud + (f.tray - f.hud) * (0.08 + 0.1 * k)
      b.sprite(2, x, y, 210, 74, solid(srgb('#d9d3ea'), 0.36))
    }
    for (const s of this.sparks) {
      if (s.t < 0) continue
      const k = 1 - s.t / s.life
      if (s.star) b.star(s.x, s.y, s.size * 3.4 * k, solid(s.c, 1), s.t * 3)
      else { b.glow(s.x, s.y, s.size * 2.6, light(s.c, 0.5 * k)); b.dot(s.x, s.y, s.size * (0.4 + 0.6 * k), solid(s.c, Math.min(1, k * 2))) }
    }
    for (const t of this.floats) {
      const u = t.t / t.life, pop = u < 0.16 ? 0.55 + (u / 0.16) * 0.65 : u < 0.28 ? 1.2 - ((u - 0.16) / 0.12) * 0.2 : 1
      b.text(t.text, clamp(t.x, 24, f.w - 24), t.y, t.size * pop, solid(t.c, u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1))
    }
  }

  /** Uccellino di carta: corpo, testa, becco, coda e ali che battono. x, y = zampe. */
  private drawBird(b: Batch, x: number, y: number, s: number, flap: number, dir: number, dark: Rgb, lit: Rgb, phase: number, crow = false): void {
    const c = solid(dark), bob = flap ? 0 : Math.max(0, Math.sin(phase * 0.9)) ** 12 * s * 0.1
    const at = (dx: number, dy: number): [number, number] => [x + dx * s * dir, y - dy * s]
    const [bx, by] = at(0, 0.42), [hx, hy] = at(0.36, 0.78)
    if (!flap) for (const k of [-0.06, 0.1]) { const [fx, fy] = at(k, 0.2); b.line([fx, fy, fx, y], 0.7, c) }
    b.poly([...at(-0.2, 0.5), ...at(-0.86, 0.3), ...at(-0.8, 0.16), ...at(-0.1, 0.24)], c)
    b.sprite(7, bx, by, s * 0.44, s * 0.28, c, -0.42 * dir)
    b.dot(hx, hy - bob, s * (crow ? 0.2 : 0.18), c)
    b.poly([hx + 0.1 * s * dir, hy - bob - 0.08 * s, hx + (crow ? 0.46 : 0.32) * s * dir, hy - bob + 0.02 * s, hx + 0.1 * s * dir, hy - bob + 0.1 * s], solid(crow ? BRASS : lit))
    b.dot(hx + 0.05 * s * dir, hy - bob - 0.03 * s, s * 0.055, solid(CREAM))
    if (flap) {
      const w = Math.sin(flap)
      b.poly([...at(-0.2, 0.5), ...at(0.2, 0.56), ...at(-0.1, 0.55 + w * 0.95), ...at(-0.4, 0.5 + w * 0.8)], solid(lit))
    } else b.sprite(7, ...at(-0.08, 0.44), s * 0.3, s * 0.15, solid(lit, 0.8), -0.5 * dir)
  }

  /** Ritratto di una campana per le schede e la collezione. */
  portrait(kind: BellKind, note: number, px: number, locked = false): HTMLCanvasElement {
    const { gl } = this
    const D = Math.min(3, Math.max(2, this.f.dpr)), n = Math.round(px * D)
    const rb = (format: number) => {
      const r = gl.createRenderbuffer()
      gl.bindRenderbuffer(gl.RENDERBUFFER, r)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number), format, n, n)
      return r
    }
    const multi = gl.createFramebuffer(), flat = gl.createFramebuffer(), color = rb(gl.RGBA8), depth = rb(gl.DEPTH_COMPONENT16), single = gl.createRenderbuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, multi)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth)
    gl.viewport(0, 0, n, n)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    this.bells.draw([{ kind, x: px / 2, y: px * 0.05, size: px / 2.5, depth: 0.5, swing: 0, tip: 0, loose: 0, flash: 0, mute: 0, digit: kind === 'fork' ? 6 : note, color: kind === 'fork' ? NEUTRAL : NOTE_RGB[note - 1]! }], px, px, moodAt(0.05).light)
    gl.bindRenderbuffer(gl.RENDERBUFFER, single)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, n, n)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat)
    gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, single)
    gl.blitFramebuffer(0, 0, n, n, 0, 0, n, n, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, flat)
    const raw = new Uint8Array(n * n * 4)
    gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, raw)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    for (const f of [multi, flat]) gl.deleteFramebuffer(f)
    for (const r of [color, depth, single]) gl.deleteRenderbuffer(r)
    const cv = document.createElement('canvas')
    cv.width = cv.height = n
    const g = cv.getContext('2d')!, img = g.createImageData(n, n)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const s = ((n - 1 - y) * n + x) * 4, o = (y * n + x) * 4, a = raw[s + 3]!
      for (let k = 0; k < 3; k++) img.data[o + k] = locked ? [178, 140, 205][k]! : a ? Math.min(255, (raw[s + k]! * 255) / a) : 0
      img.data[o + 3] = a
    }
    g.putImageData(img, 0, 0)
    return cv
  }

  /** Portata di un'offerta, per disegnare il cerchio mentre la si trascina. */
  static reachOf(b: Bell, wind: boolean): number { return b.kind === 'gong' ? 0 : bellReach(b) + (wind ? 1 : 0) }
  static note(b: Bell): number { return noteOf(b) }
}
