// Disegna le campane in 3D: smalto lucido, ottone, legno, vetro. La luce arriva da un cielo finto fatto di formule.
import { BELL_KINDS } from '../core/bells.ts'
import type { BellKind } from '../core/types.ts'
import { buildBell, DIGIT, type BellShape } from './bells3d.ts'
import { OUT, program, type GL, type Program, type Rgb } from './gl.ts'

export interface BellDraw {
  kind: BellKind
  x: number
  y: number
  /** Pixel per unità. */
  size: number
  /** 0 = in fondo, 1 = davanti a tutto. */
  depth: number
  swing: number
  tip: number
  loose: number
  /** Lampo quando suona, 0..1. */
  flash: number
  /** 0 = sveglia, 1 = muta (gelo, corvi, nebbia). */
  mute: number
  color: Rgb
  /** 1-5, oppure 6 = stella. */
  digit: number
  /** Ingrandisce il numero sulle campane rimpicciolite, così si legge sempre alla stessa misura. */
  ink?: number
}

/** Luci del momento: cambiano con l'ora. */
export interface Light { zenith: Rgb; horizon: Rgb; ground: Rgb; key: Rgb; rim: Rgb }

const VERT = `
in vec3 a_pos; in vec3 a_nrm; in vec2 a_mat;
in vec4 i_a; in vec4 i_b; in vec4 i_c; in vec2 i_d;
uniform vec2 u_res; uniform float u_tilt; uniform float u_top; uniform float u_joint; uniform float u_isLoose;
out vec3 v_n; out vec3 v_p; out vec3 v_o; flat out float v_mat; out float v_ao; flat out vec4 v_c; flat out float v_flash; flat out vec2 v_digit;
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(v.x*c - v.y*s, v.x*s + v.y*c); }
void main(){
  vec3 p = a_pos, n = a_nrm;
  if (u_isLoose > 0.5) { p.y -= u_joint; p.xy = rot(p.xy, i_b.z); n.xy = rot(n.xy, i_b.z); p.y += u_joint; }
  v_o = p;
  p.y -= u_top;
  p.yz = rot(p.yz, i_b.y + u_tilt); n.yz = rot(n.yz, i_b.y + u_tilt);
  p.xy = rot(p.xy, i_b.x); n.xy = rot(n.xy, i_b.x);
  v_n = n; v_p = p; v_mat = a_mat.x; v_ao = a_mat.y; v_c = i_c; v_flash = i_b.w; v_digit = i_d;
  vec2 s = i_a.xy + vec2(p.x, -p.y) * i_a.z;
  gl_Position = vec4(s.x / u_res.x * 2.0 - 1.0, 1.0 - s.y / u_res.y * 2.0, 1.0 - 2.0 * (i_a.w + (p.z + 1.4) * 0.0075), 1.0);
}`

