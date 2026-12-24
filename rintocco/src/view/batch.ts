// Pennello 2D: linee, corde, cerchi, scintille e cifre in un solo giro di disegno.
import { program, type GL, type Program, type Rgb } from './gl.ts'

const VERT = `
in vec2 a_pos; in vec2 a_uv; in vec4 a_col; in vec2 a_kind;
uniform vec2 u_res; out vec2 v_uv; out vec4 v_col; flat out float v_kind; out float v_p;
void main(){ v_uv = a_uv; v_col = a_col; v_kind = a_kind.x; v_p = a_kind.y; gl_Position = vec4(a_pos.x / u_res.x * 2.0 - 1.0, 1.0 - a_pos.y / u_res.y * 2.0, 0.0, 1.0); }`

const FRAG = `
in vec2 v_uv; in vec4 v_col; flat in float v_kind; in float v_p; out vec4 o;
uniform sampler2D u_glyph; uniform vec3 u_ink;
void main(){
  int k = int(v_kind + 0.5);
  vec2 w = fwidth(v_uv);
  if (k == 0) { float a = clamp((1.0 - abs(v_uv.x)) / max(w.x, 1e-4), 0.0, 1.0); o = v_col * a; return; }
  if (k == 1) { float a = max(0.0, 1.0 - abs(v_uv.x)); o = v_col * a * a; return; }
  float d = length(v_uv);
  if (k == 2) { float a = max(0.0, 1.0 - d); o = v_col * a * a; return; }
  if (k == 3) { float e = max(w.x, w.y); float a = smoothstep(1.0, 1.0 - e * 1.5, d) * smoothstep(1.0 - v_p - e * 1.5, 1.0 - v_p, d); o = v_col * a; return; }
  if (k == 4) { vec2 t = texture(u_glyph, v_uv).rg; float a = max(t.r, t.g); o = vec4(mix(u_ink, v_col.rgb, t.r), 1.0) * a * v_col.a; return; }
  float side = v_uv.x, round_ = sqrt(max(0.0, 1.0 - side * side));
  float edge = clamp((1.0 - abs(side)) / max(w.x, 1e-4), 0.0, 1.0);
  if (k == 5) { // corda ritorta
    float tw = 0.5 + 0.5 * sin((v_uv.y - side * 2.2) * 1.55);
    vec3 c = v_col.rgb * (0.5 + 0.5 * round_) * (0.78 + 0.3 * tw) + vec3(0.08) * smoothstep(0.7, 0.2, abs(side + 0.35));
    o = vec4(c, 1.0) * edge * v_col.a; return;
  }
  if (k == 6) { // impugnatura a strisce, morbida come lana
    float s = fract((v_uv.y - side * 7.0) / 39.0) * 3.0;
    float f = max(fwidth(v_uv.y), 0.4) / 13.0;
    vec3 cream = vec3(1.0, 0.955, 0.885);
    vec3 second = mix(v_col.rgb, v_col.gbr, 0.55) * 0.95;
    vec3 c = mix(v_col.rgb, cream, smoothstep(1.0 - f, 1.0 + f, s));
    c = mix(c, second, smoothstep(2.0 - f, 2.0 + f, s));
    c = mix(c, v_col.rgb, smoothstep(3.0 - f, 3.0, s));
    float fuzz = 0.94 + 0.06 * sin(v_uv.y * 2.9 + side * 3.0) * sin(side * 17.0);
    c *= (0.42 + 0.62 * round_) * fuzz;
    c += vec3(1.0, 0.96, 0.9) * 0.2 * exp(-pow((side + 0.38) * 3.6, 2.0));
    o = vec4(c, 1.0) * edge * v_col.a; return;
  }
  if (k == 7) { float a = smoothstep(1.0, 1.0 - max(w.x, w.y) * 1.5, d); o = v_col * a; return; }
  if (k == 8) { // stellina a quattro punte
    vec2 q = abs(v_uv); float a = max(0.0, 1.0 - (sqrt(q.x) + sqrt(q.y))); o = v_col * a * 2.2; return;
  }
  o = v_col;
}`

const SIZE = 10
export type Color = readonly [number, number, number, number]
/** Colore pieno con trasparenza. */
export const solid = (c: Rgb | readonly number[], a = 1): Color => [c[0]! * a, c[1]! * a, c[2]! * a, a]
/** Colore che si somma: per le luci. */
export const light = (c: Rgb | readonly number[], a = 1): Color => [c[0]! * a, c[1]! * a, c[2]! * a, 0]

