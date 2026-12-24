// Le torri: dove stanno i ganci e da dove partono le corde. Distanza 1 = due ganci vicini.
export const ROW = Math.sqrt(3) / 2
export const EPS = 1e-6

export interface Hook { x: number; y: number; row: number }
export type TowerId = 'campanile' | 'faro' | 'mulino' | 'teatro'

export interface Tower {
  id: TowerId
  hooks: Hook[]
  ropes: { x: number; y: number }[]
  rows: number
  width: number
  /** Distanze fra ganci e fra corde e ganci, calcolate una volta sola. */
  dist: Float32Array[]
  ropeDist: Float32Array[]
  /** Ganci a distanza 1. */
  near: number[][]
}

/** Una riga della mappa per ogni cavo: 'o' = gancio, '.' = niente. Le righe dispari sono sfalsate di mezzo passo. */
function build(id: TowerId, map: string[], ropeX: number[]): Tower {
  const hooks: Hook[] = []
  map.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) if (line[c] === 'o') hooks.push({ x: c + (r % 2 ? 0.5 : 0), y: r * ROW, row: r })
  })
  const width = Math.max(...hooks.map((h) => h.x))
  const ropes = ropeX.map((x) => ({ x, y: (map.length - 1) * ROW + 0.9 }))
  const d = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)
  const dist = hooks.map((a) => Float32Array.from(hooks, (b) => d(a, b)))
  const ropeDist = ropes.map((a) => Float32Array.from(hooks, (b) => d(a, b)))
  const near = dist.map((row) => [...row.keys()].filter((j) => row[j]! > 0.01 && row[j]! < 1.01))
  return { id, hooks, ropes, rows: map.length, width, dist, ropeDist, near }
}

export const TOWERS: Record<TowerId, Tower> = {
  campanile: build('campanile', ['ooooo', 'oooo.', 'ooooo', 'oooo.', 'ooooo', 'oooo.'], [0, 2, 4]),
  faro: build('faro', ['.ooo.', '.oo..', '.ooo.', '.oo..', '.ooo.', '.oo..', 'ooooo', 'oooo.'], [0, 2, 4]),
  mulino: build('mulino', ['.ooo.', 'oooo.', 'oo.oo', 'o..o.', 'oo.oo', 'oooo.'], [0, 2, 4]),
  teatro: build('teatro', ['ooooo', 'oooo.', 'ooooo', '.oo..', 'o.o.o', 'oooo.'], [0, 2, 4]),
}
export const TOWER_IDS = Object.keys(TOWERS) as TowerId[]