const FRAG = `
in vec3 v_n; in vec3 v_p; in vec3 v_o; flat in float v_mat; in float v_ao; flat in vec4 v_c; flat in float v_flash; flat in vec2 v_digit;
uniform sampler2D u_digits; uniform vec4 u_face; uniform vec2 u_faceKind;
uniform vec3 u_zenith, u_horizon, u_ground, u_key, u_rim;
out vec4 o;
${OUT}
// Finestra luminosa rettangolare vista in direzione d.
float pane(vec3 d, vec3 n, vec2 size, float soft){
  vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), n)), b = cross(n, t);
  float w = dot(d, n);
  if (w <= 0.0) return 0.0;
  vec2 q = abs(vec2(dot(d, t), dot(d, b)) / w) - size;
  float m = max(q.x, q.y);
  return 1.0 - smoothstep(-soft, soft, m);
}
vec3 env(vec3 d, float rough){
  float w = 0.06 + rough * 0.9;
  vec3 c = mix(u_ground, u_horizon, smoothstep(-0.35 - w, 0.02 + w, d.y));
  c = mix(c, u_zenith, smoothstep(0.05 - w * 0.5, 0.75 + w, d.y));
  float soft = 0.022 + rough * 0.8, gain = 1.0 / (1.0 + rough * 5.0);
  c += u_key * (pane(d, normalize(vec3(-0.62, 0.66, 0.62)), vec2(0.3, 0.42), soft) * 15.0 * gain);
  c += u_rim * (pane(d, normalize(vec3(0.95, 0.28, 0.32)), vec2(0.12, 0.95), soft) * 9.0 * gain);
  c += u_key * (pane(d, normalize(vec3(-0.1, -0.75, 0.75)), vec2(0.9, 0.12), soft) * 0.9 * gain);
  return c;
}
vec3 irradiance(vec3 n){
  vec3 c = mix(u_ground, u_horizon, smoothstep(-1.0, 0.1, n.y));
  c = mix(c, u_zenith, smoothstep(0.0, 1.2, n.y) * 0.7);
  float k = max(0.0, dot(n, normalize(vec3(-0.62, 0.6, 0.62))) * 0.72 + 0.28);
  float r = max(0.0, dot(n, normalize(vec3(0.95, 0.25, 0.3))));
  return c * 0.62 + u_key * k * k * 1.45 + u_rim * r * r * 0.4;
}
void main(){
  vec3 n = normalize(v_n);
  if (!gl_FrontFacing) n = -n;
  float nz = max(n.z, 0.0);
  vec3 r = vec3(2.0 * nz * n.x, 2.0 * nz * n.y, 2.0 * nz * nz - 1.0);
  float f5 = pow(1.0 - nz, 5.0);
  int m = int(v_mat + 0.5);
  vec3 base = v_c.rgb, c;
  float metal = 0.0, rough = 0.25, coat = 1.0;
  vec3 f0 = vec3(0.045);
  if (m == 1) { base = vec3(0.86, 0.47, 0.11); metal = 1.0; rough = 0.2; }
  else if (m == 2) { base = vec3(0.10, 0.045, 0.03); metal = 0.35; rough = 0.55; coat = 0.2; }
  else if (m == 3) { base = vec3(0.92, 0.84, 0.68); rough = 0.35; coat = 0.6; }
  else if (m == 4) { base = vec3(0.72, 0.76, 0.84); metal = 1.0; rough = 0.16; }
  else if (m == 5) { base = vec3(1.0, 0.62, 0.13); metal = 1.0; rough = 0.13; }
  else if (m == 7) {
    float g = sin(v_o.x * 3.0 + sin(v_o.y * 23.0 + v_o.z * 5.0) * 0.6 + v_o.y * 38.0);
    base = mix(vec3(0.27, 0.10, 0.045), vec3(0.42, 0.18, 0.07), 0.5 + 0.5 * g); rough = 0.5; coat = 0.45;
  }
  else if (m == 8) { base = vec3(0.10, 0.085, 0.11); metal = 0.8; rough = 0.4; }
  else if (m == 9) { base = vec3(0.86, 0.70, 0.45); rough = 0.8; coat = 0.1; }
  else if (m == 10) { base = vec3(0.72, 0.05, 0.035); }
  float ao = v_ao, ink = 0.0, halo = 0.0;
  if (v_digit.x > 0.5 && (m == 0 || m == 3 || m == 6) && v_o.z > 0.05) {
    // Il numero è dipinto sotto lo smalto: segue la curva e prende gli stessi riflessi.
    float fx = u_faceKind.x > 0.5 ? (v_o.x > 0.0 ? u_face.x : -u_face.x) : u_face.x;
    vec2 q = vec2(v_o.x - fx, u_face.y - v_o.y) / min(u_face.z, u_face.w * v_digit.y) + 0.5;
    if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) { vec2 g = texture(u_digits, vec2((v_digit.x - 1.0 + q.x) / 6.0, q.y)).rg; ink = g.r; if (u_faceKind.y < 0.5) halo = g.g; }
    vec3 paint = u_faceKind.y > 0.5 ? mix(v_c.rgb * 0.62, vec3(0.05, 0.01, 0.05), v_digit.x > 5.5 ? 0.0 : 0.12) : vec3(1.0, 0.95, 0.85);
    base = mix(mix(base, base * 0.16, halo), paint, ink);
  }
  coat *= 1.0 - 0.75 * max(ink, halo);
  if (m == 6) {
    // Vetro colorato: si vede attraverso, piegato.
    vec3 t = refract(vec3(0.0, 0.0, -1.0), n, 0.72);
    vec3 inside = env(vec3(-t.x, -t.y, abs(t.z)), 0.12);
    c = base * (0.35 + 1.5 * inside) * ao + base * 0.12;
    c += env(r, 0.03) * (0.08 + 0.9 * f5);
    // Il numero invece è smalto pieno: niente riflessi che lo attraversano.
    c = mix(c, base * (0.3 + 0.8 * irradiance(n)), max(ink, halo));
  } else if (metal > 0.5) {
    vec3 F = base + (1.0 - base) * f5 * 0.7;
    c = env(r, rough) * F * ao * 1.05 + base * irradiance(n) * 0.10 * ao;
  } else {
    // Smalto: colore pieno sotto, vetro lucido sopra.
    vec3 deep = base * mix(vec3(1.0), base + 0.3, 0.45 * (1.0 - ink));
    c = deep * irradiance(n) * ao;
    c += env(r, 0.012 + rough * 0.1) * (f0 + (1.0 - f0) * f5 * 0.75) * coat * ao;
    c += base * f5 * 0.18 * u_rim;
  }
  float grey = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(c, vec3(grey) * vec3(0.52, 0.56, 0.78), v_c.a * 0.82);
  c += (base * 0.55 + vec3(0.55, 0.42, 0.2)) * v_flash * (0.35 + 0.65 * (1.0 - nz)) * ao;
  o = vec4(toScreen(c), 1.0);
}`