export interface Glyphs { texture: WebGLTexture; cell: number; get(ch: string): { u0: number; v0: number; u1: number; v1: number; w: number; adv: number } | undefined; pad: number; em: number }

export class Batch {
  private gl: GL
  private prog: Program
  private vao: WebGLVertexArrayObject
  private buf: WebGLBuffer
  private data = new Float32Array(SIZE * 6 * 1500)
  private n = 0
  glyphs: Glyphs | null = null

  constructor(gl: GL) {
    this.gl = gl
    this.prog = program(gl, VERT, FRAG, ['a_pos', 'a_uv', 'a_col', 'a_kind'])
    this.vao = gl.createVertexArray()!
    this.buf = gl.createBuffer()!
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf)
    ;[[2, 0], [2, 8], [4, 16], [2, 32]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n!, gl.FLOAT, false, SIZE * 4, off!) })
    gl.bindVertexArray(null)
  }

  private v(x: number, y: number, u: number, w: number, c: Color, kind: number, p: number): void {
    const d = this.data, i = this.n * SIZE
    d[i] = x; d[i + 1] = y; d[i + 2] = u; d[i + 3] = w
    d[i + 4] = c[0]; d[i + 5] = c[1]; d[i + 6] = c[2]; d[i + 7] = c[3]
    d[i + 8] = kind; d[i + 9] = p
    this.n++
  }

  private room(verts: number): void {
    if ((this.n + verts) * SIZE <= this.data.length) return
    const bigger = new Float32Array(Math.max(this.data.length * 2, (this.n + verts) * SIZE))
    bigger.set(this.data)
    this.data = bigger
  }

  /** Quadrato girato, con coordinate da -1 a 1. */
  sprite(kind: number, x: number, y: number, rx: number, ry: number, c: Color, rot = 0, p = 0): void {
    this.room(6)
    const cs = Math.cos(rot), sn = Math.sin(rot)
    const at = (u: number, w: number) => this.v(x + u * rx * cs - w * ry * sn, y + u * rx * sn + w * ry * cs, u, w, c, kind, p)
    at(-1, -1); at(1, -1); at(1, 1); at(-1, -1); at(1, 1); at(-1, 1)
  }
  glow(x: number, y: number, r: number, c: Color): void { this.sprite(2, x, y, r, r, c) }
  ring(x: number, y: number, r: number, thick: number, c: Color): void { this.sprite(3, x, y, r, r, c, 0, Math.min(1, thick / r)) }
  dot(x: number, y: number, r: number, c: Color): void { this.sprite(7, x, y, r, r, c) }
  star(x: number, y: number, r: number, c: Color, rot = 0): void { this.sprite(8, x, y, r, r, c, rot) }

  /** Linea spessa lungo dei punti [x, y, x, y…]. `width` è la mezza larghezza. */
  line(pts: ArrayLike<number>, width: number | ((t: number) => number), c: Color | ((t: number) => Color), kind = 0, o: { from?: number; round?: boolean } = {}): void {
    const n = pts.length / 2
    if (n < 2) return
    this.room((n - 1) * 6 + 12)
    let along = o.from ?? 0
    let pl: number[] | null = null
    const col = typeof c === 'function' ? c : () => c
    const wide = typeof width === 'function' ? width : () => width
    for (let i = 0; i < n - 1; i++) {
      const x0 = pts[i * 2]!, y0 = pts[i * 2 + 1]!, x1 = pts[i * 2 + 2]!, y1 = pts[i * 2 + 3]!
      const len = Math.hypot(x1 - x0, y1 - y0) || 1e-3
      const nx = -(y1 - y0) / len, ny = (x1 - x0) / len
      let mx = nx, my = ny
      if (i < n - 2) {
        const x2 = pts[i * 2 + 4]!, y2 = pts[i * 2 + 5]!, l2 = Math.hypot(x2 - x1, y2 - y1) || 1e-3
        mx = nx - (y2 - y1) / l2; my = ny + (x2 - x1) / l2
        const l = Math.hypot(mx, my) || 1
        mx /= l; my /= l
        const s = 1 / Math.max(0.35, mx * nx + my * ny)
        mx *= s; my *= s
      }
      const w0 = wide(i / (n - 1)), w1 = wide((i + 1) / (n - 1))
      const a = pl ?? [x0 - nx * w0, y0 - ny * w0, x0 + nx * w0, y0 + ny * w0]
      const b = [x1 - mx * w1, y1 - my * w1, x1 + mx * w1, y1 + my * w1]
      const c0 = col(i / (n - 1)), c1 = col((i + 1) / (n - 1)), v0 = along, v1 = along + len
      this.v(a[0]!, a[1]!, -1, v0, c0, kind, 0); this.v(a[2]!, a[3]!, 1, v0, c0, kind, 0); this.v(b[2]!, b[3]!, 1, v1, c1, kind, 0)
      this.v(a[0]!, a[1]!, -1, v0, c0, kind, 0); this.v(b[2]!, b[3]!, 1, v1, c1, kind, 0); this.v(b[0]!, b[1]!, -1, v1, c1, kind, 0)
      pl = b
      along = v1
    }
    if (o.round) { this.dot(pts[0]!, pts[1]!, wide(0), col(0)); this.dot(pts[n * 2 - 2]!, pts[n * 2 - 1]!, wide(1), col(1)) }
  }

  /** Poligono convesso pieno; il colore può cambiare con l'altezza. */
  poly(pts: number[], c: Color | ((y: number) => Color)): void {
    const n = pts.length / 2, col = typeof c === 'function' ? c : () => c
    this.room((n - 2) * 3)
    for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) this.v(pts[k * 2]!, pts[k * 2 + 1]!, 0, 0, col(pts[k * 2 + 1]!), 9, 0)
  }

  /** Rettangolo con gli angoli tondi: riempimento sfumato e, se serve, un bordo. */
  panel(x: number, y: number, w: number, h: number, r: number, top: Color, low: Color, edge?: { width: number; color: Color }): void {
    const p: number[] = []
    for (const [cx, cy, a] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]] as const) {
      for (let k = 0; k <= 6; k++) { const t = ((a + k * 15) * Math.PI) / 180; p.push(cx + Math.cos(t) * r, cy + Math.sin(t) * r) }
    }
    this.poly(p, (py) => { const t = Math.min(1, Math.max(0, (py - y) / h)); return top.map((v, i) => v + (low[i]! - v) * t) as unknown as Color })
    if (edge) this.line([...p, p[0]!, p[1]!], edge.width, edge.color)
  }

  /** Cifre e segni. x, y = centro del testo. */
  text(str: string, x: number, y: number, size: number, c: Color, o: { rot?: number; align?: 'center' | 'left' } = {}): void {
    const g = this.glyphs
    if (!g) return
    const k = size / g.em, cs = Math.cos(o.rot ?? 0), sn = Math.sin(o.rot ?? 0)
    let w = 0
    for (const ch of str) w += (g.get(ch)?.adv ?? 0) * k
    let pen = o.align === 'left' ? 0 : -w / 2
    this.room(str.length * 6)
    for (const ch of str) {
      const m = g.get(ch)
      if (!m) continue
      const x0 = pen - g.pad * k, x1 = x0 + m.w * k, y0 = -g.cell * k * 0.5, y1 = g.cell * k * 0.5
      const at = (px: number, py: number, u: number, v: number) => this.v(x + px * cs - py * sn, y + px * sn + py * cs, u, v, c, 4, 0)
      at(x0, y0, m.u0, m.v0); at(x1, y0, m.u1, m.v0); at(x1, y1, m.u1, m.v1); at(x0, y0, m.u0, m.v0); at(x1, y1, m.u1, m.v1); at(x0, y1, m.u0, m.v1)
      pen += m.adv * k
    }
  }

  flush(w: number, h: number, ink: Rgb): void {
    if (!this.n) return
    const { gl, prog } = this
    prog.use()
    gl.uniform2f(prog.u('u_res'), w, h)
    gl.uniform3fv(prog.u('u_ink'), ink)
    if (this.glyphs) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.glyphs.texture); gl.uniform1i(prog.u('u_glyph'), 0) }
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf)
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * SIZE), gl.DYNAMIC_DRAW)
    gl.drawArrays(gl.TRIANGLES, 0, this.n)
    gl.bindVertexArray(null)
    this.n = 0
  }
}
