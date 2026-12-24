// La forma di ogni campana. Unità: 1 = raggio della bocca di una campana normale; y = 0 è la bocca.
import type { BellKind } from '../core/types.ts'
import { MAT, Mesh, boxy, smooth, type Mat, type Section, type V3 } from './mesh.ts'

export interface BellShape {
  mesh: Mesh
  /** Parte che dondola per conto suo: il batacchio, o l'asta del metronomo. */
  loose: Mesh
  /** Punto attorno a cui gira la parte che dondola. */
  joint: number
  /** Altezza del punto appeso al gancio. */
  top: number
  scale: number
  /** Dove si dipinge il numero; `max` = il riquadro più grande che ci sta. */
  face: { x: number; y: number; max: number; ink: 'light' | 'dark' }[]
}
/** Riquadro del numero, uguale su tutte le campane: è la prima cosa che si legge. */
export const DIGIT = 0.94

type P = [number, number]
const BODY = smooth([[1, 0], [0.975, 0.07], [0.88, 0.19], [0.765, 0.36], [0.675, 0.58], [0.625, 0.82], [0.6, 1.04], [0.565, 1.22], [0.47, 1.37], [0.3, 1.455], [0.1, 1.48], [0, 1.48]], 3)
const INNER = smooth([[0.93, -0.01], [0.85, 0.09], [0.74, 0.22], [0.64, 0.4], [0.56, 0.6], [0.5, 0.82], [0.47, 1.04], [0.4, 1.22], [0.26, 1.33], [0, 1.38]], 2)
/** Raggio del corpo a una certa altezza. */
export function radiusAt(y: number, profile: P[] = BODY): number {
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1]!, [r1, y1] = profile[i]!
    if (y <= y1) return r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1)))
  }
  return 0
}

const hook = (m: Mesh, y: number, mat: Mat = MAT.brass) => m.ring(0.15, 0.045, y + 0.15, mat, { stand: true, seg: 20, tube: 8 })
const cap = (m: Mesh, y: number, mat: Mat = MAT.brass) => m.lathe([[0.2, y - 0.03], [0.2, y + 0.02], [0.13, y + 0.05], [0.08, y + 0.09], [0, y + 0.1]], mat, { seg: 20 })

/** Il corpo classico, con bocca, cordoni e interno. */
function classic(m: Mesh, o: { body?: Mat; trim?: Mat; cords?: number[]; section?: Section; stretch?: number } = {}): void {
  const body = o.body ?? MAT.enamel, trim = o.trim ?? MAT.brass, h = o.stretch ?? 1
  const s = o.section ? { section: o.section } : {}
  m.lathe(BODY.filter((p) => p[1] >= 0.1).map(([r, y]): P => [r, y * h]), body, { ...s, seg: 44 })
  m.lathe([[0.9, -0.012], [0.945, -0.035], [0.985, -0.022], ...BODY.filter((p) => p[1] <= 0.13).map(([r, y]): P => [r + 0.012, y])], trim, { ...s, seg: 44 })
  m.lathe(INNER.map(([r, y]): P => [r, y * h]), MAT.dark, { ...s, seg: 32, inside: true, ao: (t) => 1 - 0.8 * t })
  for (const y of o.cords ?? [0.15, 0.4, 0.45, 1.17, 1.215]) m.ring(radiusAt(y) + 0.004, y < 0.2 ? 0.02 : 0.013, y * h, trim, { ...s, seg: 40, tube: 6 })
}
function clapper(m: Mesh, r = 0.17, y = -0.04, mat: Mat = MAT.brass): void {
  m.tube([[0, 1.2, 0], [0, y + r * 0.6, 0]], 0.035, mat, { seg: 6 })
  m.sphere(r, [0, y, 0], mat)
}
/** Disco rivolto verso chi guarda. */
function plate(m: Mesh, r: number, thick: number, at: V3, mat: Mat, dome = 0): void {
  const d = new Mesh().lathe([[r * 0.97, -thick], [r, -thick * 0.7], [r, 0], [r * 0.96, thick * 0.35], ...(dome ? smooth([[r * 0.8, thick * 0.35 + dome * 0.35], [r * 0.45, thick * 0.35 + dome * 0.85], [0, thick * 0.35 + dome]], 3) : [[0, thick * 0.35] as P])], mat, { seg: 40 })
  m.add(d, { at, rotX: Math.PI / 2 })
}

