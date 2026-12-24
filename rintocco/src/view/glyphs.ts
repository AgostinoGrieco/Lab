// Trasforma il carattere dei numeri in una texture: rosso = pieno, verde = contorno.
import type { Glyphs } from './batch.ts'
import type { GL } from './gl.ts'

const CHARS = '0123456789+×.,KMBT-'

export function makeGlyphs(gl: GL, font = 'Caprasimo'): Glyphs {
  const em = 96, cell = 132, pad = 14
  const cv = document.createElement('canvas')
  cv.width = 1024; cv.height = 512
  const g = cv.getContext('2d', { willReadFrequently: true })!
  const map = new Map<string, { u0: number; v0: number; u1: number; v1: number; w: number; adv: number }>()
  g.textBaseline = 'alphabetic'
  g.lineJoin = 'round'
  let x = 0, y = 0
  for (const ch of CHARS) {
    g.font = `${ch === '×' ? em * 0.86 : em}px ${font}, Georgia, serif`
    const adv = g.measureText(ch).width, w = Math.ceil(adv + pad * 2)
    if (x + w > cv.width) { x = 0; y += cell }
    const bx = x + pad, by = y + cell * 0.5 + em * 0.335
    g.globalCompositeOperation = 'lighter'
    g.strokeStyle = '#0f0'; g.lineWidth = 20; g.strokeText(ch, bx, by)
    g.fillStyle = '#f00'; g.fillText(ch, bx, by)
    map.set(ch, { u0: x / cv.width, v0: y / cv.height, u1: (x + w) / cv.width, v1: (y + cell) / cv.height, w, adv })
    x += w + 2
  }
  return { texture: upload(gl, cv), cell, pad, em, get: (ch) => map.get(ch) }
}

/** Le cifre dipinte sulle campane: 6 caselle in fila (1-5 e stella). */
export function makeDigits(gl: GL, font = 'Caprasimo'): WebGLTexture {
  const s = 128
  const cv = document.createElement('canvas')
  cv.width = s * 6; cv.height = s
  const g = cv.getContext('2d', { willReadFrequently: true })!
  g.textAlign = 'center'
  g.fillStyle = '#f00'
  ;['1', '2', '3', '4', '5'].forEach((ch, i) => { g.font = `${s * 0.92}px ${font}, Georgia, serif`; g.fillText(ch, (i + 0.5) * s, s * 0.81) })
  // La stella si disegna a mano: non tutti i telefoni hanno lo stesso simbolo.
  g.beginPath()
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? s * 0.18 : s * 0.42; g.lineTo(5.5 * s + Math.cos(a) * r, s * 0.53 + Math.sin(a) * r) }
  g.fill()
  // Verde: la stessa cifra sfumata, fa da ombra e stacca il numero dal colore.
  const soft = document.createElement('canvas')
  soft.width = cv.width; soft.height = cv.height
  const h = soft.getContext('2d')!
  h.filter = 'blur(5px)'
  h.drawImage(cv, 0, 0)
  h.filter = 'none'
  h.globalCompositeOperation = 'source-in'
  h.fillStyle = '#0f0'
  h.fillRect(0, 0, cv.width, s)
  g.globalCompositeOperation = 'lighter'
  g.drawImage(soft, 0, 0)
  g.drawImage(soft, 0, 0)
  return upload(gl, cv)
}

function upload(gl: GL, cv: HTMLCanvasElement): WebGLTexture {
  const t = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return t
}
