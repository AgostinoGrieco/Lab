// Un gioco di strategia non deve cadere davanti a un trucco solo. Qui i trucchi semplici giocano contro gli avversari veri.
// Uso: node strumenti/trucchi.js <partite> <livello> [livello…]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { Partita, PASSA, SOPRA, GIRA, caso } from '../src/regole.js';
import { Cervello, turnoComputer } from '../src/cervello.js';
import { nuovaTerra } from '../src/terre.js';
import { anteprima, arrivi, pericoli } from '../src/aiuti.js';

const fino = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
const arrivo = (p, m) => { const k = m >> 2, d = m & 3, c = p.t.vicini[p.casella(k) * 4 + d]; return { k, d, c, su: SOPRA[GIRA[p.verso(k) * 4 + d]], di: p.padrone(c), occupata: p.occ[c], presa: !!anteprima(p, k, d)?.presa }; };
const passo = (voto) => (p, r, chi) => { // sceglie un rotolamento alla volta, il migliore secondo una regola sola
  const b = new Uint8Array(64), fatte = [], n0 = p.n; while (!p.finita && p.turno === chi) { const n = p.legali(b); let best = PASSA, v = -1e9; for (let i = 0; i < n; i++) { const x = voto(p, arrivo(p, b[i]), chi, r) + r() * 0.01; if (x > v) { v = x; best = b[i]; } } if (v <= -1e8) best = PASSA; fatte.push(best); p.gioca(best); } p.annulla(n0); return fatte;
};
const altro = (chi) => 3 - chi;
export const TRUCCHI = {
  caso: passo(() => 0),
  principiante: passo((p, a) => (a.presa ? 2 : a.di === 0 ? 1 : 0) + (a.occupata >= 0 ? 1 : 0)), // prende quello che vede subito, un rotolamento alla volta, senza pensare al dopo
  'numeri alti': passo((p, a) => a.su),
  'mai attaccare': passo((p, a, chi) => (a.di === altro(chi) || a.occupata >= 0 ? -1e9 : (a.di === 0 ? 10 : 0) + a.su * 0.1)),
  'sempre attaccare': passo((p, a, chi) => (a.occupata >= 0 ? 60 : 0) + (a.di === altro(chi) ? 50 : 0) + (chi === 1 ? -1 : 1) * ((a.c / p.t.W) | 0) + (a.di === 0 ? 0.5 : 0)),
  'un dado solo': passo((p, a, chi) => ((a.k < p.t.dA ? a.k : a.k - p.t.dA) === 1 ? 0 : -1e9) + (a.di === altro(chi) ? 20 : a.di === 0 ? 10 : 0) + a.su * 0.1),
};
function copia() { return (p, r, chi, ultime) => { // rifà allo specchio le mosse del rivale
  const fatte = [], n0 = p.n, b = new Uint8Array(64); for (const m of ultime) { if (p.finita || p.turno !== chi) break; const n = p.legali(b), k = m >> 2, w = m === PASSA ? PASSA : ((chi === 1 ? k - p.t.dA : k + p.t.dA) << 2) | ((m + 2) & 3), L = b.subarray(0, n), x = L.includes(w) ? w : n ? L[(r() * n) | 0] : PASSA; fatte.push(x); p.gioca(x); }
  while (!p.finita && p.turno === chi) { const n = p.legali(b), x = n ? b[(r() * n) | 0] : PASSA; fatte.push(x); p.gioca(x); } p.annulla(n0); return fatte; }; }
