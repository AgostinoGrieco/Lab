// Sintesi dei suoni: solo matematica, niente Web Audio, così si prova anche in Node.
// Una campana è una somma di modi (sinusoidi che si spegnono) più il rumore del colpo.
import type { BellKind } from '../core/types.ts'

export type Buf = Float32Array<ArrayBuffer>

const TAU = 2 * Math.PI
/** Sol La Do Re Mi Sol: i numeri 1..5 e il diapason, in semitoni dal La a 440 Hz. */
const SCALE = [-2, 0, 3, 5, 7, 10]
export const hz = (semitones: number): number => 440 * 2 ** (semitones / 12)
export const noteHz = (note: number): number => hz(SCALE[note - 1]!)

// ---------------------------------------------------------------- mattoni

/** Rumore bianco ripetibile in [-1, 1): stesso seme, stesso suono. */
const seed = new Int32Array(1)
function white(): number {
  seed[0] = Math.imul(seed[0]!, 1664525) + 1013904223
  return seed[0]! / 2147483648
}

/**
 * Una sinusoide che si spegne in `d` secondi (-60 dB), eccitata una o più volte: [istante, forza, istante, forza…].
 * È un risonatore a due poli: nessun seno nel ciclo, costa pochissimo.
 */
function ring(out: Buf, sr: number, f: number, d: number, kicks: number[]): void {
  if (f > sr * 0.45) return
  const r = Math.exp(-6.908 / (d * sr)), w = (TAU * f) / sr
  const c = 2 * r * Math.cos(w), q = r * r, push = r * Math.sin(w)
  let y1 = 0, y2 = 0
  for (let k = 0; k < kicks.length; k += 2) {
    const from = Math.round(kicks[k]! * sr)
    const next = kicks[k + 2]
    const to = Math.min(out.length, next === undefined ? from + Math.ceil(d * 1.35 * sr) : Math.round(next * sr))
    y2 += push * kicks[k + 1]!
    for (let i = from; i < to; i++) {
      out[i]! += y1
      const y = c * y2 - q * y1
      y1 = y2
      y2 = y
    }
  }
}

/** Come `ring`, ma sale in `rise` ms e, se `beat` non è zero, ha un gemello vicino che lo fa ondeggiare. */
function mode(out: Buf, sr: number, f: number, d: number, kicks: number[], rise = 1, beat = 0): void {
  ring(out, sr, f, d, kicks)
  ring(out, sr, f, 1 / (1 / d + 144.8 / rise), kicks.map((v, i) => (i % 2 ? -v : v)))
  if (beat) mode(out, sr, f + beat, d, kicks.map((v, i) => (i % 2 ? v * 0.32 : v)), rise)
}

/** Rumore filtrato attorno a `f` (può scivolare verso `to`): martelletti, fruscii, vento. `a` è il valore efficace. */
function puff(out: Buf, sr: number, at: number, a: number, f: number, q: number, d: number, rise = 0.5, to = f): void {
  const from = Math.round(at * sr), n = Math.min(out.length - from, Math.ceil((d * 1.2 + rise / 200) * sr))
  // Il volume è la differenza fra una discesa lenta e una rapida: sale in `rise` ms, si spegne in `d` secondi.
  const fall = Math.exp(-6.908 / (d * sr)), rush = fall * Math.exp(-1000 / (rise * sr))
  let slow = a / 0.577, fast = slow, b = 0, c1 = 0, c2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, dice = seed[0]!
  for (let i = 0; i < n; i++) {
    if (!i || (to !== f && !(i & 31))) {
      const g = Math.min(f * (to / f) ** (i / n), sr * 0.45), w = (TAU * g) / sr, k = 1 / (1 + Math.sin(w) / (2 * q))
      // Più la banda è stretta, meno energia passa: si compensa.
      b = 0.5 * k * Math.sin(w) * Math.sqrt(sr / (Math.PI * g * q))
      c1 = 2 * k * Math.cos(w)
      c2 = 2 * k - 1
    }
    dice = (Math.imul(dice, 1664525) + 1013904223) | 0
    const x = dice / 2147483648, y = b * (x - x2) - c2 * y2 + c1 * y1
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    out[from + i]! += y * (slow - fast)
    slow *= fall
    fast *= rush
  }
  seed[0] = dice
}

/** Tono che scivola da `f0` a `f1` in circa `glide` secondi: tonfi, gocce, richiami. */
function slide(out: Buf, sr: number, at: number, a: number, f0: number, f1: number, glide: number, d: number, rise = 2): void {
  const from = Math.round(at * sr), n = Math.min(out.length - from, Math.ceil(d * 1.35 * sr))
  const fall = Math.exp(-6.908 / (d * sr)), open = 1 - Math.exp(-1000 / (rise * sr)), settle = Math.exp(-16 / (glide * sr))
  let env = a, gate = 0, off = f0 - f1, x = 1, y = 0, cos = 1, sin = 0
  for (let i = 0; i < n; i++) {
    if (!(i & 15)) {
      const w = (TAU * (f1 + off)) / sr
      cos = Math.cos(w)
      sin = Math.sin(w)
      off *= settle
    }
    out[from + i]! += y * env * gate
    const was = x
    x = x * cos - y * sin
    y = y * cos + was * sin
    env *= fall
    gate += (1 - gate) * open
  }
}

/**
 * Forza percepita nei primi 400 ms: curva A approssimata con due passa-alto.
 * Tiene conto anche degli altoparlanti dei telefoni, che sotto i 400 Hz quasi non suonano.
 */
