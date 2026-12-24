// Tutta l'arte delle icone, scritta a mano in SVG: spille smaltate, imprevisti, simboli.
import type { CharmId, OmenId } from '../core/types.ts'

// ---------- Attrezzi ----------

const LINE = 1.5
const red = '#e5482d', redDk = '#b02a2a', redLt = '#ff7d5c'
const orange = '#f29a1f', orangeDk = '#cf6a14', yellow = '#ffcf4a', yellowDk = '#f0a52a'
const green = '#2fa66a', greenDk = '#1b7553', greenLt = '#8fdc8f'
const blue = '#2c7be0', blueDk = '#1d50ae', sky = '#7cc0ff', skyDk = '#4f9bee', ice = '#d8efff'
const violet = '#8a4fd3', violetDk = '#5f2fa3', violetLt = '#b98af0'
const cream = '#fff3dc', pink = '#ff9f95', pinkDk = '#ea6f72', plum = '#2a1440'
const straw = '#f6d79a', strawDk = '#dba75c', cord = '#ffe7bd', wood = '#a8541f', woodDk = '#74330f', maple = '#c2431c', mapleDk = '#8a2414'
const amber = '#f5872a', rose = '#f0707f', roseDk = '#c4465f', bronze = '#c9773a', steel = '#d5dcf0', steelDk = '#98a4cc'

/** Un pezzo della spilla: `d` e `w` servono al bordo di metallo, `svg` è il disegno finito. */
interface Part { d: string; w: number; svg: string }

const svg = (box: number, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" aria-hidden="true">${inner}</svg>`

/** Il filo di metallo, con la sua ombra sullo smalto. */
const line = (d: string, w = LINE) =>
  `<path d="${d}" fill="none" stroke="${plum}" stroke-opacity=".5" stroke-width="${w}" transform="translate(.45 .6)"/><path d="${d}" fill="none" stroke-width="${w}"/>`
const paint = (d: string, fill: string) => `<path d="${d}" fill="${fill}" stroke="none"/>`
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`
/** Riflesso netto. */
const gleam = (d: string, w = 2, o = 0.85) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" opacity="${o}"/>`
/** Tratto scuro: palpebre, sorrisi, fessure. */
const ink = (d: string, w = 1.5, colour = plum) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}"/>`
const eye = (x: number, y: number, r: number) => dot(x, y, r, plum) + dot(x - r * 0.32, y - r * 0.38, r * 0.34, '#fff')

/** Campo di smalto chiuso dal suo filo. */
const area = (d: string, fill: string, inside = ''): Part => ({
  d, w: 0,
  svg: `<path d="${d}" fill="${fill}" stroke="${plum}" stroke-opacity=".5" transform="translate(.45 .6)"/>${inside}<path d="${d}" fill="none"/>`,
})
/** Striscia di smalto larga `w`, con un filo per lato. */
const tube = (d: string, w: number, fill: string, inside = ''): Part => ({
  d, w,
  svg: `<path d="${d}" fill="none" stroke-width="${w + LINE}"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w - LINE}"/>${inside}`,
})
/** Filo che sporge dalla sagoma: bordo più sottile. */
const wire = (d: string, w = LINE): Part => ({ d, w: w - 2, svg: line(d, w) })

const BRASS = { edge: '#8a4b12', mid: '#e8a33a', hi: '#ffe1a0' }
const PEWTER = { edge: '#4b4a68', mid: '#9fa4c8', hi: '#e6e9ff' }

/** Monta i pezzi: bordo scuro, metallo, luce in alto a sinistra, poi lo smalto. `dx` e `dy` centrano a occhio. */
const pinOf = (m: typeof BRASS) => (parts: (Part | string)[], dx = 0, dy = 0): string => {
  const paths = new Map<number, string>()
  for (const p of parts) if (typeof p !== 'string') paths.set(p.w, (paths.get(p.w) ?? '') + p.d)
  const rim = (grow: number, colour: string, dx: number, dy: number) =>
    `<g fill="none" stroke="${colour}" transform="translate(${dx} ${dy})">${[...paths].map(([w, d]) => `<path d="${d}" stroke-width="${w + grow}"${w ? '' : ` fill="${colour}"`}/>`).join('')}</g>`
  return svg(64, `<g transform="translate(${dx} ${dy})" stroke-linejoin="round" stroke-linecap="round">${rim(6.3, m.edge, 0, 0.6)}${rim(4.5, m.hi, 0, 0)}${rim(4.1, m.mid, 0.35, 0.5)}<g stroke="${m.mid}" stroke-width="${LINE}">${parts.map((p) => (typeof p === 'string' ? p : p.svg)).join('')}</g></g>`)
}
const pin = pinOf(BRASS), omen = pinOf(PEWTER)

// I tracciati da specchiare, spostare o girare usano solo coppie assolute "x y".
const n = (v: number) => String(+v.toFixed(2))
const warp = (d: string, f: (x: number, y: number) => [number, number]) =>
  d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => f(+x, +y).map(n).join(' '))
const flip = (d: string) => warp(d, (x, y) => [64 - x, y])
const shift = (d: string, dx: number, dy: number) => warp(d, (x, y) => [x + dx, y + dy])
const turn = (d: string, deg: number, cx = 32, cy = 32) => {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180)
  return warp(d, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c])
}
/** Lo stesso pezzo e il suo riflesso allo specchio. */
const both = (make: (m: (d: string) => string) => Part): Part[] => [make((d) => d), make(flip)]

const ball = (x: number, y: number, rx: number, ry = rx) => {
  const a = rx * 0.5523, b = ry * 0.5523
  return `M${n(x)} ${n(y - ry)}C${n(x + a)} ${n(y - ry)} ${n(x + rx)} ${n(y - b)} ${n(x + rx)} ${n(y)}C${n(x + rx)} ${n(y + b)} ${n(x + a)} ${n(y + ry)} ${n(x)} ${n(y + ry)}C${n(x - a)} ${n(y + ry)} ${n(x - rx)} ${n(y + b)} ${n(x - rx)} ${n(y)}C${n(x - rx)} ${n(y - b)} ${n(x - a)} ${n(y - ry)} ${n(x)} ${n(y - ry)}Z`
}
/** Punto a distanza `r` e angolo `deg` (0 = destra, in senso orario). */
const at = (x: number, y: number, r: number, deg: number) => `${n(x + r * Math.cos((deg * Math.PI) / 180))} ${n(y + r * Math.sin((deg * Math.PI) / 180))}`
const star = (x: number, y: number, R: number, r: number, points = 5) =>
  `M${Array.from({ length: points * 2 }, (_, i) => at(x, y, i % 2 ? r : R, -90 + (i * 180) / points)).join('L')}Z`
/** Spicchio di anello fra due angoli. */
const ring = (x: number, y: number, R: number, r: number, a: number, b: number) =>
  `M${at(x, y, R, a)}A${R} ${R} 0 0 1 ${at(x, y, R, b)}L${at(x, y, r, b)}A${r} ${r} 0 0 0 ${at(x, y, r, a)}Z`
/** Disco a petali. */
const scallop = (x: number, y: number, R: number, petals: number) =>
  `M${at(x, y, R * 0.9, 0)}${Array.from({ length: petals }, (_, i) => `Q${at(x, y, R * 1.12, ((i + 0.5) * 360) / petals)} ${at(x, y, R * 0.9, ((i + 1) * 360) / petals)}`).join('')}Z`

// ---------- Spille ----------

const cloud = 'M13 46C6 46 3.8 38.5 8 34C3.5 28.5 6 20.5 13 19.5C13.5 11.5 22.5 7 29 11C35 6.5 44 10 44.5 17.5C48.5 20.5 48.8 26 46 29.5C49 35 46.5 41 41 42.5C39.5 46 33.5 47.5 30 45C25 48.5 18 48.5 13 46Z'

const frog = (dx: number) => {
  const m = (d: string) => shift(d, dx, 0)
  const bump = (x: number) => area(ball(x + dx, 20.5, 5.7), green, dot(x + dx, 20.5, 3.8, cream) + eye(x + dx + 0.8, 20.8, 2.3))
  return [
    bump(25.3), bump(38.7),
    area(m('M32 24C41 24 44.5 30 44.3 38C44.2 48 40.5 54 32 54C23.5 54 19.8 48 19.7 38C19.5 30 23 24 32 24Z'), green,
      paint(m('M32 41.6C38 41.6 40.4 46 39.6 51.6C37.4 53.4 34.8 54 32 54C29.2 54 26.6 53.4 24.4 51.6C23.6 46 26 41.6 32 41.6Z'), greenLt)
      + paint(m('M24 31C28 32.6 36 32.6 40 31C39.4 37 36 39 32 39C28 39 24.6 37 24 31Z'), plum)
      + paint(m('M28 37.4C29.5 35 34.5 35 36 37.4C35 38.6 33.6 39 32 39C30.4 39 29 38.6 28 37.4Z'), red)),
  ]
}

const elephantEar = 'M23 17C17 8.5 5.5 9 4.5 20C3.5 31 9 42.5 17 42C21 41.5 23 37 23.5 33Z'
const wing = 'M31 29C29 17 19 6 9 6.5C3.5 7 3.5 14 5 20C7.5 30 17 35 31 33.5Z'
const lowWing = 'M31 33C22 32.5 11 35.5 10 44C9.3 51.5 15.5 58.5 22 56.5C28 54.5 30.5 45 31.5 38Z'
const curtain = 'M6 14L31 14C30 29 24 37 13.5 41.5C18 46 19.5 52 19.5 58.5L6 58.5Z'

const grapes: [number, number, boolean?][] = [[14.3, 23.4], [26, 22.4, true], [37.7, 22.4], [49.4, 23.4], [20, 33.1, true], [31.8, 32.8], [43.6, 33.1, true], [26, 43], [37.8, 43, true], [32, 52.8]]

