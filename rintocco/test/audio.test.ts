// Il suono misurato invece che ascoltato: intonazione, forza, schiocchi, e il motore intero dentro un finto Web Audio.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { Sound } from '../src/audio/audio.ts'
import { climb, CUES, noteHz, PAD_SECONDS, renderBell, renderCall, renderCue, renderPad, renderWind, softClip, type Buf, type Cue } from '../src/audio/synth.ts'
import { BELL_KINDS } from '../src/core/bells.ts'
import { int, makeRng, next } from '../src/core/rng.ts'

const SR = 48000
const bells = BELL_KINDS.flatMap((kind) => [1, 2, 3, 4, 5, 6].map((note) => ({ name: kind + note, kind, note, x: renderBell(kind, note, SR) })))
const cues = (Object.keys(CUES) as Cue[]).filter((c) => CUES[c].body).map((c) => ({ name: c, x: renderCue(c, SR) }))
const calls = (['swift', 'cricket', 'owl', 'bird'] as const).flatMap((c) => [0, 1, 2].map((take) => ({ name: c + take, x: renderCall(c, take, SR) })))

const db = (power: number) => 10 * Math.log10(power)
const peak = (x: Buf) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
/** Energia media fra due istanti in secondi. */
function power(x: Buf, from: number, to: number): number {
  const a = Math.max(0, Math.round(from * SR)), b = Math.round(to * SR)
  let sum = 1e-12
  for (let i = a; i < b && i < x.length; i++) sum += x[i]! ** 2
  return sum / (b - a)
}
function filter(x: Buf, [b0, b1, b2, a1, a2]: readonly number[]): Buf {
  const out = new Float32Array(x.length)
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!, y = b0! * v + b1! * x1 + b2! * x2 - a1! * y1 - a2! * y2
    x2 = x1; x1 = v; y2 = y1; y1 = y
    out[i] = y
  }
  return out
}
/** Curva K delle trasmissioni (ITU BS.1770, 48 kHz): non è quella con cui i suoni vengono livellati. */
const K = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]] as const
/** Fra 500 e 4000 Hz, dove i telefoni suonano davvero (due filtri di Butterworth). */
const PHONE = [[0.954835, -1.909670, 0.954835, -1.907502, 0.911838], [0.050085, 0.100170, 0.050085, -1.279632, 0.479972]] as const

/** Di quanti centesimi di semitono il suono si scosta dalla nota `f`: dove cade il massimo dello spettro lì attorno. */
function detune(x: Buf, f: number): number {
  const hop = 64, n = Math.floor(Math.min(x.length, SR) / hop), w = (2 * Math.PI * f) / SR, re: number[] = [], im: number[] = []
  for (let k = 0; k < n; k++) {
    let a = 0, b = 0
    for (let i = k * hop; i < (k + 1) * hop; i++) { a += x[i]! * Math.cos(w * i); b -= x[i]! * Math.sin(w * i) }
    const hann = 1 - Math.cos((2 * Math.PI * (k + 0.5)) / n)
    re.push(a * hann); im.push(b * hann)
  }
  let best = 0, top = 0
  for (let cents = -60; cents <= 60; cents += 0.5) {
    const turn = w * (2 ** (cents / 1200) - 1) * hop
    let a = 0, b = 0
    for (let k = 0; k < n; k++) { const c = Math.cos(turn * k), s = Math.sin(turn * k); a += re[k]! * c + im[k]! * s; b += im[k]! * c - re[k]! * s }
    if (a * a + b * b > top) { top = a * a + b * b; best = cents }
  }
  return best
}

test('ogni suono è sano: nessun numero rotto, picco ragionevole, silenzio ai due capi', () => {
  for (const { name, x } of [...bells, ...cues, ...calls]) {
    const top = peak(x)
    assert.ok(top > 0.05 && top < 2, `${name}: picco ${top}`)
    assert.ok(Math.abs(x[0]!) < 0.001 && peak(x.slice(-96)) < 0.002, `${name}: schiocca`)
  }
})

test('ogni campana è intonata entro 5 centesimi di semitono', () => {
  for (const { name, note, x } of bells) {
    const off = detune(x, noteHz(note))
    assert.ok(Math.abs(off) <= 5, `${name}: ${off} centesimi`)
  }
})

