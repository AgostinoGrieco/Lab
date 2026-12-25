// Tre domande che le tabelle grandi non mostrano. Uso:
//   node strumenti/scala.js accesi [partite]     quanto vince chi tocca solo i numeri accesi, terra per terra, nelle due regioni aperte a tutti
//   node strumenti/scala.js comincia [partite] [livelli]   chi comincia vince? fra due giocatori uguali, livello per livello, sulle 120 terre delle partite libere. Gli ultimi due livelli pensano a lungo: ore, non minuti
//   node strumenti/scala.js viaggio [partite] [livelli]   le 40 terre del Viaggio fra due giocatori uguali AL RIVALE CHE C'È DAVVERO in quella terra (chi le ha scelte usa sempre lo stesso arbitro, forte circa come il 6°). Comincia sempre chi gioca, come nel gioco
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Partita, Terra, caso } from '../src/regole.js';
import { Cervello, turnoComputer } from '../src/cervello.js';
import { REGIONI, TERRE, defViaggio, proposte } from '../src/viaggio.js';
import { TIPI, terraDaSeme } from '../src/terre.js';
import { partita, giocatore } from './gara.js';
import { TRUCCHI } from './trucchi.js';
import LIBERE from '../src/dati/libere.json' with { type: 'json' };
import SEMI from '../src/dati/terre.json' with { type: 'json' };

const fino = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
function accesi(r, i, n) { // chi tocca solo i numeri accesi, contro il rivale che c'è davvero in quella terra
  const facce = []; for (let k = 0; k < i; k++) facce.push(proposte(r, k + 1, facce)[0]); const liv = REGIONI[r].terre[i].liv, t = new Terra(defViaggio(r, i, facce).def), c = new Cervello(t); let v = 0;
  for (let k = 0; k < n; k++) { const p = new Partita(t), s = caso(9000 + k * 17); let prima = []; while (!p.finita) { const chi = p.turno, L = chi === 1 ? TRUCCHI['numeri accesi'](p, s, chi, prima) : fino(turnoComputer(c, p.s, liv, s)); for (const m of L) { p.gioca(m); p.n = 0; } prima = L; } if (p.vincitore() === 1) v++; } return v;
}
function comincia(liv, n) { // stesse condizioni del gioco: chi comincia vince anche a parità di paesi
  const g = giocatore('L' + liv); let v = 0, tot = 0; for (const [tipo, S] of Object.entries(LIBERE)) for (const s of S) { const chi = 1 + (s % 2), t = new Terra(terraDaSeme(s, { ...TIPI[tipo], comincia: chi, spareggio: chi })); for (let k = 0; k < n; k++) { tot++; if (partita(t, g, g, 55000003 + s * 104729 + k * 13).v === chi) v++; } } return [v, tot];
}
function viaggio([liv, r, i, n, da]) { // le facce di chi gioca sono prese a caso fra le proposte vere: una partita su due al primo viaggio, l'altra ricominciando la regione
  const g = giocatore('L' + liv), seme = SEMI[r][i]; let v = 0; for (let k = da; k < da + n; k++) { const c = caso(seme * 977 + 400000 + k), mie = []; for (let j = 0; j < i; j++) { const P = proposte(r, j + 1, mie, k % 2 ? 1 + (k % 40) : 0); mie.push(P[(c() * P.length) | 0]); } v += partita(new Terra(defViaggio(r, i, mie, seme).def), g, g, 66000007 + seme * 31 + k * 13).v === 1; } return v;
}
if (!isMainThread) { parentPort.on('message', (j) => parentPort.postMessage({ j, r: workerData === 'accesi' ? accesi(j[0], j[1], j[2]) : workerData === 'viaggio' ? viaggio(j) : comincia(j[0], j[1]) })); } else {
  const [che = 'accesi', quante, livelli = '1,2,3,4,5,6'] = process.argv.slice(2), n = Number(quante) || { accesi: 200, viaggio: 100 }[che] || 10, scelti = livelli.split(',').map(Number), PEZZO = 10, R = [];
  const coda = che === 'accesi' ? [0, 1].flatMap((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [r, i, n])) : che === 'viaggio' ? Array.from({ length: Math.ceil(n / PEZZO) }, (_, b) => REGIONI.flatMap((G, r) => G.terre.flatMap((T, i) => (scelti.includes(T.liv) ? [[T.liv, r, i, Math.min(PEZZO, n - b * PEZZO), b * PEZZO]] : [])))).flat() : scelti.map((l) => [l, n]);
  const margine = (p, n) => (196 * Math.sqrt((p * (1 - p)) / n)).toFixed(0), quota = (v, tot) => `${((100 * v) / tot).toFixed(1)}% ±${(196 * Math.sqrt(((v / tot) * (1 - v / tot)) / tot)).toFixed(1)}`;
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: che }), via = () => (coda.length ? w.postMessage(coda.shift()) : (w.terminate(), ok())); w.on('message', (m) => { R.push(m); if (che === 'comincia') console.log(`| ${m.j[0]}° | ${quota(...m.r)} | ${m.r[1]} |`); via(); }); w.on('error', no); via(); })));
  R.sort((a, b) => a.j[0] - b.j[0] || a.j[1] - b.j[1]);
  if (che === 'viaggio') { const L = {}, Q = {}; for (const { j: [l, r, i, m], r: v } of R) for (const [D, k] of [[L, l], [Q, `${REGIONI[r].id} ${i + 1}`]]) { const z = (D[k] ||= { v: 0, n: 0, l, dove: new Set() }); z.v += v; z.n += m; z.dove.add(r * TERRE + i); }
    for (const [l, z] of Object.entries(L)) console.log(`| ${l}° | ${z.dove.size} | ${quota(z.v, z.n)} | ${z.n} |`);
    for (const [k, z] of Object.entries(Q)) { const p = z.v / z.n, m = 1.96 * Math.sqrt((p * (1 - p)) / z.n), fuori = p + m < 0.4 || p - m > 0.6; if (fuori || process.argv.includes('--tutte')) console.log(`${fuori ? 'di sicuro fuori dal 40-60%: ' : ''}${k} (${z.l}°): ${quota(z.v, z.n)} su ${z.n}`); } }
  if (che === 'accesi') for (const { j: [r, i], r: v } of R) console.log(`| ${REGIONI[r].id} ${i + 1} | ${REGIONI[r].terre[i].liv}° | ${Math.round((100 * v) / n)}% ±${margine(v / n, n)} |`);
}
