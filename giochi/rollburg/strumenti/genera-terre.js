// Sceglie le 40 terre del Viaggio. Due passate: molti semi giocati poco, poi i due migliori giocati molto.
// Giocano due computer uguali, un po' distratti (senza un po' di caso rifarebbero sempre la stessa partita);
// chi gioca forgia facce prese a caso fra le proposte vere. Resta la terra più vicina alla parità.
// Uso: TH=4 node strumenti/genera-terre.js <semi> <partite prima passata> <partite seconda passata> [solo queste, es. duna8,neve1] [--prova]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { REGIONI, TERRE, defViaggio, proposte } from '../src/viaggio.js';
import { Terra, caso } from '../src/regole.js';
import { partita, giocatore } from './gara.js';

const ARBITRO = { svista: 0.15, viste: 40, mosse: 8, risposte: 10 };
if (!isMainThread && workerData?.terre) {
  const g = giocatore(ARBITRO);
  parentPort.on('message', ({ r, i, seme, n, da }) => { let v = 0; for (let k = da; k < da + n; k++) { const c = caso(seme * 977 + k), mie = []; for (let j = 0; j < i; j++) { const P = proposte(r, j + 1, mie, k); mie.push(P[(c() * P.length) | 0]); } v += partita(new Terra(defViaggio(r, i, mie, seme).def), g, g, seme * 31 + k).v === 1; } parentPort.postMessage(v); });
} else if (isMainThread) {
  const semi = Number(process.argv[2]) || 6, n1 = Number(process.argv[3]) || 100, n2 = Number(process.argv[4]) || 400, TH = Number(process.env.TH) || 4;
  const liberi = Array.from({ length: TH }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { terre: 1 } })), tutti = [...liberi], coda = [];
  const avvia = () => { while (liberi.length && coda.length) { const w = liberi.pop(), [m, ok] = coda.shift(); w.once('message', (v) => { liberi.push(w); ok(v); avvia(); }); w.postMessage(m); } }, chiedi = (m) => new Promise((ok) => { coda.push([m, ok]); avvia(); });
  const quota = async (m, n) => { const pezzo = 50, P = []; for (let da = 0; da < n; da += pezzo) P.push(chiedi({ ...m, da, n: Math.min(pezzo, n - da) })); return (await Promise.all(P)).reduce((a, b) => a + b, 0) / n; };
  const solo = process.argv[5] && !process.argv[5].startsWith('--') ? process.argv[5].split(',') : null, vecchie = JSON.parse(readFileSync(new URL('../src/dati/terre.json', import.meta.url), 'utf8')), fuori = REGIONI.map((_, r) => (solo ? [...vecchie[r]] : [])), righe = [];
  await Promise.all(REGIONI.flatMap((R, r) => R.terre.map(async (_, i) => {
    if (solo && !solo.includes(R.id + (i + 1))) return;
    const S = Array.from({ length: semi }, (_, k) => 1000 * (r + 1) + i * 50 + k), L = await Promise.all(S.map(async (seme) => [seme, await quota({ r, i, seme }, n1)]));
    L.sort((a, b) => Math.abs(a[1] - 0.5) - Math.abs(b[1] - 0.5)); const F = await Promise.all(L.slice(0, 2).map(async ([seme]) => [seme, await quota({ r, i, seme }, n2)])); F.sort((a, b) => Math.abs(a[1] - 0.5) - Math.abs(b[1] - 0.5));
    fuori[r][i] = F[0][0]; righe.push([r * 10 + i, `${R.id} ${i + 1}: seme ${F[0][0]}, chi gioca vince ${(100 * F[0][1]).toFixed(0)}% ±${(196 * Math.sqrt(0.25 / n2)).toFixed(0)}`, F[0][1]]);
  })));
  tutti.forEach((w) => w.terminate()); if (!process.argv.includes('--prova')) writeFileSync(new URL('../src/dati/terre.json', import.meta.url), JSON.stringify(fuori) + '\n');
  righe.sort((a, b) => a[0] - b[0]); console.log(righe.map((x) => x[1]).join('\n')); const Q = righe.map((x) => x[2]); console.log(`da ${(100 * Math.min(...Q)).toFixed(0)}% a ${(100 * Math.max(...Q)).toFixed(0)}%, media ${(100 * Q.reduce((a, b) => a + b, 0) / Q.length).toFixed(1)}%`);
}
