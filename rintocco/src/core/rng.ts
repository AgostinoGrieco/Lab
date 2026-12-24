// Generatore casuale riproducibile: stesso seme, stessa partita. Lo stato è un solo intero, quindi si salva con la partita.
export interface Rng { s: number }

export function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  return (h ^ (h >>> 15)) >>> 0
}

export function makeRng(seed: number | string): Rng {
  return { s: typeof seed === 'string' ? hashSeed(seed) : seed >>> 0 }
}

/** Numero in [0, 1). */
export function next(r: Rng): number {
  r.s = (r.s + 0x6d2b79f5) >>> 0
  let t = r.s
  t = Math.imul(t ^ (t >>> 15), 1 | t)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Intero in [0, n). */
export function int(r: Rng, n: number): number {
  return Math.floor(next(r) * n)
}

export function pick<T>(r: Rng, list: readonly T[]): T {
  return list[int(r, list.length)]!
}

export function weighted<T>(r: Rng, list: readonly T[], weight: (item: T) => number): T {
  let total = 0
  for (const item of list) total += weight(item)
  let x = next(r) * total
  for (const item of list) {
    x -= weight(item)
    if (x < 0) return item
  }
  return list[list.length - 1]!
}

export function shuffle<T>(r: Rng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(r, i + 1)
    const a = list[i]!
    list[i] = list[j]!
    list[j] = a
  }
  return list
}
