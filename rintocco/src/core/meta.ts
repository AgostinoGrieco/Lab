// Ciò che resta fra una notte e l'altra: sblocchi, primati, notte del giorno, preferenze.
import { BELLS, BELL_KINDS } from './bells.ts'
import { CHARMS, CHARM_IDS } from './charms.ts'
import { HOURS, LEVELS, newRun, type Run } from './run.ts'
import { TOWER_IDS, TOWERS, type TowerId } from './tower.ts'
import type { BellKind, CharmId, Pull } from './types.ts'

export type Goal =
  | { type: 'hour'; n: number } | { type: 'chain'; n: number } | { type: 'mult'; n: number } | { type: 'score'; n: number }
  | { type: 'melt'; n: number } | { type: 'dawn'; n: number } | { type: 'bronze'; n: number } | { type: 'fall'; n: number }
  | { type: 'hung'; n: number } | { type: 'top'; n: number } | { type: 'onerope'; n: number } | { type: 'kinds'; n: number }
  | { type: 'split'; n: number } | { type: 'few'; n: number }

export type Prize = BellKind | CharmId | TowerId
/** Un'impresa per ogni cosa da sbloccare, dalla più facile alla più difficile. */
export const FEATS: { prize: Prize; goal: Goal }[] = [
  { prize: 'hour', goal: { type: 'hour', n: 3 } },
  { prize: 'crystal', goal: { type: 'mult', n: 10 } },
  { prize: 'thrift', goal: { type: 'bronze', n: 10 } },
  { prize: 'crowd', goal: { type: 'hung', n: 12 } },
  { prize: 'bowl', goal: { type: 'chain', n: 12 } },
  { prize: 'descent', goal: { type: 'fall', n: 5 } },
  { prize: 'nocturne', goal: { type: 'hour', n: 7 } },
  { prize: 'summit', goal: { type: 'top', n: 3 } },
  { prize: 'cracked', goal: { type: 'melt', n: 6 } },
  { prize: 'collector', goal: { type: 'kinds', n: 8 } },
  { prize: 'marathon', goal: { type: 'chain', n: 18 } },
  { prize: 'faro', goal: { type: 'hour', n: 9 } },
  { prize: 'chimes', goal: { type: 'score', n: 5000 } },
  { prize: 'twins', goal: { type: 'split', n: 2 } },
  { prize: 'valley', goal: { type: 'onerope', n: 3 } },
  { prize: 'solo', goal: { type: 'few', n: 6 } },
  { prize: 'alarm', goal: { type: 'chain', n: 25 } },
  { prize: 'mulino', goal: { type: 'dawn', n: 1 } },
  { prize: 'musicbox', goal: { type: 'mult', n: 50 } },
  { prize: 'pendulum', goal: { type: 'dawn', n: 2 } },
  { prize: 'teatro', goal: { type: 'dawn', n: 3 } },
]

export interface Profile {
  v: 1
  got: Prize[]
  /** Premi non ancora guardati nella collezione. */
  fresh: Prize[]
  /** Premi vinti nella notte in corso, da mostrare alla fine. */
  tonight: Prize[]
  /** Campane e talismani già visti in partita. */
  seen: string[]
  tips: string[]
  dawns: number
  nights: number
  level: number
  /** Livello più alto vinto per ogni torre. */
  won: Partial<Record<TowerId, number>>
  best: { hour: number; score: number; pull: number; chain: number; mult: number }
  daily: Record<string, { hour: number; score: number; dawn: boolean; tries: number }>
  last: { tower: TowerId; level: number }
}

export function newProfile(): Profile {
  return {
    v: 1, got: [], fresh: [], tonight: [], seen: [], tips: [], dawns: 0, nights: 0, level: 1, won: {},
    best: { hour: 0, score: 0, pull: 0, chain: 0, mult: 0 }, daily: {}, last: { tower: 'campanile', level: 1 },
  }
}

export const isTower = (p: Prize): p is TowerId => (TOWER_IDS as string[]).includes(p)
export const ownsBell = (p: Profile, k: BellKind) => BELLS[k].start || p.got.includes(k)
export const ownsCharm = (p: Profile, c: CharmId) => CHARMS[c].start || p.got.includes(c)
export const ownsTower = (p: Profile, t: TowerId) => t === 'campanile' || p.got.includes(t)

