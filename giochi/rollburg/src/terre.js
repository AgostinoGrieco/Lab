// Le terre: forme del campo, laghi, città che valgono di più. Tutte simmetriche: nessuno parte favorito.
import { Terra, SPECCHIO, caso } from './regole.js';

export const casePerLarghezza = (W, quanti) => (quanti === 1 ? [(W - 1) >> 1] : quanti === 2 ? [1, W - 2] : W % 2 ? [1, (W - 1) / 2, W - 2] : [0, 2, W - 2]);

// terra simmetrica (mezzo giro) preparata da un seme; ritorna la definizione, pronta per new Terra()
export function terraDaSeme(seme, o = {}) {
  const c = { W: 6, H: 7, dadi: 3, laghi: 0, citta: 0, valoreCitta: 3, liberi: 0, giri: 12, azioni: 3, primeAzioni: 4, ...o };
  const r = caso(Math.imul(seme, 2654435761) + 17), { W, H } = c, N = W * H, xs = casePerLarghezza(W, c.dadi);
  const mie = xs.map((x) => (H - 1) * W + x), sue = mie.map((i) => N - 1 - i), occupate = new Set([...mie, ...sue]);
  for (let prova = 0; prova < 400; prova++) {
    const acqua = new Set(), citta = new Map(), paesi = [], dentro = [];
    for (let i = 0; i < N; i++) { const y = (i / W) | 0; if (y > 0 && y < H - 1 && !occupate.has(i)) dentro.push(i); }
    const pesca = () => dentro[(r() * dentro.length) | 0];
    for (let g = 0, n = c.laghi; n > 0 && g < 200; g++) { const i = pesca(), j = N - 1 - i; if (acqua.has(i) || (i === j && n % 2 === 0)) continue; acqua.add(i); acqua.add(j); n -= i === j ? 1 : 2; }
    for (let g = 0, n = c.citta; n > 0 && g < 200; g++) { const i = pesca(), j = N - 1 - i; if (acqua.has(i) || citta.has(i) || (i === j && n % 2 === 0)) continue; citta.set(i, c.valoreCitta); citta.set(j, c.valoreCitta); n -= i === j ? 1 : 2; }
    for (let g = 0, n = c.liberi; n > 0 && g < 200; g++) { const i = pesca(), j = N - 1 - i; if (acqua.has(i) || paesi.some((x) => x[0] === i) || i === j) continue; const v = 2 + ((r() * 4) | 0); paesi.push([i, 3, v], [j, 3, v]); n -= 2; }
    if (!collegata(W, H, acqua)) continue;
    const dadi = []; const versi = mie.map(() => (r() * 24) | 0);
    mie.forEach((i, k) => dadi.push({ p: 1, c: i, o: versi[k], facce: c.facce1?.[k] }));
    sue.forEach((i, k) => dadi.push({ p: 2, c: i, o: SPECCHIO[versi[k]], facce: c.facce2?.[k] }));
    return { W, H, acqua: [...acqua].sort((a, b) => a - b), citta: [...citta].sort((a, b) => a[0] - b[0]), paesi, dadi, giri: c.giri, azioni: c.azioni, primeAzioni: c.primeAzioni, comincia: c.comincia, spareggio: c.spareggio, ultime: c.ultime };
  }
  throw new Error('terra impossibile');
}
export function collegata(W, H, acqua) {
  const N = W * H; let s = -1; for (let i = 0; i < N; i++) if (!acqua.has(i)) { s = i; break; }
  const v = new Set([s]), p = [s];
  while (p.length) { const i = p.pop(), x = i % W, y = (i / W) | 0; for (const [a, b] of [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]]) { if (a < 0 || b < 0 || a >= W || b >= H) continue; const j = b * W + a; if (!acqua.has(j) && !v.has(j)) { v.add(j); p.push(j); } } }
  return v.size === N - acqua.size;
}
export const nuovaTerra = (seme, o) => new Terra(terraDaSeme(seme, o));
// le tre terre delle partite libere
export const TIPI = { prato: {}, laguna: { laghi: 4 }, duna: { citta: 4 } };
