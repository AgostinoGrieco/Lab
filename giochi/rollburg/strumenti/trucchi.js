// Un gioco di strategia non deve cadere davanti a un trucco solo. Qui i trucchi semplici giocano contro gli avversari veri.
// Uso: node strumenti/trucchi.js <partite> <livello> [livello…]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { Partita, PASSA, SOPRA, GIRA, caso } from '../src/regole.js';
import { Cervello, turnoComputer } from '../src/cervello.js';
import { nuovaTerra } from '../src/terre.js';

const fino = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
const arrivo = (p, m) => { const k = m >> 2, d = m & 3, c = p.t.vicini[p.casella(k) * 4 + d]; return { k, d, c, su: SOPRA[GIRA[p.verso(k) * 4 + d]], di: p.padrone(c), occupata: p.occ[c] }; };
const passo = (voto) => (p, r, chi) => { // sceglie un rotolamento alla volta, il migliore secondo una regola sola
  const b = new Uint8Array(64), fatte = [], n0 = p.n; while (!p.finita && p.turno === chi) { const n = p.legali(b); let best = PASSA, v = -1e9; for (let i = 0; i < n; i++) { const x = voto(p, arrivo(p, b[i]), chi, r) + r() * 0.01; if (x > v) { v = x; best = b[i]; } } if (v <= -1e8) best = PASSA; fatte.push(best); p.gioca(best); } p.annulla(n0); return fatte;
};
const altro = (chi) => 3 - chi;
export const TRUCCHI = {
  caso: passo(() => 0),
  principiante: passo((p, a, chi) => (a.di === altro(chi) ? 2 : a.di === 0 ? 1 : 0) + (a.occupata >= 0 ? 1 : 0)), // prende quello che vede subito, senza pensare al dopo
  'numeri alti': passo((p, a) => a.su),
  'mai attaccare': passo((p, a, chi) => (a.di === altro(chi) || a.occupata >= 0 ? -1e9 : (a.di === 0 ? 10 : 0) + a.su * 0.1)),
  'sempre attaccare': passo((p, a, chi) => (a.occupata >= 0 ? 60 : 0) + (a.di === altro(chi) ? 50 : 0) + (chi === 1 ? -1 : 1) * ((a.c / p.t.W) | 0) + (a.di === 0 ? 0.5 : 0)),
  'un dado solo': passo((p, a, chi) => ((a.k < p.t.dA ? a.k : a.k - p.t.dA) === 1 ? 0 : -1e9) + (a.di === altro(chi) ? 20 : a.di === 0 ? 10 : 0) + a.su * 0.1),
};
function copia() { return (p, r, chi, ultime) => { // rifà allo specchio le mosse del rivale
  const fatte = [], n0 = p.n, b = new Uint8Array(64); for (const m of ultime) { if (p.finita || p.turno !== chi) break; const n = p.legali(b), k = m >> 2, w = m === PASSA ? PASSA : ((chi === 1 ? k - p.t.dA : k + p.t.dA) << 2) | ((m + 2) & 3), L = b.subarray(0, n), x = L.includes(w) ? w : n ? L[(r() * n) | 0] : PASSA; fatte.push(x); p.gioca(x); }
  while (!p.finita && p.turno === chi) { const n = p.legali(b), x = n ? b[(r() * n) | 0] : PASSA; fatte.push(x); p.gioca(x); } p.annulla(n0); return fatte; }; }
TRUCCHI['copiare il rivale'] = copia();
export function prova(nome, livello, n, seme) {
  let v = 0; for (let i = 0; i < n; i++) { const t = nuovaTerra(seme + (i >> 1), { laghi: 2 }), c = new Cervello(t), p = new Partita(t), r = caso(seme * 7 + i), io = 1 + (i & 1); let ultime = [];
    while (!p.finita) { const chi = p.turno, L = chi === io ? TRUCCHI[nome](p, r, chi, ultime) : fino(turnoComputer(c, p.s, livello, r)); for (const m of L) { p.gioca(m); p.n = 0; } ultime = L; } v += p.vincitore() === io ? 1 : 0; } return v;
}
if (!isMainThread && workerData?.trucchi) parentPort.on('message', (m) => parentPort.postMessage(prova(m.nome, m.livello, m.n, m.seme)));
else if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = Number(process.argv[2]) || 400, liv = process.argv.slice(3).map(Number), TH = Number(process.env.TH) || 2, W = Array.from({ length: TH }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { trucchi: 1 } }));
  for (const nome in TRUCCHI) { const riga = []; for (const livello of liv) { const k = Math.ceil(n / TH / 2) * 2, R = await Promise.all(W.map((w, i) => new Promise((ok) => { w.once('message', ok); w.postMessage({ nome, livello, n: k, seme: 9000 + i * 100000 }); }))), p = R.reduce((a, b) => a + b, 0) / (k * TH), e = 196 * Math.sqrt(Math.max(p * (1 - p), 1 / (k * TH)) / (k * TH)); riga.push(`contro L${livello} ${(100 * p).toFixed(0)}%±${e.toFixed(0)}`); } console.log(nome.padEnd(18), riga.join('  ')); }
  W.forEach((w) => w.terminate());
}
