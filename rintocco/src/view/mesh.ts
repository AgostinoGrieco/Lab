// Piccola officina per costruire oggetti 3D con il codice: niente file da scaricare, bordi nitidi su ogni schermo.
export type V3 = [number, number, number]

/** Materiali: l'indice è lo stesso dentro lo shader. */
export const MAT = { enamel: 0, brass: 1, dark: 2, cream: 3, silver: 4, gold: 5, glass: 6, wood: 7, iron: 8, rope: 9, red: 10 } as const
export type Mat = (typeof MAT)[keyof typeof MAT]

/** Forma della sezione vista dall'alto: di solito un cerchio. */
export type Section = (angle: number) => [number, number]
const circle: Section = (a) => [Math.cos(a), Math.sin(a)]
/** Rettangolo con gli angoli morbidi (campanaccio, sveglia, metronomo). */
export const boxy = (w: number, d: number, power = 5): Section => (a) => {
  const c = Math.cos(a), s = Math.sin(a)
  const k = 1 / (Math.abs(c) ** power + Math.abs(s) ** power) ** (1 / power)
  return [c * k * w, s * k * d]
}

export class Mesh {
  /** x y z · nx ny nz · materiale · ombra */
  data: number[] = []
  index: number[] = []

  get count(): number { return this.data.length / 8 }