type Build = (m: Mesh, loose: Mesh) => Partial<Omit<BellShape, 'mesh' | 'loose'>> | void

const BUILD: Record<BellKind, Build> = {
  plain(m, l) {
    classic(m); cap(m, 1.48); hook(m, 1.56); clapper(l)
  },
  big(m, l) {
    // Il campanone: ceppo di legno con le staffe di ferro.
    classic(m, { cords: [0.15, 0.2, 0.34, 0.4, 1.12, 1.17, 1.22] })
    m.box([1.5, 0.3, 0.4], [0, 1.66, 0], MAT.wood, { bevel: 0.06 })
    m.box([0.9, 0.16, 0.3], [0, 1.86, 0], MAT.wood, { bevel: 0.05 })
    for (const x of [-0.42, 0.42]) m.box([0.1, 0.38, 0.46], [x, 1.66, 0], MAT.iron, { bevel: 0.02 })
    hook(m, 1.92, MAT.iron); clapper(l, 0.22, -0.06, MAT.iron)
    return { top: 2.17, scale: 1.08 }
  },
  gold(m, l) {
    classic(m, { body: MAT.gold, trim: MAT.gold, cords: [0.15, 1.24] })
    const belt = BODY.filter((p) => p[1] >= 0.36 && p[1] <= 1.12).map(([r, y]): P => [r + 0.022, y])
    m.lathe([[belt[0]![0] - 0.02, belt[0]![1] - 0.01], ...belt, [belt[belt.length - 1]![0] - 0.02, belt[belt.length - 1]![1] + 0.01]], MAT.enamel, { seg: 44 })
    for (const y of [0.35, 1.14]) m.ring(radiusAt(y) + 0.02, 0.026, y, MAT.gold, { seg: 40, tube: 8 })
    // Corona
    for (const a of [-0.5, 0, 0.5]) m.add(new Mesh().ring(0.17, 0.05, 0, MAT.gold, { stand: true, seg: 18, tube: 8 }), { at: [a * 0.62, 1.62 - Math.abs(a) * 0.16, 0], rotZ: -a * 0.9, rotY: 0.4 })
    clapper(l, 0.17, -0.04, MAT.gold)
    return { top: 1.79, face: [{ x: 0, y: 0.76, max: 1.1, ink: 'light' }] }
  },
  silver(m, l) {
    // Campanella da mano, con il manico.
    classic(m, { body: MAT.silver, trim: MAT.silver, cords: [0.15] })
    const belt = BODY.filter((p) => p[1] >= 0.3 && p[1] <= 1.22).map(([r, y]): P => [r + 0.02, y])
    m.lathe([[belt[0]![0] - 0.02, belt[0]![1] - 0.01], ...belt, [belt[belt.length - 1]![0] - 0.02, belt[belt.length - 1]![1] + 0.01]], MAT.enamel, { seg: 44 })
    m.lathe(smooth([[0.16, 1.44], [0.1, 1.54], [0.085, 1.62], [0.15, 1.78], [0.12, 1.96], [0.06, 2.06], [0, 2.08]], 3), MAT.wood, { seg: 20 })
    m.ring(0.13, 0.03, 1.52, MAT.silver, { seg: 20, tube: 8 })
    hook(m, 2.04, MAT.silver); clapper(l, 0.15, -0.03, MAT.silver)
    return { top: 2.28, scale: 0.92, face: [{ x: 0, y: 0.77, max: 1.02, ink: 'light' }] }
  },
  cow(m, l) {
    const s = boxy(1, 0.64, 4.5)
    const prof: P[] = [[0.98, 0.06], [0.96, 0.12], [0.86, 0.7], [0.79, 1.12], [0.74, 1.24], [0.62, 1.31], [0.3, 1.34], [0, 1.34]]
    m.lathe(prof, MAT.enamel, { section: s, seg: 56 })
    m.lathe([[0.9, -0.01], [0.97, -0.03], [1.01, 0], [1.0, 0.09], [0.98, 0.1]], MAT.brass, { section: s, seg: 56 })
    m.lathe([[0.92, 0], [0.8, 0.7], [0.7, 1.16], [0, 1.2]], MAT.dark, { section: s, seg: 40, inside: true, ao: (t) => 1 - 0.8 * t })
    for (const y of [0.32, 0.62, 0.92]) for (const x of [-1, 1]) m.sphere(0.055, [x * (0.93 - y * 0.12) * 0.93, y, 0.36], MAT.brass, { seg: 10 })
    // Collare di cuoio
    m.tube([[-0.3, 1.3, 0], [-0.34, 1.52, 0], [-0.2, 1.74, 0], [0, 1.82, 0], [0.2, 1.74, 0], [0.34, 1.52, 0], [0.3, 1.3, 0]], 0.075, MAT.wood, { seg: 8 })
    m.box([0.2, 0.2, 0.2], [0.33, 1.52, 0], MAT.brass, { bevel: 0.03 })
    clapper(l, 0.19, -0.05)
    return { top: 1.84, face: [{ x: 0, y: 0.64, max: 1.2, ink: 'light' }] }
  },
  cluster(m) {
    // Sonagliera: tre palline con la fessura.
    const ball = (r: number, at: V3) => {
      m.sphere(r, at, MAT.enamel, { seg: 32 })
      m.ring(r * 0.86, 0.03, at[1] + r * 0.52, MAT.brass, { at: [at[0], 0, at[2]], seg: 32, tube: 8 })
      const b = new Mesh().tube(Array.from({ length: 9 }, (_, i): V3 => { const a = -Math.PI / 2 + (i / 8 - 0.5) * 1.5; return [Math.cos(a) * r * 1.005, Math.sin(a) * r * 1.005, 0] }), 0.035, MAT.dark, { seg: 6 })
      m.add(b, { at, rotY: 0.5 })
      m.add(new Mesh().ring(0.08, 0.028, 0, MAT.brass, { stand: true, seg: 14, tube: 6 }), { at: [at[0], at[1] + r + 0.06, at[2]] })
    }
    ball(0.44, [-0.52, 1.02, 0]); ball(0.44, [0.52, 1.02, 0]); ball(0.56, [0, 0.5, 0.18])
    m.tube([[-0.52, 1.56, 0], [-0.3, 1.68, 0], [0, 1.72, 0], [0.3, 1.68, 0], [0.52, 1.56, 0]], 0.06, MAT.wood, { seg: 8 })
    m.tube([[0, 1.1, 0.12], [0, 1.7, 0]], 0.04, MAT.wood, { seg: 6 })
    hook(m, 1.72)
    return { top: 1.95, face: [{ x: 0, y: 0.47, max: 1.12, ink: 'light' }] }
  },
  hermit(m, l) {
    // Eremita: una campana sola sotto il suo tetto.
    const b = new Mesh(); classic(b, { cords: [0.15] }); m.add(b, { scale: 0.84 })
    m.lathe(smooth([[1.06, 1.17], [1.02, 1.2], [0.7, 1.42], [0.36, 1.68], [0.1, 2.0], [0, 2.02]], 3), MAT.wood, { seg: 8, flat: true })
    m.lathe([[1.06, 1.17], [0.7, 1.27], [0, 1.3]], MAT.dark, { seg: 8, flat: true, inside: true, ao: () => 0.5 })
    m.sphere(0.1, [0, 2.04, 0], MAT.brass); hook(m, 2.08)
    const c = new Mesh(); clapper(c); l.add(c, { scale: 0.84 })
    return { top: 2.33, scale: 0.9, face: [{ x: 0, y: 0.62, max: 1.1, ink: 'light' }] }
  },
  vane(m, l) {
    // Banderuola: la freccia dice che conta l'altezza.
    classic(m); cap(m, 1.48)
    m.tube([[0, 1.5, 0], [0, 2.1, 0]], 0.04, MAT.brass, { seg: 8 })
    m.tube([[-0.72, 1.8, 0], [0.6, 1.8, 0]], 0.045, MAT.gold, { seg: 8 })
    const tip = new Mesh().grid([[[0.95, 0, 0], [0.95, 0, 0], [0.95, 0, 0], [0.95, 0, 0]], [[0.52, 0.24, 0], [0.56, 0, 0.07], [0.52, -0.24, 0], [0.56, 0, -0.07]]], MAT.gold, { flat: true })
    m.add(tip, { at: [0, 1.8, 0] })
    for (const y of [-1, 1]) m.box([0.36, 0.13, 0.05], [-0.72, 1.8 + y * 0.1, 0], MAT.gold, { bevel: 0.02, rotZ: -y * 0.5 })
    m.sphere(0.1, [0, 1.8, 0], MAT.gold); hook(m, 2.08); clapper(l)
    return { top: 2.33, scale: 0.9 }
  },
  choir(m, l) {
    // Corista: tre gonne una sull'altra, tante voci insieme.
    const tier = (y: number, r: number, h: number) => {
      m.lathe(smooth([[r, y], [r * 0.93, y + h * 0.16], [r * 0.78, y + h * 0.45], [r * 0.66, y + h * 0.8], [r * 0.6, y + h]], 3), MAT.enamel, { seg: 44 })
      m.ring(r - 0.005, 0.042, y, MAT.brass, { seg: 40, tube: 8 })
      m.lathe([[r - 0.03, y - 0.01], [r * 0.6, y + h * 0.25], [0, y + h * 0.3]], MAT.dark, { seg: 28, inside: true, ao: (t) => 0.8 - 0.6 * t })
    }
    tier(0, 1, 0.98); tier(0.84, 0.74, 0.44); tier(1.16, 0.54, 0.34)
    m.lathe(smooth([[0.345, 1.44], [0.33, 1.52], [0.2, 1.62], [0, 1.65]], 3), MAT.brass, { seg: 24 })
    hook(m, 1.62); clapper(l)
    return { top: 1.85, face: [{ x: 0, y: 0.43, max: 1.04, ink: 'light' }] }
  },
  hour(m, l) {
    classic(m, { cords: [0.15, 1.24] }); cap(m, 1.48); hook(m, 1.56); clapper(l)
    plate(m, 0.62, 0.3, [0, 0.74, 0.84], MAT.cream)
    m.add(new Mesh().ring(0.62, 0.055, 0, MAT.brass, { seg: 40, tube: 8 }), { at: [0, 0.74, 0.87], rotX: Math.PI / 2 })
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2
      m.box([0.035, k % 3 ? 0.05 : 0.09, 0.03], [Math.sin(a) * 0.53, 0.74 + Math.cos(a) * 0.53, 0.95], MAT.dark, { bevel: 0.005, rotZ: -a })
    }
    return { face: [{ x: 0, y: 0.74, max: 1.12, ink: 'dark' }] }
  },
  crystal(m, l) {
    m.lathe([[1, 0.02], [0.97, 0.12], [0.74, 0.42], [0.62, 0.82], [0.58, 1.12], [0.42, 1.36], [0.16, 1.47], [0, 1.47]], MAT.glass, { seg: 9, flat: true })
    m.lathe([[1, 0.02], [0.86, 0.02], [0.6, 0.42], [0.48, 0.9], [0.3, 1.26], [0, 1.3]], MAT.glass, { seg: 9, flat: true, inside: true, ao: (t) => 0.75 - 0.4 * t })
    cap(m, 1.47, MAT.silver); hook(m, 1.55, MAT.silver); clapper(l, 0.15, 0, MAT.silver)
    return { top: 1.8 }
  },
  echo(m, l) {
    // Eco: due campane una dentro l'altra.
    const inner = new Mesh(); classic(inner, { cords: [0.15] }); m.add(inner, { scale: 0.8, at: [0, -0.12, 0] })
    const cut = BODY.filter((p) => p[1] >= 0.1).map(([r, y]): P => [r * 0.98, 0.36 + y * 0.76])
    m.lathe(cut, MAT.enamel, { seg: 44 })
    m.ring(cut[0]![0], 0.06, cut[0]![1], MAT.brass, { seg: 40, tube: 8 })
    m.lathe([[cut[0]![0] - 0.02, cut[0]![1] - 0.02], [0.4, 0.6]], MAT.dark, { seg: 32, inside: true, ao: () => 0.6 })
    m.ring(0.605, 0.013, 1.25, MAT.brass, { seg: 36, tube: 6 })
    cap(m, 1.485); hook(m, 1.56)
    const c = new Mesh(); clapper(c); l.add(c, { scale: 0.8, at: [0, -0.12, 0] })
    return { face: [{ x: 0, y: 0.92, max: 1.15, ink: 'light' }] }
  },
  fork(m) {
    // Diapason
    const u: V3[] = [[-0.42, -0.05, 0], [-0.42, 0.4, 0], [-0.42, 0.78, 0]]
    for (let k = 1; k < 10; k++) { const a = Math.PI - (k / 10) * Math.PI; u.push([Math.cos(a) * 0.42, 0.78 + Math.sin(a) * 0.42, 0]) }
    u.push([0.42, 0.78, 0], [0.42, 0.4, 0], [0.42, -0.05, 0])
    m.tube(u, 0.15, MAT.silver, { seg: 14 })
    m.tube([[0, 1.15, 0], [0, 1.62, 0]], (t) => 0.13 - 0.04 * t, MAT.silver, { seg: 12 })
    m.sphere(0.17, [0, 1.62, 0], MAT.brass); hook(m, 1.72)
    plate(m, 0.4, 0.14, [0, 0.98, 0.14], MAT.cream)
    m.add(new Mesh().ring(0.4, 0.045, 0, MAT.brass, { seg: 32, tube: 8 }), { at: [0, 0.98, 0.16], rotX: Math.PI / 2 })
    return { top: 1.95, face: [{ x: 0, y: 0.98, max: 0.66, ink: 'dark' }] }
  },
  twin(m, l) {
    for (const x of [-0.56, 0.56]) {
      const b = new Mesh(); classic(b, { cords: [0.15] }); cap(b, 1.48)
      m.add(b, { scale: 0.56, at: [x, 0.38 - Math.abs(x) * 0.1, 0], rotZ: x * 0.14 })
      const c = new Mesh(); clapper(c, 0.2); l.add(c, { scale: 0.56, at: [x, 0.38, 0] })
    }
    m.tube([[-0.66, 1.26, 0], [-0.4, 1.44, 0], [0, 1.52, 0], [0.4, 1.44, 0], [0.66, 1.26, 0]], 0.075, MAT.brass, { seg: 10 })
    m.sphere(0.13, [0, 1.52, 0], MAT.brass); hook(m, 1.58)
    return { top: 1.81, scale: 1.04, joint: 1.1, face: [{ x: -0.58, y: 0.74, max: 0.98, ink: 'light' }, { x: 0.58, y: 0.74, max: 0.98, ink: 'light' }] }
  },
  alarm(m, l) {
    // Sveglia
    plate(m, 0.8, 0.5, [0, 0.74, 0.18], MAT.enamel)
    m.add(new Mesh().ring(0.72, 0.08, 0, MAT.brass, { seg: 44, tube: 10 }), { at: [0, 0.74, 0.38], rotX: Math.PI / 2 })
    plate(m, 0.68, 0.1, [0, 0.74, 0.38], MAT.cream)
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; m.box([0.04, k % 3 ? 0.06 : 0.1, 0.03], [Math.sin(a) * 0.6, 0.74 + Math.cos(a) * 0.6, 0.42], MAT.dark, { bevel: 0.005, rotZ: -a }) }
    for (const x of [-1, 1]) {
      m.tube([[x * 0.4, 0.2, 0], [x * 0.62, -0.08, 0]], 0.07, MAT.brass, { seg: 8 })
      const dome = new Mesh().lathe(smooth([[0.4, 0], [0.38, 0.1], [0.28, 0.24], [0.1, 0.31], [0, 0.32]], 3), MAT.brass, { seg: 28 })
      dome.sphere(0.06, [0, 0.34, 0], MAT.brass, { seg: 10 })
      m.add(dome, { at: [x * 0.46, 1.42, 0], rotZ: -x * 0.5 })
    }
    l.tube([[0, 1.45, 0.05], [0, 1.78, 0.05]], 0.04, MAT.iron, { seg: 6 }); l.sphere(0.1, [0, 1.8, 0.05], MAT.iron)
    m.tube([[-0.52, 1.7, 0], [-0.3, 1.98, 0], [0, 2.06, 0], [0.3, 1.98, 0], [0.52, 1.7, 0]], 0.045, MAT.brass, { seg: 8 })
    return { top: 2.08, scale: 0.96, joint: 1.4, face: [{ x: 0, y: 0.74, max: 1.2, ink: 'dark' }] }
  },
  musicbox(m, l) {
    // Carillon a manovella
    m.box([1.62, 0.92, 1], [0, 0.5, 0], MAT.enamel, { bevel: 0.08 })
    m.box([1.74, 0.14, 1.12], [0, 0.04, 0], MAT.wood, { bevel: 0.04 }); m.box([1.74, 0.12, 1.12], [0, 0.98, 0], MAT.wood, { bevel: 0.04 })
    const drum = new Mesh().lathe([[0, -0.62], [0.26, -0.62], [0.26, 0.62], [0, 0.62]], MAT.brass, { seg: 28 })
    m.add(drum, { at: [0, 1.2, 0.1], rotZ: Math.PI / 2 })
    for (let k = 0; k < 16; k++) { const a = (k * 0.9) % 2.2 - 0.2; m.sphere(0.035, [-0.52 + ((k * 7) % 16) * 0.07, 1.2 + Math.sin(a) * 0.27, 0.1 + Math.cos(a) * 0.27], MAT.iron, { seg: 8 }) }
    l.tube([[0.86, 0.55, 0.1], [1.04, 0.55, 0.1]], 0.05, MAT.brass, { seg: 8 }); l.tube([[1.04, 0.55, 0.1], [1.08, 0.92, 0.1]], 0.05, MAT.brass, { seg: 8 }); l.sphere(0.11, [1.1, 0.96, 0.1], MAT.red)
    m.tube([[-0.74, 1, 0], [-0.62, 1.5, 0], [-0.3, 1.72, 0], [0, 1.78, 0], [0.3, 1.72, 0], [0.62, 1.5, 0], [0.74, 1, 0]], 0.05, MAT.brass, { seg: 8 })
    return { top: 1.8, scale: 0.94, joint: 0.55, face: [{ x: 0, y: 0.5, max: 1.15, ink: 'light' }] }
  },
  chimes(m) {
    // Canne al vento
    m.box([1.9, 0.86, 0.5], [0, 1.2, 0], MAT.enamel, { bevel: 0.1 })
    for (const y of [0.78, 1.62]) m.box([1.98, 0.08, 0.56], [0, y, 0], MAT.brass, { bevel: 0.03 })
    const len = [0.98, 0.84, 0.7, 0.56, 0.42]
    len.forEach((h, i) => {
      const x = -0.74 + i * 0.37
      m.tube([[x, 0.8, 0], [x, 0.72, 0]], 0.03, MAT.rope, { seg: 6 })
      m.lathe([[0.1, 0.72 - h], [0.13, 0.72 - h], [0.13, 0.72], [0, 0.73]], MAT.silver, { seg: 16, at: [x, 0, 0] })
      m.lathe([[0.1, 0.72 - h], [0.06, 0.86 - h], [0, 0.86 - h]], MAT.dark, { seg: 12, at: [x, 0, 0], inside: true, ao: () => 0.4 })
    })
    m.tube([[-0.7, 1.64, 0], [-0.35, 1.8, 0], [0, 1.85, 0], [0.35, 1.8, 0], [0.7, 1.64, 0]], 0.045, MAT.brass, { seg: 8 })
    return { top: 1.87, scale: 0.94, face: [{ x: 0, y: 1.2, max: 1.12, ink: 'light' }] }
  },
  bowl(m) {
    // Ciotola tibetana
    const prof = smooth([[0, 0], [0.42, 0.02], [0.8, 0.2], [0.99, 0.52], [1.02, 0.84]], 4)
    m.lathe(prof, MAT.enamel, { seg: 44 })
    m.lathe([[1.0, 0.8], [1.05, 0.82], [1.06, 0.93], [0.98, 0.95], [0.9, 0.84]], MAT.brass, { seg: 44 })
    m.ring(0.71, 0.022, 0.14, MAT.brass, { seg: 40, tube: 6 }); m.lathe([[0.44, 0.02], [0.4, -0.08], [0.3, -0.1], [0, -0.1]].reverse() as P[], MAT.brass, { seg: 28 })
    for (const a of [0.35, 2.45, 4.7]) m.tube([[Math.cos(a) * 1.0, 0.9, Math.sin(a) * 1.0], [Math.cos(a) * 0.5, 1.35, Math.sin(a) * 0.5], [0, 1.72, 0]], 0.028, MAT.rope, { seg: 6 })
    m.sphere(0.1, [0, 1.72, 0], MAT.brass); hook(m, 1.76)
    m.tube([[0.35, 1.0, 0.2], [0.98, 1.42, 0.3]], (t) => 0.07 + 0.05 * t, MAT.wood, { seg: 10 })
    return { top: 1.99, face: [{ x: 0, y: 0.52, max: 1.06, ink: 'light' }] }
  },
  gong(m) {
    plate(m, 1, 0.16, [0, 0.82, 0], MAT.gold, 0.06)
    m.add(new Mesh().ring(0.98, 0.07, 0, MAT.gold, { seg: 48, tube: 10 }), { at: [0, 0.82, 0], rotX: Math.PI / 2 })
    m.add(new Mesh().ring(0.79, 0.022, 0, MAT.brass, { seg: 40, tube: 6 }), { at: [0, 0.82, 0.09], rotX: Math.PI / 2 })
    plate(m, 0.6, 0.1, [0, 0.82, 0.14], MAT.enamel, 0.1)
    m.add(new Mesh().ring(0.6, 0.04, 0, MAT.brass, { seg: 36, tube: 8 }), { at: [0, 0.82, 0.14], rotX: Math.PI / 2 })
    for (const x of [-1, 1]) m.tube([[x * 0.5, 1.66, 0], [x * 0.36, 2.02, 0]], 0.035, MAT.red, { seg: 6 })
    m.tube([[-0.62, 2.04, 0], [0.62, 2.04, 0]], 0.08, MAT.wood, { seg: 10 }); hook(m, 2.06)
    return { top: 2.3, scale: 0.92, face: [{ x: 0, y: 0.82, max: 1.12, ink: 'light' }] }
  },
  cracked(m, l) {
    classic(m); cap(m, 1.48); hook(m, 1.56); clapper(l)
    // La crepa segue la pancia della campana.
    const zig: [number, number, number][] = [[0.62, 0.02, 0.05], [0.5, 0.2, 0.045], [0.68, 0.36, 0.04], [0.5, 0.56, 0.036], [0.66, 0.76, 0.03], [0.52, 0.94, 0.022], [0.62, 1.1, 0.008]]
    const on = (a: number, y: number, r: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]
    m.grid(zig.map(([a, y, w]) => { const r = radiusAt(y) + 0.03; return [on(a - w * 1.4, y, r), on(a + w * 1.4, y, r)] }), MAT.dark, { wrap: false, flip: false, ao: () => 0.15 })
    for (const [y, t] of [[0.3, 0.3], [0.66, -0.25]] as P[]) {
      const r = radiusAt(y) + 0.045, a = 0.6
      m.box([0.34, 0.075, 0.04], on(a, y, r), MAT.iron, { bevel: 0.012, rotZ: t })
    }
    return { face: [{ x: -0.12, y: 0.78, max: 1.15, ink: 'light' }] }
  },
  pendulum(m, l) {
    // Metronomo
    const s = boxy(1, 0.78, 9)
    m.lathe([[0, 0], [0.86, 0], [0.88, 0.05], [0.42, 1.5], [0.36, 1.56], [0, 1.57]], MAT.enamel, { section: s, seg: 48 })
    m.lathe([[0, -0.1], [0.92, -0.1], [0.97, -0.05], [0.96, 0.1], [0.86, 0.13]], MAT.wood, { section: s, seg: 48 })
    m.lathe([[0.4, 1.48], [0.45, 1.5], [0.4, 1.6], [0, 1.66]], MAT.brass, { section: s, seg: 40 }); hook(m, 1.62)
    l.tube([[0, 0.82, 0.56], [0, 1.5, 0.4]], 0.034, MAT.silver, { seg: 8 }); l.box([0.26, 0.2, 0.1], [0, 1.2, 0.5], MAT.brass, { bevel: 0.03 }); m.sphere(0.07, [0, 0.82, 0.57], MAT.brass, { seg: 12 })
    return { top: 1.85, joint: 0.82, face: [{ x: 0, y: 0.49, max: 1.02, ink: 'light' }] }
  },
}

export function buildBell(kind: BellKind): BellShape {
  const mesh = new Mesh(), loose = new Mesh()
  const o = BUILD[kind](mesh, loose) ?? {}
  return { mesh, loose, joint: 1.2, top: 1.81, scale: 1, face: [{ x: 0, y: 0.8, max: 1.25, ink: 'light' }], ...o }
}
