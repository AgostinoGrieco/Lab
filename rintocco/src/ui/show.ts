// La regia di una corda tirata: a che istante suona ogni campana, cosa si vede e cosa si sente. Il risultato è già deciso: qui si racconta.
import type { Sound } from '../audio/audio.ts'
import { ROPE_REACH } from '../core/ring.ts'
import type { BellKind, CharmId, Pull, Ring } from '../core/types.ts'
import { touch } from '../native.ts'
import type { Stage } from '../view/stage.ts'

/** Durata del primo passo; poi la catena accelera fino a un terzo. */
const STEP = 0.25
const stepAt = (i: number) => STEP * Math.max(0.34, 0.965 ** i)

/** Istanti in secondi: le distanze diventano un ritmo a mezzi tempi, così si sente una melodia e non un elenco. */
export function timeline(p: Pull): number[] {
  const out: number[] = []
  let beat = 0, sec = 0
  p.rings.forEach((r, i) => {
    const b = i === 0 ? Math.min(1, r.t) : Math.max(beat, Math.round(r.t * 2) / 2 - Math.round(p.rings[0]!.t * 2) / 2 + Math.min(1, p.rings[0]!.t))
    sec += (b - beat) * stepAt(i)
    beat = b
    out.push(sec)
  })
  return out
}

export interface ShowEvents {
  ring(r: Ring): void
  charm(id: CharmId, sum: number, mult: number): void
  /** Somma e moltiplicatore si fondono nei punti. */
  slam(p: Pull): void
}

export class Show {
  private stage: Stage
  private sound: Sound
  private pull: Pull | null = null
  private kinds: BellKind[] = []
  private reach: number[] = []
  private at: number[] = []
  private go: number[] = []
  private heard = 0
  private seen = 0
  private sent = 0
  private order: number[] = []
  private clock = 0
  private speed = 1
  private tail = -1
  private ev!: ShowEvents
  private done: (() => void) | null = null
  private sum = 0
  private mult = 0

  constructor(stage: Stage, sound: Sound) {
    this.stage = stage
    this.sound = sound
  }

  get playing(): boolean { return this.pull !== null }

  start(p: Pull, kindAt: (hook: number) => BellKind, reachAt: (hook: number) => number, speed: number, ev: ShowEvents): Promise<void> {
    this.pull = p
    this.kinds = p.rings.map((r) => kindAt(r.hook))
    this.reach = p.rings.map((r) => reachAt(r.hook))
    this.at = timeline(p)
    // Il suono parte dalla campana da cui arriva: la luce viaggia per tutto quel tempo.
    this.go = p.rings.map((r, i) => {
      for (let j = i - 1; j >= 0; j--) if (p.rings[j]!.hook === r.from) return this.at[j]!
      return 0
    })
    this.order = p.rings.map((_, i) => i).sort((a, b) => this.go[a]! - this.go[b]!)
    this.heard = this.seen = this.sent = 0
    this.clock = 0
    this.speed = speed
    this.tail = -1
    this.sum = this.mult = 0
    this.ev = ev
    this.sound.duck(true)
    this.sound.play('release')
    touch('medium')
    this.stage.launch(p.rope, STEP / speed, ROPE_REACH)
    return new Promise((r) => { this.done = r })
  }

  /** Chi ha fretta tocca lo schermo. */
  hurry(): void {
    if (!this.pull || this.speed > 3) return
    this.speed = 4
    this.sound.cancel()
    this.heard = this.seen
  }

  tick(dt: number): void {
    const p = this.pull
    if (!p) return
    this.clock += dt * this.speed
    const n = p.rings.length
    while (this.heard < n && this.at[this.heard]! < this.clock + 0.1 * this.speed) {
      const i = this.heard++, r = p.rings[i]!
      this.sound.bell(this.kinds[i]!, r.note, { at: Math.max(0, (this.at[i]! - this.clock) / this.speed), power: r.climb ? 1 : 0.78, lift: r.mult, again: r.again })
    }
    while (this.sent < n && this.go[this.order[this.sent]!]! <= this.clock) {
      const i = this.order[this.sent++]!, r = p.rings[i]!
      if (r.again) continue
      const j = p.rings.findLastIndex((q, k) => k < i && q.hook === r.from)
      this.stage.travel(r.from, r.hook, j >= 0 ? p.rings[j]!.note : 0, r.note, r.climb, (this.at[i]! - this.clock) / this.speed)
    }
    while (this.seen < n && this.at[this.seen]! <= this.clock) {
      const i = this.seen++, r = p.rings[i]!
      this.stage.strike(r, this.reach[i]!, stepAt(i) / this.speed)
      touch(r.climb ? 'light' : 'tick')
      this.sum = r.sum; this.mult = r.mult
      this.ev.ring(r)
    }
    if (this.seen < n) return
    // Finita la catena: talismani finali, poi il colpo che fonde somma e moltiplicatore.
    const end = (n ? this.at[n - 1]! : STEP * 2) + 0.4
    const k = Math.floor((this.clock - end) / 0.42)
    while (this.tail < Math.min(k, p.endCharms.length)) {
      this.tail++
      const c = p.endCharms[this.tail]
      if (!c) continue
      if (c.id === 'valley') this.sum = p.sum
      this.mult *= c.times
      this.sound.play('count', { step: 6 + this.tail * 2, power: 1 })
      touch('medium')
      this.ev.charm(c.id, this.sum, this.mult)
    }
    if (this.clock < end + p.endCharms.length * 0.42) return
    this.pull = null
    this.ev.slam(p)
    this.sound.duck(false)
    this.stage.fadeTrail()
    this.done?.()
  }

  stop(): void {
    if (!this.pull) return
    this.pull = null
    this.sound.cancel()
    this.sound.duck(false)
    this.stage.fadeTrail()
    this.done?.()
  }
}