function loudness(x: Buf, sr: number): number {
  const n = Math.min(x.length, Math.round(0.4 * sr))
  const k1 = 1 / (1 + (TAU * 107.7) / sr), k2 = 1 / (1 + (TAU * 737.9) / sr)
  let x0 = 0, y1 = 0, y2 = 0, sum = 0
  for (let i = 0; i < n; i++) {
    const v = x[i]!, was = y1
    y1 = k1 * (y1 + v - x0)
    x0 = v
    y2 = k2 * (y2 + y1 - was)
    sum += y2 * y2
  }
  return Math.sqrt((sum * 1.55) / (0.4 * sr))
}

/** Chiude la coda a zero, accentua il primo istante (`snap`) e porta il suono alla forza voluta. */
function finish(out: Buf, sr: number, level: number, snap = 0): Buf {
  const n = out.length, tail = Math.floor(n * 0.3), settled = Math.min(n, Math.round(0.2 * sr)), settle = Math.exp(-1 / (0.025 * sr))
  for (let i = 0, k = snap; i < settled; i++, k *= settle) out[i]! *= 1 + k
  const g = level / Math.max(1e-6, loudness(out, sr))
  for (let i = 0; i < n; i++) {
    const x = Math.min(1, (n - 1 - i) / tail)
    out[i]! *= g * x * x * (3 - 2 * x)
  }
  return out
}

// ---------------------------------------------------------------- campane

/** Rapporto con la nota, forza, durata in s, salita in ms, battimento in Hz. */
type Mode = [ratio: number, amp: number, d: number, rise?: number, beat?: number]
/** Istante in s, forza, e quanto restano gli acuti (1 = tutti). */
type Hit = [at: number, amp: number, bright: number]

interface Timbre {
  length: number
  modes: Mode[]
  hits?: Hit[]
  /** Quanto il colpo spicca prima di distendersi (0 = per niente). */
  snap?: number
  /** Tutto ciò che non è un modo: martelletti, legno, soffio, sonagli. */
  extra?: (out: Buf, sr: number, f: number) => void
}