test('sulla stessa nota le campane hanno tutte la stessa forza', () => {
  const force = bells.map(({ name, note, x }) => ({ name, note, level: db(power(filter(filter(x, K[0]), K[1]), 0, 0.4)) }))
  for (const { name, note, level } of force) {
    const same = force.filter((f) => f.note === note), off = level - same.reduce((a, f) => a + f.level, 0) / same.length
    assert.ok(Math.abs(off) < 2.5, `${name}: ${off.toFixed(1)} dB dalla media`)
  }
})

test('stesso suono ogni volta, in qualunque ordine', () => {
  for (const { name, kind, note, x } of bells.filter((_, i) => i % 5 === 0).reverse()) assert.deepEqual(renderBell(kind, note, SR), x, name)
  for (const { name, x } of cues) assert.deepEqual(renderCue(name, SR), x, name)
})

test('i suoni che salgono restano nella scala delle campane', () => {
  for (const n of [1, 2, 3, 4, 5]) {
    assert.ok(Math.abs(noteHz(1) * climb('count', n - 1) - noteHz(n)) < 0.01)
    assert.ok(Math.abs(noteHz(5) * climb('tune', n) - 2 * noteHz(n)) < 0.01)
  }
  for (const cue of ['count', 'coin', 'tune'] as const) for (let k = 1; k < 40; k++) assert.ok(climb(cue, k) >= climb(cue, k - 1) && climb(cue, k) < 10)
  assert.equal(climb('tap', 7), 1)
})

test('tappeto e vento si ripetono senza cucitura', () => {
  const sr = 24000, pad = new Float32Array(PAD_SECONDS * sr)
  for (let s = 0; s < PAD_SECONDS; s++) pad.set(renderPad(sr, 0, s), s * sr)
  for (const [name, x] of [['tappeto', pad], ['vento', renderWind(sr)]] as const) {
    const step = (i: number) => Math.abs(x[i]! - x.at(i - 1)!)
    let usual = 0
    for (let i = 1; i < x.length; i++) if (i % sr) usual = Math.max(usual, step(i))
    for (let i = 0; i < x.length; i += sr) assert.ok(step(i) <= usual, `${name}: salto a ${i / sr} s`)
  }
})

test('la curva finale lascia stare i suoni normali e non supera mai 0.95', () => {
  for (let x = -6; x <= 6; x += 0.01) {
    assert.ok(Math.abs(softClip(x)) <= 0.95)
    assert.ok(softClip(x + 0.01) >= softClip(x))
    if (Math.abs(x) < 0.7) assert.equal(softClip(x), x)
  }
})

// ---------------------------------------------------------------- un Web Audio finto: segna tutto ciò che il motore programma

class Param {
  value = 0
  plan: { at: number; to: number; tau: number }[] = []
  setTargetAtTime(to: number, at: number, tau: number): void {
    assert.ok(Number.isFinite(to) && Number.isFinite(at) && tau > 0)
    this.plan.push({ at, to, tau })
  }
  setValueAtTime(to: number, at: number): void { this.setTargetAtTime(to, at, 1e-6) }
  cancelScheduledValues(at: number): void { this.plan = this.plan.filter((e) => e.at < at) }
}

class Plug {
  gain = new Param(); pan = new Param(); frequency = new Param(); Q = new Param(); playbackRate = new Param()
  threshold = new Param(); knee = new Param(); ratio = new Param(); attack = new Param(); release = new Param()
  outs: Plug[] = []
  connect(to: Plug): Plug { this.outs.push(to); return to }
  disconnect(): void { this.outs = [] }
}

class Source extends Plug {
  ctx: FakeContext
  buffer!: AudioBuffer
  loop = false
  from = Infinity
  stopped = Infinity
  done = false
  onended?: () => void
  constructor(ctx: FakeContext) { super(); this.ctx = ctx }
  start(at: number): void { assert.ok(Number.isFinite(at) && this.playbackRate.value > 0); this.from = at }
  stop(at = this.ctx.currentTime): void { this.stopped = at }
  get end(): number { return Math.min(this.stopped, this.loop ? Infinity : this.from + this.buffer.duration / this.playbackRate.value) }
}

