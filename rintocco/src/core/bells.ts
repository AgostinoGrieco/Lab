import type { Bell, BellKind, Scene } from './types.ts'

export type Rarity = 1 | 2 | 3
export interface BellInfo {
  rarity: Rarity
  reach: number
  value: number
  /** Numero usato nei testi e nelle regole. */
  k: number
  /** Da subito, oppure da sbloccare con un'impresa. */
  start: boolean
}

export const BELLS: Record<BellKind, BellInfo> = {
  plain: { rarity: 1, reach: 1, value: 10, k: 0, start: true },
  big: { rarity: 1, reach: 2, value: 12, k: 2, start: true },
  cow: { rarity: 1, reach: 1, value: 5, k: 5, start: true },
  cluster: { rarity: 1, reach: 1, value: 4, k: 7, start: true },
  vane: { rarity: 1, reach: 1, value: 0, k: 6, start: true },
  silver: { rarity: 1, reach: 1, value: 5, k: 2, start: true },
  gold: { rarity: 2, reach: 1, value: 45, k: 0, start: true },
  hermit: { rarity: 2, reach: 2, value: 6, k: 70, start: true },
  choir: { rarity: 2, reach: 1, value: 0, k: 9, start: true },
  echo: { rarity: 2, reach: 1, value: 8, k: 0, start: true },
  fork: { rarity: 2, reach: 1, value: 8, k: 0, start: true },
  hour: { rarity: 2, reach: 1, value: 0, k: 6, start: false },
  crystal: { rarity: 2, reach: 1, value: 5, k: 3, start: false },
  twin: { rarity: 2, reach: 1, value: 8, k: 0, start: true },
  chimes: { rarity: 2, reach: 1, value: 6, k: 0, start: false },
  bowl: { rarity: 2, reach: 1, value: 6, k: 6, start: false },
  alarm: { rarity: 3, reach: 1, value: 8, k: 0, start: false },
  musicbox: { rarity: 3, reach: 1, value: 12, k: 0, start: false },
  gong: { rarity: 3, reach: 0, value: 20, k: 2, start: true },
  cracked: { rarity: 3, reach: 1, value: 8, k: 6, start: false },
  pendulum: { rarity: 3, reach: 1, value: 15, k: 0, start: false },
}
export const BELL_KINDS = Object.keys(BELLS) as BellKind[]

/** Quanto vale una campana quando suona, prima dei talismani. */
export function bellValue(b: Bell, hook: number, s: Scene): number {
  const info = BELLS[b.kind]
  let v = info.value + b.grown
  if (b.kind === 'cluster' || b.kind === 'hermit') {
    let close = 0
    for (const j of s.tower.near[hook]!) if (s.slots[j]) close++
    if (b.kind === 'cluster') v += info.k * close
    else if (close === 0) v += info.k - info.value
  } else if (b.kind === 'vane') v += info.k * (s.tower.rows - s.tower.hooks[hook]!.row)
  else if (b.kind === 'choir') {
    let same = 0
    for (const o of s.slots) if (o && o.note === b.note && o.kind !== 'fork') same++
    v += info.k * same
  } else if (b.kind === 'hour') v += info.k * s.hour
  return v
}

export function bellReach(b: Bell): number {
  return BELLS[b.kind].reach
}
