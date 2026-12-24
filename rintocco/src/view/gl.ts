// Il minimo indispensabile per parlare con WebGL2.
export type GL = WebGL2RenderingContext

export interface Program { use(): void; u(name: string): WebGLUniformLocation | null; id: WebGLProgram }

export function program(gl: GL, vert: string, frag: string, attribs: string[]): Program {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${src}`)
    gl.compileShader(s)
    return s
  }
  const id = gl.createProgram()!
  const vs = make(gl.VERTEX_SHADER, vert), fs = make(gl.FRAGMENT_SHADER, frag)
  gl.attachShader(id, vs)
  gl.attachShader(id, fs)
  attribs.forEach((name, i) => gl.bindAttribLocation(id, i, name))
  gl.linkProgram(id)
  if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`shader: ${gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(id)}`)
  }
  const cache = new Map<string, WebGLUniformLocation | null>()
  return {
    id,
    use: () => gl.useProgram(id),
    u(name) {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(id, name))
      return cache.get(name)!
    },
  }
}

export type Rgb = [number, number, number]
export const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
export function hex(h: string): Rgb {
  return [1, 3, 5].map((i) => toLinear(parseInt(h.slice(i, i + 2), 16) / 255)) as Rgb
}
export const mix3 = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Uscita comune degli shader: morbida nelle luci, poi sRGB. */
export const OUT = `
vec3 toScreen(vec3 c){
  c = max(c, 0.0);
  vec3 k = c - 0.72;
  c = mix(c, 0.72 + 0.28 * (1.0 - exp(-k / 0.28)), step(0.0, k));
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}`