// I modi che durano stanno su ottave e quinte della nota: così venti code insieme restano un accordo.
// Quelli storti, che danno il carattere del metallo, si spengono in fretta.
const TIMBRES: Record<BellKind, Timbre> = {
  plain: {
    length: 1.7,
    modes: [[0.5, 0.18, 1.9, 30], [1, 1, 1.6, 1.5, 0.7], [1.2, 0.06, 0.7], [1.5, 0.1, 0.7], [2, 0.9, 1.05, 1, 1.3], [2.51, 0.06, 0.3], [3.01, 0.5, 0.6, 1, 2.1], [4.08, 0.36, 0.36], [5.35, 0.24, 0.22], [6.75, 0.16, 0.14], [8.3, 0.1, 0.09], [10, 0.06, 0.06]],
    extra: (out, sr) => puff(out, sr, 0, 0.08, 1800, 0.8, 0.03),
  },
  big: {
    length: 2.1,
    modes: [[0.25, 0.14, 2, 60], [0.5, 1, 2.6, 15, 0.5], [0.6, 0.06, 1], [1, 1, 2, 3, 0.6], [1.5, 0.12, 0.9], [2, 0.62, 1.1, 1.5, 1.1], [3, 0.28, 0.5], [4.1, 0.14, 0.28], [5.4, 0.08, 0.16], [6.8, 0.04, 0.1]],
    extra: (out, sr) => puff(out, sr, 0, 0.16, 650, 0.7, 0.07),
  },
  gold: {
    length: 2.3,
    modes: [[0.5, 0.3, 2.4, 40], [1, 1, 2.8, 3, 0.45], [2, 0.95, 2.2, 2, 0.75], [3, 0.7, 1.6, 1.5, 1.2], [4.01, 0.5, 1.1, 1, 1.7], [5.02, 0.2, 0.55], [6.04, 0.28, 0.65, 1, 2.3], [8.1, 0.16, 0.4], [10.3, 0.08, 0.2], [12.6, 0.05, 0.1]],
    extra: (out, sr) => puff(out, sr, 0, 0.05, 3000, 0.8, 0.03),
  },
  cow: {
    length: 0.7,
    modes: [[1, 1, 0.42], [1.5, 0.55, 0.2], [2.02, 0.7, 0.18], [2.1, 0.5, 0.15], [2.71, 0.6, 0.13], [2.8, 0.4, 0.11], [3.6, 0.45, 0.1], [4.4, 0.4, 0.08], [5.7, 0.3, 0.05], [7.3, 0.18, 0.04]],
    extra: (out, sr, f) => wood(out, sr, 0, f * 2, 0.9, 0.04),
  },
  cluster: {
    length: 0.9,
    modes: [[1, 0.5, 0.5], [2, 0.45, 0.4]],
    hits: [[0, 0.9, 1], [0.014, 0.7, 1], [0.033, 1, 1], [0.049, 0.6, 1], [0.078, 0.5, 1], [0.104, 0.35, 1], [0.143, 0.2, 1]],
    extra: jingles,
  },
  hermit: {
    length: 1.9,
    modes: [[0.5, 0.25, 2, 40], [1, 1, 2.4, 14, 0.8], [2, 0.18, 1.2, 8], [2.76, 0.16, 0.6, 5, 1.5], [5.4, 0.08, 0.25]],
    extra: (out, sr, f) => { slide(out, sr, 0, 1.4, f * 2.1, f * 1.5, 0.01, 0.09, 0.5); wood(out, sr, 0, f * 2.25, 1.8, 0.06) },
  },
  vane: { length: 1.5, snap: 0.4, modes: [[1, 1, 1.4, 14], [2, 0.4, 1.1, 14], [4, 0.1, 0.9, 30, 7], [6, 0.06, 0.7, 40, 9]], extra: flutter },
  choir: { length: 1.6, snap: 0, modes: [], extra: choir },
  hour: {
    length: 1.7,
    modes: [[1, 1, 1.6, 1, 0.5], [2, 0.5, 1.1], [2.76, 0.4, 0.55, 1, 3.5], [5.4, 0.4, 0.38, 1, 4.5], [8.93, 0.2, 0.16], [13.3, 0.08, 0.07]],
    extra: (out, sr, f) => {
      // Due martelletti: din sulla nota, don un'ottava sotto.
      for (const [r, a, d] of [[0.5, 0.9, 2.2], [1, 0.45, 1.5], [1.38, 0.2, 0.5], [2.7, 0.2, 0.3]] as const) mode(out, sr, f * r, d, [0.085, a], 2)
      puff(out, sr, 0, 0.14, 2600, 2, 0.015)
    },
  },
  silver: {
    length: 1.8,
    modes: [[1, 1, 2, 1, 0.35], [2, 0.12, 1], [3, 0.66, 1.1, 1, 0.9], [5.9, 0.24, 0.35], [9.2, 0.12, 0.15], [12.8, 0.05, 0.08]],
    extra: (out, sr) => puff(out, sr, 0, 0.03, 3500, 1, 0.015),
  },
  crystal: {
    length: 1.4,
    modes: [[1, 0.7, 1.2, 0.8], [2, 0.6, 1.1, 0.8, 0.8], [4, 0.7, 0.8, 0.5, 1.9], [6.63, 0.5, 0.26, 0.5], [8, 0.3, 0.5, 0.5, 2.7], [9.4, 0.3, 0.15, 0.4], [13.1, 0.16, 0.08, 0.3]],
    extra: (out, sr) => puff(out, sr, 0, 0.05, 7000, 1.5, 0.01),
  },
  echo: {
    length: 1.6,
    modes: [[1, 1, 0.8], [2, 0.75, 0.55], [3.01, 0.45, 0.35], [4.1, 0.28, 0.2], [5.4, 0.16, 0.12]],
    hits: [[0, 1, 1], [0.15, 0.55, 0.7], [0.3, 0.3, 0.5], [0.45, 0.16, 0.35], [0.6, 0.08, 0.25]],
  },
  fork: { length: 2, snap: 0.5, modes: [[1, 1, 3, 6, 0.9], [2, 0.05, 1.5], [6.27, 0.16, 0.25]], extra: (out, sr) => puff(out, sr, 0, 0.04, 1800, 1, 0.02) },
  twin: {
    length: 1.6,
    modes: [[0.9982, 1, 1.4], [1.9964, 0.9, 0.9], [3.01, 0.55, 0.55], [4.1, 0.4, 0.28], [5.4, 0.28, 0.15], [6.8, 0.18, 0.1]],
    extra: (out, sr, f) => { for (const [r, a, d] of TIMBRES.twin.modes) mode(out, sr, f * r * 1.0036, d, [0.052, a * 0.95]) },
  },
  alarm: {
    length: 1,
    snap: 0.5,
    modes: [[1, 0.8, 0.6], [2, 0.9, 0.45], [3, 0.8, 0.3], [4.5, 0.7, 0.2], [6.2, 0.5, 0.13], [8.4, 0.3, 0.08], [10.9, 0.15, 0.05]],
    hits: [1, 0.7, 0.75, 0.7, 0.65, 0.55, 0.45, 0.35, 0.25, 0.15].map((a, i): Hit => [i * 0.042, a, 1]),
  },
  musicbox: {
    length: 1.2,
    modes: [[1, 1, 1, 0.4], [2, 0.35, 0.6, 0.4], [3, 0.15, 0.3, 0.4], [4.02, 0.3, 0.35, 0.4], [6.27, 0.8, 0.2, 0.3], [11.2, 0.25, 0.08, 0.3], [17.55, 0.2, 0.05, 0.2]],
    extra: (out, sr) => puff(out, sr, 0, 0.08, 5000, 1, 0.01),
  },
  chimes: {
    length: 1.8,
    modes: [[0.5, 0.12, 1.5, 20], [1, 0.8, 1.9, 1.5, 0.4], [2, 0.95, 1.7, 1, 0.7], [2.99, 0.75, 1.3, 1, 1.1], [4.17, 0.5, 0.8, 1, 1.6], [5.56, 0.28, 0.45], [7.14, 0.16, 0.25], [8.9, 0.08, 0.14]],
    extra: (out, sr, f) => {
      // Uno spolverio che sale: quattro, cinque, sei, otto volte la nota.
      for (const [i, r] of [4, 5, 6, 8].entries()) mode(out, sr, f * r, 0.5, [0.03 + i * 0.035, 0.16], 3)
      bend(out, sr)
    },
  },
  bowl: {
    length: 2.2,
    snap: 0.3,
    modes: [[1, 1, 3.2, 45, 1.1], [2, 0.16, 2, 60, 1.7], [2.77, 0.26, 1.1, 40, 2.4], [5.1, 0.08, 0.5, 15, 3.3]],
    extra: (out, sr) => puff(out, sr, 0, 0.12, 480, 1, 0.05, 2),
  },
  gong: {
    length: 2.3,
    snap: 0.6,
    modes: [[0.5, 0.7, 3, 40], [1, 1, 2.6, 18, 0.8], [2, 0.5, 2.2, 70, 1.3], [2.67, 0.16, 1.2, 100, 3], [3.31, 0.18, 1.1, 110, 5], [4.13, 0.17, 1, 120], [5.2, 0.17, 0.9, 130], [6.4, 0.12, 0.8, 140]],
    extra: (out, sr) => { puff(out, sr, 0, 0.12, 2400, 0.8, 0.9, 110); puff(out, sr, 0, 0.2, 300, 0.7, 0.1, 2) },
  },
  cracked: {
    length: 1,
    modes: [[1, 1, 0.8], [1.97, 0.6, 0.45], [2.06, 0.6, 0.4], [2.83, 0.5, 0.3], [3.3, 0.3, 0.2], [4.4, 0.5, 0.2], [5.9, 0.35, 0.12]],
    extra: rattle,
  },
  pendulum: {
    length: 1.7,
    modes: [[0.5, 0.3, 1.8, 30], [1, 1, 1.6, 2.5, 0.6], [2, 0.4, 1], [3, 0.25, 0.6], [4.1, 0.12, 0.3]],
    extra: (out, sr, f) => { wood(out, sr, 0, f * 3, 1.7, 0.045); wood(out, sr, 0.27, f * 2.25, 0.8, 0.05) },
  },
}

