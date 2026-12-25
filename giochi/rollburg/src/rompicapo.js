// Rompicapo: prendi tutti i paesi rivali con meno rotolamenti possibile. Il risolutore usa le stesse regole del gioco.
import { Terra, Partita, PASSA, caso } from './regole.js';

// forma corta: [larghezza, altezza, miei dadi [casella, verso]…, guardie, laghi, paesi rivali casella*8+numero…, minimo]
export function espandi([W, H, miei, guardie, acqua, paesi, minimo]) {
  return { def: { W, H, acqua, citta: [], paesi: paesi.map((x) => [x >> 3, 2, x & 7]), dadi: [...miei.map(([c, o]) => ({ p: 1, c, o })), ...guardie.map(([c, o]) => ({ p: 2, c, o }))], azioni: 250, primeAzioni: 250, giri: 1 }, minimo };
}
export const mancano = (p) => { let n = 0; for (let c = 0; c < p.t.N; c++) if (p.padrone(c) === 2 && !guardia(p, c)) n++; return n; };
const guardia = (p, c) => p.occ[c] >= 0 && p.di(p.occ[c]) === 2; // il paese sotto una guardia non è un obiettivo finché la guardia è lì
export const bersagli = (def) => def.paesi.filter((x) => x[1] === 2).map((x) => x[0]);
export const risolto = (p, celle) => celle.every((c) => p.padrone(c) === 1);

const chiave = (p, celle) => { let k = ''; const { P, T, dA } = p.t; const m = []; for (let i = 0; i < dA; i++) m.push(p.s[P + i * 2] * 24 + p.s[P + i * 2 + 1]); m.sort((a, b) => a - b); for (const x of m) k += String.fromCharCode(x + 32); for (let i = P + dA * 2; i < T; i += 2) k += String.fromCharCode(p.s[i] + 32); let z = 1; for (const c of celle) z = z * 2 + (p.padrone(c) === 1 ? 1 : 0); return k + String.fromCharCode(z + 32); };
// il numero minimo di rotolamenti, quante soluzioni diverse lo raggiungono, e una di esse
export function risolvi(def, { massimo = 14, tetto = 150000, parte = null, finito = null } = {}) { // `finito`: il traguardo delle lezioni che non è «prendi tutti i paesi»
  const t = new Terra(def), p = new Partita(t), celle = bersagli(def), buf = new Uint8Array(64); if (parte) p.carica(parte);
  const inizio = Uint8Array.from(p.s); let ora = new Map([[chiave(p, celle), { s: inizio, n: 1, da: null, m: -1 }]]); const visti = new Set(ora.keys()); let stati = 1;
  for (let g = 0; g < massimo; g++) {
    const poi = new Map(), arrivi = [];
    for (const x of ora.values()) { p.carica(x.s); const n = p.legali(buf), M = Uint8Array.from(buf.subarray(0, n)); for (const m of M) { const ev = finito && []; p.gioca(m, ev || undefined); const k = chiave(p, celle); if (!visti.has(k)) { const y = poi.get(k); if (y) y.n += x.n; else { const e = { s: Uint8Array.from(p.s), n: x.n, da: x, m }; poi.set(k, e); if (finito ? finito(p, ev) : risolto(p, celle)) arrivi.push(e); } } p.annulla(0); } }
    if (arrivi.length) { const via = []; for (let e = arrivi[0]; e.da; e = e.da) via.unshift(e.m); return { minimo: g + 1, soluzioni: arrivi.reduce((a, e) => a + e.n, 0), via, stati }; }
    for (const k of poi.keys()) visti.add(k); stati += poi.size; if (!poi.size || stati > tetto) return null; ora = poi;
  }
  return null;
}
// quanto ci mette chi prende sempre il paese più vicino: se è più del minimo, c'è un tranello
export function ingordo(def) {
  const t = new Terra(def), p = new Partita(t), tutte = bersagli(def), buf = new Uint8Array(64); let passi = 0;
  for (let g = 0; g < 12; g++) { if (risolto(p, tutte)) return passi; const prese = tutte.filter((c) => p.padrone(c) === 1).length; let ora = [{ s: Uint8Array.from(p.s), d: 0 }], ok = null; const visti = new Set([chiave(p, tutte)]);
    while (ora.length && !ok && visti.size < 30000) { const poi = []; for (const x of ora) { p.carica(x.s); const n = p.legali(buf); for (const m of Uint8Array.from(buf.subarray(0, n))) { p.gioca(m); const k = chiave(p, tutte); if (!visti.has(k)) { visti.add(k); const e = { s: Uint8Array.from(p.s), d: x.d + 1 }; poi.push(e); if (tutte.filter((c) => p.padrone(c) === 1).length > prese) { ok = e; break; } } p.annulla(0); } if (ok) break; } ora = poi; }
    if (!ok) return Infinity; p.carica(ok.s); passi += ok.d; }
  return Infinity;
}
// inventa un rompicapo da un seme; ritorna null se non vale la pena
export function inventa(seme, { W = 5, H = 5, dadi = 1, paesi = 4, laghi = 3, guardie = 0, min = 4, max = 9 } = {}) {
  const r = caso(seme), N = W * H, posti = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [posti[i], posti[j]] = [posti[j], posti[i]]; }
  const acqua = posti.splice(0, laghi), g = posti.splice(0, guardie).map((c) => [c, (r() * 24) | 0]), miei = posti.splice(0, dadi).map((c) => [c, (r() * 24) | 0]), rivali = posti.splice(0, paesi).map((c) => c * 8 + 1 + ((r() * 6) | 0));
  const corto = [W, H, miei, g, acqua.sort((a, b) => a - b), rivali.sort((a, b) => a - b)], { def } = espandi([...corto, 0]), s = risolvi(def, { massimo: max }); if (!s || s.minimo < min) return null;
  const v = ingordo(def); return { corto: [...corto, s.minimo], minimo: s.minimo, soluzioni: s.soluzioni, tranello: v === Infinity ? 9 : v - s.minimo, stati: s.stati };
}
export { PASSA };
