// Le forme del tavolo, costruite dal codice: tessere, dadi, case, torri, alberi, sassi. Nessun file da scaricare.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ORIENTA } from './regole.js';

import { PUNTI } from './punti.js';
export { PUNTI };
export const LATO = 0.74;

// dà a una forma un colore fisso; sq=1 vuol dire «prendi il colore della squadra»
export function tinta(g, c, sq = 0, sfuma = null) {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv');
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), s = new Float32Array(n).fill(sq), k = new T.Color(c);
  for (let i = 0; i < n; i++) { const m = sfuma ? sfuma(p.getX(i), p.getY(i), p.getZ(i)) : 1; col.set([k.r * m, k.g * m, k.b * m], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('aSq', new T.BufferAttribute(s, 1));
  return g;
}
const scatola = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
// facce date a mano: elenco di poligoni [ [x,y,z], ... ] in senso antiorario visti da fuori
function facce(elenco) {
  const p = [];
  for (const f of elenco) for (let i = 1; i < f.length - 1; i++) p.push(...f[0], ...f[i], ...f[i + 1]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

export function geoTessera() {
  const g = new RoundedBoxGeometry(0.955, 0.34, 0.955, 2, 0.05); g.translate(0, -0.17, 0);
  return tinta(g, '#ffffff', 1, (x, y) => (y > -0.045 ? 1 : 0.86 - 0.42 * Math.min(1, (-y - 0.045) / 0.26)));
}
// casa: muri chiari, tetto della squadra con la facciata verso chi guarda
export function geoCasa(conCamino = true) {
  const w = 0.105, d = 0.115, h = 0.12, c = 0.135, ex = 0.03, ez = 0.022, s = 0.022, W = w + ex, D = d + ez, k = (c / w) * ex, yb = h - k;
  const muri = facce([
    [[-w, 0, d], [w, 0, d], [w, h, d], [0, h + c, d], [-w, h, d]], [[w, 0, -d], [-w, 0, -d], [-w, h, -d], [0, h + c, -d], [w, h, -d]],
    [[w, 0, d], [w, 0, -d], [w, h, -d], [w, h, d]], [[-w, 0, -d], [-w, 0, d], [-w, h, d], [-w, h, -d]]]);
  const tetto = facce([
    [[0, h + c + s, D], [W, yb + s, D], [W, yb + s, -D], [0, h + c + s, -D]], [[-W, yb + s, D], [0, h + c + s, D], [0, h + c + s, -D], [-W, yb + s, -D]],
    [[0, h + c, D], [W, yb, D], [W, yb + s, D], [0, h + c + s, D]], [[-W, yb, D], [0, h + c, D], [0, h + c + s, D], [-W, yb + s, D]],
    [[W, yb, D], [W, yb, -D], [W, yb + s, -D], [W, yb + s, D]], [[-W, yb, -D], [-W, yb, D], [-W, yb + s, D], [-W, yb + s, -D]],
    [[0, h + c, -D], [0, h + c + s, -D], [W, yb + s, -D], [W, yb, -D]], [[-W, yb, -D], [-W, yb + s, -D], [0, h + c + s, -D], [0, h + c, -D]]]);
  const porta = facce([[[-0.026, 0, d + 0.002], [0.026, 0, d + 0.002], [0.026, 0.075, d + 0.002], [-0.026, 0.075, d + 0.002]]]);
  const camino = scatola(0.034, 0.09, 0.034, 0.055, h + 0.055, -0.04);
  return mergeGeometries([tinta(muri, '#FFF3DC'), tinta(tetto, '#ffffff', 1), tinta(porta, '#6B4A33'), ...(conCamino ? [tinta(camino, '#E6D3B4')] : [])]);
}
// torre: il paese da 1, l'unico che fa cadere il 6
export function geoTorre() {
  const giro = (r0, r1, y0, y1, n = 10) => { const g = new T.CylinderGeometry(r1, r0, y1 - y0, n, 1); g.translate(0, (y0 + y1) / 2, 0); return g; };
  const merli = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26, g = scatola(0.055, 0.05, 0.035, 0, 0, 0.128); g.rotateY(a); g.translate(0, 0.335, 0); merli.push(tinta(g, '#FFF3DC')); }
  const porta = scatola(0.07, 0.1, 0.02, 0, 0, 0.138), asta = giro(0.008, 0.008, 0.33, 0.66, 6);
  const bandiera = facce([[[0.008, 0.65, 0.002], [0.008, 0.53, 0.002], [0.17, 0.59, 0.002]], [[0.008, 0.65, -0.002], [0.17, 0.59, -0.002], [0.008, 0.53, -0.002]]]);
  return mergeGeometries([tinta(giro(0.155, 0.125, 0, 0.27), '#FFF3DC', 0, (x, y) => 0.9 + y * 0.35), tinta(giro(0.125, 0.15, 0.27, 0.3), '#ffffff', 1), tinta(giro(0.15, 0.15, 0.3, 0.335), '#ffffff', 1), ...merli, tinta(porta, '#6B4A33'), tinta(asta, '#6B4A33'), tinta(bandiera, '#ffffff', 1)]);
}
// campanile: sta nel paese da 6, così non si confonde col 5; è il paese che cade solo con l'1
export function geoCampanile() {
  const l = 0.074, punta = (r, y0, y1) => { const g = new T.ConeGeometry(r, y1 - y0, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, (y0 + y1) / 2, 0); return g; };
  const arco = (z) => scatola(0.052, 0.085, 0.012, 0, 0.26, z), lato = scatola(0.012, 0.085, 0.052, l, 0.26, 0), palla = new T.SphereGeometry(0.02, 8, 6); palla.translate(0, 0.625, 0);
  return mergeGeometries([tinta(scatola(l * 2, 0.385, l * 2), '#FFF3DC', 0, (x, y) => 0.9 + y * 0.25), tinta(scatola(0.18, 0.026, 0.18, 0, 0.215), '#E6D3B4'), tinta(scatola(0.19, 0.03, 0.19, 0, 0.372), '#ffffff', 1), tinta(punta(0.142, 0.4, 0.61), '#ffffff', 1), tinta(arco(l), '#4A3A33'), tinta(lato, '#4A3A33'), tinta(palla, '#E3B758')]);
}
// natura delle caselle libere, una per ambiente
export function geoNatura(tipo) {
  const cono = (r, h, y, n = 7) => { const g = new T.ConeGeometry(r, h, n, 1); g.translate(0, y + h / 2, 0); return g; };
  const palla = (r, y, sy = 1, n = 8) => { const g = new T.SphereGeometry(r, n, Math.max(4, n - 2)); g.scale(1, sy, 1); g.translate(0, y, 0); return g; };
  const tronco = (r, h, c = '#7A5A41') => { const g = new T.CylinderGeometry(r * 0.8, r, h, 6); g.translate(0, h / 2, 0); return tinta(g, c); };
  const luce = (base) => (x, y) => 0.8 + Math.min(1, y / base) * 0.32;
  if (tipo === 'pino') return mergeGeometries([tronco(0.022, 0.06), tinta(cono(0.115, 0.17, 0.045), '#5F8468', 0, luce(0.3)), tinta(cono(0.085, 0.17, 0.14), '#6B9374', 0, luce(0.3))]);
  if (tipo === 'neve') return mergeGeometries([tronco(0.022, 0.06), tinta(cono(0.115, 0.17, 0.045), '#8FB0B4', 0, luce(0.3)), tinta(cono(0.085, 0.17, 0.14), '#F4FAFA', 0, luce(0.3))]);
  if (tipo === 'cactus') { const b = new T.CapsuleGeometry(0.036, 0.17, 3, 8); b.translate(0, 0.115, 0); const r1 = new T.CapsuleGeometry(0.022, 0.05, 3, 6); r1.translate(0.068, 0.15, 0); const r2 = new T.CapsuleGeometry(0.022, 0.035, 3, 6); r2.translate(-0.066, 0.115, 0); const l1 = scatola(0.05, 0.026, 0.026, 0.038, 0.105, 0), l2 = scatola(0.05, 0.026, 0.026, -0.038, 0.08, 0); return mergeGeometries([b, r1, r2, l1, l2].map((g) => tinta(g, '#7C9B6B', 0, luce(0.22)))); }
  if (tipo === 'palma') { const f = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, g = facce([[[0, 0.26, -0.022], [0, 0.26, 0.022], [0.1, 0.275, 0.03], [0.175, 0.215, 0]], [[0, 0.258, 0.022], [0, 0.258, -0.022], [0.175, 0.213, 0], [0.1, 0.273, 0.03]]]); g.rotateY(a); f.push(tinta(g, i % 2 ? '#6FA07A' : '#7FB089')); } return mergeGeometries([tronco(0.024, 0.26, '#A9805A'), ...f]); }
  if (tipo === 'sasso') { const g = new T.DodecahedronGeometry(0.09, 0); g.scale(1.15, 0.72, 0.9); g.translate(0, 0.045, 0); return tinta(g, '#B9B2A6', 0, luce(0.12)); }
  return mergeGeometries([tronco(0.022, 0.08), tinta(palla(0.105, 0.155, 0.95), '#7FA36F', 0, luce(0.26)), tinta(palla(0.07, 0.215, 0.9), '#8DB17B', 0, luce(0.26))]); // chioma
}
// corpo del dado e, a parte, i suoi punti: tutti i dadi usano la stessa forma, cambia solo come sono girati
export const geoDado = () => { const g = new RoundedBoxGeometry(LATO, LATO, LATO, 5, 0.115); return tinta(g, '#ffffff', 1); };
const VERSI = [[0, 1, 0], [0, 0, -1], [1, 0, 0]]; // sopra, nord, est
export function facceDado() { // per il dado 0: dove sta ogni numero
  const [s, n, e] = ORIENTA[0], r = {}; [[s, 0], [n, 1], [e, 2]].forEach(([v, i]) => { r[v] = new T.Vector3(...VERSI[i]); r[7 - v] = r[v].clone().negate(); }); return r;
}
const assi = (n) => { const u = Math.abs(n.x) > 0.5 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), v = new T.Vector3().crossVectors(n, u); return [u, v]; };
export function geoPunti(senza = []) {
  const F = facceDado(), base = new T.SphereGeometry(0.072, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); base.scale(1, 0.2, 1);
  const pezzi = [], su = new T.Vector3(0, 1, 0), passo = 0.2;
  for (let k = 1; k < 7; k++) { if (senza.includes(k)) continue; const n = F[k], [u, v] = assi(n), q = new T.Quaternion().setFromUnitVectors(su, n);
    for (const [a, b] of PUNTI[k]) { const g = base.clone(), f = k === 1 ? 1.3 : 1; g.scale(f, 1, f); g.applyQuaternion(q); const p = n.clone().multiplyScalar(LATO / 2 - 0.003).addScaledVector(u, a * passo).addScaledVector(v, b * passo); g.translate(p.x, p.y, p.z); pezzi.push(tinta(g, '#ffffff', 1)); } }
  return mergeGeometries(pezzi);
}
// faccia forgiata: piastra d'argento coi punti scuri, si riconosce sul dado blu e su quello arancio
export function geoPiastra(k) {
  const s = new T.Shape(), h = 0.268, r = 0.075; s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h); s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h);
  const g = new T.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-Math.PI / 2); g.translate(0, LATO / 2 - 0.006, 0);
  const P = [tinta(g, '#E9EEF0')], F = facceDado(), base = new T.SphereGeometry(0.076, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), [u, v] = assi(F[k]), G = GIRO_FACCIA[k].clone().invert(); base.scale(1, 0.24, 1);
  for (const [a, b] of PUNTI[k]) { const d = base.clone(), f = k === 1 ? 1.3 : 1, p = u.clone().multiplyScalar(a * 0.2).addScaledVector(v, b * 0.2).applyQuaternion(G); d.scale(f, 1, f); d.translate(p.x, LATO / 2 + 0.002, p.z); P.push(tinta(d, '#26323A')); }
  return mergeGeometries(P);
}
export const GIRO_FACCIA = (() => { const F = facceDado(), su = new T.Vector3(0, 1, 0), r = {}; for (let k = 1; k < 7; k++) { const [u] = assi(F[k]), n = F[k], z = new T.Vector3().crossVectors(u, n), m = new T.Matrix4().makeBasis(u, n, z); r[k] = new T.Quaternion().setFromRotationMatrix(m); } void su; return r; })();
// cinta di mura attorno a un paese: quattro lati bassi con i merli e quattro torrette
export function geoMura() {
  const P = [], R = 0.425, H = 0.1, S = 0.05; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, m = scatola(R * 2, H, S, 0, 0, R); m.rotateY(a); P.push(tinta(m, '#D9CDB6', 0, (x, y) => 0.82 + y * 1.8)); for (let j = -3; j <= 3; j++) { const g = scatola(0.062, 0.035, S, j * 0.112, H, R); g.rotateY(a); P.push(tinta(g, '#EFE4CD')); } const t = new T.CylinderGeometry(0.062, 0.07, 0.17, 8); t.translate(R, 0.085, R); t.rotateY(a); P.push(tinta(t, '#E4D8C0', 0, (x, y) => 0.84 + y)); const c = new T.ConeGeometry(0.075, 0.07, 8); c.translate(R, 0.205, R); c.rotateY(a); P.push(tinta(c, '#ffffff', 1)); }
  return mergeGeometries(P);
}
// borchie d'ottone sul bordo davanti: tante quante ne vale il paese
export function geoBorchia() { const g = new T.CylinderGeometry(0.046, 0.052, 0.03, 14); g.translate(0, 0.012, 0); return g; }
// riva e onde dei laghi
export function geoRiva() { const b = tinta(geoCornice(0.474, 0.43, 0.07), '#EAF6F2'), P = [b]; for (const [x, z, l] of [[-0.12, -0.14, 0.13], [0.15, 0.04, 0.11], [-0.09, 0.2, 0.1]]) { const o = []; for (let i = 0; i <= 8; i++) { const u = i / 8; o.push([x + (u - 0.5) * l * 2, z + Math.sin(u * Math.PI * 2) * 0.014, 0.012 * Math.sin(Math.PI * u)]); } const f = []; for (let i = 0; i < 8; i++) { const [a, c, w] = o[i], [d, e, v] = o[i + 1]; f.push([[a, 0, c + w], [d, 0, e + v], [d, 0, e - v], [a, 0, c - w]]); } P.push(tinta(facce(f), '#EAF6F2')); } return mergeGeometries(P); }
// come girare il dado 0 per ottenere ciascuna delle 24 posizioni
export const GIRI = (() => {
  const F = facceDado();
  return ORIENTA.map(([s, n, e]) => { const m = new T.Matrix4(), a = F[s], b = F[n], c = F[e]; // colonne: dove finiscono gli assi
    m.set(c.x, c.y, c.z, 0, a.x, a.y, a.z, 0, -b.x, -b.y, -b.z, 0, 0, 0, 0, 1); return new T.Quaternion().setFromRotationMatrix(m); });
})();
// cornice piatta attorno a una casella (selezione, città)
export function geoCornice(fuori = 0.47, dentro = 0.405, raggio = 0.07) {
  const s = new T.Shape(), f = (o, r, h) => { o.moveTo(-h + r, -h); o.lineTo(h - r, -h); o.quadraticCurveTo(h, -h, h, -h + r); o.lineTo(h, h - r); o.quadraticCurveTo(h, h, h - r, h); o.lineTo(-h + r, h); o.quadraticCurveTo(-h, h, -h, h - r); o.lineTo(-h, -h + r); o.quadraticCurveTo(-h, -h, -h + r, -h); return o; };
  f(s, raggio, fuori); s.holes.push(f(new T.Path(), raggio * 0.6, dentro)); const g = new T.ShapeGeometry(s, 4); g.rotateX(-Math.PI / 2); return g;
}