const tilt = (d: string) => shift(turn(d, 40, 32, 35), 0, -5)
const swing = (d: string) => shift(turn(d, -10, 32, 32), -3, -1)
const jog = (d: string) => warp(turn(d, -8, 32, 38), (x, y) => [4.4 + x * 0.91, y * 0.91 - 2.8])
/** Occhi chiusi e sorriso. */
const smile = (x: number, y: number) => ink(`M${x - 6} ${y}C${x - 5} ${y - 2} ${x - 3} ${y - 2} ${x - 2} ${y}`) + ink(`M${x + 2} ${y}C${x + 3} ${y - 2} ${x + 5} ${y - 2} ${x + 6} ${y}`) + ink(`M${x - 1.6} ${y + 2.6}C${x - 0.8} ${y + 3.8} ${x + 0.8} ${y + 3.8} ${x + 1.6} ${y + 2.6}`)
const cypress = (x: number, y: number, h: number) => `M${x} ${y - h}C${x + 3.4} ${y - h * 0.66} ${x + 3.8} ${y - h * 0.3} ${x + 2.6} ${y + 2}L${x - 2.6} ${y + 2}C${x - 3.8} ${y - h * 0.3} ${x - 3.4} ${y - h * 0.66} ${x} ${y - h}Z`
const fall = (d: string) => turn(d, -45, 32, 32)
const leaf = 'M32 11C36 5 45.5 7.5 46 15C53 14.5 56.5 23 51.5 28C57 33 53.5 42.5 46 42.5C46 49 40.5 50.5 38 54C36 57.5 34 61 32 66C30 61 28 57.5 26 54C23.5 50.5 18 49 18 42.5C10.5 42.5 7 33 12.5 28C7.5 23 11 14.5 18 15C18.5 7.5 28 5 32 11Z'
/** Squama a rombo sul corpo del serpente. */
const scale = (deg: number, fill: string) => paint(`M${at(32, 34, 22.6, deg)}L${at(32, 34, 19.5, deg + 9)}L${at(32, 34, 16.4, deg)}L${at(32, 34, 19.5, deg - 9)}Z`, fill)
/** Ospite affacciato alla finestra. */
const guest = (x: number, y: number, fill: string) =>
  paint(`M${x - 3.9} ${y}C${x - 4.2} ${y - 8.6} ${x + 4.2} ${y - 8.6} ${x + 3.9} ${y}Z`, fill) + dot(x - 1.5, y - 3.8, 0.75, plum) + dot(x + 1.5, y - 3.8, 0.75, plum) + ink(`M${n(x - 0.9)} ${n(y - 2)}C${n(x - 0.4)} ${n(y - 1.4)} ${n(x + 0.4)} ${n(y - 1.4)} ${n(x + 0.9)} ${n(y - 2)}`, 0.7)
/** Trefoli della corda: trattini obliqui [x, y, angolo]. */
const twist = (marks: [number, number, number][]) => marks.map(([x, y, a]) => line(`M${at(x, y, 3, a)}L${at(x, y, 3, a + 180)}`, 1.2)).join('')

