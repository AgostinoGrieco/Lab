// Il motore dei suoni: prepara i timbri a piccole dosi, li suona all'istante giusto, tiene a bada le code e accompagna la notte.
// Sotto c'è solo Web Audio: niente elementi <audio>, così il tasto silenzioso del telefono viene rispettato.
import type { BellKind } from '../core/types.ts'
import {
  climb, CUES, HALO_HZ, hz, noteHz, PAD_SECONDS, renderBell, renderCall, renderCue, renderHalo, renderPad, renderRoom, renderWind, softClip,
  type Buf, type Call, type Cue,
} from './synth.ts'

export type { Cue }

/** Una campana a piena forza, rispetto al suo timbro. */
const BELL = 1
/** Code di campana che possono suonare insieme. */
const CROWD = 22
/** Forza della musica con la melodia in primo piano. */
const DUCKED = 0.4
/** L'armonia che accompagna ogni numero: due gradini più su nella stessa scala. */
const HARMONY = [3, 5, 7, 10, 12, 15]
/** Il compressore dei browser alza da solo di 2.8 dB: questo lo riporta com'era. */
const MAKEUP = 0.724

interface Voice {
  src: AudioBufferSourceNode
  gain: AudioParam
  from: number
  to: number
  level: number
  /** 1..6 per le campane, 0 per i suoni dell'interfaccia. */
  note: number
}

interface Desk {
  /** Campane, prima della schiarita. */
  shelf: BiquadFilterNode
  pans: StereoPannerNode[]
  sfx: GainNode
  music: GainNode
  duck: GainNode
}

type Bank = (key: string, make: (rate: number) => Buf | Buf[], rate?: number) => AudioBuffer

/** Volume dell'orecchio: a metà corsa il suono sembra davvero a metà. */
const curve = (v: number) => Math.min(1, Math.max(0, v)) ** 2
const between = (a: number, b: number) => a + (b - a) * Math.random()

export class Sound {
  private ctx: AudioContext | null = null
  private desk: Desk | null = null
  private night: Night | null = null
  private rate = 48000
  private store = new Map<string, AudioBuffer>()
  private voices: Voice[] = []
  private todo: (() => void)[] = []
  private working = false
  private volume = { sfx: 1, music: 1 }
  private mood = 0
  private asleep = false
  private touched = false
  /** Ultimo risveglio chiesto: per un attimo il contesto non è ancora partito ma sta per farlo. */
  private woken = -1e9
  private clock = { audio: -1, wall: 0 }

  /** Da chiamare dentro un tocco: crea o risveglia l'audio. Si può chiamare quante volte si vuole. */
  unlock(): void {
    const Ctx = globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    if (!this.touched) {
      this.touched = true
      // Sugli schermi a tocco il permesso di suonare arriva quando il dito si alza, non quando si appoggia.
      for (const e of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, () => this.unlock(), { capture: true, passive: true })
      if (navigator.userActivation?.isActive === false) return
    }
    if (!this.ctx) {
      // iOS: si mescola con la musica di chi gioca e rispetta il tasto silenzioso.
      const session = (navigator as { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'ambient'
      let ctx: AudioContext
      try { ctx = new Ctx({ latencyHint: 'interactive' }) } catch { return }
      this.open(ctx)
      // Dopo una telefonata o Siri il contesto resta fermo: si riprova appena cambia stato o si torna nell'app.
      ctx.addEventListener('statechange', () => { if (ctx.state !== 'running') setTimeout(() => this.wake(), 300) })
      document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend().catch(() => {}); else this.wake() })
    }
    this.asleep = false
    this.wake()
  }

  /** 0..1; 0 spegne davvero. */
  setVolumes(v: { sfx: number; music: number }): void {
    this.volume = { ...v }
    const { ctx, desk } = this
    if (!ctx || !desk) return
    desk.sfx.gain.setTargetAtTime(curve(v.sfx), ctx.currentTime, 0.03)
    desk.music.gain.setTargetAtTime(curve(v.music), ctx.currentTime, 0.1)
    if (v.sfx <= 0) this.cancel()
    if (v.music > 0) this.night?.start()
    else this.night?.stop()
    if (v.sfx > 0 || v.music > 0) this.wake()
    else ctx.suspend().catch(() => {})
  }