/** Legno: pochi modi storti, spenti subito. */
function wood(out: Buf, sr: number, at: number, f: number, a: number, d: number): void {
  mode(out, sr, f, d, [at, a], 0.4)
  mode(out, sr, f * 2.57, d * 0.5, [at, a * 0.35], 0.3)
  mode(out, sr, f * 4.6, d * 0.3, [at, a * 0.15], 0.2)
  puff(out, sr, at, a * 0.12, f * 2.2, 1, 0.012)
}

/** Sonagli: ogni granello ha i suoi acuti, un po' diversi dagli altri. */
function jingles(out: Buf, sr: number, f: number): void {
  for (const [at, a] of TIMBRES.cluster.hits!) {
    for (const [ratio, amp, d] of [[4, 0.35, 0.3], [5.9, 0.36, 0.26], [8.3, 0.28, 0.2], [10.7, 0.18, 0.14]] as const) mode(out, sr, f * ratio * (1 + white() * 0.025), d, [at, a * amp], 0.3)
    puff(out, sr, at, a * 0.05, 7000, 1.5, 0.02)
  }
}

/** La scheggia della campana crepata: rimbalza sempre più fitta. */
function rattle(out: Buf, sr: number, f: number): void {
  for (let i = 0, at = 0.03, gap = 0.03; i < 9; i++, at += gap, gap *= 0.84) {
    puff(out, sr, at, 0.22 * 0.84 ** i, 3400, 2.5, 0.018)
    mode(out, sr, f * (5.3 + 0.4 * white()), 0.03, [at, 0.3 * 0.84 ** i], 0.3)
  }
}

/** Soffio intonato che gira come la banderuola. */
function flutter(out: Buf, sr: number, f: number): void {
  puff(out, sr, 0, 0.35, f, 40, 1.2, 14)
  puff(out, sr, 0, 0.3, f * 2, 40, 1, 14)
  puff(out, sr, 0, 0.24, f * 4, 25, 0.8, 14)
  puff(out, sr, 0, 0.06, 6500, 0.7, 0.8, 25)
  for (let i = 0, turn = 0, vol = 1, to = 1; i < out.length; i++) {
    if (!(i & 63)) {
      turn += ((5 + 4 * Math.exp((-4 * i) / sr)) * 64) / sr
      to = 0.8 + 0.2 * Math.cos(TAU * turn)
    }
    vol += (to - vol) / 64
    out[i]! *= vol
  }
}

/** Parte un quarto di semitono sotto e sale subito alla nota: si rilegge il suono con un ritardo che cresce. */
function bend(out: Buf, sr: number): void {
  const tau = 0.035 * sr, depth = Math.round(0.015 * tau), settled = Math.ceil(12 * tau)
  out.copyWithin(settled, settled - depth, out.length - depth)
  for (let i = settled - 1; i > 0; i--) {
    const x = i - depth * (1 - Math.exp(-i / tau)), k = Math.floor(x), u = x - k
    out[i] = out[k]! + (out[k + 1]! - out[k]!) * u
  }
}

const bump = (x: number, at: number, width: number) => Math.exp(-((Math.log2(x / at) / width) ** 2))

/** Tre voci: un'onda con le formanti di una «a» chiusa, letta con un vibrato diverso per ognuna. */
function choir(out: Buf, sr: number, f: number): void {
  const N = 1024, table = new Float32Array(N + 1)
  for (let h = 1; h * f < 5200; h++) {
    const x = h * f
    wave(table, N, h, bump(x, 560, 0.6) + 0.5 * bump(x, 1000, 0.4) + 0.14 * bump(x, 2700, 0.3) + 0.03, h * h)
  }
  for (const [at, cents, rate, amp, turn] of [[0, 0, 5.2, 1, 0], [0.009, -5, 4.7, 0.7, 2.1], [0.017, 5, 5.7, 0.7, 4.2]] as const) {
    const fall = Math.exp(-6.908 / (1.5 * sr)), open = 1 / (0.03 * sr)
    let p = 0, step = 0, env = amp, gate = 0
    for (let i = Math.round(at * sr); i < out.length; i++) {
      if (!(i & 31) || !step) {
        const t = i / sr
        step = ((N * f) / sr) * 2 ** ((cents + 10 * (1 - Math.exp(-5 * t)) * Math.sin(TAU * rate * t + turn)) / 1200)
      }
      p += step
      if (p >= N) p -= N
      const k = p | 0
      out[i]! += env * gate * (table[k]! + (table[k + 1]! - table[k]!) * (p - k))
      env *= fall
      gate += (1 - gate) * open
    }
  }
}