export const CHARM_ART: Record<CharmId, string> = {
  wind: pin([
    area('M24 57C27.5 51.5 34.5 50.5 40.5 54.5C36 60 28.5 61 24 57Z', green, line('M24 57C29.5 55.5 35 54.8 40.5 54.5', 1.2)),
    area(cloud, sky, paint('M13 46C6 46 3.8 38.5 8 34C10 40.5 20 41.5 27 38.5C33 43.5 42 40 46 29.5C49 35 46.5 41 41 42.5C39.5 46 33.5 47.5 30 45C25 48.5 18 48.5 13 46Z', skyDk)
      + dot(24.5, 32.5, 4.4, pink) + eye(26, 24, 2.5) + eye(37.5, 23.5, 2.5) + ink('M21.5 19.8C23.5 18.2 26 18.2 28 19.6', 1.7) + ink('M41.8 18.6C40 17.4 37.6 17.8 36 19.4', 1.7) + dot(39.5, 33.5, 3.8, plum)
      + gleam('M11 27.5C11 25.5 12.2 24 14.5 23.6') + gleam('M18.6 18.5C19.4 16 21.6 14.4 24.4 14.4')),
    tube('M45 30.5C50.5 30.5 56 28.5 56 22.8C56 17.6 50.2 17 49.7 21.2', 5, cream), tube('M45 35.6L57.5 35.4', 5, cream), tube('M45 40.6C51.5 41 57 43.6 56.6 49.4C56.2 54.8 49.4 54.6 49.6 50', 5, cream),
  ], 0, -2),
  octave: pin([
    area(ring(32, 34, 25.3, 13.7, 20, 82), orange, scale(51, yellow)), area(ring(32, 34, 25.3, 13.7, 80, 142), green, scale(111, greenLt)),
    area(ring(32, 34, 25.3, 13.7, 140, 202), blue, scale(171, sky)), area(ring(32, 34, 25.3, 13.7, 200, 262), violet, scale(229, violetLt)),
    area('M40 15L46 22L40 27L32 18Z', plum),
    area('M55.8 42.7C59.5 33 54 24 37 19.2C45 25 48.5 32 44.9 38.7Z', red, paint('M50.8 38.5L53.6 34L51 30L48.6 34Z', redLt)),
    area(shift(turn('M-12.5 4C-13.5 -4 -8.5 -9.5 0 -9.5C8 -9.5 14.5 -6 16 -0.5C16.5 1.5 15.5 3 13.5 3L3 4.5L12.5 9.6C10.5 12.6 2 13 -4 11.5C-9 10 -12 8 -12.5 4Z', 20, 0, 0), 33, 13), violet,
      dot(35.2, 11, 4.2, cream) + eye(36.4, 11.4, 2.7) + dot(44.2, 14.2, 0.9, violetDk) + gleam('M22.6 14.5C23.5 11.2 25.5 8.8 28.2 7.6')),
  ]),
  unison: pin([
    area(ball(32, 54, 28, 5.6), greenDk),
    ...frog(-13), ...frog(13),
  ], 0, -4),
  staircase: pin([
    area('M6 58L6 48.6L18.6 48.6L18.6 40.2L31.2 40.2L31.2 31.8L43.8 31.8L43.8 23.4L58 23.4L58 58Z', violet,
      paint('M6 48.6L10 48.6L10 58L6 58ZM18.6 40.2L22.6 40.2L22.6 58L18.6 58ZM31.2 31.8L35.2 31.8L35.2 58L31.2 58ZM43.8 23.4L47.8 23.4L47.8 44L43.8 44Z', violetLt) + paint('M54.4 23.4L58 23.4L58 58L54.4 58Z', violetDk)),
    area('M38.2 58L38.2 49.4C38.2 41.4 51.6 41.4 51.6 49.4L51.6 58Z', yellow, paint('M44.9 58L44.9 43.4C48.6 43.4 51.6 45.4 51.6 49.4L51.6 58Z', yellowDk)),
    ...[[4.4, 46.8, 14.6], [17, 38.4, 14.6], [29.6, 30, 14.6], [42.2, 21.6, 17.6]].map(([x, y, w]) => area(`M${x} ${y}L${n(x! + w!)} ${y}L${n(x! + w!)} ${n(y! + 4)}L${x} ${n(y! + 4)}Z`, cream)),
    area(star(50.8, 12.8, 9, 4.6), yellow, paint('M50.8 12.8L50.8 3.8L53.5 9.1L59.4 10L55.2 14.2L56.1 20.1L50.8 17.4Z', yellowDk)),
  ], 0, 0.6),
  firstrope: pin([
    tube('M25 7.6L25 56.6', 6, cord),
    area('M17 15.6C17.5 11.1 21 9.6 25 9.6C29 9.6 32.5 11.1 33 15.6C35 23 35.5 40 33 48.4C32.5 52.9 29 54.4 25 54.4C21 54.4 17.5 52.9 17 48.4C14.5 40 15 23 17 15.6Z', red,
      paint('M15.8 24L34.6 13L35 21L15.2 32Z', cream) + paint('M15 40L35.4 29L35 37L16 48Z', cream) + line('M15.8 24L33.8 13.5') + line('M15.2 32L35 21') + line('M15 40L35.4 29') + line('M16 48L35 37') + gleam('M19.6 17.4C20 15 21 13.8 22.6 13.2')),
    area('M35 42L29.5 58.4L35.5 56L40 59.4L42 44Z', blueDk), area('M47 42L54.5 58.4L47.5 56L43 59.4L40 44Z', blueDk),
    area(scallop(41, 31, 16, 12), blue), area(ball(41, 31, 9), cream, paint(star(41, 31.5, 6.4, 3), red)),
  ], -3.6, 0),
  lastrope: pin([
    area('M39 4.6C46.4 11 57.4 21 57.4 36.4C57.4 50 46 59.4 32 59.4C18 59.4 6.6 50.4 6.6 37.6C6.6 29.4 10.8 25 12.4 17.6C16 19.6 18 22.4 18.8 25.6C22 22 24 19 25 14L34 14C37 11.6 38.6 8.6 39 4.6Z', red,
      paint('M42 17.6C46 22 51 28.6 51 37.6C51 48.6 42.4 55.6 32 55.6C21.6 55.6 13 48.8 13 39.6C13 34.6 15 31.6 16.4 28.6C19 31 20 32 20.6 34C27 32 40 28 42 17.6Z', orange) + paint('M42.6 32C44.6 35 45.6 38 45.6 41.6C45.6 49 39.6 53.6 32 53.6C24.4 53.6 18.6 49.4 18.6 43.4C18.6 40 20 38 21.6 36.6C28 40 40 38 42.6 32Z', yellow)),
    ...['M27.4 41C26 46 23.4 49 20 50.6', 'M30.4 42C30.4 47 29.4 50.6 27.6 54', 'M33.6 42C34 47 35 50.6 37 53.6', 'M36.4 41C38.4 45.4 41 48 44.4 49.6'].map((d) => tube(d, 4, cord)),
    tube('M29.4 8.4L31.6 32', 9, cord, twist([[29.6, 9.6, 150], [30, 15, 150], [30.6, 20.4, 150], [31, 25.6, 150]])),
    area('M17.6 34.4C17 28.6 24 27.4 31.6 28C39.6 26.4 47 29 46.6 35C46.2 41.4 39 43 32 42.4C24.6 43.8 18.2 40.8 17.6 34.4Z', cord, line('M26 28C22 30 19.4 33 18.4 37') + line('M38 42.4C42.4 40.6 45.4 38 46.4 33')),
    area('M20.6 38.8C24 33 34 27.6 42.6 28.8C45.4 30.2 46.8 32.6 46.4 35.8C38.6 34.8 30.6 38.6 26.4 42.6C23.6 42.2 21.6 40.8 20.6 38.8Z', cord, line('M27.6 34.4C29.4 35.4 30.6 36.8 31.4 38.4', 1.2) + line('M34 31.2C36 32 37.6 33.4 38.6 35.2', 1.2)),
  ]),
  fullhouse: pin([
    area('M43.8 14.4C43 4.4 53 4.4 52.2 14.4Z', violet, dot(46.6, 10, 0.75, plum) + dot(49.6, 10, 0.75, plum) + ink('M47.2 11.8C47.7 12.4 48.5 12.4 49 11.8', 0.7)),
    area('M43 14L53 14L53 28L43 28Z', orangeDk),
    area('M12 29C9 38 9 49 11.5 58L52.5 58C55 49 55 38 52 29Z', cream, paint('M52 29C55 38 55 49 52.5 58L47.6 58C50.4 49 50 38 47 29Z', '#f1d3aa')),
    area('M4.5 29.5C10 26 24 12 32 6.5C40 12 54 26 59.5 29.5C58 33.5 54 33 52 31.5L12 31.5C10 33 6 33.5 4.5 29.5Z', red, paint('M32 6.5C40 12 54 26 59.5 29.5C58 33.5 54 33 52 31.5L45 31.5C44 23 37 13 32 6.5Z', redDk) + gleam('M17.6 23.6C20.6 21 23.4 18.2 26 15.6')),
    area(ball(32, 21.5, 5.2), yellow, guest(32, 26, blue)),
    area('M14.5 35L26 35L26 44.5L13.8 44.5Z', yellow, guest(20, 44, green)), area('M38 35L49.5 35L50.2 44.5L38 44.5Z', yellow, guest(44, 44, violet)),
    area('M13.6 48L23.5 48L23.5 55.5L14 55.5Z', yellow, guest(18.7, 55, orange)), area('M40.5 48L50.4 48L50 55.5L40.5 55.5Z', yellow, guest(45.4, 55, red)),
    area('M27 58L27 47C27 42 37 42 37 47L37 58Z', yellow, guest(32, 57.6, blue)),
  ]),
  lows: pin([
    ...both((m) => area(m(elephantEar), blue, paint(m('M19.5 19.5C15 14.5 9.5 15 9 22C8.5 29.5 12 36.5 16.5 36C19 35.5 20 32 20.3 29Z'), pink))),
    ...both((m) => area(m('M24.5 38C23 42 19.5 44.4 15.4 43.4C15 48.6 22 52.6 28 48.6Z'), cream)),
    area('M32 10.5C41 10.5 46 17 45.5 26C45.2 32.5 42 37 39.5 40C38.5 44 38.5 47 39 49C39.8 52 43 51.5 43.5 49C44 46 48.8 46 49 49.5C49.4 55.6 44 59.4 38.5 58.9C31.5 58.4 28.5 53 27.5 47C27 44 26 42 24.5 40C22 37 18.8 32.5 18.5 26C18 17 23 10.5 32 10.5Z', blue,
      paint('M45.5 26C45.2 32.5 42 37 39.5 40C38.5 44 38.5 47 39 49C39.8 52 43 51.5 43.5 49C46 46 50 48 48.8 52C47 57.4 44 59.4 38.5 58.9C36 56 34 52 34.5 45C35 40 42 36 41 20C44 21 45 23 45.5 26Z', blueDk)
      + eye(25.6, 29.4, 2.6) + eye(38.4, 29.4, 2.6) + ink('M22.6 24.4C24 22.8 26 22.6 27.4 23.4', 1.4) + ink('M41.4 24.4C40 22.8 38 22.6 36.6 23.4', 1.4) + line('M29.6 43.6C31.6 44.8 34 44.8 36 43.8', 1.3) + line('M30.4 48.4C32.4 49.6 34.4 49.4 36.4 48.2', 1.3) + line('M32.6 52.8C34.4 53.6 36.2 53 37.8 51.6', 1.3) + gleam('M22 20.6C22.4 18.4 23.2 16.8 24.2 15.8')),
    area('M32 8.6L39.5 15L32 24.6L24.5 15Z', red, dot(32, 15.4, 2.6, yellow)),
  ], 0, -1.8),
  highs: pin([
    tube('M13 54L51 54', 5.4, wood),
    area('M46 11L57.5 5L50.6 14.5L58 18.4L45 22.5Z', redDk),
    area('M44.8 22C45.8 27.5 47.8 31 47.3 37C46.6 46 39.4 51.6 30 51.2C25 51 21.5 48.8 19 46L8.5 53.6L5.5 46C11 41 14 36.5 17.5 30.5C21 25 23.5 22.5 25.5 16.5C27.5 10.5 32 7 37.5 7C41.5 7 44.5 8.6 46.4 11.6L57.5 5L50.6 14.5Z', yellow,
      paint('M44.8 22C45.8 27.5 47.8 31 47.3 37C46.6 46 39.4 51.6 30 51.2C39 46 41.5 35 38 25.5C41 25.5 43 24.4 44.8 22Z', yellowDk) + dot(33.6, 20.8, 2.9, orange) + ink('M35.6 15.8C36.6 13.2 40 13.2 41 15.8', 1.8) + gleam('M28.2 17C29 14 30.6 12.2 32.6 11.2')),
    area('M20.5 31.5C27.5 28.5 35.5 31.5 36 38C32 44.5 22 45.5 13.5 48C14 41.5 16 34.5 20.5 31.5Z', violet, line('M17 42.5C23 41.5 28 40 31.5 37') + line('M19 37C23 36.5 26 35.5 28.5 34')),
    area('M46.2 11.5L57.5 5L50.6 14.5L45.4 17Z', orange), area('M45.4 17L50.6 14.6L58 18.4L44.8 22.4Z', orange),
    ...[27, 37].map((x) => area(`M${x - 3.6} 55.4C${x - 4} 50.4 ${x + 4} 50.4 ${x + 3.6} 55.4L${x + 1.2} 54.6L${x} 56.6L${x - 1.2} 54.6Z`, orange)),
  ]),
  space: pin([
    wire('M27.5 12.6C22.3 12.6 22.3 4.8 27.5 4.8C32.7 4.8 32.7 12.6 27.5 12.6'),
    area('M11.5 51L11.5 29C11.5 18.5 18.5 13 27.5 13C36.5 13 43.5 18.5 43.5 29L43.5 51Z', violetDk, paint('M27.5 13C36.5 13 43.5 18.5 43.5 29L11.5 29C11.5 18.5 18.5 13 27.5 13Z', violet)),
    area('M43.5 31L57.5 26L57.5 55.5L43.5 51Z', violetDk, line('M48.2 29.5L48.2 52.4') + line('M52.9 27.8L52.9 53.8')),
    line('M27.5 13L27.5 35') + line('M19.5 51L19.5 29C19.5 21 23 16 27.5 13') + line('M35.5 29C35.5 21 32 16 27.5 13') + line('M11.5 29L43.5 29') + line('M22.6 38C22.6 34 32.4 34 32.4 38', 1.2) + line('M21.5 39L33.5 39', 2.2),
    area('M27 49C28 44.5 32.5 42 38 42.4C37.4 47 33.5 50.4 28.5 50Z', cream, line('M25.4 51C28 48 31.5 45.4 35 44.4', 1)),
    area('M9 51L46 51L46 57.4C46 58.6 45.2 59.4 44 59.4L11 59.4C9.8 59.4 9 58.6 9 57.4Z', red, paint('M9 55.5L46 55.5L46 57.4C46 58.6 45.2 59.4 44 59.4L11 59.4C9.8 59.4 9 58.6 9 57.4Z', redDk)),
  ]),
  crowd: pin([
    area('M31 14C25 4.4 12 4.4 6.5 11C10 19 23 20.5 31 14Z', green, paint('M31 14C23 11 14.5 10 6.5 11C10 19 23 20.5 31 14Z', greenDk) + line('M6.5 11C14.5 10 23 11 31 14', 1.2)),
    tube('M32 19C31.5 13.4 33.5 8.6 38 5.8', 4.4, wood),
    ...grapes.map(([x, y, c]) => area(ball(x, y, 6.5), c ? '#a35fe0' : violet, paint(`M${x + 6} ${y - 1}C${x + 5} ${y + 3} ${x + 1} ${y + 5} ${x - 4.5} ${y + 3.4}C${x - 2} ${y + 8} ${x + 7} ${y + 7} ${x + 6} ${y - 1}Z`, violetDk) + gleam(`M${x - 3.4} ${y - 1}C${x - 3.2} ${y - 2.4} ${x - 2} ${y - 3.4} ${x - 0.6} ${y - 3.6}`, 1.7))),
  ]),
  steady: pin([
    tube('M49.5 32L46 17', 4, green), tube('M55.5 32L57 18', 4, green),
    area('M4.5 57.6C7 53 13 51.5 19 51.5L38 50C43.5 48.5 44.5 43 44.5 38C44.5 31.5 48 28 52 28C57 28 59.8 32 59.8 37C59.8 48.4 54.5 58.4 42 59.4L8 59.4C5 59.4 3.8 58.8 4.5 57.6Z', green, paint('M59.8 37C59.8 48.4 54.5 58.4 42 59.4L8 59.4C5 59.4 3.8 58.8 4.5 57.6C22 58 38 57 46 53C54 49 56.4 42 57 31C59 32.6 59.8 34.8 59.8 37Z', greenDk) + dot(49.6, 40.6, 2.6, '#7fd08a') + ink('M52 40.4C53.6 42.2 56 42.2 57.6 40.6', 1.6)),
    area(ball(24.6, 34.4, 20), rose, paint('M44.2 30C45.4 44 36 54.6 23 54.4C14 54 7.6 48.6 5.2 40C12 51 26 52 34 45C40 39.6 42 35 44.2 30Z', roseDk) + gleam('M8.8 30C10 25.2 12.8 21.6 16.8 19.4', 2.4)
      + line('M39.4 37a14.6 14.6 0 0 0 -29.2 0a11.6 11.6 0 0 0 23.2 0a8.6 8.6 0 0 0 -17.2 0a5.6 5.6 0 0 0 11.2 0a2.6 2.6 0 0 0 -5.2 0', 1.8)),
    area(ball(45.6, 15, 4.2), cream, eye(46.6, 15.2, 2.3)), area(ball(56.4, 16, 4.2), cream, eye(57.2, 16.2, 2.3)),
  ], -0.8, -3),
  craft: pin([
    tube(swing('M27 18L27 54'), 8, wood),
    area(swing('M20 6L35 6L35 19L20 19Z'), steel, paint(swing('M20 14L35 14L35 19L20 19Z'), steelDk)), area(swing('M12.5 4L20 5.5L20 19.5L12.5 21Z'), steel, paint(swing('M12.5 14L20 14L20 19.5L12.5 21Z'), steelDk)),
    area(swing('M35 6C46 6 53 11 56.5 20C50 15.6 43 16 35 19Z'), steel, paint(swing('M35 14C44 11.5 52 14 56.5 20C50 15.6 43 16 35 19Z'), steelDk)),
    area(swing('M42 27L54 28L54 50L42 51Z'), blue), area(swing('M49.5 26C49.5 24.8 50.4 24 51.6 24L56.4 24.6C57.6 24.8 58.6 25.8 58.6 27L58.6 51.4C58.6 52.8 57.6 53.8 56.4 54L51.6 54.4C50.4 54.4 49.5 53.6 49.5 52.4Z'), red, paint(swing('M49.5 42L58.6 41.6L58.6 51.4C58.6 52.8 57.6 53.8 56.4 54L51.6 54.4C50.4 54.4 49.5 53.6 49.5 52.4Z'), redDk)),
    ...[44.4, 37.8, 31.2, 24.6].map((y) => area(swing(`M20.5 ${y}L41 ${y}C45.4 ${y} 45.4 ${n(y + 6.6)} 41 ${n(y + 6.6)}L20.5 ${n(y + 6.6)}C16 ${n(y + 6.6)} 16 ${y} 20.5 ${y}Z`), yellow, paint(swing(`M17.4 ${n(y + 4.2)}L44.2 ${n(y + 4.2)}C43.8 ${n(y + 5.6)} 42.6 ${n(y + 6.6)} 41 ${n(y + 6.6)}L20.5 ${n(y + 6.6)}C19 ${n(y + 6.6)} 17.8 ${n(y + 5.6)} 17.4 ${n(y + 4.2)}Z`), yellowDk))),
    area(swing('M49.5 26.4L44 26C40 25.8 36.6 24.6 33.6 23.6C28.6 22 26 28 30.4 30.6C35 33.4 41 35.4 49.5 35Z'), yellow, paint(swing('M29.6 30C35 31.6 41 32.6 49.5 32L49.5 35C41 35.4 35 33.4 30.4 30.6Z'), yellowDk) + gleam(swing('M32.4 26.4C35 27.4 37.4 28.2 39.8 28.6'), 1.6)),
  ], 0.2, 1.2),
  summit: pin([
    wire('M33 14L33 5'), area('M33.5 4.5C38 3.5 41 7 47.5 5.5C46.5 8.5 46.5 10 48 13C42 14.5 38.5 11 33.5 12.5Z', red),
    area('M5 58C4 58 3.8 57 4.4 56L30.5 15.5C31.6 13.8 34 13.8 35 15.5L59.8 56C60.4 57 60 58 59 58Z', blue, paint('M33 14L60 58L36 58L40.5 47L35 38L38 29Z', blueDk)),
    area('M33 14.2C34 14.2 34.6 14.8 35 15.5L45 32L40 29.6L37 35.4L32.5 30.6L28.5 36.6L25 31.8L20 31.8L30.5 15.5C31 14.6 32 14.2 33 14.2Z', cream, paint('M33 14.2C34 14.2 34.6 14.8 35 15.5L45 32L40 29.6L37 35.4L35 33.2L37 25Z', '#c4dcff')),
    area('M4.4 56C10 48 20 46.5 28 50.5C36 46 50 47 59.8 56C60.4 57 60 58.8 59 58.8L5 58.8C4 58.8 3.8 57 4.4 56Z', green, paint('M28 50.5C36 46 50 47 59.8 56C60.4 57 60 58.8 59 58.8L34 58.8C32 55 30 52.5 28 50.5Z', greenDk)),
    area('M14.5 40L20 53L9 53Z', greenDk), area('M48.5 42L53.5 54L43.5 54Z', green),
  ]),
  cellar: pin([
    area('M28.2 12L35.8 12C35.6 18.4 36.2 21.6 39 25C45.6 30.2 50.6 35 50.6 43L13.4 43C13.4 35 18.4 30.2 25 25C27.8 21.6 28.4 18.4 28.2 12Z', green,
      paint('M33.2 12L35.8 12C35.6 18.4 36.2 21.6 39 25C41 26.6 43 28.2 44.6 30L38 30C34 26 33 20 33.2 12Z', greenDk) + paint('M19.6 29.6C27 31.4 37 28 44.4 29.6C48.4 33.2 50.6 37.4 50.6 43L13.4 43C13.4 37.4 15.6 33.2 19.6 29.6Z', '#9c2f4b') + paint('M38.4 28.9C40.4 28.9 42.4 29.1 44.4 29.6C48.4 33.2 50.6 37.4 50.6 43L43.4 43C43.4 37 41.6 32.6 38.4 28.9Z', '#6d1f3a') + gleam('M19.4 35.4C20.4 32.6 22.2 30.4 25 28.2', 2.2)),
    area('M28.4 4.4L35.6 4.4L36.2 11.4L27.8 11.4Z', red, paint('M33 4.4L35.6 4.4L36.2 11.4L33.4 11.4Z', redDk)), area('M26.8 10.8L37.2 10.8L37.2 14.4L26.8 14.4Z', greenDk),
    area('M12.4 43.6C12.4 40.4 13.8 38 16.6 38L47.4 38C50.2 38 51.6 40.4 51.6 43.6C51.6 53.6 43.6 59.6 32 59.6C20.4 59.6 12.4 53.6 12.4 43.6Z', straw,
      paint('M51.6 43.6C51.6 53.6 43.6 59.6 32 59.6C27 59.6 22.6 58.4 19.4 56.4C33 57.4 42.4 51 44 38L47.4 38C50.2 38 51.6 40.4 51.6 43.6Z', strawDk) + line('M12.6 44.4L51.4 44.4') + line('M18.6 44.8C19 50.6 21.6 55 25.6 58.4') + line('M45.4 44.8C45 50.6 42.4 55 38.4 58.4')
      + [15.8, 21.4, 27, 32.6, 38.2, 43.8].map((x) => line(`M${x} 38.6L${n(x + 2.4)} 44.2`, 1)).join('')),
    area('M25 43L39 43L39 55C36 56.4 28 56.4 25 55Z', cream, dot(29.7, 47.8, 2.1, violet) + dot(34.3, 47.8, 2.1, violet) + dot(32, 51.7, 2.1, violet) + ink('M32 45.8L33.6 44.6', 1.2, greenDk)),
  ]),
  valley: pin([
    area(ball(32, 27, 23.2), redDk), area(ball(32, 27, 17.4), red), area(ball(32, 27, 11.6), orange),
    area(ball(32, 27, 6.6), yellow),
    area(cypress(46.5, 37.5, 17), greenDk), area(cypress(53.2, 41, 12), greenDk),
    area('M60.2 57C60.2 43 54.5 35 46.5 35C37.5 35 31.5 43.5 29.5 59L58 59C59.5 59 60.2 58.5 60.2 57Z', '#239060', line('M37 59C38.5 49 42 42 48 37.5', 1.2) + line('M45 59C46 50 49 44 54 40', 1.2) + line('M53 59C53.5 53 55 48.5 58 45', 1.2)),
    area('M12.8 40L12.8 25.6L20.4 25.6L20.4 40Z', cream, paint('M14.8 35.4L14.8 31C14.8 28 18.4 28 18.4 31L18.4 35.4Z', plum)), area('M11 26L16.6 17.4L22.2 26Z', red),
    area('M3.8 57C3.8 45 9 37.5 17 37.5C25.5 37.5 31 45 33.5 59L6 59C4.5 59 3.8 58.5 3.8 57Z', '#5cc06f', paint('M22 39C27.5 42 31.5 48.5 33.5 59L24 59C25.5 51 25 44.5 22 39Z', green)),
  ]),
  overture: pin([
    area('M6 14L58 14L58 58.5L6 58.5Z', plum, paint('M32 14L50 58.5L14 58.5Z', '#7a4a96') + paint('M32 14L43 58.5L21 58.5Z', '#b98ac4')),
    area('M32 32.5C36.5 32.5 37.6 36 38 40.5C38.3 44 39.2 45.6 41 47.4L23 47.4C24.8 45.6 25.7 44 26 40.5C26.4 36 27.5 32.5 32 32.5Z', yellow, paint('M32 32.5C36.5 32.5 37.6 36 38 40.5C38.3 44 39.2 45.6 41 47.4L34.5 47.4C35.6 42 35 36 32 32.5Z', yellowDk)),
    dot(32, 49.6, 2.4, orangeDk),
    ...both((m) => area(m(curtain), red, paint(m('M6 14L10.5 14C11 27 10 35 6 40ZM17 14L23.5 14C22.5 27 17.5 35.5 9.5 41C13 33 16.8 26 17 14Z'), redDk) + paint(m('M13.5 44C17.5 47.5 19.5 53 19.5 58.5L14 58.5C14.5 53 13.5 48.5 11 44Z'), redDk))),
    ...both((m) => area(m('M5.6 39.6C9.5 40 12.5 40 16.4 38.6L16.8 43.4C12.5 45 9.5 45.2 5.6 44.6Z'), yellow)),
    area('M5 13C14 8.5 23 6 32 6C41 6 50 8.5 59 13L59 20C56 25.5 48 25.5 45.5 20C43 25.5 34.5 25.5 32 20C29.5 25.5 21 25.5 18.5 20C16 25.5 8 25.5 5 20Z', red,
      paint('M5 16.5C8 22 16 22 18.5 16.5C21 22 29.5 22 32 16.5C34.5 22 43 22 45.5 16.5C48 22 56 22 59 16.5L59 20C56 25.5 48 25.5 45.5 20C43 25.5 34.5 25.5 32 20C29.5 25.5 21 25.5 18.5 20C16 25.5 8 25.5 5 20Z', yellow) + line('M5 16.5C8 22 16 22 18.5 16.5C21 22 29.5 22 32 16.5C34.5 22 43 22 45.5 16.5C48 22 56 22 59 16.5', 1.2) + gleam('M12 14.2C16.5 12.2 21 10.9 25.5 10.2')),
  ]),
  nocturne: pin([
    area('M13 6C18.6 6.4 22.8 9 26 10.6C30 9.8 34 9.8 38 10.6C41.2 9 45.4 6.4 51 6C52.2 11.6 52 15 51 18C54.4 26 54.8 40 50.4 48.5C46.4 56 39 59 32 59C25 59 17.6 56 13.6 48.5C9.2 40 9.6 26 13 18C12 15 11.8 11.6 13 6Z', violet, paint('M13 6C18.6 6.4 22.8 9 26 10.6C21 12 16 14 13 18C12 15 11.8 11.6 13 6ZM51 6C45.4 6.4 41.2 9 38 10.6C43 12 48 14 51 18C52 15 52.2 11.6 51 6Z', violetLt)),
    area('M32 33C42.5 33 46.5 41 44.8 48.5C42 56 37 59 32 59C27 59 22 56 19.2 48.5C17.5 41 21.5 33 32 33Z', plum,
      paint('M35.8 39.4C32 39.8 29.4 42.6 29.6 46.2C29.8 49.8 32.8 52.4 36.4 52.2C37.8 52.1 39 51.6 40 50.8C36.8 50.8 34.4 48.8 34 45.8C33.7 43.2 34.4 41 35.8 39.4Z', yellow) + paint(star(26.4, 44.4, 2, 0.8, 4), cream) + paint(star(39.6, 44.6, 1.9, 0.8, 4), cream) + paint(star(28.6, 53, 1.7, 0.7, 4), cream)),
    ...both((m) => area(m('M11.6 28C18.5 32.5 21.5 42 19 54C10 47.5 8.6 37 11.6 28Z'), violetDk, line(m('M11.4 38C13.6 38.6 15.6 40 17 42'), 1.2) + line(m('M13 45.6C14.8 46 16.4 47 17.6 48.6'), 1.2))),
    ...both((m) => area(m(ball(22.6, 23, 9.8)), cream)),
    dot(22.9, 23, 7, yellow), dot(41.1, 23, 7, yellow), eye(24, 23, 4.5), eye(40, 23, 4.5),
    area('M32 25L36 29.2L32 35.6L28 29.2Z', orange),
  ]),
  collector: pin([
    wire('M31 19C30 13.4 27.4 9.4 23 8.4'), wire('M33 19C34 13.4 36.6 9.4 41 8.4'),
    ...both((m) => area(m(wing), blue, paint(m('M27.4 28.4C25 20 19 13 12.4 12C11 18 14.4 27 27.4 30.4Z'), yellow) + line(m('M27.4 28.4C25 20 19 13 12.4 12C11 18 14.4 27 27.4 30.4Z')) + line(m('M27.4 29.4C22 24.6 17 19.6 12.4 12'), 1.2) + dot(m === flip ? 56.6 : 7.4, 11.6, 1.5, cream) + dot(m === flip ? 55.2 : 8.8, 24.8, 1.5, cream))),
    ...both((m) => area(m(lowWing), violet, paint(m('M27 37C21 36.8 15.4 39.4 15.4 44.6C15.4 49.2 18.4 52 21.6 51C25.2 49.6 27 43 27 37Z'), red) + line(m('M27 37C21 36.8 15.4 39.4 15.4 44.6C15.4 49.2 18.4 52 21.6 51C25.2 49.6 27 43 27 37Z')) + dot(m === flip ? 43 : 21, 44, 2.6, orange))),
    area('M32 20C34.8 20 35.6 23.5 35.6 28L34.6 47C34.3 51 33 53.4 32 53.4C31 53.4 29.7 51 29.4 47L28.4 28C28.4 23.5 29.2 20 32 20Z', green, line('M29 33L35 33', 1.2) + line('M29.4 38.5L34.6 38.5', 1.2) + line('M29.6 44L34.4 44', 1.2)),
    area(ball(32, 20, 4), plum, dot(30.4, 19.4, 1, cream) + dot(33.6, 19.4, 1, cream)),
  ]),
  marathon: pin([
    area(jog('M28.4 28L34.4 20.6C36.4 20.4 38.4 21.6 39 23.4L37 33Z'), cream),
    area(jog('M11 48C9 42 10 35 13 28.5C18 32 25 31.5 29.5 27L33 26.5C36 33 42.5 37 51 38.8C57 40 60 43.5 59.5 49L11 49Z'), red, paint(jog('M11 48C9 42 10 35 13 28.5L17.6 30.6C15.6 36 15.4 42 17.6 49L11 49Z'), redDk) + paint(jog('M29 49C33 45.5 35.5 42 36.6 36.2L41 38.6C39.8 43 37.8 46.4 34.6 49Z'), yellow)),
    area(jog('M48.5 38.2C57 39.8 60.2 43.5 59.7 48L44.5 48C44 44 45.5 40.5 48.5 38.2Z'), orange),
    line(jog('M33.5 33.5L38.5 29.6'), 2) + line(jog('M37 36.8L41.6 32.6'), 2) + line(jog('M41.4 39.4L45.4 35.2'), 2),
    area(jog('M8 48L60 48C60.8 52 59 57.5 53 57.5L15 57.5C10 57.5 7 53 8 48Z'), cream, paint(jog('M7.8 52.6L60.3 52.6C59.4 55.6 57 57.5 53 57.5L15 57.5C11 57.5 8.4 55.2 7.8 52.6Z'), sky)),
    area(jog('M27 41C21 45 12 44 6.5 38C12 38 16 36.8 19 34Z'), ice), area(jog('M28 39C20.5 41 9 38.5 3.5 29.5C10 31 15.5 30.6 20 29Z'), cream), area(jog('M30.5 39.5C20.5 35.5 7.5 29 2.5 14C12 19 21.5 20.5 28 27.5C32 31.5 32.5 36 30.5 39.5Z'), cream, gleam(jog('M12 21.5C16 23.6 20 25 23.4 27.4'), 1.6, 1)),
  ]),
  thrift: pin([
    tube('M13 35C8.6 35.4 5.4 32.4 6.2 28.8C7 25.6 11 26.6 9.8 29.6', 3.6, pink),
    area(ball(28.5, 13.8, 9.4), bronze, dot(28.5, 13.8, 6.6, '#e39a55') + paint('M28.5 9.2C31 9.2 31.4 11.4 31.6 13.6C31.8 15.4 32.4 16.2 33.4 17.2L23.6 17.2C24.6 16.2 25.2 15.4 25.4 13.6C25.6 11.4 26 9.2 28.5 9.2Z', '#8f4a1c')),
    area('M12 38C12 27.5 20.5 21 31 21C44 21 53.5 28.5 53.5 39C53.5 44 51 48.6 47 51.8L47 57C47 58.5 46 59.4 44.7 59.4L40.3 59.4C39 59.4 38 58.5 38 57L38 55.2C34 55.9 28 55.9 24.5 55.2L24.5 57C24.5 58.5 23.5 59.4 22.2 59.4L17.8 59.4C16.5 59.4 15.5 58.5 15.5 57L15.5 50C13.3 47 12 43 12 38Z', pink,
      paint('M12.6 42C18 51 34 52.5 46 46C50 43.8 52.4 41 53.5 39C53.5 44 51 48.6 47 51.8L47 57C47 58.5 46 59.4 44.7 59.4L40.3 59.4C39 59.4 38 58.5 38 57L38 55.2C34 55.9 28 55.9 24.5 55.2L24.5 57C24.5 58.5 23.5 59.4 22.2 59.4L17.8 59.4C16.5 59.4 15.5 58.5 15.5 57L15.5 50C14 47.5 13 45 12.6 42Z', pinkDk)
      + ink('M22 25.4L35 25.4', 2) + gleam('M16.6 34C17.4 30.8 19 28.8 21.4 27.6') + dot(42.5, 41, 2.8, redLt) + ink('M44.6 45.2C46.4 46.6 48.4 46.6 50 45.4')),
    area('M51.5 33L57 33C59 33 60.2 34.2 60.2 36L60.2 41.8C60.2 43.6 59 44.8 57 44.8L51.5 44.8Z', '#ffb9ae', ink('M54.6 37.4L54.6 40.2', 1.8) + ink('M57.4 37.4L57.4 40.2', 1.8)),
    area('M37.5 24.5C38 18.5 43 15 49 15.5C49.8 21.5 47.6 27.6 43.4 29.8C40.4 29.4 38.2 27.4 37.5 24.5Z', pinkDk), eye(47.3, 35, 2.4),
  ]),
  descent: pin([
    area(fall(leaf), amber,
      paint(fall('M32 11C36 5 45.5 7.5 46 15C53 14.5 56.5 23 51.5 28C57 33 53.5 42.5 46 42.5C46 49 40.5 50.5 38 54C36 57.5 34 61 32 66Z'), '#d4531d')
      + line(fall('M32 22L42 14')) + line(fall('M32 34L46 27')) + line(fall('M32 46L43 39')) + line(fall('M32 22L22 14')) + line(fall('M32 46L21 39'))),
    wire(fall('M32 64L32 11C32 6 30 2 27 -1')),
    wire('M17.6 30.6L16.4 26.8', 1.2), wire('M14.8 33.4L11 32.4', 1.2),
    area('M13.8 36.4C11.4 31.6 15 28 19.8 30.4L20.6 32L15.4 37Z', plum, dot(15.6, 32.6, 0.9, cream) + dot(17.8, 30.9, 0.9, cream)),
    area(ball(21.8, 38.2, 7.4), red, paint('M28.6 35.4C30.6 41.6 25.6 47.4 18.4 44.8C24 44.8 27.8 41 28.6 35.4Z', redDk) + ink('M17 33.4L26.6 43', 1.3) + dot(24.2, 34.8, 1.6, plum) + dot(18.2, 39, 1.6, plum) + dot(21.6, 43, 1.4, plum) + dot(26.6, 38.6, 1.4, plum)),
  ], 1, -0.2),
  twins: pin([
    area('M35 8.4C40.5 3.6 51.5 5 57.5 13.4C49.5 18.4 40 17.4 35 8.4Z', green, paint('M35 8.4C43 9 50.5 10.5 57.5 13.4C49.5 18.4 40 17.4 35 8.4Z', greenDk) + line('M35 8.4C43 9 50.5 10.5 57.5 13.4', 1.2)),
    tube('M19.5 34C20 25 26 13 35.2 8', 4.2, '#5cc06f'), tube('M45 32C46 23 42 13 35.2 8', 4.2, '#5cc06f'),
    area(ball(18.4, 44.6, 14), red, paint('M32 40C32 50 22 57 8.6 51C16 63 36 59 32 40Z', redDk) + gleam('M10 41C10.6 37.4 13 35 16.2 34.4', 2.4) + smile(19, 44.6)),
    area(ball(45.6, 42.4, 14), red, paint('M59 38C59 48 48.5 55 35.8 48.8C42.5 61 63 57 59 38Z', redDk) + gleam('M37.2 38.8C37.8 35.2 40.2 32.8 43.4 32.2', 2.4) + smile(46.2, 42.4)),
  ]),
  solo: pin([
    tube('M8.5 15.5L54 53', 3.4, woodDk), tube('M11.5 12L57 49.5', 3.4, cream),
    area(tilt('M32 26C27.5 24.6 20.8 26.4 20.4 32.6C20.2 36.2 22.4 37.6 22.2 40.4C24.8 41.2 25.6 43.6 25.4 46C25.2 48.4 23.2 50 20.2 50.6C18 52.6 17 55 17 57.6C17 64 23.6 67 32 67C40.4 67 47 64 47 57.6C47 55 46 52.6 43.8 50.6C40.8 50 38.8 48.4 38.6 46C38.4 43.6 39.2 41.2 41.8 40.4C41.6 37.6 43.8 36.2 43.6 32.6C43.2 26.4 36.5 24.6 32 26Z'), maple,
      paint(tilt('M47 57.6C47 55 46 52.6 43.8 50.6C40.8 50 38.8 48.4 38.6 46C38.4 43.6 39.2 41.2 41.8 40.4C41.6 37.6 43.8 36.2 43.6 32.6C43.2 27 38 25 34 25.6C41 29 39 36 37 40C34 46 41 51 42 56C43 62 37 66.5 32 67C40.4 67 47 64 47 57.6Z'), mapleDk)
      + ink(tilt('M26.8 45.4C25 47 28.6 50.6 26.6 52.4'), 1.7) + ink(tilt('M37.2 45.4C39 47 35.4 50.6 37.4 52.4'), 1.7) + gleam(tilt('M23.6 34C23.4 31 24.6 29.6 26.4 28.8'), 2.2) + gleam(tilt('M20.6 58.6C20.4 56.6 21 55 22 53.8'), 2.2)),
    area(tilt('M29.4 55.5L34.6 55.5L33.4 64L30.6 64Z'), plum),
    area(tilt('M30 8L34 8L35 43L29 43Z'), plum, ink(tilt('M31.3 12L31 42'), 0.6, yellow) + ink(tilt('M32.7 12L33 42'), 0.6, yellow)),
    tube(tilt('M27.5 12L36.5 12'), 2.6, plum),
    area(tilt(ball(32, 6, 3.5)), maple),
  ], 0.6, -0.8),
}