  /** Aggiunge una griglia di punti calcolando le normali morbide. */
  grid(points: V3[][], mat: Mat, o: { wrap?: boolean; ao?: ((row: number, col: number) => number) | undefined; flat?: boolean; flip?: boolean } = {}): this {
    const rows = points.length, cols = points[0]!.length
    const wrap = o.wrap ?? true, last = wrap ? cols : cols - 1
    const at = (r: number, c: number) => points[r]![c % cols]!
    if (o.flat) {
      for (let r = 0; r < rows - 1; r++) for (let c = 0; c < last; c++) {
        const q = [at(r, c), at(r, c + 1), at(r + 1, c + 1), at(r + 1, c)]
        const n = norm(cross(sub(q[2]!, q[0]!), sub(q[3]!, q[1]!)))
        if (o.flip) n.forEach((v, i) => (n[i] = -v))
        const b = this.count
        q.forEach((p, i) => this.data.push(...p, ...n, mat, o.ao ? o.ao(r + (i > 1 ? 1 : 0), c) : 1))
        this.quad(b, b + 1, b + 2, b + 3, o.flip)
      }
      return this
    }
    const nrm: V3[] = Array.from({ length: rows * cols }, () => [0, 0, 0])
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < last; c++) {
      const c1 = (c + 1) % cols
      const n = cross(sub(at(r + 1, c1), at(r, c)), sub(at(r + 1, c), at(r, c1)))
      for (const k of [r * cols + c, r * cols + c1, (r + 1) * cols + c1, (r + 1) * cols + c]) for (let i = 0; i < 3; i++) nrm[k]![i]! += n[i]! * (o.flip ? -1 : 1)
    }
    const b = this.count
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) this.data.push(...points[r]![c]!, ...norm(nrm[r * cols + c]!), mat, o.ao ? o.ao(r, c) : 1)
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < last; c++) {
      const c1 = (c + 1) % cols
      this.quad(b + r * cols + c, b + r * cols + c1, b + (r + 1) * cols + c1, b + (r + 1) * cols + c, o.flip)
    }
    return this
  }

  private quad(a: number, b: number, c: number, d: number, flip?: boolean): void {
    if (flip) this.index.push(a, c, b, a, d, c)
    else this.index.push(a, b, c, a, c, d)
  }

  /** Solido di rotazione: profilo [raggio, altezza] dal basso verso l'alto. */
  lathe(profile: [number, number][], mat: Mat, o: { seg?: number; section?: Section; ao?: (t: number) => number; flat?: boolean; inside?: boolean; at?: V3 } = {}): this {
    const seg = o.seg ?? 40, sec = o.section ?? circle, at = o.at ?? [0, 0, 0]
    const pts = profile.map(([r, y]) => Array.from({ length: seg }, (_, k): V3 => {
      const [cx, cz] = sec((k / seg) * Math.PI * 2)
      const rr = Math.max(r, 1e-4)
      return [cx * rr + at[0], y + at[1], cz * rr + at[2]]
    }))
    return this.grid(pts, mat, { ao: o.ao ? (r) => o.ao!(r / (profile.length - 1)) : undefined, flat: o.flat ?? false, flip: !o.inside })
  }

  /** Tubo lungo un percorso; se chiuso, è un anello. */
  tube(path: V3[], radius: number | ((t: number) => number), mat: Mat, o: { seg?: number; closed?: boolean; ao?: number } = {}): this {
    const seg = o.seg ?? 10, n = path.length
    const rings: V3[][] = []
    let up: V3 = [0.13, 0.2, 0.97]
    for (let i = 0; i < n + (o.closed ? 1 : 0); i++) {
      const p = path[i % n]!
      const a = path[o.closed ? (i - 1 + n) % n : Math.max(0, i - 1)]!, b = path[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!
      const t = norm(sub(b, a))
      const u = norm(cross(up, t)), v = cross(t, u)
      up = v
      const r = typeof radius === 'number' ? radius : radius(i / (n - 1))
      rings.push(Array.from({ length: seg }, (_, k): V3 => {
        const c = Math.cos((k / seg) * Math.PI * 2) * r, s = Math.sin((k / seg) * Math.PI * 2) * r
        return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]
      }))
    }
    if (!o.closed) {
      rings.unshift(rings[0]!.map(() => [...path[0]!] as V3))
      rings.push(rings[rings.length - 1]!.map(() => [...path[n - 1]!] as V3))
    }
    return this.grid(rings, mat, { ao: () => o.ao ?? 1 })
  }

  /** Anello sdraiato (cordone attorno alla campana) o in piedi (anello del gancio). */
  ring(R: number, r: number, y: number, mat: Mat, o: { stand?: boolean; section?: Section; at?: V3; seg?: number; tube?: number } = {}): this {
    const seg = o.seg ?? 32, sec = o.section ?? circle, at = o.at ?? [0, 0, 0]
    return this.tube(Array.from({ length: seg }, (_, k): V3 => {
      const [a, b] = sec((k / seg) * Math.PI * 2)
      return o.stand ? [a * R + at[0], y + b * R + at[1], at[2]] : [a * R + at[0], y + at[1], b * R + at[2]]
    }), r, mat, { seg: o.tube ?? 8, closed: true })
  }

  sphere(r: number, at: V3, mat: Mat, o: { seg?: number; squash?: number } = {}): this {
    const n = 12
    return this.lathe(Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = (i / n - 0.5) * Math.PI
      return [Math.cos(a) * r, Math.sin(a) * r * (o.squash ?? 1)]
    }), mat, { seg: o.seg ?? 20, at })
  }

  /** Scatola con spigoli smussati. */
  box(size: V3, at: V3, mat: Mat, o: { bevel?: number; rotZ?: number; taper?: number } = {}): this {
    const [w, h, d] = [size[0] / 2, size[1] / 2, size[2] / 2]
    const e = o.bevel ?? 0.03, k = o.taper ?? 1
    const m = new Mesh()
    const sec = (ww: number, dd: number): V3[] => {
      const x = ww, z = dd
      return [[x - e, 0, z], [x, 0, z - e], [x, 0, -z + e], [x - e, 0, -z], [-x + e, 0, -z], [-x, 0, -z + e], [-x, 0, z - e], [-x + e, 0, z]]
    }
    const layer = (y: number, inset: number, f: number) => sec(w * f - inset, d * f - inset).map((p): V3 => [p[0], y, p[2]])
    const zero = (y: number): V3[] => Array.from({ length: 8 }, (): V3 => [0, y, 0])
    m.grid([zero(-h), layer(-h, e, 1), layer(-h + e, 0, 1), layer(h - e, 0, k), layer(h, e, k), zero(h)], mat, { flat: true })
    return this.add(m, { at, rotZ: o.rotZ ?? 0 })
  }

  /** Aggiunge un altro pezzo, spostato, girato e scalato. */
  add(m: Mesh, o: { at?: V3; rotZ?: number; rotX?: number; rotY?: number; scale?: number } = {}): this {
    const s = o.scale ?? 1, at = o.at ?? [0, 0, 0], b = this.count
    const turn = (v: V3): V3 => {
      let [x, y, z] = v
      if (o.rotY) { const c = Math.cos(o.rotY), q = Math.sin(o.rotY); [x, z] = [x * c + z * q, -x * q + z * c] }
      if (o.rotX) { const c = Math.cos(o.rotX), q = Math.sin(o.rotX); [y, z] = [y * c - z * q, y * q + z * c] }
      if (o.rotZ) { const c = Math.cos(o.rotZ), q = Math.sin(o.rotZ); [x, y] = [x * c - y * q, x * q + y * c] }
      return [x, y, z]
    }
    for (let i = 0; i < m.data.length; i += 8) {
      const p = turn([m.data[i]! * s, m.data[i + 1]! * s, m.data[i + 2]! * s]), n = turn([m.data[i + 3]!, m.data[i + 4]!, m.data[i + 5]!])
      this.data.push(p[0] + at[0], p[1] + at[1], p[2] + at[2], ...n, m.data[i + 6]!, m.data[i + 7]!)
    }
    for (const i of m.index) this.index.push(i + b)
    return this
  }
}

/** Curva morbida che passa per tutti i punti. */
export function smooth(points: [number, number][], steps = 5): [number, number][] {
  const p = [mirror(points[1]!, points[0]!), ...points, mirror(points[points.length - 2]!, points[points.length - 1]!)]
  const out: [number, number][] = []
  for (let i = 1; i < p.length - 2; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps
    out.push([0, 1].map((k) => {
      const [a, b, c, d] = [p[i - 1]![k]!, p[i]![k]!, p[i + 1]![k]!, p[i + 2]![k]!]
      return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
    }) as [number, number])
  }
  out.push(points[points.length - 1]!)
  return out
}
const mirror = (a: [number, number], b: [number, number]): [number, number] => [2 * b[0] - a[0], 2 * b[1] - a[1]]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
