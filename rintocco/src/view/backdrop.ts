// Lo sfondo: cielo, stelle, luna, sole, nuvole di carta e una città che si accende.
import { hashSeed, makeRng, next, type Rng } from '../core/rng.ts'
import { program, type GL, type Program } from './gl.ts'
import type { Mood } from './palette.ts'

const SKY = `
in vec2 v_uv; out vec4 o;
uniform vec3 u_sky[5]; uniform vec2 u_res; uniform float u_time, u_night, u_moon, u_px; uniform vec3 u_sun; uniform vec2 u_moonAt;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 grad(float y){
  vec3 c = mix(u_sky[0], u_sky[1], smoothstep(0.0, 0.3, y));
  c = mix(c, u_sky[2], smoothstep(0.3, 0.58, y));
  c = mix(c, u_sky[3], smoothstep(0.58, 0.8, y));
  return mix(c, u_sky[4], smoothstep(0.8, 1.0, y));
}
void main(){
  vec2 p = vec2(v_uv.x * u_res.x, v_uv.y * u_res.y);
  vec3 c = grad(v_uv.y);
  if (u_night > 0.02) {
    // Stelle: una per cella, con un tremolio lento.
    for (int k = 0; k < 2; k++) {
      float s = k == 0 ? 34.0 : 61.0;
      vec2 g = p / s + float(k) * 7.3, id = floor(g), f = fract(g) - 0.5;
      float h = hash(id);
      if (h > 0.55) {
        vec2 at = (vec2(hash(id + 1.7), hash(id + 9.1)) - 0.5) * 0.7;
        float d = length(f - at) * s, r = 0.55 + h * (k == 0 ? 0.55 : 1.05);
        float tw = 0.65 + 0.35 * sin(u_time * (0.6 + h * 1.7) + h * 40.0);
        c += vec3(1.0, 0.95, 0.86) * (1.0 - smoothstep(r * 0.4, r + 0.6, d)) * tw * u_night * (1.0 - smoothstep(0.45, 0.72, v_uv.y));
      }
    }
  }
  if (u_sun.z > 0.01) {
    float d = length(p - u_sun.xy * u_res), R = 0.12 * min(u_res.x, 560.0) * (0.9 + 0.1 * u_sun.z);
    c = mix(c, vec3(1.0, 0.86, 0.6), 0.55 * u_sun.z * exp(-d / (R * 2.2)));
    c = mix(c, mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.86, 0.6), clamp(d / R, 0.0, 1.0)), (1.0 - smoothstep(R - 1.0, R + 1.0, d)) * min(1.0, u_sun.z * 1.4));
  }
  if (u_moon > 0.01) {
    vec2 q = p - u_moonAt; float R = 0.062 * min(u_res.x, 560.0), d = length(q);
    c += vec3(0.62, 0.66, 1.0) * 0.3 * u_moon * exp(-d / (R * 1.9));
    float disc = 1.0 - smoothstep(R - 0.8, R + 0.8, d);
    float crater = smoothstep(R * 0.3, R * 0.2, length(q - R * vec2(0.3, -0.22))) + smoothstep(R * 0.2, R * 0.12, length(q - R * vec2(-0.3, 0.32))) + smoothstep(R * 0.24, R * 0.15, length(q - R * vec2(-0.18, -0.42)));
    c = mix(c, vec3(1.0, 0.97, 0.88) - crater * vec3(0.10, 0.10, 0.07), disc * u_moon);
  }
  // Un filo di grana toglie le bande dal cielo.
  c += (hash(p + 0.5) - 0.5) / 255.0 * 1.6;
  o = vec4(c, 1.0);
}`

const PAPER_VERT = `
in vec2 a_pos; in vec3 a_inf; // sfumatura, strato, seme della finestra
uniform vec2 u_res; uniform float u_time, u_lit;
out float v_shade; flat out float v_layer; out float v_glow;
void main(){
  v_shade = a_inf.x; v_layer = a_inf.y;
  float s = a_inf.z;
  v_glow = smoothstep(s, s + 0.03, u_lit) * (0.86 + 0.14 * sin(u_time * (0.7 + s * 3.0) + s * 90.0));
  gl_Position = vec4(a_pos.x / u_res.x * 2.0 - 1.0, 1.0 - a_pos.y / u_res.y * 2.0, 0.0, 1.0);
}`
const PAPER = `
in float v_shade; flat in float v_layer; in float v_glow; out vec4 o;
uniform vec3 u_town[3], u_post[2], u_cloud, u_low;
void main(){
  int l = int(v_layer + 0.5);
  if (l == 9) { // finestra
    vec3 off = mix(u_town[2], u_town[1], 0.55);
    o = vec4(mix(off, vec3(1.0, 0.88, 0.58), v_glow), 1.0); return;
  }
  if (l == 8) { o = vec4(vec3(1.0, 0.72, 0.35) * v_shade * v_shade * v_glow * 0.42, 0.0); return; } // alone della finestra
  if (l == 7) { float a = v_shade; o = vec4(u_cloud * a, a); return; }
  if (l >= 5) { // pilastri: 5 ombra, 6 luce
    o = vec4(mix(u_post[0], u_post[1], v_shade), 1.0); return;
  }
  vec3 c = u_town[l];
  c = mix(c, u_low, (1.0 - v_shade) * (l == 0 ? 0.35 : l == 1 ? 0.18 : 0.0));
  c *= 0.94 + 0.12 * v_shade;
  o = vec4(c, 1.0);
}`