const slate = '#5b66a8', slateDk = '#3f478a', mauve = '#8663a8', mauveDk = '#614584', night = '#232250', fogLt = '#dfe4f6', fogDk = '#b3bbdf'
const crowBlue = '#454081', rope = '#c79a68', steelCold = '#b4bcde', rust = '#b5654a', rustDk = '#86433a'
const bellBlue = '#6d63b6', bellBlueDk = '#4b438f', moonLt = '#f0e2b4', moonDk = '#cdb98c', glove = '#e6ebfb', dull = '#c2aa74', dullDk = '#8f7a55'
const spill = (d: string) => turn(d, 9, 32, 34)

export const OMEN_ART: Record<OmenId, string> = {
  fog: omen([
    area('M21.5 24L42.5 24L42.5 52L21.5 52Z', slate, paint('M36.5 24L42.5 24L42.5 52L36.5 52Z', slateDk)),
    area('M26 40L26 31.5C26 25.5 38 25.5 38 31.5L38 40Z', night, paint('M32 28.8C34.6 28.8 34.8 31 35 33C35.1 34.6 35.8 35.4 36.8 36.2L27.2 36.2C28.2 35.4 28.9 34.6 29 33C29.2 31 29.4 28.8 32 28.8Z', '#c9b27a')),
    area('M18 24.8L32 6L46 24.8Z', mauve, paint('M32 6L46 24.8L36 24.8Z', mauveDk)),
    area('M12 59.2C5.5 59.2 3 52.5 6.5 48.5C5 42.5 10.5 38 16 40C19 34.5 27.5 34 31 39C35 35 43 36 45.5 41C51.5 38.5 58 42.5 57.5 48.5C61.5 52 59.5 59.2 53 59.2Z', fogLt,
      paint('M6.5 48.5C12 54 20 51.6 25 54.4C32 57.6 38 53 45 55C50 56.2 55.4 53.6 57.5 48.5C61.5 52 59.5 59.2 53 59.2L12 59.2C5.5 59.2 3 52.5 6.5 48.5Z', fogDk)
      + ink('M16.4 46.4C18 48.8 22 48.8 23.6 46.4', 1.7) + ink('M34.4 46.4C36 48.8 40 48.8 41.6 46.4', 1.7) + dot(29, 50.6, 1.7, plum) + gleam('M10 45C10.4 43 12 41.8 14 42') + dot(14.6, 50.2, 2, '#c3b4e6') + dot(43.4, 50.2, 2, '#c3b4e6')),
    area(ball(50.6, 36.6, 4), ice, gleam('M48.8 36C49.2 34.9 50 34.4 50.9 34.4', 1.2)),
  ], -0.3, -0.8),
  frost: omen([
    ...[0, 60, 120, 180, 240, 300].map((a) => area(turn('M32 31L27 15L32 4L37 15Z', a), sky, paint(turn('M32 31L32 4L37 15Z', a), skyDk) + gleam(turn('M29.4 15L31 11', a), 1.2, 0.7))),
    ...[30, 90, 150, 210, 270, 330].map((a) => area(turn('M32 30L28.5 19L32 13L35.5 19Z', a), ice)),
    area('M32 26L37.2 29L37.2 35L32 38L26.8 35L26.8 29Z', '#f2fbff', paint('M32 32L37.2 29L37.2 35L32 38Z', '#bcd6f5')),
  ]),
  crows: omen([
    area('M12.5 60C13.5 53.6 21 51.4 32 51.4C43 51.4 50.5 53.6 51.5 60Z', dull, paint('M38 51.8C45.5 52.6 50.8 55 51.5 60L42 60C42 57 41 54 38 51.8Z', dullDk)),
    area('M6 50.6L14.4 41C15.4 30 18.4 20.6 25.4 15.4L22.6 10.4L28.6 12.4L28 6.6L34 10.4C42 8.4 48.6 12.6 50 20C51.2 26 49.6 32 48.8 35C47 45 41 51.6 31 52C24 52.2 18.4 50.6 14.4 47.8Z', crowBlue, paint('M50 20C51.2 26 49.6 32 48.8 35C47 45 41 51.6 31 52C38 46 42 38 41 28C45 28 48.6 25.6 50 20Z', night) + gleam('M20.4 27.6C21 24.4 22.2 21.8 24 19.6', 1.8, 0.35)),
    area('M48.4 17.4L61 26C56 29.4 50.6 30.4 46.6 28.6C44.8 25 45.4 20.4 48.4 17.4Z', '#d98f5a', paint('M61 26C56 29.4 50.6 30.4 46.6 28.6C46.2 27.8 45.9 27 45.8 26.2C51 27.4 56 27.2 61 26Z', '#a8613f')),
    area('M18.6 32.6C26 28.4 36.4 31 38.4 36C35.4 45 24.6 49.4 9.4 48.8C14 43.4 16 38 18.6 32.6Z', night, line('M13.4 46.2C21 45.6 27.6 43.6 32 40', 1.2) + line('M17 40.6C22.4 40.2 27 38.8 30 36.4', 1.2)),
    dot(39.6, 21.6, 4.8, '#ffd45e'), dot(41, 22.6, 2.2, plum), paint('M33.6 14.6L46.4 17.4L46 22.2C41.6 19.8 37.4 18.8 33.4 19.6Z', crowBlue), ink('M33.8 17.2L46 21.2', 2.2),
    ...[27, 37].map((x) => area(`M${x - 3.6} 54.6C${x - 4} 49.8 ${x + 4} 49.8 ${x + 3.6} 54.6L${x + 1.2} 53.8L${x} 55.8L${x - 1.2} 53.8Z`, '#d98f5a')),
  ], -1.4, -1),
  brokenrope: omen([
    area('M34 12.6L37.6 21.4L46.4 14.8L45.4 24.4L56.6 22.6L49.4 30.6L59.4 35L48.6 38L53.8 47.4L43.4 44.4L42 54L34 46.4L26.4 53L25.6 43.6L13.6 47.8L18.8 38.4L6.6 36L17 30L9.6 21L21 23.4L20 13.6L29 20.6Z', '#a8455a', paint('M33 21L36.6 26L43 24L42.4 29.6L49 32.6L43 35.4L44.4 41.4L37.6 39.6L33 44.4L29.4 39.6L22.4 41L24.4 35.4L17.4 32.4L24.4 29.6L22.6 24L29.4 26Z', '#d9705c')),
    tube('M27.6 9L29.6 21', 10, rope, twist([[26.6, 9.4, 150], [27.6, 14.6, 150], [28.6, 19.8, 150]])), tube('M35.4 43.6L37.4 54.6', 10, rope, twist([[35.8, 45.4, 150], [36.7, 50.6, 150], [37.6, 55.8, 150]])),
    ...['M26.6 22C25.6 25.6 23 27.4 20 28', 'M30 23C30 26 29 28.4 27.4 30.4', 'M32.4 22C34 25 36.6 26.6 39.6 26.4'].map((d) => tube(d, 3.6, rope)),
    ...['M32.4 43C31 40 28.4 38.6 25.4 38.6', 'M35.4 42C35.2 39 36 36.6 37.6 34.4', 'M38.2 42.6C39.4 39.6 41.8 38 44.8 37.6'].map((d) => tube(d, 3.6, rope)),
  ], -0.6, 0),
  icytop: omen([
    ...[[9.6, 38], [20.8, 52], [32.4, 43], [43.6, 58.6], [54.6, 36]].map(([x, y]) => area(`M${x! - 5.6} 18C${x! - 2.6} 27 ${x! - 1} ${y! - 8} ${x} ${y}C${x! + 1} ${y! - 8} ${x! + 2.6} 27 ${x! + 5.6} 18Z`, sky, paint(`M${x! + 0.6} 18L${x} ${y}C${x! + 1} ${y! - 8} ${x! + 2.6} 27 ${x! + 5.6} 18Z`, skyDk) + gleam(`M${x! - 1.8} 24.6L${x! - 1.2} ${y! * 0.72}`, 1.3))),
    area('M4 12L60 12L60 21.4L4 21.4Z', slate, line('M15.2 12L15.2 21.4', 1.2) + line('M26.4 12L26.4 21.4', 1.2) + line('M37.6 12L37.6 21.4', 1.2) + line('M48.8 12L48.8 21.4', 1.2)),
    area('M3.6 13C3.6 7 8 5 12 6.8C16 3.6 22 3.6 26 6.4C31 3.4 38 3.6 41.5 6.6C46 3.8 52 3.8 55 6.8C59 6 61 9 60.4 13C56 17 50 13 46 14.6C40 18 34 13 28 14.6C22 17.6 17 13.6 12 15C8 16.6 5 16 3.6 13Z', '#f2fbff', paint('M3.6 13C3.6 11.6 3.8 10.4 4.4 9.4C10 13 18 9.6 25 11C33 8.4 40 13.4 47 10.4C52 9 57 12 60.6 11C60.6 11.6 60.6 12.4 60.4 13C56 17 50 13 46 14.6C40 18 34 13 28 14.6C22 17.6 17 13.6 12 15C8 16.6 5 16 3.6 13Z', '#bcd6f5')),
  ]),
  stiff: omen([
    tube('M20 34L20 20C20 6.4 44 6.4 44 20L44 34', 8, steelCold, gleam('M17.8 27L17.8 20C18 15 21.4 11.8 26 10.6', 1.6)),
    area('M13 30L51 30C53.5 30 55 31.5 55 34L55 55C55 57.5 53.5 59 51 59L13 59C10.5 59 9 57.5 9 55L9 34C9 31.5 10.5 30 13 30Z', rust,
      paint('M55 47C48 53 30 50 9 54L9 55C9 57.5 10.5 59 13 59L51 59C53.5 59 55 57.5 55 55Z', rustDk) + paint('M9 34C9 31.5 10.5 30 13 30L25 30C25 34 21 33.6 19 36.4C17 39 12.4 38 9 40.6Z', '#d98b5f') + paint('M55 34L55 43C51 42.6 50 39.4 47 38.6C44 37.6 44.6 33.4 42 30L51 30C53.5 30 55 31.5 55 34Z', rustDk) + dot(14, 47, 1.6, rustDk) + dot(18, 50.4, 1, rustDk) + dot(47, 55, 1.5, '#d98b5f') + dot(42.6, 56, 1, '#d98b5f')),
    ink('M17.6 36.4L25.6 39.6', 2.2), ink('M46.4 36.4L38.4 39.6', 2.2), dot(22.4, 42.4, 2.3, plum), dot(41.6, 42.4, 2.3, plum),
    dot(32, 45, 3.6, plum), paint('M30.6 45.6L33.4 45.6L35.4 54.6L28.6 54.6Z', plum),
  ]),
  upside: omen([
    tube(spill('M27.6 53C24.4 61 39.6 61 36.4 53'), 3.8, dull),
    area(spill(ball(48.6, 10.4, 5.4)), dull, gleam(spill('M46 9.6C46.4 8.2 47.4 7.4 48.8 7.2'), 1.4, 0.6)),
    area(spill('M7.6 17C14 20.4 17.4 25 18.6 31C19.8 37.6 18.6 42 20.4 46.6C22.2 51.6 26.4 54 32 54C37.6 54 41.8 51.6 43.6 46.6C45.4 42 44.2 37.6 45.4 31C46.6 25 50 20.4 56.4 17Z'), bellBlue,
      paint(spill('M56.4 17C50 20.4 46.6 25 45.4 31C44.2 37.6 45.4 42 43.6 46.6C41.8 51.6 37.6 54 32 54C36.4 50 38.4 44 38.6 36C39 28 41.6 22 46 17Z'), bellBlueDk) + line(spill('M16.4 25C26 28.2 38 28.2 47.6 25'), 1.3)
      + `<path d="${turn('M36 30.6L28.6 30.6L27.8 37C30.6 34.6 37.4 35 37.4 40C37.4 45.4 29.6 46.2 26.8 42.6', 189, 32, 37.6)}" fill="none" stroke="${cream}" stroke-width="3.4"/>`
      + gleam(spill('M22.2 33.6L22 39.4'), 2)),
    area(spill(ball(32, 17, 24.6, 6)), '#9c96d6', paint(spill(ball(32, 16.6, 19.6, 3.7)), night)),
    tube(spill('M31 17C33.6 12 38.6 9.8 44 10'), 3.6, dull),
  ], -2.6, -2.6),
  hush: omen([
    area('M36 5.4C19 2.4 4.6 15 4.6 32C4.6 49 19 61.6 36 58.6C30 56 27 52.6 27.4 49C27.6 47.2 29.6 46.6 29.6 45C29.6 43.8 28.2 43.4 28.2 42.4C28.2 41.4 29.9 40.8 29.9 39.4C29.9 38 28.4 37.2 28.8 35.8C29.2 34.4 34.4 33.4 34.4 30.8C34.4 28.4 28.8 27.4 28 24C26.8 17.6 30 10 36 5.4Z', moonLt,
      paint('M36 58.6C19 61.6 4.6 49 4.6 32C4.6 26 6.4 20.4 9.6 16C8 34 16 50 36 58.6Z', moonDk) + ink('M17.6 25C19.4 27.4 23 27.4 24.8 25.2', 1.7) + ink('M17.2 27.4L15.4 28.8', 1.3) + dot(19.4, 35.6, 3, '#e7a99a') + dot(12.2, 21, 1.4, moonDk) + dot(14.6, 43.4, 1.8, moonDk) + dot(20.4, 13.2, 1.8, moonDk) + ink('M23.6 43C25 42 26.6 42 28.4 42.6', 1.5)),
    area('M35.4 36.4C38 36.4 39 38 39 40L39 47.4L46.6 47.6C50.4 47.8 52.6 50 52.6 53.2C52.6 57 49.8 59.6 45.6 59.6L38 59.6C33.6 59.6 31.4 56.8 31.4 53L31.8 40C31.8 38 32.8 36.4 35.4 36.4Z', glove, paint('M52.6 53.2C52.6 57 49.8 59.6 45.6 59.6L38 59.6C34.8 59.6 32.8 58.2 32 56C40 58.2 47 57 52.6 53.2Z', fogDk) + line('M39 47.4L39 51.6', 1.3) + line('M43.6 47.8L43.6 51.8', 1.3) + line('M47.8 48.2L47.8 51.6', 1.3)),
  ], 3.4, -0.6),
}