class FakeContext extends EventTarget {
  static made = 0
  currentTime = 0
  sampleRate = SR
  state = 'running'
  destination = new Plug()
  sources: Source[] = []
  bytes = 0
  constructor() { super(); FakeContext.made++; last = this }
  createGain(): Plug { return new Plug() }
  createBiquadFilter(): Plug { return new Plug() }
  createStereoPanner(): Plug { return new Plug() }
  createConvolver(): Plug { return new Plug() }
  createDynamicsCompressor(): Plug { return new Plug() }
  createWaveShaper(): Plug { return new Plug() }
  createBufferSource(): Source { const s = new Source(this); this.sources.push(s); return s }
  createBuffer(channels: number, length: number, sampleRate: number): object {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    this.bytes += channels * length * 4
    return { length, sampleRate, duration: length / sampleRate, copyToChannel: (x: Buf, c: number, at = 0) => data[c]!.set(x, at), getChannelData: (c: number) => data[c]! }
  }
  async resume(): Promise<void> { this.state = 'running' }
  async suspend(): Promise<void> { this.state = 'suspended' }
  /** Passa il tempo: chi ha finito avvisa, come nei browser. */
  advance(to: number): void {
    this.currentTime = Math.max(this.currentTime, to)
    for (const s of this.sources) if (!s.done && s.end <= this.currentTime) { s.done = true; s.onended?.() }
  }
}
let last: FakeContext

/** Il motore vero, acceso da un tocco dentro il contesto finto. */
function open(volumes = { sfx: 1, music: 0 }): { sound: Sound; ctx: FakeContext } {
  Object.assign(globalThis, { AudioContext: FakeContext, window: new EventTarget(), document: Object.assign(new EventTarget(), { hidden: false }), requestIdleCallback: setImmediate })
  const sound = new Sound()
  sound.setVolumes(volumes)
  sound.unlock()
  return { sound, ctx: last }
}
async function until(ok: () => boolean): Promise<void> {
  for (let i = 0; i < 4000 && !ok(); i++) await sleep(5)
  assert.ok(ok())
}
/** Chiama tutto ciò che la partita può chiamare. */
function everything(s: Sound): void {
  s.prepare(['plain', 'gold']); s.setMood(0.5); s.duck(true)
  s.bell('plain', 3, { at: 0.1, power: 1, lift: 12, again: true }); s.bell('gold', 9)
  for (const c of Object.keys(CUES) as Cue[]) s.play(c, { at: 0.2, power: 0.5, step: 3 })
  s.cancel(); s.duck(false); s.pause(); s.resume()
}

/** Rimescola ciò che è stato programmato, ogni suono col suo volume nel tempo, prima del limitatore. */
function mix(sources: Source[], seconds: number): Buf {
  const out = new Float32Array(Math.ceil(seconds * SR))
  for (const s of sources) {
    const x = s.buffer.getChannelData(0), pace = (s.playbackRate.value * s.buffer.sampleRate) / SR, { value, plan } = s.outs[0]!.gain
    const stop = Math.min(out.length, s.stopped * SR)
    for (let i = Math.round(s.from * SR), p = 0, e = 0, g = value, to = value, k = 0; i < stop && p < x.length - 1; i++, p += pace) {
      for (; e < plan.length && plan[e]!.at * SR <= i; e++) { to = plan[e]!.to; k = 1 - Math.exp(-1 / (plan[e]!.tau * SR)) }
      g += (to - g) * k
      const j = Math.floor(p)
      out[i]! += g * (x[j]! + (x[j + 1]! - x[j]!) * (p - j))
    }
  }
  return out
}

test('senza Web Audio, prima del tocco o a volume zero tace e non si rompe', async () => {
  const deaf = new Sound()
  deaf.unlock()
  everything(deaf)

  Object.assign(globalThis, { AudioContext: FakeContext })
  everything(new Sound())
  assert.equal(FakeContext.made, 0, 'il contesto nasce solo con un tocco')

  const { sound, ctx } = open({ sfx: 0, music: 0 })
  assert.equal(ctx.state, 'suspended', 'con tutto a zero il telefono riposa')
  everything(sound)
  assert.equal(ctx.sources.length, 0)
  sound.setVolumes({ sfx: 1, music: 0 })
  assert.equal(ctx.state, 'running')
  sound.pause()
  sound.bell('plain', 1)
  assert.equal(ctx.sources.length, 0, 'in pausa non si accumula nulla')
})

