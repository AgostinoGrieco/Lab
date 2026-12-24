// Partite fra computer, divise fra più processi leggeri. Uso: node strumenti/gara.js --help
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { Partita, PASSA, SOPRA, GIRA, caso } from '../src/regole.js';
import { Cervello, LIVELLI, turnoComputer } from '../src/cervello.js';
import { nuovaTerra } from '../src/terre.js';

const fino = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
// un avversario scritto in breve: L3 = livello 3 del gioco; O0.3x0 = a occhio, tre volte su dieci a caso; S0.2x30 = una volta su cinque vede solo 30 piani;
// 40-0-6-30-3-14 = mosse, risposte (0 tutte), seguito, seguitoLargo, ancora, ancoraLargo; S0.2x30+8-10 = le due cose insieme
export function leggi(nome) {
  if (nome[0] === 'L') return LIVELLI[Number(nome.slice(1)) - 1];
  const o = {}; for (const x of nome.split('+')) {
    if (x[0] === 'O') [o.caso, o.numero] = x.slice(1).split('x').map(Number); else if (x[0] === 'S') [o.svista, o.viste] = x.slice(1).split('x').map(Number);
    else { const [m, r, s, l, a, b] = x.split('-').map(Number); Object.assign(o, { mosse: m, risposte: r || 1e9, seguito: s || 0, seguitoLargo: l || 14, ancora: a || 0, ancoraLargo: b || 14 }); }
  } return o;
}
export function giocatore(nome) {
  if (nome === 'caso') return () => { const b = new Uint8Array(64); return (pos, r) => { const n = pos.legali(b); return [n ? b[(r() * n) | 0] : PASSA]; }; };
  const L = typeof nome === 'object' ? nome : leggi(nome); return (t) => { const c = new Cervello(t); return (pos, r) => fino(turnoComputer(c, pos.s, L, r)); };
}
export function partita(terra, a, b, seme) {
  const p = new Partita(terra), g = [a(terra), b(terra)], r = caso(seme), buf = new Uint8Array(64), st = { linea: [], scelte: 0, passi: 0, numeri: Array(7).fill(0) };
  while (!p.finita) {
    const chi = p.turno;
    for (const m of g[chi - 1](p, r)) {
      if (p.finita || p.turno !== chi) break;
      const n = p.legali(buf); if (m !== PASSA && !buf.subarray(0, n).includes(m)) throw new Error('mossa illegale');
      if (m !== PASSA) st.numeri[SOPRA[GIRA[p.verso(m >> 2) * 4 + (m & 3)]]]++;
      st.scelte += n; st.passi++; p.gioca(m); p.n = 0;
    }
    if (p.turno === terra.comincia) st.linea.push(p.punti());
  }
  return { v: p.vincitore(), punti: p.punti(), battuti: p.battuti, presi: p.presi, ...st };
}
export const vuoto = () => ({ n: 0, vinte: 0, pari: 0, primo: 0, battuti: 0, presi: 0, scelte: 0, passi: 0, distacco: 0, sorpassi: 0, rimonte: 0, rimonteSu: 0, pariPunti: 0, u1: 0, u2: 0, u3: 0, u4: 0, u5: 0, u6: 0 });
export function segnaPartita(q, r, scambio) { // aggiunge una partita ai conti; scambio = chi si misura ha giocato per secondo
  q.n++; if (r.v === 0) q.pari++; else { if (r.v === 1) q.primo++; if ((r.v === 1) !== !!scambio) q.vinte++; }
  if (r.punti[0] === r.punti[1]) q.pariPunti++;
  for (const k of ['battuti', 'presi', 'scelte', 'passi']) q[k] += r[k];
  for (let f = 1; f < 7; f++) q['u' + f] += r.numeri[f];
  q.distacco += Math.abs(r.punti[0] - r.punti[1]);
  let ld = 0; for (const [x, y] of r.linea) { const k = Math.sign(x - y); if (k && ld && k !== ld) q.sorpassi++; if (k) ld = k; }
  const h = r.linea[Math.floor(r.linea.length * 2 / 3) - 1]; if (h && r.v) { const k = Math.sign(h[0] - h[1]); if (k) { q.rimonteSu++; if (k !== (r.v === 1 ? 1 : -1)) q.rimonte++; } }
  return q;
}
export function blocco({ n, seme, terra, a, b }) {
  const A = giocatore(a), C = giocatore(b), q = vuoto();
  for (let i = 0; i < n; i++) { const s = seme + (i >> 1), scambio = i & 1, t = nuovaTerra(s, terra); segnaPartita(q, scambio ? partita(t, C, A, s * 7919 + i) : partita(t, A, C, s * 7919 + i), scambio); }
  return q;
}
if (!isMainThread && workerData?.gara) parentPort.on('message', (j) => parentPort.postMessage({ id: j.id, q: blocco(j) }));
let squadra = null, nid = 0; const attesa = new Map();
function manda(j) {
  if (!squadra) squadra = Array.from({ length: Number(process.env.TH) || 4 }, () => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { gara: 1 } }); w.carico = 0; w.on('message', (m) => { w.carico--; attesa.get(m.id)(m.q); attesa.delete(m.id); }); return w; });
  const w = squadra.reduce((x, y) => (y.carico < x.carico ? y : x)); w.carico++;
  return new Promise((ok) => { const id = ++nid; attesa.set(id, ok); w.postMessage({ id, ...j }); });
}
export async function gara(n, terra, a, b, seme = 1) {
  const pezzo = Math.max(2, Math.ceil(n / 24 / 2) * 2), P = []; for (let i = 0; i < n; i += pezzo) P.push(manda({ n: Math.min(pezzo, n - i), seme: seme + i / 2, terra, a, b }));
  const q = {}; for (const x of await Promise.all(P)) for (const k in x) q[k] = (q[k] || 0) + x[k];
  const err = (p, m) => 1.96 * Math.sqrt(p * (1 - p) / m), v = (q.vinte + q.pari / 2) / q.n, pr = q.primo / (q.n - q.pari || 1);
  return { n: q.n, vince: v, errore: err(v, q.n), primo: pr, errorePrimo: err(0.5, q.n - q.pari || 1), pari: q.pari / q.n, pariPunti: q.pariPunti / q.n, battuti: q.battuti / q.n, presi: q.presi / q.n, scelte: q.scelte / q.passi, distacco: q.distacco / q.n, sorpassi: q.sorpassi / q.n, rimonte: q.rimonte / (q.rimonteSu || 1) };
}
export const pc = (x) => (100 * x).toFixed(0) + '%';
export const chiudi = () => { for (const w of squadra || []) w.terminate(); squadra = null; };
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , n = '200', a = 'L4', b = 'L4', terra = '{}'] = process.argv;
  if (n === '--help') { console.log('node strumenti/gara.js <partite> <A> <B> \'{"laghi":4}\'   A e B: caso, L1..L8, oppure una sigla (vedi leggi)'); process.exit(0); }
  const r = await gara(Number(n), JSON.parse(terra), a, b);
  console.log(a, 'contro', b, `vince ${pc(r.vince)}±${(100 * r.errore).toFixed(0)} | chi comincia ${pc(r.primo)}±${(100 * r.errorePrimo).toFixed(0)} | presi ${r.presi.toFixed(1)} battuti ${r.battuti.toFixed(1)} sorpassi ${r.sorpassi.toFixed(2)} rimonte ${pc(r.rimonte)} distacco ${r.distacco.toFixed(1)} pari punti ${pc(r.pariPunti)} scelte ${r.scelte.toFixed(1)} | n ${r.n}`);
  chiudi();
}
