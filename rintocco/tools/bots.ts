// Giocatori finti per tarare la difficoltà.
// Uso: node tools/bots.ts [--level 1] [--n 40] [--bots caso,principiante,attento,esperto] [--tower campanile] [--all]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { BELLS, BELL_KINDS } from '../src/core/bells.ts'
import { CHARMS, CHARM_IDS } from '../src/core/charms.ts'
import { pull } from '../src/core/ring.ts'
import { int, makeRng, next, shuffle, type Rng } from '../src/core/rng.ts'
import * as R from '../src/core/run.ts'
import type { TowerId } from '../src/core/tower.ts'
import type { Bell, CharmId, Scene } from '../src/core/types.ts'

export type BotName = 'caso' | 'principiante' | 'attento' | 'esperto'
/** Quante possibilità guarda ogni giocatore prima di decidere. */
const SKILL: Record<BotName, { hang: number; move: number; rolls: number; spend: boolean }> = {
  caso: { hang: 1, move: 0, rolls: 0, spend: false },
  principiante: { hang: 6, move: 4, rolls: 0, spend: false },
  attento: { hang: 24, move: 40, rolls: 1, spend: true },
  esperto: { hang: Infinity, move: Infinity, rolls: 2, spend: true },
}

export interface Result {
  bot: BotName; won: boolean; hour: number; total: number; best: number
  margins: number[]; bells: Record<string, number>; charms: CharmId[]; offered: Record<string, number>; charmOffered: CharmId[]
  ropes: number[]; lengths: number[]; bronze: number
  mults: number[]
  /** Somma delle corde di ogni ora, misurata prima di tirare. */
  power: number[]
}

function outlook(run: R.Run): number {
  // Somma delle corde disponibili, con un piccolo premio per la migliore (chiude l'ora prima e lascia bronzo).
  const s = R.scene(run)
  let sum = 0, top = 0
  for (let r = 0; r < R.ROPES; r++) {
    if (run.omen === 'brokenrope' && r === 1) continue
    const v = pull({ ...s, pulled: Math.min(2, run.pulled.length + r) }, r).score
    sum += v
    if (v > top) top = v
  }
  return sum + top
}

function some<T>(rng: Rng, list: T[], n: number): T[] {
  return n >= list.length ? list : shuffle(rng, [...list]).slice(0, n)
}

function potential(b: Bell): number {
  // Valore futuro che il conto di adesso non vede.
  if (b.kind === 'cow') return 30
  return 0
}