export function renderBell(kind: BellKind, note: number, sr: number): Buf {
  const t = TIMBRES[kind], f = noteHz(note)
  const out = new Float32Array(Math.ceil(t.length * sr))
  // Le campane più gravi suonano un po' più a lungo e hanno più acuti: così anche un telefono le fa sentire chiare.
  const low = 523.25 / f, life = low ** 0.35
  seed[0] = note * 7919
  for (const [ratio, amp, d, rise, beat] of t.modes) {
    const kicks: number[] = []
    // I colpi ripetuti cadono dopo un numero intero di oscillazioni: altrimenti ognuno sposterebbe l'intonazione.
    for (const [at, a, bright] of t.hits ?? ONE) kicks.push(Math.round(at * f) / f, a * amp * (ratio > 1 ? low * bright ** Math.log2(ratio) : 1))
    mode(out, sr, f * ratio, d * life, kicks, rise, beat)
  }
  t.extra?.(out, sr, f)
  return finish(out, sr, 0.1, t.snap ?? 1)
}
const ONE: Hit[] = [[0, 1, 1]]

/** L'alone che si aggiunge quando il moltiplicatore sale: un Sol acuto, soffice, da intonare con la velocità di lettura. */
export const HALO_HZ = noteHz(6)
export function renderHalo(sr: number): Buf {
  const out = new Float32Array(Math.ceil(1.1 * sr))
  for (const [r, a, d, rise, beat] of [[1, 1, 1.1, 22, 1.7], [2, 0.35, 0.8, 30, 2.9], [3, 0.12, 0.6, 35, 4.1]] as const) mode(out, sr, HALO_HZ * r, d, [0, a], rise, beat)
  return finish(out, sr, 0.1)
}

// ---------------------------------------------------------------- interfaccia

export type Cue =
  | 'tap' | 'back' | 'deny' | 'grab' | 'drop' | 'swap' | 'melt' | 'coin' | 'tune' | 'reroll'
  | 'rope' | 'release' | 'count' | 'slam' | 'hour' | 'omen' | 'charm' | 'win' | 'lose' | 'unlock'

/** Una campana dentro una frase: istante, tipo, numero, forza, ottave di spostamento. */
type Strike = [at: number, kind: BellKind, note: number, power: number, octave?: number]

interface CueInfo {
  /** Forza del corpo, nella stessa misura delle campane (che valgono 0.1). */
  level: number
  length: number
  /** Dopo quanti secondi parte il corpo. */
  at?: number
  body?: (out: Buf, sr: number) => void
  notes?: Strike[]
  /** Per i suoni che salgono: gradino della scala su cui è disegnato il corpo. */
  from?: number
  /** Senza acuti: basta metà dei campioni. */
  dark?: boolean
}

/** Gradini della scala delle campane, senza fine in alto e in basso: 0 è il primo Sol. In semitoni dal La. */
const degree = (d: number) => SCALE[((d % 5) + 5) % 5]! + 12 * Math.floor(d / 5)

/** Di quanto accelerare un suono per salire di `step` gradini: resta nella scala e si ferma tre ottave sopra la prima campana. */
export function climb(cue: Cue, step: number): number {
  const { from } = CUES[cue]
  if (from === undefined) return 1
  return 2 ** ((degree(Math.min(15, from + Math.max(0, Math.round(step)))) - degree(from)) / 12)
}

/** Dischetto di metallo: monete, chiavi, ganci. */
function clink(out: Buf, sr: number, at: number, semitones: number, a: number, d: number): void {
  const f = hz(semitones)
  for (const [r, amp, k] of [[1, 1, 1], [2.71, 0.45, 0.5], [4.9, 0.3, 0.3], [7.3, 0.15, 0.2]] as const) mode(out, sr, f * r, d * k, [at, a * amp], 0.3)
}

/** Polvere luminosa: tanti puntini acuti, tutti nella scala. */
function sparkle(out: Buf, sr: number, from: number, to: number, count: number, a: number): void {
  for (let i = 0; i < count; i++) {
    const x = i / count
    mode(out, sr, hz(degree(11 + Math.floor(6 * x + 4 * (white() * 0.5 + 0.5)))), 0.3, [from + (to - from) * x, a * (0.6 + 0.4 * white()) * (1 - 0.6 * x)], 2)
  }
}