const QUAD_VERT = `in vec2 a_pos; out vec2 v_uv; void main(){ v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5); gl_Position = vec4(a_pos, 0.0, 1.0); }`

/** Ritagli di carta: forme piatte con una sfumatura. */
class Paper {
  data: number[] = []
  tri(a: number[], b: number[], c: number[], layer: number, seed = 2): void {
    for (const p of [a, b, c]) this.data.push(p[0]!, p[1]!, p[2] ?? 1, layer, seed)
  }
  quad(x0: number, y0: number, x1: number, y1: number, layer: number, s0: number, s1: number, seed = 2): void {
    this.tri([x0, y0, s0], [x1, y0, s0], [x1, y1, s1], layer, seed)
    this.tri([x0, y0, s0], [x1, y1, s1], [x0, y1, s1], layer, seed)
  }
  /** Ventaglio convesso. */
  fan(points: number[][], layer: number, seed = 2): void {
    for (let i = 1; i < points.length - 1; i++) this.tri(points[0]!, points[i]!, points[i + 1]!, layer, seed)
  }
  ellipse(x: number, y: number, rx: number, ry: number, layer: number, s: (dy: number) => number, from = 0, to = Math.PI * 2, n = 22): void {
    const p = [[x, y, s(0)]]
    for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; p.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry, s(Math.sin(a))]) }
    this.fan(p, layer)
  }
}

interface Cloud { x: number; y: number; w: number; speed: number; puffs: [number, number, number][]; alpha: number }

export interface Layout { w: number; h: number; left: number; right: number; ground: number; postW: number; ropeY: number }

export class Backdrop {
  private gl: GL
  private sky: Program
  private paper: Program
  private quad: WebGLVertexArrayObject
  private town: WebGLVertexArrayObject
  private townBuf: WebGLBuffer
  private townCount = 0
  private postStart = 0
  private clouds: Cloud[] = []
  private cloudVao: WebGLVertexArrayObject
  private cloudBuf: WebGLBuffer
  private layout!: Layout
  /** Finestre in basso, per farci partire le scintille. */
  windows: { x: number; y: number; seed: number }[] = []