/** Con `free` non si può perdere: serve a misurare quanto cresce la torre ora per ora. `watch` vede la partita a ogni bivio. */
export function play(bot: BotName, o: R.NewRun, free = false, watch?: (run: R.Run, when: 'hour' | 'pull' | 'charm') => void): Result {
  const sk = SKILL[bot]
  const run = R.newRun(o)
  const rng = makeRng(`${o.seed}-${bot}`)
  const res: Result = { bot, won: false, hour: 0, total: 0, best: 0, margins: [], bells: {}, charms: [], offered: {}, charmOffered: [], ropes: [], lengths: [], bronze: 0, power: [], mults: [] }
  while (run.phase === 'play' || run.phase === 'charm') {
    if (run.phase === 'charm') {
      watch?.(run, 'charm')
      res.charmOffered.push(...run.charmOffer)
      let best = 0, top = -1
      if (bot === 'caso') best = int(rng, run.charmOffer.length)
      else run.charmOffer.forEach((c, i) => {
        run.charms.push(c)
        const v = outlook(run) * (0.9 + 0.2 * next(rng)) * ((c === 'craft' || c === 'nocturne') ? 1.25 : 1)
        run.charms.pop()
        if (v > top) { top = v; best = i }
      })
      R.takeCharm(run, best)
      continue
    }
    const hour = run.hour
    watch?.(run, 'hour')
    for (const b of run.offer) if (b) res.offered[b.kind] = (res.offered[b.kind] ?? 0) + 1
    // Appende la campana migliore fra quelle che riesce a immaginare.
    let rolls = sk.rolls
    while (run.free > 0) {
      const base = outlook(run)
      let spots = run.slots.flatMap((b, i) => (b ? [] : [i]))
      if (!spots.length) spots = run.slots.map((_, i) => i)
      const all = run.offer.flatMap((_, i) => spots.map((h) => [i, h] as const))
      let top = -Infinity, pick = all[0]!
      for (const c of some(rng, all, sk.hang)) {
        const b = run.offer[c[0]]!, old = run.slots[c[1]]!
        run.slots[c[1]] = b
        const v = outlook(run) + potential(b) * run.hour
        run.slots[c[1]] = old
        if (v > top) { top = v; pick = c }
      }
      if (rolls > 0 && run.bronze >= 3 && top < base * 1.18) {
        rolls--
        R.reroll(run)
        for (const b of run.offer) if (b) res.offered[b.kind] = (res.offered[b.kind] ?? 0) + 1
        continue
      }
      const kind = run.offer[pick[0]]!.kind
      R.hang(run, pick[0], pick[1])
      res.bells[kind] = (res.bells[kind] ?? 0) + 1
    }
    if (sk.spend && run.bronze >= R.COST.another + 2) {
      const base = outlook(run)
      const spots = run.slots.flatMap((b, i) => (b ? [] : [i]))
      const all = run.offer.flatMap((b, i) => (b ? spots.map((h) => [i, h] as const) : []))
      let top = base * 1.12, best: readonly [number, number] | null = null
      for (const c of some(rng, all, sk.hang)) {
        run.slots[c[1]] = run.offer[c[0]]!
        const v = outlook(run)
        run.slots[c[1]] = null
        if (v > top) { top = v; best = c }
      }
      if (best) {
        const kind = run.offer[best[0]]!.kind
        if (R.hang(run, best[0], best[1])) res.bells[kind] = (res.bells[kind] ?? 0) + 1
      }
    }
    const improve = (paid: boolean): boolean => {
      const base = outlook(run)
      const have = run.slots.flatMap((b, i) => (b ? [i] : []))
      const all = have.flatMap((a) => run.slots.map((_, b) => [a, b] as const).filter(([x, y]) => x !== y && (!run.slots[y] || y > x)))
      let top = base * (paid ? 1.25 : 1.02), best: readonly [number, number] | null = null
      for (const m of some(rng, all, sk.move)) {
        const a = run.slots[m[0]]!, b = run.slots[m[1]]!
        run.slots[m[0]] = b; run.slots[m[1]] = a
        const v = outlook(run)
        run.slots[m[0]] = a; run.slots[m[1]] = b
        if (v > top) { top = v; best = m }
      }
      return !!best && R.move(run, best[0], best[1])
    }
    while (sk.move && run.moves > 0 && improve(false));
    if (sk.spend) while (run.bronze >= 6 && R.moveCost(run) === R.COST.move && improve(true));
    {
      const s = R.scene(run)
      let sum = 0
      for (let r = 0; r < R.ROPES; r++) if (R.ropeCost(run, r) === 0) sum += pull({ ...s, pulled: r }, r).score
      res.power.push(sum)
      if (free) run.target = Math.max(1, Math.round(sum * 0.6))
    }
    watch?.(run, 'pull')
    // Tira: prima la corda migliore.
    while (run.phase === 'play' && run.hour === hour) {
      let best = -1, top = -1
      for (let r = 0; r < R.ROPES; r++) {
        if (R.ropeCost(run, r) > run.bronze) continue
        const v = bot === 'caso' ? next(rng) : pull(R.scene(run), r).score / (R.ropeCost(run, r) ? 1.01 : 1)
        if (v > top) { top = v; best = r }
      }
      if (best < 0) {
        // Corde finite: fonde campane finché ne può tirare un'altra. Chi inizia non si accorge che servirebbe anche una mossa.
        const hung = run.slots.flatMap((b, i) => (b ? [i] : [])), way = R.rescue(run)
        if (bot === 'caso') { R.melt(run, hung[int(rng, hung.length)]!); continue }
        if (!way) { R.surrender(run); break }
        if (bot !== 'principiante') for (const [a, b] of way.moves) R.move(run, a, b)
        for (const i of way.melt) R.melt(run, i)
        continue
      }
      const p = R.ring(run, best)!
      res.lengths.push(p.rings.length)
      res.mults.push(p.mult)
      res.ropes.push(hour)
    }
    res.margins.push((run.phase as string) === 'lost' ? run.score / run.target : 1)
  }
  res.won = run.phase === 'won'
  res.hour = run.hour
  res.total = run.stats.total
  res.best = run.stats.best
  res.charms = run.charms
  res.bronze = run.bronze
  return res
}

interface Job { bots: BotName[]; from: number; to: number; level: number; tower: TowerId; all: boolean; free: boolean }

function work(j: Job): Result[] {
  const out: Result[] = []
  for (const bot of j.bots) for (let i = j.from; i < j.to; i++) {
    out.push(play(bot, { seed: `bot${i}`, level: j.level, tower: j.tower, ...(j.all ? { bells: BELL_KINDS, charms: CHARM_IDS } : {}) }, j.free))
  }
  return out
}

