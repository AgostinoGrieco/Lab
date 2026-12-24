// I colori della notte: dal tramonto all'alba. Ogni ora sta fra due tappe.
import { hex, mix3, type Rgb } from './gl.ts'
import type { Light } from './bellpass.ts'

export const NOTE_HEX = ['#e5482d', '#f29a1f', '#2fa66a', '#2c7be0', '#8a4fd3'] as const
export const NOTE_RGB: Rgb[] = NOTE_HEX.map(hex)
/** Gli stessi colori per il pennello 2D, che non passa dalla luce. */
export const srgb = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb
export const NOTE_FLAT: Rgb[] = NOTE_HEX.map(srgb)
/** Colore di una campana senza numero (diapason). */
export const NEUTRAL: Rgb = hex('#d9c7a8')

interface Stop { t: number; sky: string[]; town: string[]; post: string[]; cloud: string; key: string; rim: string; night: number; sun: [number, number, number]; moon: number }

/** `sky`: 5 colori dall'alto in basso. `town`: lontano, medio, vicino. `sun`: x, y (frazioni dello schermo), forza. */
const STOPS: Stop[] = [
  { t: 0, sky: ['#4b2a7b', '#a8427f', '#f4735e', '#ffb36b', '#ffd9a0'], town: ['#dd6a62', '#8d3568', '#4c2154'], post: ['#3a1a45', '#6d3a68'], cloud: '#ffd2a0', key: '#ffe9cf', rim: '#ffb0a0', night: 0, sun: [0.74, 0.7, 1], moon: 0 },
  { t: 0.22, sky: ['#2b1c63', '#6b2f86', '#c24c82', '#ef7c6b', '#ffb98a'], town: ['#b04d78', '#6c2c6b', '#371a50'], post: ['#2b1642', '#573066'], cloud: '#f08f86', key: '#ffd9c4', rim: '#e0a0ff', night: 0.35, sun: [0.8, 0.86, 0.35], moon: 0.25 },
  { t: 0.5, sky: ['#0c1140', '#1c2268', '#383a8f', '#6551a5', '#9a74b8'], town: ['#4a4490', '#2c2868', '#171540'], post: ['#14123a', '#343170'], cloud: '#7f79c8', key: '#dbe2ff', rim: '#9fb6ff', night: 1, sun: [0.8, 1.1, 0], moon: 1 },
  { t: 0.76, sky: ['#101c4e', '#2a3c7a', '#5e60a6', '#ab7cb0', '#eda3a0'], town: ['#7d6aa8', '#443a7c', '#221d50'], post: ['#1a1845', '#40396f'], cloud: '#c79cc4', key: '#ffe3e6', rim: '#a9c4ff', night: 0.75, sun: [0.24, 1.05, 0], moon: 0.7 },
  { t: 0.93, sky: ['#234487', '#6278b8', '#cf96b6', '#ffb494', '#ffdca4'], town: ['#c98799', '#7f4d80', '#40265c'], post: ['#2c2352', '#5f4a7c'], cloud: '#ffd3bd', key: '#fff0dc', rim: '#ffc7b0', night: 0.15, sun: [0.25, 0.84, 0.6], moon: 0.1 },
  { t: 1, sky: ['#2c6db8', '#7fbfe4', '#ffe9c0', '#ffd08f', '#ffae7c'], town: ['#eaa07f', '#b4627a', '#6a3764'], post: ['#4a2d5c', '#8a5f86'], cloud: '#fffaf0', key: '#fff8e8', rim: '#fff0d0', night: 0, sun: [0.27, 0.62, 1.25], moon: 0 },
]

export interface Mood { sky: Rgb[]; town: Rgb[]; post: Rgb[]; cloud: Rgb; night: number; sun: [number, number, number]; moon: number; light: Light; css: { top: string; low: string } }

export function moodAt(t: number): Mood {
  const x = Math.min(1, Math.max(0, t))
  let i = 0
  while (i < STOPS.length - 2 && x > STOPS[i + 1]!.t) i++
  const a = STOPS[i]!, b = STOPS[i + 1]!, raw = (x - a.t) / (b.t - a.t), k = raw * raw * (3 - 2 * raw)
  const m = (p: string, q: string) => mix3(srgb(p), srgb(q), k)
  const n = (p: number, q: number) => p + (q - p) * k
  const l = (p: string, q: string) => mix3(hex(p), hex(q), k)
  const sky = a.sky.map((c, j) => m(c, b.sky[j]!))
  const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`
  const lift = (c: Rgb, by: number): Rgb => c.map((v) => v + by) as Rgb
  return {
    sky, town: a.town.map((c, j) => m(c, b.town[j]!)), post: a.post.map((c, j) => m(c, b.post[j]!)), cloud: m(a.cloud, b.cloud),
    night: n(a.night, b.night), sun: [n(a.sun[0], b.sun[0]), n(a.sun[1], b.sun[1]), n(a.sun[2], b.sun[2])], moon: n(a.moon, b.moon),
    light: {
      // Le campane riflettono il cielo vero di quell'ora, un po' schiarito perché i colori restino leggibili di notte.
      zenith: lift(l(a.sky[1]!, b.sky[1]!), 0.16), horizon: lift(l(a.sky[3]!, b.sky[3]!), 0.1), ground: lift(l(a.town[1]!, b.town[1]!), 0.03),
      key: l(a.key, b.key), rim: l(a.rim, b.rim),
    },
    css: { top: css(sky[0]!), low: css(sky[4]!) },
  }
}
