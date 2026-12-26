// Il tavolo 3D si vede davvero? Si guardano nella foto dello schermo i colori dei dadi, dove il gioco dice che stanno.
// Nasce da un difetto vero: su un telefono simulato la tela 3D restava invisibile, la pagina intorno era a posto e tutte le prove dicevano «bene».
import { inflateSync } from 'node:zlib';

// gira dentro la pagina. Per ogni dado: di chi è (b blu, a arancio) e quattro punti della faccia in alto dove non c'è mai un pallino, contati in punti dello schermo
export const DADI = `(() => { const S = __gioco.scena, d = devicePixelRatio; return S.pose.map((p, k) => [k < S.t.dA ? 'b' : 'a', ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => { const q = S.punto(p.x + a * 0.11, 2 * p.y - S.altezza(p.c), p.z + b * 0.11); return [Math.round(q.x * d), Math.round(q.y * d)]; })]); })()`;

// un PNG come lo scrivono Android e il simulatore: colori pieni a 8 o 16 bit, non intrecciato
export function leggiPng(b) {
  let o = 8, W = 0, H = 0, bit = 8, tipo = 6; const pezzi = [];
  while (o < b.length) { const n = b.readUInt32BE(o), t = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n); if (t === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); bit = d[8]; tipo = d[9]; } else if (t === 'IDAT') pezzi.push(d); o += 12 + n; }
  const canali = { 2: 3, 6: 4 }[tipo]; if (!canali) throw new Error('PNG di un tipo che non so leggere: ' + tipo);
  const B = canali * bit / 8, R = W * B, g = inflateSync(Buffer.concat(pezzi)), v = Buffer.alloc(R * H);
  for (let y = 0; y < H; y++) {
    const f = g[y * (R + 1)], q = y * (R + 1) + 1, r = y * R, su = r - R;
    for (let i = 0; i < R; i++) {
      const s = i >= B ? v[r + i - B] : 0, u = y ? v[su + i] : 0; let k = 0;
      if (f === 1) k = s; else if (f === 2) k = u; else if (f === 3) k = (s + u) >> 1; else if (f === 4) { const c = i >= B && y ? v[su + i - B] : 0, p = s + u - c, a = Math.abs(p - s), e = Math.abs(p - u), z = Math.abs(p - c); k = a <= e && a <= z ? s : e <= z ? u : c; }
      v[r + i] = g[q + i] + k;
    }
  }
  return colori(v, W, H, B, bit / 8);
}
// la foto grezza di Android: misure, poi quattro byte per punto
export function leggiGrezzo(g) { let o = 0; while (o < 4000 && g.readUInt32LE(o) * g.readUInt32LE(o + 4) * 4 + 16 !== g.length - o) o++; return colori(g.subarray(o + 16), g.readUInt32LE(o), g.readUInt32LE(o + 4), 4, 1); }
const colori = (v, W, H, B, passo) => Object.assign((x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * B; return [v[i], v[i + passo], v[i + 2 * passo]]; }, { W, H });

// il timbro: un quadratino fucsia, colore che il gioco non usa, che la prova accende e spegne sul bordo destro della pagina per sapere se lo schermo è aggiornato. La pagina può non arrivare al bordo dello schermo: si cerca in tutta la metà destra.
// Rende la riga dello schermo dove comincia, oppure -1: sapendo dov'è nella pagina, dice anche quanto sta più in basso la pagina rispetto allo schermo
export function rigaDelTimbro(colore) { const fucsia = (x, y) => { const c = colore(x, y); return !!c && c[0] > 200 && c[1] < 60 && c[2] > 200; }; for (let y = Math.round(colore.H * 0.3); y < colore.H * 0.8; y += 4) for (let x = colore.W >> 1; x < colore.W; x += 4) if (fucsia(x, y)) { while (fucsia(x, y - 1)) y--; return y; } return -1; }

// quanti dadi si vedono. La pagina può cominciare più in basso o più a destra dello schermo (l'ora, la fotocamera), e di quanto non si sa: si cerca lo spostamento, uno solo per tutti i dadi, che ne trova di più
export function dadiInVista(colore, dadi, giuMax = 0, latoMax = 0) {
  let visti = 0, giu = 0, lato = 0; for (let x = 0; x <= latoMax && visti < dadi.length; x++) for (let y = 0; y <= giuMax && visti < dadi.length; y++) { const n = dadi.filter(([chi, ...P]) => [0, 2, 4, 6].filter((i) => { const c = colore(P[i] + x, P[i + 1] + y); return c && (chi === 'b' ? c[2] - c[0] > 40 : c[0] - c[2] > 80); }).length > 2).length; if (n > visti) { visti = n; giu = y; lato = x; } }
  return { visti, tutti: dadi.length, giu, lato };
}