  /** 0 = tramonto, 0.5 = mezzanotte, 1 = alba: cambia accordi e ambiente. */
  setMood(t: number): void {
    this.mood = t
    this.night?.setMood(t)
  }

  /** Prepara in anticipo i timbri che stanno per servire, senza bloccare il gioco. */
  prepare(kinds: BellKind[]): void {
    for (const k of new Set(kinds)) for (const n of k === 'fork' ? [6] : [1, 2, 3, 4, 5]) this.todo.push(() => this.tone(k, n))
    this.work()
  }

  /** note 1..5, 6 = diapason. at = secondi da adesso. power 0..1. lift = moltiplicatore raggiunto. */
  bell(kind: BellKind, note: number, o: { at?: number; power?: number; lift?: number; again?: boolean } = {}): void {
    const ctx = this.live()
    if (!ctx || !this.desk) return
    const t = ctx.currentTime + Math.max(0, o.at ?? 0)
    // Da 0 a 1: sale in fretta all'inizio e si assesta verso il moltiplicatore 25.
    const open = 1 - Math.exp(-Math.max(0, (o.lift ?? 1) - 1) / 8)
    const level = this.strike(kind, note, t, (o.power ?? 0.8) * (o.again ? 0.75 : 1))
    this.desk.shelf.gain.setTargetAtTime(5 * open, t, 0.06)
    const halo = (f: number, a: number) => { if (a > 0.01) this.start(this.bank('halo', renderHalo), t, level * a, note, f / HALO_HZ) }
    halo(noteHz(note) * 2, 0.34 * open)
    halo(hz(HARMONY[note - 1]!), 0.5 * (open - 0.4))
  }

  /** Suoni dell'interfaccia. step = 0,1,2… per i suoni che salgono (count, coin, tune). */
  play(cue: Cue, o: { at?: number; power?: number; step?: number } = {}): void {
    const ctx = this.live()
    if (!ctx || !this.desk) return
    const t = ctx.currentTime + Math.max(0, o.at ?? 0), power = o.power ?? 1
    const { body, notes, at: late = 0 } = CUES[cue]
    if (body) this.start(this.bank(cue, (sr) => renderCue(cue, sr)), t + late, power, 0, climb(cue, o.step ?? 0))
    for (const [at, kind, note, a, octave] of notes ?? []) this.strike(kind, note, t + at, a * power, octave)
  }

  /** Durante la melodia la musica di fondo si abbassa. */
  duck(on: boolean): void {
    if (this.ctx) this.desk?.duck.gain.setTargetAtTime(on ? DUCKED : 1, this.ctx.currentTime, on ? 0.15 : 0.8)
  }

  /** Ferma le campane già programmate e non ancora suonate. */
  cancel(): void {
    const { ctx, desk } = this
    if (!ctx || !desk) return
    const now = ctx.currentTime
    desk.shelf.gain.cancelScheduledValues(now)
    for (const v of this.voices) {
      if (v.from > now) { v.src.stop(); v.to = 0 } else v.gain.cancelScheduledValues(now)
    }
  }

  pause(): void {
    this.asleep = true
    this.ctx?.suspend().catch(() => {})
  }

  resume(): void {
    this.asleep = false
    this.wake()
  }

  // ---------------------------------------------------------------- dentro

  private wake(): void {
    const ctx = this.ctx
    if (!ctx || this.asleep || document.hidden || (this.volume.sfx <= 0 && this.volume.music <= 0)) return
    const wall = performance.now()
    if (ctx.state !== 'running') {
      this.woken = wall
      ctx.resume().catch(() => {})
    } else if (ctx.currentTime !== this.clock.audio) {
      this.clock = { audio: ctx.currentTime, wall }
    } else if (wall - this.clock.wall > 1000) {
      // iOS a volte dice di suonare con l'orologio fermo: si spegne e si riaccende.
      this.clock.wall = wall
      ctx.suspend().then(() => ctx.resume()).catch(() => {})
    }
  }