/** I semitoni partono dal La a 440 Hz: -2 è il Sol della prima campana, 10 quello del diapason. */
export const CUES: Record<Cue, CueInfo> = {
  tap: { level: 0.02, length: 0.1, body: (o, sr) => wood(o, sr, 0, hz(10), 1, 0.05) },
  back: { level: 0.02, length: 0.12, body: (o, sr) => wood(o, sr, 0, hz(3), 1, 0.06) },
  deny: {
    level: 0.028, length: 0.25,
    body: (o, sr) => { for (const [at, a] of [[0, 1], [0.095, 0.7]] as const) { slide(o, sr, at, a * 0.4, 260, 190, 0.012, 0.08, 1); wood(o, sr, at, hz(-2), a, 0.05) } },
  },
  grab: {
    level: 0.025, length: 0.3,
    body: (o, sr) => { puff(o, sr, 0, 0.25, 900, 1.2, 0.08, 8, 2600); wood(o, sr, 0, hz(5), 0.6, 0.03); clink(o, sr, 0.03, 17, 0.35, 0.2) },
  },
  drop: {
    level: 0.034, length: 0.4,
    body: (o, sr) => { slide(o, sr, 0, 0.6, 270, 130, 0.02, 0.14, 1); wood(o, sr, 0, hz(-2), 0.8, 0.07); clink(o, sr, 0.03, 15, 0.3, 0.3) },
  },
  swap: {
    level: 0.035, length: 0.4,
    body: (o, sr) => { puff(o, sr, 0, 0.2, 500, 0.9, 0.2, 30, 1900); clink(o, sr, 0.02, 15, 0.5, 0.2); clink(o, sr, 0.12, 22, 0.5, 0.25); wood(o, sr, 0.12, hz(3), 0.5, 0.05) },
  },
  melt: {
    level: 0.045, length: 0.95,
    body: (o, sr) => {
      // Il metallo cola: tre voci che scendono a velocità diverse e si incontrano, poi cade la moneta.
      for (const [f, a, g] of [[hz(15), 0.6, 0.2], [hz(22), 0.35, 0.16], [hz(27), 0.2, 0.12]] as const) slide(o, sr, 0, a, f, hz(-9), g, 0.6, 15)
      puff(o, sr, 0, 0.1, 4200, 1.5, 0.4, 25, 1200)
      clink(o, sr, 0.5, 19, 0.6, 0.35)
    },
  },
  coin: { level: 0.045, length: 0.45, from: 7, body: (o, sr) => { clink(o, sr, 0, 15, 0.6, 0.15); clink(o, sr, 0.055, 15, 1, 0.35); clink(o, sr, 0.055, 27, 0.35, 0.2) } },
  tune: {
    level: 0.045, length: 0.5, from: -1,
    body: (o, sr) => {
      // La chiave gira di tre scatti. Con `step` = numero della campana (1..5) è un'ottava sopra di lei.
      for (let i = 0; i < 3; i++) wood(o, sr, i * 0.028, hz(7), 0.5 + 0.2 * i, 0.03)
      mode(o, sr, hz(7), 0.35, [0.06, 0.5], 4)
      mode(o, sr, hz(19), 0.2, [0.06, 0.2], 4)
    },
  },
  reroll: {
    level: 0.04, length: 0.5,
    body: (o, sr) => {
      puff(o, sr, 0, 0.16, 1200, 0.8, 0.3, 40, 3000)
      for (const [i, s] of [10, 15, 12, 17, 22, 19].entries()) { wood(o, sr, i * 0.045, hz(s), 0.6, 0.04); clink(o, sr, i * 0.045, s + 12, 0.12, 0.12) }
    },
  },
  rope: { level: 0.032, length: 0.5, body: creak },
  release: {
    level: 0.055, length: 0.6,
    body: (o, sr) => {
      slide(o, sr, 0, 0.55, 230, 92, 0.03, 0.26, 1)
      slide(o, sr, 0, 0.7, 620, 294, 0.02, 0.13, 1)
      wood(o, sr, 0, hz(-2), 0.7, 0.05)
      puff(o, sr, 0, 0.2, 420, 2.2, 0.38, 60, 1500)
    },
  },
  count: { level: 0.016, length: 0.12, from: 0, body: (o, sr) => { for (const [r, a, d] of [[1, 1, 0.09], [2, 0.4, 0.06], [4, 0.15, 0.03]] as const) mode(o, sr, hz(-2) * r, d, [0, a], 0.6) } },
  slam: {
    level: 0.08, length: 0.9,
    body: (o, sr) => {
      slide(o, sr, 0, 0.7, 185, 82, 0.03, 0.42, 1)
      slide(o, sr, 0, 0.8, 520, 262, 0.022, 0.2, 1)
      wood(o, sr, 0, hz(-9), 0.7, 0.07)
      puff(o, sr, 0, 0.16, 1500, 1, 0.09, 0.8, 600)
      sparkle(o, sr, 0.05, 0.4, 9, 0.12)
    },
    notes: [[0, 'big', 3, 0.6, -1], [0, 'gold', 1, 0.45], [0, 'gold', 3, 0.7], [0, 'gold', 5, 0.45], [0.02, 'gold', 6, 0.55]],
  },
  hour: {
    level: 0, length: 0,
    notes: [[0, 'silver', 4, 0.55], [0.11, 'silver', 5, 0.6], [0.22, 'gold', 6, 0.8], [0.22, 'gold', 3, 0.5], [0.22, 'big', 3, 0.45, -1], [0.3, 'cluster', 3, 0.22, 1]],
  },
  omen: {
    level: 0.045, length: 2.4, dark: true,
    body: (o, sr) => {
      for (const [s, a, rise, beat] of [[-24, 0.2, 200, 0.6], [-12, 0.35, 260, 1.1], [-5, 0.5, 340, 1.7], [-2, 0.5, 420, 2.3], [5, 0.4, 500, 3.1]] as const) mode(o, sr, hz(s), 2.4, [0, a], rise, beat)
      puff(o, sr, 0, 0.1, 500, 5, 1.8, 500, 1300)
      slide(o, sr, 0.35, 0.16, hz(19), hz(17), 0.45, 1.6, 160)
      slide(o, sr, 0.95, 0.12, hz(12), hz(10), 0.4, 1.4, 160)
    },
  },
  charm: {
    level: 0.03, length: 1.3,
    body: (o, sr) => sparkle(o, sr, 0, 0.95, 26, 1),
    notes: [[0, 'crystal', 3, 0.35], [0.065, 'crystal', 4, 0.35], [0.13, 'crystal', 5, 0.4], [0.195, 'crystal', 6, 0.45], [0.27, 'crystal', 3, 0.45, 1], [0.36, 'silver', 5, 0.4, 1], [0.36, 'gold', 3, 0.35]],
  },
  win: {
    level: 0.03, length: 1.8, at: 2.1,
    body: (o, sr) => sparkle(o, sr, 0, 1.4, 34, 1),
    notes: [
      [0, 'gold', 1, 0.7], [0.2, 'gold', 3, 0.7], [0.4, 'gold', 4, 0.7], [0.6, 'gold', 5, 0.8], [0.6, 'big', 3, 0.5, -1],
      [0.9, 'gold', 4, 0.6], [1.05, 'gold', 5, 0.7], [1.2, 'gold', 6, 0.85], [1.2, 'silver', 3, 0.5], [1.2, 'big', 1, 0.55, -1],
      [1.6, 'silver', 2, 0.6, 1], [1.8, 'silver', 6, 0.6], [2, 'gold', 3, 0.85, 1], [2, 'gold', 5, 0.6], [2, 'gold', 6, 0.6], [2, 'gold', 3, 0.5], [2, 'big', 3, 0.7, -1],
    ],
  },
  lose: {
    level: 0, length: 0,
    notes: [[0, 'musicbox', 5, 0.55], [0.34, 'musicbox', 4, 0.5], [0.68, 'musicbox', 3, 0.5], [1.1, 'musicbox', 1, 0.5], [1.1, 'bowl', 3, 0.45], [1.1, 'bowl', 5, 0.25, -1]],
  },
  unlock: {
    level: 0.03, length: 0.25,
    body: (o, sr) => { wood(o, sr, 0, hz(17), 0.6, 0.03); clink(o, sr, 0, 22, 0.3, 0.1); wood(o, sr, 0.08, hz(5), 1, 0.06); clink(o, sr, 0.08, 15, 0.4, 0.15) },
    notes: [[0.2, 'silver', 3, 0.5], [0.3, 'silver', 5, 0.55], [0.4, 'gold', 6, 0.75], [0.4, 'gold', 3, 0.4], [0.5, 'crystal', 3, 0.35, 1], [0.58, 'cluster', 5, 0.2, 1]],
  },
}