test('una catena di 40 rintocchi resta chiara, non satura e non si accumula', (t) => {
  const dice = makeRng(5)
  t.mock.method(Math, 'random', () => next(dice))
  const { sound, ctx } = open(), hits: number[] = []
  let time = 0.1
  for (let i = 0, note = 1; i < 40; i++) {
    // Come nella partita: ogni colpo è programmato un decimo di secondo prima.
    ctx.advance(time - 0.1)
    const kind = BELL_KINDS[int(dice, BELL_KINDS.length)]!
    sound.bell(kind, kind === 'fork' ? 6 : note, { at: time - ctx.currentTime, power: note > 1 ? 1 : 0.78, lift: i + 1 })
    hits.push(time)
    // Da 3 a 12 rintocchi al secondo.
    time += 1 / (3 + 9 * Math.min(1, i / 24))
    note = note === 5 ? 1 : note + 1
  }
  const x = mix(ctx.sources, time + 3), y = filter(filter(x, PHONE[0]), PHONE[1])
  assert.ok(peak(x) < 2, `picco prima del limitatore ${peak(x)}`)

  const early = Math.max(...hits.slice(0, 12).map((h) => power(x, h, h + 0.3))), late = Math.max(...hits.slice(-12).map((h) => power(x, h, h + 0.3)))
  assert.ok(db(late / early) < 6, `cresce di ${db(late / early).toFixed(1)} dB`)
  assert.ok(peak(x.slice(-SR / 4)) < 0.01, 'dopo tre secondi deve tornare il silenzio')

  const rise = hits.slice(1).map((h) => db(power(y, h, h + 0.05) / power(y, h - 0.05, h))).sort((a, b) => a - b)
  assert.ok(rise[19]! > 1.5 && rise[3]! > -1.5, `i colpi emergono di ${rise[19]!.toFixed(1)} dB, i peggiori di ${rise[3]!.toFixed(1)}`)

  ctx.advance(time + 5)
  assert.ok(ctx.sources.every((s) => s.done))
})

test('nella folla si sentono al massimo 22 code', () => {
  const { sound, ctx } = open()
  for (let i = 0; i < 60; i++) { ctx.advance(i * 0.03); sound.bell('gold', 1 + (i % 5), { power: 1 }) }
  const alive = ctx.sources.filter((s) => s.end > ctx.currentTime && (s.outs[0]!.gain.plan.at(-1)?.to ?? 1) > 0)
  assert.ok(alive.length <= 22, `${alive.length} code`)
})

test('cancel ferma solo ciò che non è ancora suonato', () => {
  const { sound, ctx } = open()
  for (let i = 0; i < 5; i++) sound.bell('plain', i + 1, { at: 0.1 + i * 0.1 })
  ctx.advance(0.25)
  sound.cancel()
  assert.deepEqual(ctx.sources.map((s) => s.stopped < Infinity), [false, false, true, true, true])
  assert.ok(ctx.sources.slice(0, 2).every((s) => s.outs[0]!.gain.plan.every((e) => e.at <= 0.25)), 'niente smorzature per colpi che non verranno')
})

test('la musica parte quando è pronta e a volume zero si spegne', async () => {
  const { sound, ctx } = open({ sfx: 1, music: 0 })
  sound.setVolumes({ sfx: 1, music: 0.5 })
  await until(() => ctx.sources.length > 3)
  assert.ok(ctx.sources.every((s) => s.loop && s.stopped > 5))
  sound.setVolumes({ sfx: 1, music: 0 })
  ctx.advance(1)
  assert.ok(ctx.sources.every((s) => s.done))
})

test('tutte le campane insieme pesano meno di 40 MB', async () => {
  const { sound, ctx } = open()
  sound.prepare(BELL_KINDS)
  const jobs = (sound as unknown as { todo: unknown[] }).todo
  await until(() => !jobs.length)
  assert.ok(ctx.bytes < 40e6, `${ctx.bytes / 1e6} MB`)
})
