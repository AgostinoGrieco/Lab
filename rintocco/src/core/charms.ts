import type { CharmId } from './types.ts'
import type { Rarity } from './bells.ts'

export interface CharmInfo { rarity: Rarity; k: number; start: boolean }

export const CHARMS: Record<CharmId, CharmInfo> = {
  wind: { rarity: 2, k: 1, start: true },
  octave: { rarity: 2, k: 0, start: true },
  unison: { rarity: 2, k: 0, start: true },
  staircase: { rarity: 2, k: 4, start: true },
  firstrope: { rarity: 1, k: 6, start: true },
  lastrope: { rarity: 2, k: 2, start: true },
  fullhouse: { rarity: 3, k: 2, start: true },
  lows: { rarity: 1, k: 12, start: true },
  highs: { rarity: 1, k: 1, start: true },
  space: { rarity: 1, k: 4, start: true },
  crowd: { rarity: 2, k: 4, start: false },
  steady: { rarity: 1, k: 2, start: true },
  craft: { rarity: 1, k: 1, start: true },
  summit: { rarity: 2, k: 3, start: false },
  cellar: { rarity: 1, k: 10, start: true },
  valley: { rarity: 2, k: 2, start: false },
  overture: { rarity: 2, k: 2, start: true },
  nocturne: { rarity: 2, k: 8, start: false },
  collector: { rarity: 2, k: 1, start: false },
  marathon: { rarity: 2, k: 10, start: false },
  thrift: { rarity: 1, k: 3, start: false },
  descent: { rarity: 2, k: 8, start: false },
  twins: { rarity: 2, k: 2, start: false },
  solo: { rarity: 3, k: 3, start: false },
}
export const CHARM_IDS = Object.keys(CHARMS) as CharmId[]
export const MAX_CHARMS = 5