/** Corda in tensione: strappi sempre più fitti che fanno vibrare la canapa. */
function creak(out: Buf, sr: number): void {
  const kicks: number[] = []
  for (let t = 0; t < 0.36;) {
    kicks.push(t, (0.35 + t) * (1 + 0.5 * white()))
    t += (1 + 0.25 * white()) / (24 + 70 * t)
  }
  for (const [f, a, d] of [[330, 1, 0.05], [610, 0.8, 0.04], [1180, 0.5, 0.025], [2300, 0.25, 0.012]] as const) mode(out, sr, f, d, kicks.map((v, i) => (i % 2 ? v * a : v)), 0.6)
  puff(out, sr, 0, 0.12, 700, 0.8, 0.5, 150, 1200)
}

export function renderCue(cue: Cue, sr: number): Buf {
  const { level, length, body } = CUES[cue]
  const out = new Float32Array(Math.ceil(length * sr))
  seed[0] = 99
  body?.(out, sr)
  return finish(out, sr, level)
}

// ---------------------------------------------------------------- stanza, musica, notte

/** Riverbero di una piazzetta, un orecchio per volta: poche riflessioni, poi una coda che si fa sempre più scura. */
export const ROOM_SECONDS = 1.5
export function renderRoom(sr: number, side: number): Buf {
  const out = new Float32Array(Math.ceil(ROOM_SECONDS * sr)), n = out.length, tail = 0.2 * n
  seed[0] = 2024 + side
  for (const [i, ms] of (side ? [11, 19, 29, 43, 59] : [13, 23, 31, 47, 61]).entries()) out[Math.round((ms * sr) / 1000)] = (i % 2 ? -9 : 9) * 0.8 ** i
  const fall = Math.exp(-6.908 / (1.25 * sr)), open = 1 / (0.03 * sr), hp = (TAU * 190) / sr
  let env = 1, gate = 0, l1 = 0, l2 = 0, low = 0, sum = 0, dark = 0
  for (let i = 0; i < n; i++) {
    if (!(i & 63)) dark = 1 - Math.exp((-TAU * (900 + 4600 * Math.exp((-4 * i) / sr))) / sr)
    l1 += dark * (out[i]! + white() * env * gate - l1)
    l2 += dark * (l1 - l2)
    low += hp * (l2 - low)
    const v = (l2 - low) * Math.min(1, (n - 1 - i) / tail)
    out[i] = v
    sum += v * v
    env *= fall
    gate += (1 - gate) * open
  }
  const unit = 1 / Math.sqrt(sum)
  for (let i = 0; i < n; i++) out[i]! *= unit
  return out
}

