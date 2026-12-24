// Due domande che le tabelle grandi non mostrano. Uso:
//   node strumenti/scala.js accesi [partite]     quanto vince chi tocca solo i numeri accesi, terra per terra, nelle due regioni aperte a tutti
//   node strumenti/scala.js comincia [partite] [livelli]   chi comincia vince? fra due giocatori uguali, livello per livello, sulle 120 terre delle partite libere. Gli ultimi due livelli pensano a lungo: ore, non minuti
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Partita, Terra, caso } from '../src/regole.js';
import { Cervello, turnoComputer } from '../src/cervello.js';
import { REGIONI, defViaggio, proposte } from '../src/viaggio.js';
import { TIPI, terraDaSeme } from '../src/terre.js';
import { partita, giocatore } from './gara.js';
import { TRUCCHI } from './trucchi.js';
import LIBERE from '../src/dati/libere.json' with { type: 'json' };

const fino = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
function accesi(r, i, n) { // chi tocca solo i numeri accesi, contro il rivale che c'è davvero in quella terra
  const facce = []; for (let k = 0; k < i; k++) { const P = proposte(r, k, facce); if (P[0]) facce.push(P[0]); } const liv = REGIONI[r].terre[i].liv, t = new Terra(defViaggio(r, i, facce).def), c = new Cervello(t); let v = 0;
  for (let k = 0; k < n; k++) { const p = new Partita(t), s = caso(9000 + k * 17); let prima = []; while (!p.finita) { const chi = p.turno, L = chi === 1 ? TRUCCHI['numeri accesi'](p, s, chi, prima) : fino(turnoComputer(c, p.s, liv, s)); for (const m of L) { p.gioca(m); p.n = 0; } prima = L; } if (p.vincitore() === 1) v++; } return v;
}
function comincia(liv, n) { // stesse condizioni del gioco: chi comincia vince anche a parità di paesi
  const g = giocatore('L' + liv); let v = 0, tot = 0; for (const [tipo, S] of Object.entries(LIBERE)) for (const s of S) { const chi = 1 + (s % 2), t = new Terra(terraDaSeme(s, { ...TIPI[tipo], comincia: chi, spareggio: chi })); for (let k = 0; k < n; k++) { tot++; if (partita(t, g, g, 55000003 + s * 104729 + k * 13).v === chi) v++; } } return [v, tot];
}
if (!isMainThread) { parentPort.on('message', (j) => parentPort.postMessage({ j, r: workerData === 'accesi' ? accesi(j[0], j[1], j[2]) : comincia(j[0], j[1]) })); } else {
  const [che = 'accesi', quante, livelli = '1,2,3,4,5,6'] = process.argv.slice(2), n = Number(quante) || (che === 'accesi' ? 200 : 10), coda = che === 'accesi' ? [0, 1].flatMap((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [r, i, n])) : livelli.split(',').map((l) => [Number(l), n]), R = [];
  const margine = (p, n) => (196 * Math.sqrt((p * (1 - p)) / n)).toFixed(0), scrivi = ({ j: [l], r: [v, tot] }) => console.log(`| ${l}° | ${((100 * v) / tot).toFixed(1)}% ±${(196 * Math.sqrt(((v / tot) * (1 - v / tot)) / tot)).toFixed(1)} | ${tot} |`);
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: che }), via = () => (coda.length ? w.postMessage(coda.shift()) : (w.terminate(), ok())); w.on('message', (m) => { R.push(m); if (che !== 'accesi') scrivi(m); via(); }); w.on('error', no); via(); })));
  R.sort((a, b) => a.j[0] - b.j[0] || a.j[1] - b.j[1]);
  if (che === 'accesi') for (const { j: [r, i], r: v } of R) console.log(`| ${REGIONI[r].id} ${i + 1} | ${REGIONI[r].terre[i].liv}° | ${Math.round((100 * v) / n)}% ±${margine(v / n, n)} |`);
}