  /** Il contesto, se può suonare adesso. */
  private live(): AudioContext | null {
    const c = this.ctx
    return c && this.volume.sfx > 0 && !this.asleep && (c.state === 'running' || performance.now() - this.woken < 400) ? c : null
  }

  /** Costruisce il banco di regia: campane → schiarita → volume → limitatore, con un solo riverbero per tutti. */
  private open(ctx: AudioContext): void {
    this.ctx = ctx
    this.woken = performance.now()
    this.rate = ctx.sampleRate > 50000 ? ctx.sampleRate / 2 : ctx.sampleRate
    const gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }

    const clip = ctx.createWaveShaper()
    clip.curve = Float32Array.from({ length: 4097 }, (_, i) => softClip((i / 2048 - 1) * 4))
    clip.connect(ctx.destination)
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -9
    limit.knee.value = 9
    limit.ratio.value = 8
    limit.attack.value = 0.002
    limit.release.value = 0.2
    limit.connect(gain(MAKEUP / 4, clip))

    const room = ctx.createConvolver()
    room.normalize = false
    room.connect(limit)
    const sfx = gain(curve(this.volume.sfx), limit), music = gain(curve(this.volume.music), limit)
    sfx.connect(gain(0.2, room))
    music.connect(gain(0.35, room))
    const shelf = ctx.createBiquadFilter()
    shelf.type = 'highshelf'
    shelf.frequency.value = 2400
    shelf.connect(sfx)
    const pans = HARMONY.map((_, i) => {
      const p = ctx.createStereoPanner()
      p.pan.value = (i - 2.5) * 0.12
      p.connect(shelf)
      return p
    })
    const duck = gain(1, music)
    this.desk = { shelf, pans, sfx, music, duck }
    this.night = new Night(ctx, duck, this.bank)
    this.night.setMood(this.mood)

    // Tutto il resto si prepara nei momenti liberi; prima ciò che serve subito.
    const half = this.rate / 2
    let left: Buf
    this.todo.unshift(
      ...(Object.keys(CUES) as Cue[]).filter((c) => CUES[c].body).map((c) => () => this.bank(c, (sr) => renderCue(c, sr))),
      () => { room.buffer = this.bank('room', renderRoom) },
      () => this.bank('halo', renderHalo),
      () => { left = renderPad(half, 0) },
      () => this.bank('pad', (sr) => [left, renderPad(sr, 1)], half),
      () => this.bank('wind', renderWind, half),
      () => { if (this.volume.music > 0) this.night!.start() },
    )
    this.work()
  }

  /** Un suono alla volta, fra un fotogramma e l'altro. */
  private work(): void {
    if (this.working || !this.ctx || !this.todo.length) return
    this.working = true
    const slice = () => {
      this.working = false
      const had = this.store.size
      while (this.todo.length && this.store.size === had) this.todo.shift()!()
      this.work()
    }
    if (typeof requestIdleCallback === 'function') requestIdleCallback(slice, { timeout: 250 })
    else setTimeout(slice, 12)
  }

  private bank: Bank = (key, make, rate = this.rate) => {
    let b = this.store.get(key)
    if (!b) {
      const made = make(rate), sides = Array.isArray(made) ? made : [made]
      b = this.ctx!.createBuffer(sides.length, sides[0]!.length, rate)
      for (const [i, x] of sides.entries()) b.copyToChannel(x, i)
      this.store.set(key, b)
    }
    return b
  }

  private tone(kind: BellKind, note: number): AudioBuffer {
    return this.bank(kind + note, (sr) => renderBell(kind, note, sr))
  }

  /** Un rintocco: fa posto fra le code, poi colpisce. Restituisce la forza usata. */
  private strike(kind: BellKind, note: number, t: number, power: number, octave = 0): number {
    const tails = this.voices.filter((v) => v.note && v.to > t && v.from <= t)
    let recent = 0
    for (const v of tails) {
      if (t - v.from < 0.35) recent++
      // Ogni colpo smorza un poco le code, di più quelle sulla stessa nota: nelle catene veloci restano chiari i colpi, non la nebbia.
      if (t - v.from > 0.004) this.fade(v, t, v.level * (v.note === note ? 0.6 : 0.8), 0.04)
    }
    // Troppe insieme: tace la più debole.
    for (let n = tails.length; n >= CROWD; n--) {
      const left = (v: Voice) => (v.to > t ? (v.level * (v.to - t)) / (v.to - v.from) : Infinity)
      const weak = tails.reduce((a, b) => (left(b) < left(a) ? b : a))
      this.fade(weak, t, 0, 0.02)
      weak.to = t
    }
    // La forza varia appena, l'intonazione mai. Quando i colpi si infittiscono ognuno è più leggero.
    const level = (BELL * power * between(0.93, 1.07)) / (1 + 0.07 * recent)
    this.start(this.tone(kind, note), t, level, note, 2 ** octave)
    return level
  }

  private fade(v: Voice, t: number, level: number, tau: number): void {
    v.level = level
    v.gain.setTargetAtTime(level, t, tau)
  }

  /** `note` 1..6 passa dal banco delle campane, 0 va dritto agli effetti. */
  private start(buffer: AudioBuffer, t: number, level: number, note: number, rate = 1): void {
    const ctx = this.ctx!, desk = this.desk!
    const src = ctx.createBufferSource(), gain = ctx.createGain()
    src.buffer = buffer
    src.playbackRate.value = rate
    gain.gain.value = level
    src.connect(gain).connect(note ? desk.pans[note - 1]! : desk.sfx)
    src.start(t)
    const v: Voice = { src, gain: gain.gain, from: t, to: t + buffer.duration / rate, level, note }
    this.voices.push(v)
    src.onended = () => {
      gain.disconnect()
      this.voices = this.voices.filter((x) => x !== v)
    }
  }
}