/**
 * Tappeto per gli accordi: un Do centrale fatto di voci un poco scordate. Dura 8 secondi e si ripete senza cucitura, perché
 * ogni voce ci sta un numero intero di volte. Si disegna un secondo per volta: tutto insieme bloccherebbe il gioco.
 */
export const PAD_SECONDS = 8
export function renderPad(sr: number, side: number, second: number): Buf {
  const out = new Float32Array(sr)
  seed[0] = 11 + side
  for (const [i, a] of [1, 0.7, 0.46, 0.3, 0.2, 0.13, 0.08, 0.05].entries()) {
    for (const off of [-0.5, 0, 0.625]) {
      const f = Math.round((hz(-9) * (i + 1) + off * (1 + i * 0.3)) * PAD_SECONDS) / PAD_SECONDS
      wave(out, sr, f, a * (off ? 0.16 : 0.27), white() * Math.PI + TAU * f * second)
    }
  }
  return out
}

/** Sinusoide continua, con lo stesso trucco di `ring`. */
function wave(out: Buf, sr: number, f: number, a: number, phase: number): void {
  const w = (TAU * f) / sr, c = 2 * Math.cos(w)
  let y1 = a * Math.sin(phase), y2 = a * Math.sin(phase + w)
  for (let i = 0; i < out.length; i++) {
    out[i]! += y1
    const y = c * y2 - y1
    y1 = y2
    y2 = y
  }
}

/** Vento leggero, sei secondi che si richiudono su sé stessi. */
export function renderWind(sr: number): Buf {
  const n = 6 * sr, long = new Float32Array(n + sr)
  seed[0] = 77
  puff(long, sr, 0, 0.3, 460, 1.6, 1e9, 1)
  for (let i = 0; i < sr; i++) long[i] = long[i]! * Math.sqrt(i / sr) + long[n + i]! * Math.sqrt(1 - i / sr)
  return long.slice(0, n)
}

export type Call = 'swift' | 'cricket' | 'owl' | 'bird'

/** Un verso: tono che va da `f0` a `f1` con il volume a campana e, se serve, un trillo. */
function chirp(out: Buf, sr: number, at: number, a: number, f0: number, f1: number, d: number, trill = 0, rate = 0): void {
  const from = Math.round(at * sr), n = Math.min(out.length - from, Math.round(d * sr))
  for (let i = 0, p = 0; i < n; i++) {
    const x = i / n, t = i / sr
    p += (TAU * (f0 + (f1 - f0) * x + trill * Math.sin(TAU * rate * t))) / sr
    out[from + i]! += a * Math.sin(p) * Math.sin(Math.PI * x) ** 2
  }
}

/** Gli abitanti della notte. `take` sceglie una variante. */
export function renderCall(call: Call, take: number, sr: number): Buf {
  const out = new Float32Array(Math.ceil({ swift: 1.7, cricket: 0.42, owl: 2.7, bird: 1.9 }[call] * sr))
  seed[0] = 1000 + take * 17
  // Semi vicini danno primi numeri simili: si saltano.
  for (let i = 0; i < 9; i++) white()
  const any = (a: number, b: number) => a + (b - a) * (white() * 0.5 + 0.5)
  if (call === 'swift') {
    // Rondoni al tramonto: due strida lontane che si rincorrono.
    for (let i = 0, t = 0; i < 2 + (take % 2); i++, t += any(0.18, 0.34)) chirp(out, sr, t, any(0.5, 1), any(4600, 5200), any(4000, 4500), any(0.35, 0.55), any(260, 380), any(34, 44))
  } else if (call === 'cricket') {
    for (let i = 0; i < 4; i++) chirp(out, sr, i * 0.031, 0.6 + 0.13 * i, 4350 + take * 170, 4300 + take * 170, 0.022)
  } else if (call === 'owl') {
    // Assiolo: un «chiù» in Mi, solo. Oppure un allocco lontano sul La.
    if (take % 2) chirp(out, sr, 0, 1, hz(19) * 1.012, hz(19) * 0.985, 0.26)
    else for (const [at, d] of [[0, 0.5], [0.85, 0.16], [1.08, 0.16], [1.3, 0.8]] as const) { chirp(out, sr, at, 1, hz(0) * 0.985, hz(0), d, 5, 6); chirp(out, sr, at, 0.12, hz(12) * 0.985, hz(12), d) }
  } else {
    // Uccellini dell'alba: un motivo di poche note, ripetuto con piccole differenze.
    const motif = Array.from({ length: 2 + (take % 3) }, () => [any(2700, 4800), any(0.75, 1.35), any(0.045, 0.11)] as const)
    for (let t = 0, i = 0; t < 1.15; i++) {
      const [f, bendBy, d] = motif[i % motif.length]!
      chirp(out, sr, t, any(0.5, 1), f, f * bendBy, d, i % 3 ? 0 : 120, 45)
      t += d + any(0.03, 0.08) + (i % motif.length === motif.length - 1 ? 0.09 : 0)
    }
  }
  // Arriva da lontano: ogni passaggio raddoppia i rimbalzi sulle facciate.
  for (const [ms, a] of [[61, 0.3], [97, 0.25], [149, 0.2]] as const) {
    const lag = Math.round((ms * sr) / 1000)
    for (let i = out.length - 1; i >= lag; i--) out[i]! += a * out[i - lag]!
  }
  return finish(out, sr, 0.1)
}

/** Curva finale: sotto 0.7 non tocca nulla, sopra piega dolcemente e non supera mai 0.95. */
export function softClip(x: number): number {
  const a = Math.abs(x)
  return a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25))
}
