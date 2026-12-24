// Gli otto avversari in rilievo: un dado arancio con la faccia, il suo cappello e sei espressioni. Sono gli stessi segni di volti.js,
// con le stesse misure (il disegno è largo 64, la testa 48), ma solidi: così stanno al tavolo come i dadi, le case e l'icona.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tinta, geoCasa } from './forme.js';

const NERO = '#2A1608', CORPO = '#E4590F', BIANCO = '#FFFDF6', X = (x) => (x - 32) / 48, Y = (y) => (41 - y) / 48;
export const DAVANTI = 0.43; // dove sta la faccia, dal centro della testa
const Z = DAVANTI;
const palla = (c, x, y, z, a, b = a, d = a, n = 20) => { const g = new T.SphereGeometry(1, n, Math.round(n * 0.7)); g.scale(a, b, d); g.translate(x, y, z); return tinta(g, c); };
// un tratto: curva morbida o spezzata, con le punte tonde. I punti sono quelli del disegno
const punti = (d) => { const V = (x, y) => new T.Vector3(X(x), Y(y), 0); return d.length === 3 && d[2].length === 2 && d.curva !== false ? new T.QuadraticBezierCurve3(...d.map((p) => V(...p))) : new T.CatmullRomCurve3(d.map((p) => V(...p))); };
function tratto(d, s = 2.8, c = NERO, z = Z, n = 12) { const r = s / 96, k = punti(d), P = [tinta(new T.TubeGeometry(k, n, r, 8), c)]; for (const u of [0, 1]) { const p = k.getPoint(u), g = new T.SphereGeometry(r, 10, 8); g.translate(p.x, p.y, 0); P.push(tinta(g, c)); } const g = mergeGeometries(P); g.scale(1, 1, 0.8); g.translate(0, 0, z); return g; }
const spezzata = (d, s, c, z) => mergeGeometries(d.slice(1).map((p, i) => tratto([d[i], p], s, c, z, 1)));
// una sagoma del disegno (percorso SVG con M C c s L l z) gonfiata come un cuscino
function sagoma(d, c, { z = Z, spesso = 0.03, tondo = 0.025, sfuma } = {}) {
  const s = new T.Shape(), N = d.match(/[a-zA-Z]|-?\d*\.?\d+/g); let i = 0, o = '', x = 0, y = 0, cx = 0, cy = 0; const n = () => +N[i++];
  while (i < N.length) {
    if (/[a-zA-Z]/.test(N[i])) o = N[i++]; const r = o === o.toLowerCase(), bx = r ? x : 0, by = r ? y : 0, u = o.toLowerCase(); if (u === 'z') continue;
    if (u === 'm' || u === 'l') { x = bx + n(); y = by + n(); s[u === 'm' ? 'moveTo' : 'lineTo'](X(x), Y(y)); if (u === 'm') o = r ? 'l' : 'L'; cx = x; cy = y; }
    else { let a = 2 * x - cx, b = 2 * y - cy; if (u === 'c') { a = bx + n(); b = by + n(); } const e = bx + n(), f = by + n(); x = bx + n(); y = by + n(); s.bezierCurveTo(X(a), Y(b), X(e), Y(f), X(x), Y(y)); cx = e; cy = f; }
  }
  const g = new T.ExtrudeGeometry(s, { depth: spesso, bevelEnabled: true, bevelThickness: tondo, bevelSize: tondo * 0.8, bevelOffset: -tondo * 0.8, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, z); return tinta(toCreasedNormals(g, 0.9), c, 0, sfuma);
}
// cupola e fascia seguono la pianta della testa, che è quadrata con gli angoli tondi
const pianta = (x, z, n = 3) => { const r = Math.hypot(x, z); return r < 1e-6 ? 1 : r / (Math.abs(x) ** n + Math.abs(z) ** n) ** (1 / n); };
function cupola(c, w, h, d, y, { storta = 0, n = 3, sfuma } = {}) { const g = new T.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = pianta(p.getX(i), p.getZ(i), n), b = p.getY(i); p.setXYZ(i, p.getX(i) * k * w + storta * b, y + b * h, p.getZ(i) * k * d); } g.computeVertexNormals(); return tinta(g, c, 0, sfuma); }
function fascia(c, w, h, d, y, { n = 3, sfuma } = {}) { const b = h / 2, P = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 10; P.push(new T.Vector2(1 + (Math.cos(a) - 1) * b * 1.6, Math.sin(a) * b)); } P.unshift(new T.Vector2(0.6, -b)); P.push(new T.Vector2(0.6, b)); const g = new T.LatheGeometry(P, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = pianta(p.getX(i), p.getZ(i), n); p.setXYZ(i, p.getX(i) * k * w, y + p.getY(i), p.getZ(i) * k * d); } g.computeVertexNormals(); return tinta(g, c, 0, sfuma); }
// tesa: un disco sottile che si piega; `piega` alza i lati e abbassa davanti e dietro
function tesa(c, w, d, y, s, piega) { const g = new T.SphereGeometry(1, 40, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, x * w, y + p.getY(i) * s + piega * (x * x - z * z * 0.6), z * d); } g.computeVertexNormals(); return tinta(g, c); }
const anello = (c, x, y, r, s, z) => { const g = new T.TorusGeometry(r / 48, s / 96, 10, 28); g.translate(X(x), Y(y), z); return tinta(g, c); };
const farina = (x, y, r) => palla(BIANCO, X(x), Y(y), Z - 0.012, r / 48, r / 48, 0.03, 12);