if (!isMainThread) parentPort!.postMessage(work(workerData as Job))
else if (process.argv[1]?.endsWith('bots.ts')) {
  const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]! }
  const n = +arg('n', '40'), level = +arg('level', '1'), tower = arg('tower', 'campanile') as TowerId, all = process.argv.includes('--all'), free = process.argv.includes('--curve')
  const bots = arg('bots', 'caso,principiante,attento').split(',') as BotName[]
  const cpus = Math.min(availableParallelism(), n)
  const t0 = performance.now()
  const parts = await Promise.all(Array.from({ length: cpus }, (_, w) => new Promise<Result[]>((ok, no) => {
    const job: Job = { bots, from: Math.floor((n * w) / cpus), to: Math.floor((n * (w + 1)) / cpus), level, tower, all, free }
    const worker = new Worker(new URL(import.meta.url), { workerData: job })
    worker.once('message', ok)
    worker.once('error', no)
  })))
  const res = parts.flat()
  console.log(`livello ${level} · ${tower} · ${n} partite a testa · ${((performance.now() - t0) / 1000).toFixed(1)} s`)
  console.log('obiettivi', Array.from({ length: R.HOURS }, (_, h) => R.targetFor(level, h + 1)).join(' '))
  for (const bot of bots) {
    const r = res.filter((x) => x.bot === bot)
    const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0
    const died = Array.from({ length: R.HOURS }, (_, h) => r.filter((x) => !x.won && x.hour === h + 1).length)
    console.log(`${bot.padEnd(13)} vinte ${String(Math.round((100 * r.filter((x) => x.won).length) / r.length)).padStart(3)}%  ora mediana ${mid(r.map((x) => x.hour))}  perse per ora ${died.join(' ')}  colpo migliore ${mid(r.map((x) => x.best))}  campane per tirata ${(r.flatMap((x) => x.lengths).reduce((a, b) => a + b, 0) / r.flatMap((x) => x.lengths).length).toFixed(1)}  bronzo ${mid(r.map((x) => x.bronze))}  corde per ora ${(r.flatMap((x) => x.ropes).length / r.flatMap((x) => x.margins).length).toFixed(2)}`)
    const byHour = Array.from({ length: R.HOURS }, (_, h) => mid(r.flatMap((x) => x.mults.filter((_, i) => x.ropes[i] === h + 1))))
    console.log(`              moltiplicatore mediano per ora ${byHour.join(' ')}`)
  }
  if (free) for (const bot of bots) {
    const r = res.filter((x) => x.bot === bot)
    console.log(`\nforza ${bot} (somma delle corde): 10° / 25° / 50° / 75° / 90° percentile`)
    for (let h = 0; h < R.HOURS; h++) {
      const a = r.map((x) => x.power[h] ?? 0).sort((x, y) => x - y)
      console.log(`  ora ${String(h + 1).padStart(2)}  ` + [0.1, 0.25, 0.5, 0.75, 0.9].map((q) => String(a[Math.floor(q * (a.length - 1))]).padStart(9)).join(''))
    }
  }
  if (process.argv.includes('--items')) {
    const strong = res.filter((x) => x.bot !== 'caso')
    const table = (name: string, ids: string[], offered: (x: Result) => Record<string, number>, taken: (x: Result) => Record<string, number>, rar: (id: string) => number) => {
      console.log(`\n${name}: offerta, presa %, vittoria con / senza`)
      const rows = ids.map((id) => {
        const off = strong.reduce((a, x) => a + (offered(x)[id] ?? 0), 0), got = strong.reduce((a, x) => a + (taken(x)[id] ?? 0), 0)
        const w = strong.filter((x) => taken(x)[id]), wo = strong.filter((x) => !taken(x)[id])
        const rate = (l: Result[]) => (l.length ? Math.round((100 * l.filter((x) => x.won).length) / l.length) : -1)
        return { id, off, pick: off ? Math.round((100 * got) / off) : 0, w: rate(w), wo: rate(wo), n: w.length }
      }).sort((a, b) => b.pick - a.pick)
      for (const x of rows) console.log(`  ${x.id.padEnd(10)} r${rar(x.id)}  ${String(x.off).padStart(4)}  ${String(x.pick).padStart(3)}%   ${String(x.w).padStart(3)}% / ${String(x.wo).padStart(3)}%  (${x.n})`)
    }
    const count = (l: string[]) => l.reduce<Record<string, number>>((a, c) => ({ ...a, [c]: (a[c] ?? 0) + 1 }), {})
    table('campane', BELL_KINDS, (x) => x.offered, (x) => x.bells, (id) => BELLS[id as keyof typeof BELLS].rarity)
    table('talismani', CHARM_IDS, (x) => count(x.charmOffered), (x) => count(x.charms), (id) => CHARMS[id as CharmId].rarity)
  }
}
export type { Scene }