/** Ciò che è successo in una tirata, per le imprese. */
function reached(g: Goal, run: Run, p: Pull | null, dawns: number): boolean {
  const st = run.stats
  switch (g.type) {
    case 'hour': return run.hour >= g.n
    case 'chain': return st.longest >= g.n
    case 'mult': return st.topMult >= g.n
    case 'score': return st.best >= g.n
    case 'melt': return st.melted >= g.n
    case 'dawn': return dawns >= g.n
    case 'bronze': return run.bronze >= g.n
    case 'hung': return run.slots.filter(Boolean).length >= g.n
    case 'onerope': return st.oneRope >= g.n
    case 'few': return !!p && p.cleared && p.bells <= g.n && p.hour >= 4
    case 'top': return !!p && new Set(p.rings.filter((r) => TOWERS[run.tower].hooks[r.hook]!.row === 0).map((r) => r.hook)).size >= g.n
    case 'kinds': return !!p && new Set(p.kinds).size >= g.n
    case 'split': return !!p && p.rings.filter((r) => !r.again && run.slots[r.hook]?.kind === 'twin').length >= g.n
    case 'fall': {
      let row = 0
      for (const [i, r] of (p?.rings ?? []).entries()) {
        if (r.again) continue
        row = i > 0 && r.note < p!.rings[i - 1]!.note ? row + 1 : 0
        if (row >= g.n - 1) return true
      }
      return false
    }
  }
}

/** Da chiamare dopo ogni corda e a fine notte. Restituisce i premi appena vinti. */
export function award(profile: Profile, run: Run, p: Pull | null): Prize[] {
  const now: Prize[] = []
  for (const f of FEATS) {
    if (profile.got.includes(f.prize) || !reached(f.goal, run, p, profile.dawns)) continue
    profile.got.push(f.prize)
    profile.fresh.push(f.prize)
    profile.tonight.push(f.prize)
    now.push(f.prize)
  }
  return now
}

/** L'alba: si apre il livello successivo. Rivincere la stessa notte del giorno non conta. */
export function dawn(profile: Profile, run: Run): boolean {
  if (run.daily && profile.daily[run.daily]?.dawn) return false
  profile.dawns++
  profile.won[run.tower] = Math.max(profile.won[run.tower] ?? 0, run.level)
  if (run.daily) { profile.daily[run.daily] = { ...(profile.daily[run.daily] ?? { hour: 0, score: 0, tries: 1 }), dawn: true }; return false }
  if (run.level < profile.level || profile.level >= LEVELS) return false
  profile.level++
  return (run.levelUp = true)
}

/** Primati della partita. Restituisce quali sono nuovi. */
export function record(profile: Profile, run: Run): (keyof Profile['best'])[] {
  const now = { hour: run.hour, score: run.stats.total, pull: run.stats.best, chain: run.stats.longest, mult: run.stats.topMult }
  const fresh: (keyof Profile['best'])[] = []
  for (const k of Object.keys(now) as (keyof typeof now)[]) if (now[k] > profile.best[k]) { profile.best[k] = now[k]; fresh.push(k) }
  if (run.daily) {
    const d = profile.daily[run.daily] ?? { hour: 0, score: 0, dawn: false, tries: 0 }
    d.hour = Math.max(d.hour, Math.min(run.hour, HOURS))
    d.score = Math.max(d.score, run.stats.total)
    d.dawn ||= run.phase === 'won' || run.endless
    profile.daily[run.daily] = d
  }
  return fresh
}

export function startNight(profile: Profile, seed: string, tower: TowerId, level: number): Run {
  profile.nights++
  profile.tonight = []
  profile.last = { tower, level }
  return newRun({ seed, tower, level, bells: BELL_KINDS.filter((k) => ownsBell(profile, k)), charms: CHARM_IDS.filter((c) => ownsCharm(profile, c)) })
}

/** Giorno sul calendario del telefono: AAAA-MM-GG. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** La notte del giorno: uguale per tutti, con tutte le campane e tutti i talismani, su una torre diversa ogni giorno. */
export function dailyNight(profile: Profile, day: string): Run {
  const d = (profile.daily[day] ??= { hour: 0, score: 0, dawn: false, tries: 0 })
  d.tries++
  profile.nights++
  profile.tonight = []
  return newRun({ seed: `giorno ${day}`, tower: dailyTower(day), level: 1, daily: day, bells: [...BELL_KINDS], charms: [...CHARM_IDS] })
}

export function dailyTower(day: string): TowerId {
  const [y, m, g] = day.split('-').map(Number) as [number, number, number]
  return TOWER_IDS[Math.floor(Date.UTC(y, m - 1, g) / 864e5) % TOWER_IDS.length]!
}

/** La melodia in puntini colorati, da condividere. */
export function melodyDots(rings: { note: number }[], max = 24): string {
  const dots = ['🔴', '🟠', '🟢', '🔵', '🟣', '⭐']
  const s = rings.slice(0, max).map((r) => dots[r.note - 1]!).join('')
  return rings.length > max ? `${s}…` : s
}