/** Inclinazione della vista: si guarda un po' da sotto, così si vede la bocca delle campane. */
export const TILT = -0.23
const FLOATS = 14

interface Range { first: number; count: number }
interface Loaded { shape: BellShape; body: Range; loose: Range }

export class BellPass {
  shapes = {} as Record<BellKind, Loaded>
  private prog: Program
  private vao: WebGLVertexArrayObject
  private inst: WebGLBuffer
  private data = new Float32Array(FLOATS * 64)
  private gl: GL

  digits: WebGLTexture | null = null

  constructor(gl: GL) {
    this.gl = gl
    this.prog = program(gl, VERT, FRAG, ['a_pos', 'a_nrm', 'a_mat', 'i_a', 'i_b', 'i_c', 'i_d'])
    const verts: number[] = [], index: number[] = []
    const push = (m: { data: number[]; index: number[] }): Range => {
      const base = verts.length / 8, first = index.length
      for (const v of m.data) verts.push(v)
      for (const i of m.index) index.push(i + base)
      return { first, count: m.index.length }
    }
    for (const kind of BELL_KINDS) {
      const shape = buildBell(kind)
      this.shapes[kind] = { shape, body: push(shape.mesh), loose: push(shape.loose) }
    }
    this.vao = gl.createVertexArray()!
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW)
    ;[[3, 0], [3, 12], [2, 24]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n!, gl.FLOAT, false, 32, off!) })
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW)
    this.inst = gl.createBuffer()!
    for (const i of [3, 4, 5, 6]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1) }
    gl.bindVertexArray(null)
    this.triangles = index.length / 3
  }
  triangles: number

  draw(list: BellDraw[], w: number, h: number, light: Light): void {
    if (!list.length) return
    const { gl, prog } = this
    const sorted = [...list].sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0))
    if (this.data.length < sorted.length * FLOATS) this.data = new Float32Array(sorted.length * FLOATS * 2)
    sorted.forEach((d, i) => {
      this.data.set([d.x, d.y, d.size * this.shapes[d.kind].shape.scale, 0.05 + d.depth * 0.9, d.swing, d.tip, d.loose, d.flash, ...d.color, d.mute, d.digit, d.ink ?? 1], i * FLOATS)
    })
    prog.use()
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.digits)
    gl.uniform1i(prog.u('u_digits'), 1)
    gl.uniform2f(prog.u('u_res'), w, h)
    gl.uniform1f(prog.u('u_tilt'), TILT)
    gl.uniform3fv(prog.u('u_zenith'), light.zenith)
    gl.uniform3fv(prog.u('u_horizon'), light.horizon)
    gl.uniform3fv(prog.u('u_ground'), light.ground)
    gl.uniform3fv(prog.u('u_key'), light.key)
    gl.uniform3fv(prog.u('u_rim'), light.rim)
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst)
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, sorted.length * FLOATS), gl.DYNAMIC_DRAW)
    gl.enable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    for (let i = 0; i < sorted.length;) {
      const kind = sorted[i]!.kind
      let n = 1
      while (sorted[i + n]?.kind === kind) n++
      const { shape, body, loose } = this.shapes[kind]
      for (const k of [0, 1, 2, 3]) gl.vertexAttribPointer(3 + k, k === 3 ? 2 : 4, gl.FLOAT, false, FLOATS * 4, i * FLOATS * 4 + k * 16)
      const face = shape.face[shape.face.length - 1]!
      gl.uniform4f(prog.u('u_face'), face.x, face.y, face.max, DIGIT / shape.scale)
      gl.uniform2f(prog.u('u_faceKind'), shape.face.length > 1 ? 1 : 0, face.ink === 'dark' ? 1 : 0)
      gl.uniform1f(prog.u('u_top'), shape.top)
      gl.uniform1f(prog.u('u_joint'), shape.joint)
      gl.uniform1f(prog.u('u_isLoose'), 0)
      gl.drawElementsInstanced(gl.TRIANGLES, body.count, gl.UNSIGNED_INT, body.first * 4, n)
      if (loose.count) {
        gl.uniform1f(prog.u('u_isLoose'), 1)
        gl.drawElementsInstanced(gl.TRIANGLES, loose.count, gl.UNSIGNED_INT, loose.first * 4, n)
      }
      i += n
    }
    gl.bindVertexArray(null)
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
  }
}