TRUCCHI['copiare il rivale'] = copia();
// tocca solo i numeri che il gioco accende, senza chiedersi quale convenga: è ciò che fa chi si fida degli aiuti e non pensa
TRUCCHI['numeri accesi'] = (p, r, io) => {
  const via = [], n0 = p.n; while (p.turno === io && !p.finita && via.length < 6) {
    const dadi = []; for (let k = 0; k < p.t.D; k++) if (p.di(k) === io) dadi.push(k); dadi.sort(() => r() - 0.5); let sc = null, ris = null;
    for (const k of dadi) {
      const vic = [0, 1, 2, 3].map((d) => anteprima(p, k, d)).filter((a) => a && a.tipo !== 'mio' && a.tipo !== 'chiuso'), buoni = vic.filter((a) => a.tipo === 'conquista' || a.tipo === 'batte'), qui = p.casella(k), vicine = [0, 1, 2, 3].map((d) => p.t.vicini[qui * 4 + d]);
      if (buoni.length) { sc = [k, [buoni[(r() * buoni.length) | 0].d]]; break; } const mete = [...arrivi(p, k)].filter(([c, m]) => m.presa && c !== qui && !vicine.includes(c)); if (mete.length) { sc = [k, mete[(r() * mete.length) | 0][1].via]; break; }
      const vuote = vic.filter((a) => a.tipo === 'fonda').sort((a, b) => b.n - a.n); if (vuote.length && (!ris || vuote[0].n > ris[2])) ris = [k, [vuote[0].d], vuote[0].n]; else if (!ris && vic.length) ris = [k, [vic[(r() * vic.length) | 0].d], 0];
    }
    const L = sc || ris; if (!L) { via.push(PASSA); break; } for (const d of L[1]) { if (p.turno !== io || p.finita) break; p.gioca(L[0] * 4 + d); via.push(L[0] * 4 + d); }
  } p.annulla(n0); return via;
};
// Chi guarda un turno intero e poi sceglie con una regola sola. Non sono trucchi da persona: i turni possibili sono circa 200, e solo un computer li vede tutti.
// Servono a dire quanto rende «pensare un turno» contro chi pensa anche alla risposta.
const conto = (p, io) => { const [a, b] = p.punti(); return io === 1 ? a - b : b - a; };
const esposti = (p, io) => { let v = 0; for (const c of pericoli(p, io)) v += p.t.valore[c]; return v; };
const turnoIntero = (voto, quanti = Infinity) => (p, r, io) => {
  const n0 = p.n, via = [], piani = [], visti = new Set(), buf = new Uint8Array(64);
  (function avanti() {
    if (p.turno !== io || p.finita) { piani.push([...via]); return; } piani.push([...via, PASSA]);
    for (const m of buf.slice(0, p.legali(buf))) { const q = p.n; p.gioca(m); via.push(m); if (!visti.has(p.impronta)) { visti.add(p.impronta); avanti(); } via.pop(); p.annulla(q); }
  })();
  for (let i = 0; i < Math.min(quanti, piani.length); i++) { const j = i + ((r() * (piani.length - i)) | 0); [piani[i], piani[j]] = [piani[j], piani[i]]; } if (piani.length > quanti) piani.length = quanti;
  let best = piani[0], v = -Infinity; for (const L of piani) { for (const m of L) p.gioca(m); const x = p.finita ? (p.vincitore() === io ? 1e6 : -1e6) : voto(p, io); p.annulla(n0); if (x > v) { v = x; best = L; } } return best;
};
export const UN_TURNO = {
  'il massimo adesso, guardando 20 turni': turnoIntero(conto, 20),
  'il massimo adesso, guardandoli tutti': turnoIntero(conto),
  'il massimo adesso, con a metà i paesi in pericolo': turnoIntero((p, io) => conto(p, io) - esposti(p, io) / 2),
};
export function prova(nome, livello, n, seme) {
  let v = 0; for (let i = 0; i < n; i++) { const t = nuovaTerra(seme + (i >> 1), { laghi: 2 }), c = new Cervello(t), p = new Partita(t), r = caso(seme * 7 + i), io = 1 + (i & 1); let ultime = [];
    while (!p.finita) { const chi = p.turno, L = chi === io ? (TRUCCHI[nome] || UN_TURNO[nome])(p, r, chi, ultime) : fino(turnoComputer(c, p.s, livello, r)); for (const m of L) { p.gioca(m); p.n = 0; } ultime = L; } v += p.vincitore() === io ? 1 : 0; } return v;
}
if (!isMainThread && workerData?.trucchi) parentPort.on('message', (m) => parentPort.postMessage(prova(m.nome, m.livello, m.n, m.seme)));
else if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = Number(process.argv[2]) || 400, liv = process.argv.slice(3).map(Number), solo = process.env.SOLO, TH = Number(process.env.TH) || 2, W = Array.from({ length: TH }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { trucchi: 1 } }));
  for (const nome of [...Object.keys(TRUCCHI), ...Object.keys(UN_TURNO)]) { if (solo && !nome.includes(solo)) continue; const riga = []; for (const livello of liv) { const k = Math.ceil(n / TH / 2) * 2, R = await Promise.all(W.map((w, i) => new Promise((ok) => { w.once('message', ok); w.postMessage({ nome, livello, n: k, seme: 9000 + i * 100000 }); }))), p = R.reduce((a, b) => a + b, 0) / (k * TH), e = 196 * Math.sqrt(Math.max(p * (1 - p), 1 / (k * TH)) / (k * TH)); riga.push(`contro L${livello} ${(100 * p).toFixed(0)}%±${e.toFixed(0)}`); } console.log(nome.padEnd(50), riga.join('  ')); }
  W.forEach((w) => w.terminate());
}