  constructor(gl: GL) {
    this.gl = gl
    this.sky = program(gl, QUAD_VERT, SKY, ['a_pos'])
    this.paper = program(gl, PAPER_VERT, PAPER, ['a_pos', 'a_inf'])
    this.quad = gl.createVertexArray()!
    gl.bindVertexArray(this.quad)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const make = (): [WebGLVertexArrayObject, WebGLBuffer] => {
      const vao = gl.createVertexArray()!, buf = gl.createBuffer()!
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0)
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8)
      return [vao, buf]
    }
    ;[this.town, this.townBuf] = make()
    ;[this.cloudVao, this.cloudBuf] = make()
    gl.bindVertexArray(null)
  }

  /** Costruisce la città per questa misura di schermo. Stesso seme = stessa città. */
  build(l: Layout, seed = 'città'): void {
    this.layout = l
    const p = new Paper(), r = makeRng(hashSeed(seed))
    this.windows = []
    const unit = Math.min(1.25, Math.max(0.85, l.w / 420))
    this.row(p, r, 0, l.ground - 92 * unit, unit * 0.95, 0)
    this.row(p, r, 1, l.ground - 46 * unit, unit * 1.05, 0.5)
    this.row(p, r, 2, l.ground + 8 * unit, unit * 1.2, 1)
    this.postStart = p.data.length / 5
    // Pilastri della cella campanaria.
    for (const side of [-1, 1]) {
      const inner = side < 0 ? l.left : l.right, outer = inner + side * l.postW
      const x0 = Math.min(inner, outer), x1 = Math.max(inner, outer)
      p.quad(x0, -10, x1, l.h + 10, 5, 0.1, 0)
      const lit = side < 0 ? [x1 - l.postW * 0.3, x1 - 1.5] : [x0 + 1.5, x0 + l.postW * 0.3]
      p.quad(lit[0]!, -10, lit[1]!, l.h + 10, 6, 0.75, 0.35)
      for (let y = 40, k = 0; y < l.h; y += 58, k++) p.quad(x0, y, x1, y + 2.5, 5, 0, 0)
      const cap = l.ropeY - 20
      p.quad(x0 - 5, cap, x1 + 5, cap + 15, 6, 0.95, 0.5)
      p.quad(x0 - 5, cap + 15, x1 + 5, cap + 18, 5, 0, 0)
    }
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.townBuf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p.data), gl.STATIC_DRAW)
    this.townCount = p.data.length / 5
    this.clouds = Array.from({ length: Math.round(5 + l.w / 260) }, (_, i) => {
      const w = (70 + next(r) * 110) * unit
      return {
        x: next(r) * (l.w + 300), y: l.h * (0.16 + 0.44 * ((i + next(r)) / 7) % 0.5), w, speed: 1.6 + next(r) * 3.4, alpha: 0.13 + next(r) * 0.16,
        puffs: Array.from({ length: 6 }, (_, k): [number, number, number] => [(k / 5 - 0.5) * w * 1.3, -Math.sin((k / 5) * Math.PI) * w * 0.13 * (0.6 + next(r)), w * (0.1 + 0.13 * Math.sin((k / 5) * Math.PI) + next(r) * 0.05)]),
      }
    })
  }

  private row(p: Paper, r: Rng, layer: number, base: number, u: number, near: number): void {
    const { w, h } = this.layout
    const bottom = h + 20
    let x = -14 - next(r) * 20
    let last = ''
    let dome = layer === 1 ? 1 : 0
    while (x < w + 20) {
      const roll = next(r)
      let type = roll < 0.42 ? 'casa' : roll < 0.62 ? 'piatta' : roll < 0.76 ? 'torre' : roll < 0.9 ? 'cipresso' : 'cupola'
      if (type === last && type !== 'casa') type = 'casa'
      if (type === 'cupola' && dome-- <= 0) type = 'piatta'
      last = type
      const bw = (type === 'cupola' ? 64 : type === 'torre' ? 17 : type === 'cipresso' ? 12 : 24 + next(r) * 22) * u
      const top = base - (type === 'cupola' ? 34 : 8 + next(r) * 34) * u
      const x1 = x + bw, mid = x + bw / 2
      const wall = (a: number, y: number, b: number) => p.quad(a, y, b, bottom, layer, 1, 0)
      if (type === 'cipresso') {
        const t = top - 22 * u
        p.fan([[mid, base + 6, 0.5], [x - 1, base, 0.6], [x + bw * 0.12, base - (base - t) * 0.45, 0.8], [mid, t, 1], [x1 - bw * 0.12, base - (base - t) * 0.45, 0.8], [x1 + 1, base, 0.6]], layer)
        p.quad(x - 6, base, x1 + 6, bottom, layer, 0.6, 0)
      } else {
        wall(x, top, x1)
        if (type === 'casa') p.fan([[x - 2 * u, top, 0.9], [mid, top - bw * (0.3 + next(r) * 0.22), 1], [x1 + 2 * u, top, 0.9]], layer)
        if (type === 'casa' && next(r) < 0.5) p.quad(x + bw * 0.2, top - bw * 0.34, x + bw * 0.2 + 4 * u, top, layer, 1, 0.9)
        if (type === 'piatta') { p.quad(x - 1.5 * u, top - 3 * u, x1 + 1.5 * u, top, layer, 1, 1); if (next(r) < 0.4) p.quad(mid, top - 9 * u, mid + 6 * u, top, layer, 1, 1) }
        if (type === 'torre') {
          const t = top - 34 * u
          p.quad(x, t, x1, top, layer, 1, 1)
          p.quad(x - 2.5 * u, t - 3 * u, x1 + 2.5 * u, t, layer, 1, 1)
          p.fan([[x - 1.5 * u, t - 3 * u, 1], [mid, t - 30 * u, 1], [x1 + 1.5 * u, t - 3 * u, 1]], layer)
          p.quad(mid - 0.7 * u, t - 40 * u, mid + 0.7 * u, t - 28 * u, layer, 1, 1)
        }
        if (type === 'cupola') {
          const R = bw * 0.36, cy = top - 15 * u
          p.quad(mid - R - 2 * u, cy, mid + R + 2 * u, top, layer, 1, 0.9)
          p.ellipse(mid, cy, R, R * 1.18, layer, (s) => 0.9 - s * 0.1, Math.PI, Math.PI * 2)
          p.quad(mid - 4 * u, cy - R * 1.18 - 8 * u, mid + 4 * u, cy - R * 1.1, layer, 1, 1)
          p.fan([[mid - 5 * u, cy - R * 1.18 - 8 * u, 1], [mid, cy - R * 1.18 - 18 * u, 1], [mid + 5 * u, cy - R * 1.18 - 8 * u, 1]], layer)
        }
        // Finestre
        if (layer > 0 && type !== 'cipresso') {
          const ww = 3.6 * u, hh = 5.6 * u, sx = 9.5 * u, sy = 13 * u
          const cols = Math.max(1, Math.floor((bw - 5 * u) / sx)), x0 = mid - ((cols - 1) * sx) / 2
          for (let yy = top + 9 * u; yy < base + (near ? 74 : 40) * u; yy += sy) for (let c = 0; c < cols; c++) {
            if (next(r) < 0.42) continue
            const cx = x0 + c * sx, s = 0.03 + next(r) * 0.97
            if (near) {
              const g = 11 * u
              for (let k = 0; k < 10; k++) {
                const at = (j: number) => [cx + Math.cos(j * 0.6283) * g, yy + hh / 2 + Math.sin(j * 0.6283) * g, 0]
                p.tri([cx, yy + hh / 2, 1], at(k), at(k + 1), 8, s)
              }
            }
            p.quad(cx - ww / 2, yy, cx + ww / 2, yy + hh, 9, 1, 1, s)
            this.windows.push({ x: cx, y: yy, seed: s })
          }
        }
      }
      x = x1 + (next(r) < 0.25 ? 3 * u : 0)
    }
    // Il terreno chiude eventuali buchi.
    p.quad(-20, base + 2, w + 20, bottom, layer, 0.55, 0)
  }

  draw(mood: Mood, time: number, lit: number, moonAt: [number, number]): void {
    const { gl, sky, paper, layout: l } = this
    gl.disable(gl.BLEND)
    sky.use()
    gl.uniform3fv(sky.u('u_sky'), mood.sky.flat())
    gl.uniform2f(sky.u('u_res'), l.w, l.h)
    gl.uniform1f(sky.u('u_time'), time)
    gl.uniform1f(sky.u('u_night'), mood.night)
    gl.uniform1f(sky.u('u_moon'), mood.moon)
    gl.uniform2f(sky.u('u_moonAt'), moonAt[0], moonAt[1])
    gl.uniform3fv(sky.u('u_sun'), mood.sun)
    gl.bindVertexArray(this.quad)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    paper.use()
    gl.uniform2f(paper.u('u_res'), l.w, l.h)
    gl.uniform1f(paper.u('u_time'), time)
    gl.uniform1f(paper.u('u_lit'), lit)
    gl.uniform3fv(paper.u('u_town'), mood.town.flat())
    gl.uniform3fv(paper.u('u_post'), mood.post.flat())
    gl.uniform3fv(paper.u('u_cloud'), mood.cloud)
    gl.uniform3fv(paper.u('u_low'), mood.sky[3]!)
    // Nuvole: poche, si ricalcolano a ogni fotogramma.
    const c = new Paper(), span = l.w + 320
    for (const cl of this.clouds) {
      const cx = ((cl.x + time * cl.speed) % span) - 160
      const n = cl.puffs.length, top: number[][] = []
      for (let k = 0; k <= 28; k++) {
        const x = (k / 28 - 0.5) * cl.w * 1.62
        let y = 0
        for (let j = 0; j < n; j++) { const [px, py, pr] = cl.puffs[j]!, dx = x - px; if (Math.abs(dx) < pr) y = Math.min(y, py - Math.sqrt(pr * pr - dx * dx)) }
        top.push([cx + x, cl.y + y])
      }
      for (let k = 0; k < 28; k++) {
        const a = top[k]!, b = top[k + 1]!
        c.tri([a[0]!, a[1]!, cl.alpha], [b[0]!, b[1]!, cl.alpha], [b[0]!, cl.y, cl.alpha * 0.25], 7)
        c.tri([a[0]!, a[1]!, cl.alpha], [b[0]!, cl.y, cl.alpha * 0.25], [a[0]!, cl.y, cl.alpha * 0.25], 7)
      }
    }
    gl.bindVertexArray(this.cloudVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cloudBuf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(c.data), gl.DYNAMIC_DRAW)
    gl.drawArrays(gl.TRIANGLES, 0, c.data.length / 5)
    gl.bindVertexArray(this.town)
    gl.drawArrays(gl.TRIANGLES, 0, this.postStart)
    gl.bindVertexArray(null)
  }

  drawPosts(): void {
    const { gl } = this
    this.paper.use()
    gl.bindVertexArray(this.town)
    gl.drawArrays(gl.TRIANGLES, this.postStart, this.townCount - this.postStart)
    gl.bindVertexArray(null)
  }
}