/**
 * Accordi in semitoni dal Do centrale, dal basso in su. Stanno dentro la scala delle campane, con al massimo un Fa nei bassi
 * e mai un Si: nessuna catena può stonare con la musica.
 */
const CHORDS = {
  dusk: [[-12, -5, 2, 4, 9], [-15, -8, -5, 0, 4], [-19, -12, -3, 4, 7], [-17, -10, -3, 0, 2], [-10, -3, 0, 4, 7]],
  night: [[-15, -8, -5, 0, 2], [-20, -10, -5, -3, 2], [-19, -7, -3, 0, 4], [-22, -10, -3, 0, 4], [-24, -12, -5, -3, 2]],
  dawn: [[-12, -5, 4, 7, 14], [-17, -10, 2, 7, 9], [-19, -12, 0, 4, 9], [-10, -3, 0, 7, 12], [-15, -8, 0, 7, 12]],
}

/** La musica della notte: accordi lentissimi e qualche abitante, decisi via via, così non si ripete mai uguale. */
class Night {
  private ctx: AudioContext
  private out: AudioNode
  private bank: Bank
  private tone: BiquadFilterNode
  private breeze: AudioParam | null = null
  private open = 1900
  private playing = new Set<AudioBufferSourceNode>()
  private timer: ReturnType<typeof setInterval> | undefined
  private mood = 0
  private chordAt = 0
  private callAt = 0
  private gustAt = 0
  private last: number[] | undefined

  constructor(ctx: AudioContext, out: AudioNode, bank: Bank) {
    this.ctx = ctx
    this.out = out
    this.bank = bank
    this.tone = ctx.createBiquadFilter()
    this.tone.type = 'lowpass'
    this.tone.Q.value = 0.3
    this.tone.connect(out)
  }

  setMood(t: number): void {
    this.mood = Math.min(1, Math.max(0, t))
    // Caldo al tramonto, velato a mezzanotte, limpido all'alba.
    this.open = this.mood < 0.5 ? 1900 - 1600 * this.mood : 1100 + 3000 * (this.mood - 0.5)
    this.tone.frequency.setTargetAtTime(this.open, this.ctx.currentTime, 2)
  }