const CAPPELLI = [ // dall'apprendista alla leggenda, e per ultimo il padrone di casa. `l` = parti di metallo, lucide
  () => { const p = cupola('#3C8560', 0.535, 0.31, 0.485, 0.4, { storta: 0.05 }), f = fascia('#275C42', 0.515, 0.085, 0.455, 0.385); return { o: [p, f, tratto([[33.5, 8.5], [35.5, 4], [38.5, 1.5]], 3.8, '#3C8560', 0)] }; },
  () => ({ o: [tesa('#DDAF3E', 0.7, 0.62, 0.42, 0.036, 0.055), palla('#F2CF6B', 0, 0.45, 0, 0.375, 0.35, 0.355, 28), palla('#8F5B41', 0, 0.485, 0, 0.386, 0.062, 0.366, 28), tratto([[37.5, 56], [45, 58.2], [52.5, 60.5]], 2.6, '#DDAF3E', Z + 0.045, 4)] }),
  () => ({ o: [fascia('#E2DCCB', 0.5, 0.17, 0.44, 0.41), palla(BIANCO, -0.23, 0.6, 0.03, 0.225, 0.2, 0.24), palla(BIANCO, 0.02, 0.65, 0.05, 0.26, 0.23, 0.27), palla(BIANCO, 0.25, 0.6, 0.02, 0.215, 0.2, 0.23), palla(BIANCO, 0.02, 0.6, -0.18, 0.34, 0.2, 0.22), farina(15.5, 51, 2.6), farina(19.5, 55.5, 1.6), farina(49, 50.5, 2.2)] }),
  () => ({ o: [tesa('#6A1B2A', 0.61, 0.55, 0.42, 0.045, -0.075), cupola('#8E2A3C', 0.4, 0.33, 0.37, 0.4, { n: 2.4, storta: -0.03 }), sagoma('M45 15.500C46 6 53.500 0.800 62 1.500 61 9.500 56 15.500 47 18z', BIANCO, { z: 0.16, spesso: 0.012, tondo: 0.022 }), tratto([[44.5, 19], [50, 11], [59, 3.5]], 1.1, '#CDC3AB', 0.215), sagoma('M32 51.500c-3-3-8-3-10.500-0.200-2 2-4 2.200-6.500 0.900 2 5.500 10.800 6.500 17 2.600 6.200 3.900 15 2.900 17-2.600-2.500 1.300-4.500 1.100-6.500-0.900-2.500-2.800-7.500-2.800-10.500 0.200z', '#4A2110', { z: Z - 0.01, spesso: 0.035, tondo: 0.03 })] }),
  () => ({ o: [sagoma('M30 8C33 0 45-2.500 55 4c-6 0.500-12 4-15 8z', '#C8321F', { z: -0.05, spesso: 0.04, tondo: 0.04 })], l: [cupola('#93A5B0', 0.505, 0.42, 0.455, 0.36, { n: 2.6 }), cupola('#C9D6DD', 0.062, 0.445, 0.475, 0.36, { n: 2 }), fascia('#667984', 0.535, 0.1, 0.475, 0.355)] }),
  (triste) => ({ o: [sagoma('M4 27C9 9 21 6 32 6s23 3 28 21C46 20 18 20 4 27z', '#26323A', { z: -0.27, spesso: 0.42, tondo: 0.075 }), ...(triste ? [] : [tratto([[16.5, 32.5], [21.5, 33.2], [26.5, 34]], 2.8)])], l: [tratto([[10, 21.8], [32, 14.4], [54, 21.8]], 2.6, '#E3B758', 0.225, 20), palla('#E3B758', 0, Y(11.5), 0.2, 0.078, 0.078, 0.05, 16), anello('#F0CC6E', 41, 42, 8.8, 2.6, Z + 0.03), tratto([[48.5, 47], [51, 53], [51, 60.5]], 1.8, '#F0CC6E', Z + 0.01)] }),
  () => { const b = 0.42, a = 0.95, w = 0.53, d = 0.4, F = (v) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); return g; }, su = [0, a, 0], riga = (x, y, l) => { const g = new RoundedBoxGeometry(l, 0.022, 0.012, 1, 0.005), t = (y - b) / (a - b); g.rotateX(-Math.atan2(d, a - b)); g.translate(x, y, d * (1 - t) + 0.004); return tinta(g, '#A9A392'); };
    return { o: [tinta(F([[-w, b, d], [0, b, d], su]), BIANCO), tinta(F([[0, b, d], [w, b, d], su]), '#E9E3D3'), tinta(F([[w, b, d], [w, b, -d], su]), '#DCD5C2'), tinta(F([[-w, b, -d], [-w, b, d], su]), '#F4EFE2'), tinta(F([[w, b, -d], [-w, b, -d], su]), '#E9E3D3'), ...[1, -1].flatMap((s) => [tinta(F([[-0.53 * s, 0.345, 0.445 * s], [0.53 * s, 0.345, 0.445 * s], [0.6 * s, 0.505, 0.5 * s], [-0.6 * s, 0.505, 0.5 * s]].flatMap((p, i, q) => (i < 2 ? [q[0], q[i + 1], q[i + 2]] : []))), '#E4DDCB'), tinta(F([[0.53 * s, 0.345, 0.445 * s], [0.53 * s, 0.345, -0.445 * s], [0.6 * s, 0.505, -0.5 * s], [0.6 * s, 0.505, 0.5 * s]].flatMap((p, i, q) => (i < 2 ? [q[0], q[i + 1], q[i + 2]] : []))), '#D9D2BF'), tinta(F([[0.6 * s, 0.505, 0.5 * s], [0.6 * s, 0.505, -0.5 * s], [0.45 * s, 0.42, -0.36 * s], [0.45 * s, 0.42, 0.36 * s]].flatMap((p, i, q) => (i < 2 ? [q[0], q[i + 1], q[i + 2]] : []))), '#B9B09A'), tinta(F([[-0.6 * s, 0.505, 0.5 * s], [0.6 * s, 0.505, 0.5 * s], [0.45 * s, 0.42, 0.36 * s], [-0.45 * s, 0.42, 0.36 * s]].flatMap((p, i, q) => (i < 2 ? [q[0], q[i + 1], q[i + 2]] : []))), '#B9B09A')]), riga(-0.14, 0.52, 0.2), riga(-0.1, 0.6, 0.13), anello('#26323A', 23, 42, 8.4, 2.8, Z + 0.03), anello('#26323A', 41, 42, 8.4, 2.8, Z + 0.03), tratto([[31, 41], [32, 40.3], [33, 41]], 2.6, '#26323A', Z + 0.035, 4)] }; },
  () => { const P = [], l = [fascia('#B98A2B', 0.475, 0.115, 0.425, 0.385)]; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, k = pianta(Math.sin(a), Math.cos(a)), x = Math.sin(a) * k * 0.435, z = Math.cos(a) * k * 0.385, alto = i % 2 ? 0.29 : 0.37, g = new T.ConeGeometry(0.2, alto, 20, 1); g.scale(1, 1, 0.26); g.translate(0, alto / 2, 0); g.rotateX(0.12); g.rotateY(a); g.translate(x, 0.42, z); P.push(tinta(g, '#EBC155')); P.push(palla('#F6DC8A', x * 1.1, 0.42 + alto, z * 1.12, 0.032, 0.032, 0.032, 10)); }
    return { o: [cupola('#8E2A3C', 0.41, 0.24, 0.36, 0.4), palla('#C8321F', 0, 0.46, 0.452, 0.06, 0.06, 0.035, 14), palla('#27429F', -0.205, 0.385, 0.418, 0.04, 0.04, 0.03, 12), palla('#27429F', 0.205, 0.385, 0.418, 0.04, 0.04, 0.03, 12), palla('#F6F3EA', 0, -0.44, 0.23, 0.36, 0.23, 0.3, 28), ...[-1, 1].flatMap((s) => [palla('#FBF9F1', s * 0.25, -0.335, 0.22, 0.29, 0.185, 0.27, 24), palla('#F6F3EA', s * 0.455, -0.24, 0.14, 0.1, 0.19, 0.25)])], l: [...l, ...P] }; },
  () => ({ o: [[-0.25, 0.17, 1], [0.17, 0.22, 1], [-0.1, -0.2, 1.22], [0.3, -0.14, 1.16]].map(([x, z, alta]) => { const g = geoCasa(false), c = g.attributes.color, s = g.attributes.aSq, k = new T.Color('#3355C4'); for (let i = 0; i < c.count; i++) if (s.getX(i) > 0.5) c.setXYZ(i, c.getX(i) * k.r, c.getY(i) * k.g, c.getZ(i) * k.b); g.scale(1.75, 1.6 * alta, 1.75); g.rotateY(0.3); g.translate(x, 0.475, z); return g; }) }), // quello dell'icona: un paese in testa, quattro case come i punti di un dado
];
export const PADRONE = CAPPELLI.length; // sta nel menu e guarda la partita che si gioca da sola
// le sei espressioni: occhi aperti (e dove guardano) o chiusi, bocca. `a` = quanto sporge la bocca (sulla barba di più)
const due = (f) => [f(0), f(18)];
const UMORI = {
  normale: { guarda: [-1.4, 1.4], segni: (a) => [tratto([[26, 54.5], [32, 59], [38, 54.5]], 2.8, NERO, Z + a)] },
  chiusi: { segni: (a) => [...due((x) => tratto([[17.5 + x, 42.5], [23 + x, 45.5], [28.5 + x, 42.5]], 3)), tratto([[26, 54.5], [32, 59], [38, 54.5]], 2.8, NERO, Z + a)] },
  pensa: { guarda: [1.8, -2.4], segni: (a) => [tratto([[29, 56.5], [37, 56.5]], 2.8, NERO, Z + a, 1)] },
  felice: { segni: (a) => [...due((x) => tratto([[17.5 + x, 43.5], [23 + x, 36.5], [28.5 + x, 43.5]], 3.2)), sagoma('M23.500 52.500L40.500 52.500C40.500 57 36.700 60.500 32 60.500S23.500 57 23.500 52.500z', NERO, { z: Z - 0.012 + a, spesso: 0.01, tondo: 0.014 }), sagoma('M27.300 58.200C29 56.400 35 56.400 36.700 58.200 35.500 59.700 33.900 60.300 32 60.300S28.500 59.700 27.300 58.200z', '#F2A63C', { z: Z + 0.008 + a, spesso: 0.004, tondo: 0.01 })] },
  triste: { guarda: [0.4, 2.2], segni: (a) => [tratto([[16.5, 34.5], [25.5, 31]], 2.6, NERO, Z, 1), tratto([[47.5, 34.5], [38.5, 31]], 2.6, NERO, Z, 1), tratto([[26.5, 58], [32, 53], [37.5, 58]], 2.8, NERO, Z + a), goccia(51, 48, a)] },
  ahi: { segni: (a) => [spezzata([[18, 37.5], [26, 42], [18, 46.5]], 3.2, NERO, Z), spezzata([[46, 37.5], [38, 42], [46, 46.5]], 3.2, NERO, Z), spezzata([[24, 57], [28, 53.5], [32, 57], [36, 53.5], [40, 57]], 2.8, NERO, Z + a)] },
};
function goccia(x, y, a) { const P = [[0, 0.17], [0.014, 0.135], [0.04, 0.075], [0.066, 0.02], [0.077, -0.03], [0.066, -0.07], [0.04, -0.096], [0, -0.105]].reverse().map(([r, h]) => new T.Vector2(r, h)), g = new T.LatheGeometry(new T.SplineCurve(P).getPoints(18), 20); g.scale(1, 1, 0.62); g.translate(X(x), Y(y), Z + a * 0.8 - 0.015); return tinta(g, '#A9DAF0'); }

