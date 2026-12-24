// Sceglie le 40 terre del Viaggio: prova alcuni semi, li fa giocare a due computer dello stesso livello
// (chi gioca sceglie le facce a caso fra le proposte vere) e tiene quello più vicino alla parità.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import { REGIONI, TERRE, defViaggio, proposte } from '../src/viaggio.js';
import { Terra, caso } from '../src/regole.js';
import { partita, giocatore } from './gara.js';

if (!isMainThread && workerData?.terre) {
  const { r, i, semi, n } = workerData, liv = 'L' + Math.min(5, REGIONI[r].terre[i].liv), g = giocatore(liv), L = [];
  for (const seme of semi) { let v = 0; for (let k = 0; k < n; k++) { const c = caso(seme * 977 + k), mie = []; for (let j = 0; j < i; j++) { const P = proposte(r, j + 1, mie, k); mie.push(P[(c() * P.length) | 0]); } v += partita(new Terra(defViaggio(r, i, mie, seme).def), g, g, seme * 31 + k).v === 1; } L.push([seme, v / n]); }
  parentPort.postMessage(L);
} else if (isMainThread) {
  const semi = Number(process.argv[2]) || 4, n = Number(process.argv[3]) || 60, TH = Number(process.env.TH) || 2, coda = [], fuori = REGIONI.map(() => []), righe = [];
  for (let r = 0; r < REGIONI.length; r++) for (let i = 0; i < TERRE; i++) coda.push([r, i]);
  const uno = () => { const x = coda.shift(); if (!x) return Promise.resolve(); const [r, i] = x, S = Array.from({ length: semi }, (_, k) => 1000 * (r + 1) + i * 50 + k);
    return new Promise((ok) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { terre: 1, r, i, semi: S, n } }); w.on('message', (L) => { L.sort((a, b) => Math.abs(a[1] - 0.5) - Math.abs(b[1] - 0.5)); fuori[r][i] = L[0][0]; righe.push(`${REGIONI[r].id} ${i + 1}: seme ${L[0][0]} ${(100 * L[0][1]).toFixed(0)}% (${L.map((y) => (100 * y[1]).toFixed(0)).join(' ')})`); w.terminate(); ok(); }); w.on('error', (e) => { console.error(e); ok(); }); }).then(uno); };
  await Promise.all(Array.from({ length: TH }, uno)); writeFileSync(new URL('../src/dati/terre.json', import.meta.url), JSON.stringify(fuori) + '\n'); console.log(righe.sort().join('\n'));
}