// ---------- Simboli ----------

export type IconId =
  | 'play' | 'pause' | 'gear' | 'close' | 'back' | 'undo' | 'dice' | 'skip' | 'share' | 'sound' | 'soundoff'
  | 'music' | 'vibrate' | 'speed' | 'calm' | 'globe' | 'calendar' | 'book' | 'tower' | 'lock' | 'check' | 'star'
  | 'info' | 'trophy' | 'moon' | 'sun' | 'up' | 'down' | 'right' | 'left' | 'melt' | 'swap' | 'hand' | 'reach'
  | 'climb' | 'heart' | 'replay' | 'shield' | 'question'

/** Simbolo a un colore: `open` è solo tratto, `solid` è pieno, `dots` sono punti [x, y, raggio]. */
const sign = (open: string, solid = '', dots: [number, number, number][] = [], w = 2.2) =>
  svg(24, `<g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${open && `<path d="${open}"/>`}${solid && `<path fill="currentColor" fill-rule="evenodd" d="${solid}"/>`}${dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`).join('')}</g>`)

const face = 'M12 2.9a9.1 9.1 0 1 0 0 18.2a9.1 9.1 0 1 0 0-18.2'
const speaker = 'M4.4 9.8H7.2L11.4 6V18L7.2 14.2H4.4Z'
/** Gira la mano del tutorial verso l'angolo in alto a sinistra. */
const point = (d: string) => turn(d, -18, 12, 12)
const spokes = (from: number, to: number) => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `M${at(12, 12, from, a)}L${at(12, 12, to, a)}`).join('')

export const ICON: Record<IconId, string> = {
  play: sign('', 'M8 5.4L18.4 12L8 18.6Z'),
  pause: sign('M8 6.4V17.6M16 6.4V17.6', '', [], 4.4),
  gear: sign('', `M${Array.from({ length: 8 }, (_, i) => [at(12, 12, 6.7, i * 45 - 17), at(12, 12, 8.9, i * 45 - 10), at(12, 12, 8.9, i * 45 + 10), at(12, 12, 6.7, i * 45 + 17)].join('L')).join('L')}ZM12 7.7a4.3 4.3 0 1 0 0 8.6a4.3 4.3 0 1 0 0-8.6Z`),
  close: sign('M6 6L18 18M18 6L6 18', '', [], 2.6),
  back: sign('M20 12H4.6M11 5.4L4.4 12L11 18.6', '', [], 2.4),
  undo: sign('M4.4 9.2H14.4a5.3 5.3 0 0 1 0 10.6H9M8.8 4.6L4.2 9.2L8.8 13.8'),
  dice: sign('M7.8 3.5H16.2a4.3 4.3 0 0 1 4.3 4.3V16.2a4.3 4.3 0 0 1-4.3 4.3H7.8a4.3 4.3 0 0 1-4.3-4.3V7.8a4.3 4.3 0 0 1 4.3-4.3Z', '', [[8.3, 8.3, 1.55], [15.7, 8.3, 1.55], [12, 12, 1.55], [8.3, 15.7, 1.55], [15.7, 15.7, 1.55]]),
  skip: sign('M18.8 5.8V18.2', 'M5.6 6.4L14 12L5.6 17.6Z'),
  share: sign('M8.4 10.8L15.8 6.8M8.4 13.2L15.8 17.2', '', [[6.2, 12, 3.1], [17.8, 5.8, 3.1], [17.8, 18.2, 3.1]]),
  sound: sign('M15.2 9.2a4 4 0 0 1 0 5.6M18.1 6.2a8.2 8.2 0 0 1 0 11.6', speaker),
  soundoff: sign('M16 9.6L20.8 14.4M20.8 9.6L16 14.4', speaker),
  music: sign('M8.7 17.4V6.4L18.9 4.2V15.2', 'M8.7 6.4L18.9 4.2V6.8L8.7 9Z', [[6.7, 17.4, 3.1], [16.9, 15.2, 3.1]]),
  vibrate: sign('M10.2 3.6H13.8a2 2 0 0 1 2 2V18.4a2 2 0 0 1-2 2H10.2a2 2 0 0 1-2-2V5.6a2 2 0 0 1 2-2ZM5 7.6V16.4M2 10.2V13.8M19 7.6V16.4M22 10.2V13.8', '', [[12, 17, 1.2]], 2),
  speed: sign('M5 19.4a9.1 9.1 0 1 1 14 0M12.4 14L16 9.6', '', [[12, 14.4, 2.3]]),
  calm: sign(`${face}M6.8 10.2C7.6 12 9.9 12 10.7 10.2M13.3 10.2C14.1 12 16.4 12 17.2 10.2M8.6 15C10.4 16.9 13.6 16.9 15.4 15`, '', [], 2),
  globe: sign(`${face}M12 2.9C6.8 8 6.8 16 12 21.1C17.2 16 17.2 8 12 2.9M3.2 12H20.8`, '', [], 2),
  calendar: sign('M6.8 5H17.2a3 3 0 0 1 3 3V17.4a3 3 0 0 1-3 3H6.8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM4 9.8H20M8 2.9V6.2M16 2.9V6.2', '', [[12, 15.2, 2.3]]),
  book: sign('M12 6.4C9.6 4.6 6.4 4.1 3.2 4.7V18.3C6.4 17.7 9.6 18.2 12 20C14.4 18.2 17.6 17.7 20.8 18.3V4.7C17.6 4.1 14.4 4.6 12 6.4ZM12 6.6V19.6'),
  tower: sign('M6.2 20.8H17.8', 'M7 7.4L12 3L17 7.4ZM8.2 10.8H15.8V20.6H8.2ZM12 11.4A2.4 2.4 0 0 0 9.6 13.8V17.2H14.4V13.8A2.4 2.4 0 0 0 12 11.4Z'),
  lock: sign('M8 10.6V7.8a4 4 0 0 1 8 0V10.6', 'M6.6 10.8H17.4a1 1 0 0 1 1 1V18.6a1 1 0 0 1-1 1H6.6a1 1 0 0 1-1-1V11.8a1 1 0 0 1 1-1ZM12 13.2a2.2 2.2 0 1 0 0 4.4a2.2 2.2 0 1 0 0-4.4Z'),
  check: sign('M4.8 12.8L9.8 17.6L19.4 6.8', '', [], 2.8),
  star: sign('', star(12, 12.6, 8.7, 4.3)),
  info: sign(`${face}M12 11.4V16.4`, '', [[12, 7.8, 1.45]]),
  trophy: sign('M6.8 6H3.4C3.4 9.4 5.2 11.6 8.6 11.8M17.2 6H20.6C20.6 9.4 18.8 11.6 15.4 11.8M12 14.6V17.6M8.2 20.4H15.8', 'M7.6 3.9H16.4V9.8a4.4 4.4 0 0 1-8.8 0Z'),
  moon: sign('', 'M19.8 14.4A8.3 8.3 0 1 1 9.6 4.2A6.9 6.9 0 0 0 19.8 14.4Z'),
  sun: sign(spokes(7.7, 9.2), '', [[12, 12, 4.7]]),
  up: sign('M5.4 15.4L12 8.8L18.6 15.4', '', [], 2.6),
  down: sign('M5.4 8.6L12 15.2L18.6 8.6', '', [], 2.6),
  right: sign('M8.6 5.4L15.2 12L8.6 18.6', '', [], 2.6),
  left: sign('M15.4 5.4L8.8 12L15.4 18.6', '', [], 2.6),
  melt: sign('', 'M12 2C14 4.5 15.2 6.2 15.2 7.8a3.2 3.2 0 0 1-6.4 0C8.8 6.2 10 4.5 12 2ZM12 12.8C16.9 12.8 20.6 13.9 20.6 15.5S16.9 18.2 12 18.2S3.4 17.1 3.4 15.5S7.1 12.8 12 12.8ZM3.4 18.4C5 19.8 8.2 20.5 12 20.5S19 19.8 20.6 18.4V19.2C20.6 20.8 16.9 22 12 22S3.4 20.8 3.4 19.2Z', [], 0.8),
  swap: sign('M4 8H19.4M15.8 4.4L19.4 8L15.8 11.6M20 16H4.6M8.2 12.4L4.6 16L8.2 19.6'),
  /** La punta del dito sta a circa (4.2, 2.6). */
  hand: sign('', point('M5.6 4.2C5.6 3 6.5 2.1 7.6 2.1C8.7 2.1 9.6 3 9.6 4.2L9.6 13.6C9.6 14.6 11.1 14.6 11.1 13.6L11.1 10.9C11.1 9 14 9 14 10.9L14 14C14 15 15.5 15 15.5 14L15.5 11.9C15.5 10.1 18.2 10.1 18.2 11.9L18.2 14.6C18.2 15.6 19.7 15.6 19.7 14.6L19.7 13.6C19.7 11.9 22.1 11.9 22.1 13.6L22.1 16.8C22.1 20.4 19.2 22.6 15.6 22.6L12.8 22.6C10.2 22.6 8.6 21.6 7.2 19.4L2.6 13.4C1.4 11.6 3.6 10 4.8 11.6L5.6 12.8Z'), [], 0.8),
  reach: sign('M7 4.8A12 12 0 0 1 19 16.8', '', [[7.2, 16.6, 3.6]], 2.6),
  climb: sign('M3.4 20.4H8.8V15.6H14.2V10.8H20.6M4.4 11L11 4.4M6 4.2H11.2V9.4'),
  heart: sign('', 'M12 19.4C6.4 15.4 3.8 12.2 3.8 8.9A4.4 4.4 0 0 1 12 6.6A4.4 4.4 0 0 1 20.2 8.9C20.2 12.2 17.6 15.4 12 19.4Z'),
  replay: sign('M19.8 12.4a7.8 7.8 0 1 1-2.5-6.1L19.8 8.6M20 3.8V8.8H15'),
  shield: sign('M12 3.2C14.4 5 17 5.8 19.8 5.9V11.4C19.8 15.8 16.8 19 12 20.9C7.2 19 4.2 15.8 4.2 11.4V5.9C7 5.8 9.6 5 12 3.2ZM8.6 11.8L11 14.2L15.4 9.4'),
  question: sign(`${face}M9.2 9.3a2.9 2.9 0 1 1 4.2 2.7C12.4 12.5 12 13 12 13.9`, '', [[12, 17.1, 1.45]]),
}

/** Moneta di bronzo, viewBox 0 0 24 24, a colori. */
export const COIN = svg(24, [
  dot(12, 12.5, 10.9, '#6b3410'), dot(12, 11.8, 10.6, '#f6bd86'), dot(12.3, 12.2, 10.1, bronze), dot(12, 12, 7.9, '#8f4a1c'), dot(12.3, 12.4, 7.6, '#e39a55'),
  paint('M12 6.6C14.9 6.6 15.4 9 15.6 11.6C15.8 13.6 16.4 14.5 17.6 15.6L6.4 15.6C7.6 14.5 8.2 13.6 8.4 11.6C8.6 9 9.1 6.6 12 6.6Z', '#7c3d15'), dot(12, 16.9, 1.4, '#7c3d15'),
].join(''))