export const NOMI_UMORI = Object.keys(UMORI);
// Una testa pronta: { gruppo, umore(nome), guarda(dx, dy), butta() }. Larga 1, il centro nell'origine, la faccia verso z.
export function testa(livello, materia) {
  const gruppo = new T.Group(), mio = [], agg = (g, m, dove = gruppo) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; dove.add(o); mio.push(g); return o; };
  const forma = new RoundedBoxGeometry(1, 0.96, 0.86, 6, 0.2), p = forma.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = livello === PADRONE ? 0 : Math.max(0, Math.min(1, (y - 0.3) / 0.18)); if (t) p.setXYZ(i, p.getX(i) * (1 - 0.3 * t), 0.3 + (y - 0.3) * 0.5, p.getZ(i) * (1 - 0.3 * t)); } // in cima si stringe, se no gli angoli bucano il cappello
  const corpo = tinta(forma, CORPO, 0, livello === PADRONE ? null : (x, y) => 1 - 0.32 * Math.max(0, Math.min(1, (y - 0.27) / 0.08))); // un filo d'ombra sotto la tesa
  const fatti = {}, cappello = (triste) => { const { o, l } = CAPPELLI[livello - 1](triste), g = new T.Group(); agg(mergeGeometries(o), materia.opaco, g); if (l) agg(mergeGeometries(l), materia.lucido, g); gruppo.add(g); return g; };
  agg(corpo, materia.pelle); const solo = livello === 6, veste = [cappello(false), solo && cappello(true)], a = livello === 8 ? 0.105 : 0;
  const occhi = agg(mergeGeometries(due((x) => palla('#FFF9EC', X(23 + x), Y(42), Z - 0.004, 7 / 48, 7 / 48, 0.058))), materia.occhi);
  const pupille = agg(mergeGeometries([...due((x) => palla(NERO, X(23 + x), Y(42), Z + 0.038, 3.5 / 48, 3.5 / 48, 0.027, 16)), ...due((x) => palla('#FFFFFF', X(24.3 + x), Y(40.7), Z + 0.058, 1 / 48, 1 / 48, 0.012, 8))]), materia.occhi); pupille.castShadow = false;
  let ora = ''; const mira = (dx, dy) => { const f = 1 - (dx * dx + dy * dy) / 90; pupille.position.set(dx / 48, -dy / 48, (f - 1) * 0.05); };
  const u = { gruppo, fermo: UMORI.normale.guarda,
    umore(n) { const d = UMORI[n]; fatti[n] ||= agg(mergeGeometries(d.segni(a)), materia.occhi); for (const k in fatti) fatti[k].visible = k === n; occhi.visible = pupille.visible = !!d.guarda; if (solo) { veste[0].visible = n !== 'triste'; veste[1].visible = n === 'triste'; } if (d.guarda) mira(...(n === 'normale' ? u.fermo : d.guarda)); ora = n; },
    guarda(dx, dy) { u.fermo = [dx, dy]; if (ora === 'normale') mira(dx, dy); }, get umoreOra() { return ora; },
    butta() { for (const g of mio) g.dispose(); } };
  u.umore('normale'); return u;
}
export function manina() { // con due solchi fra le dita
  const P = [tinta(new RoundedBoxGeometry(0.23, 0.2, 0.25, 4, 0.09), CORPO)]; for (const x of [-0.035, 0.035]) { const g = new T.TorusGeometry(0.105, 0.0075, 6, 12, Math.PI * 0.42); g.rotateY(Math.PI / 2); g.rotateX(-0.12); g.translate(x, -0.004, 0.021); P.push(tinta(g, '#A23C06')); } return mergeGeometries(P);
}