  start(): void {
    if (this.timer !== undefined) return
    const now = this.ctx.currentTime
    this.chordAt = now + 0.2
    this.callAt = now + 5
    this.breeze = this.loop('wind', renderWind, now, 0).gain
    this.timer = setInterval(() => { if (this.ctx.state === 'running') this.tick(this.ctx.currentTime) }, 500)
    this.tick(now)
  }

  stop(): void {
    clearInterval(this.timer)
    this.timer = undefined
    this.breeze = null
    for (const src of this.playing) src.stop(this.ctx.currentTime + 0.6)
    this.playing.clear()
  }

  private tick(now: number): void {
    if (now > this.chordAt - 1) {
      const hold = between(9, 14)
      this.chord(this.chordAt, hold)
      this.chordAt += hold
    }
    if (now > this.gustAt) {
      // Folate: più mosse al tramonto e all'alba, quasi ferme a mezzanotte.
      this.gustAt = now + between(3, 7)
      this.breeze?.setTargetAtTime(between(0.004, 0.02) * (0.3 + 1.4 * Math.abs(this.mood - 0.5)), now, between(1, 2.5))
    }
    if (now > this.callAt - 1) this.callAt += this.call(this.callAt)
  }

  private chord(t: number, hold: number): void {
    const set = CHORDS[this.mood < 0.3 ? 'dusk' : this.mood < 0.78 ? 'night' : 'dawn'].filter((c) => c !== this.last)
    const chord = set[Math.floor(Math.random() * set.length)]!
    this.last = chord
    // Ogni volta tace una voce interna diversa, e il colore cambia un poco.
    const rest = 1 + Math.floor(Math.random() * 6)
    this.tone.frequency.setTargetAtTime(this.open * between(0.8, 1.3), t, 3)
    for (const [i, s] of chord.entries()) {
      if (i === rest) continue
      const { src, gain } = this.loop('pad', () => [], t, 0, this.tone, 2 ** (s / 12))
      // Ogni nota entra ed esce con calma sua.
      gain.setTargetAtTime([0.075, 0.08, 0.08, 0.075, 0.055][i]! * between(0.8, 1.1), t, between(1.2, 2))
      gain.setTargetAtTime(0, t + hold - 0.5, 1.5)
      src.stop(t + hold + 9)
    }
  }

  /** Un verso lontano. Restituisce quanto aspettare prima del prossimo. */
  private call(t: number): number {
    const m = this.mood
    const who: Call = m < 0.27 ? 'swift' : m > 0.8 ? 'bird' : Math.random() < 0.15 ? 'owl' : 'cricket'
    const take = Math.floor(Math.random() * { swift: 3, cricket: 3, owl: 2, bird: 6 }[who])
    const pan = this.ctx.createStereoPanner()
    pan.pan.value = between(-0.7, 0.7)
    pan.connect(this.out)
    const loud = { swift: 0.03, cricket: 0.016, owl: 0.045, bird: 0.035 }[who] * between(0.5, 1)
    const { src, gain } = this.loop(who + take, (sr) => renderCall(who, take, sr), t, loud, pan, between(0.96, 1.04))
    if (who !== 'cricket') {
      src.loop = false
      return { swift: between(6, 16), owl: between(9, 18), bird: between(2.5, 8) }[who]
    }
    // I grilli vanno e vengono.
    const last = between(4, 9)
    gain.setValueAtTime(0, t)
    gain.setTargetAtTime(loud, t, 0.7)
    gain.setTargetAtTime(0, t + last, 0.5)
    src.stop(t + last + 3)
    return last + between(0, 6)
  }

  private loop(key: string, make: (sr: number) => Buf | Buf[], t: number, level: number, to = this.out, rate = 1): { src: AudioBufferSourceNode; gain: AudioParam } {
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain()
    src.buffer = this.bank(key, make)
    src.loop = true
    src.playbackRate.value = rate
    gain.gain.value = level
    src.connect(gain).connect(to)
    src.start(t, key === 'pad' ? Math.random() * PAD_SECONDS : 0)
    this.playing.add(src)
    src.onended = () => { gain.disconnect(); this.playing.delete(src) }
    return { src, gain: gain.gain }
  }
}
