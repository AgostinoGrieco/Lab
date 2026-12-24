// Un salvataggio può arrivare rovinato: si controlla pezzo per pezzo prima di usarlo, così non blocca mai il gioco.
import { BELLS } from './bells.ts'
import { CHARMS } from './charms.ts'
import { newProfile, type Prize, type Profile } from './meta.ts'
import { LEVELS, OMEN_EASE, type Run } from './run.ts'
import { TOWERS, type TowerId } from './tower.ts'

type Loose = Record<string, unknown>
const obj = (x: unknown): x is Loose => !!x && typeof x === 'object' && !Array.isArray(x)
const nums = (x: unknown, ...keys: string[]): x is Loose => obj(x) && keys.every((k) => Number.isFinite(x[k]))
const list = (x: unknown, ok: (v: unknown) => boolean): x is unknown[] => Array.isArray(x) && x.every(ok)
const within = (table: object) => (x: unknown): boolean => typeof x === 'string' && Object.hasOwn(table, x)
const isBell = within(BELLS), isCharm = within(CHARMS), isOmen = within(OMEN_EASE), isTower = within(TOWERS)
const between = (x: unknown, a: number, b: number): x is number => Number.isInteger(x) && (x as number) >= a && (x as number) <= b
const bell = (x: unknown) => x === null || (nums(x, 'id', 'grown', 'rings') && isBell(x.kind) && between(x.note, 1, 5))

export function goodRun(x: unknown): x is Run {
  return nums(x, 'hour', 'target', 'score', 'bronze', 'free', 'moves', 'frozen', 'nextId') && x.v === 1 && isTower(x.tower) && between(x.level, 1, LEVELS)
    && ['play', 'charm', 'won', 'lost'].includes(x.phase as string)
    && list(x.slots, bell) && x.slots.length === TOWERS[x.tower as TowerId].hooks.length && list(x.offer, bell)
    && list(x.charms, isCharm) && list(x.charmOffer, isCharm) && list(x.pulled, Number.isInteger) && list(x.crows, Number.isInteger)
    && (x.omen === null || isOmen(x.omen)) && obj(x.omens) && Object.values(x.omens).every(isOmen)
    && nums(x.rng, 's') && obj(x.pool) && list(x.pool.bells, isBell) && list(x.pool.charms, isCharm)
    && nums(x.stats, 'total', 'best', 'longest', 'topMult', 'pulls', 'rings', 'moves', 'melted', 'oneRope', 'spent') && list(x.stats.bestRings, (r) => nums(r, 'note') && isBell(r.kind))
}

/** Tiene tutto ciò che è sano e rimette il resto come all'inizio. */
export function mendProfile(x: unknown): Profile {
  const p = newProfile()
  if (!obj(x) || x.v !== 1) return p
  const words = (v: unknown, ok: (s: string) => boolean = () => true) => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : [])
  const prize = (s: string) => isBell(s) || isCharm(s) || isTower(s)
  for (const k of ['got', 'fresh', 'tonight'] as const) p[k] = words(x[k], prize) as Prize[]
  for (const k of ['seen', 'tips'] as const) p[k] = words(x[k])
  for (const k of ['dawns', 'nights'] as const) if (between(x[k], 0, 1e9)) p[k] = x[k]
  if (between(x.level, 1, LEVELS)) p.level = x.level
  if (obj(x.won)) for (const [t, n] of Object.entries(x.won)) if (isTower(t) && between(n, 1, LEVELS)) p.won[t as TowerId] = n
  if (obj(x.best)) for (const k of Object.keys(p.best) as (keyof Profile['best'])[]) { const n = x.best[k]; if (Number.isFinite(n)) p.best[k] = n as number }
  if (obj(x.daily)) for (const [day, d] of Object.entries(x.daily)) if (nums(d, 'hour', 'score', 'tries')) p.daily[day] = { hour: d.hour as number, score: d.score as number, tries: d.tries as number, dawn: d.dawn === true }
  if (obj(x.last) && isTower(x.last.tower) && between(x.last.level, 1, LEVELS)) p.last = { tower: x.last.tower as TowerId, level: x.last.level }
  return p
}
