// Sceglie le 40 terre del Viaggio. Due passate: molti semi giocati poco, poi i due migliori giocati molto.
// Giocano due computer uguali, un po' distratti (senza un po' di caso rifarebbero sempre la stessa partita);
// chi gioca forgia facce prese a caso fra le proposte vere. Il primo viaggio di tutti ha sempre le stesse proposte (giro 0), chi ricomincia
// ne trova altre: la terra deve essere vicina alla parità in tutti e due i casi, non in media. Contare solo la media aveva lasciato passare una terra al 40%.
// Uso: TH=4 node strumenti/genera-terre.js <semi> <partite prima passata> <partite seconda passata> [solo queste, es. duna8,neve1] [--prova]
//      TH=4 node strumenti/genera-terre.js --controlla <partite> [solo queste]: misura le terre di oggi senza cambiarle
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { REGIONI, TERRE, defViaggio, proposte } from '../src/viaggio.js';
import { Terra, caso } from '../src/regole.js';
import { partita, giocatore } from './gara.js';

const ARBITRO = { svista: 0.15, viste: 40, mosse: 8, risposte: 10 };
if (!isMainThread && workerData?.terre) {
  const g = giocatore(ARBITRO);
  parentPort.on('message', ({ r, i, seme, n, da, primo }) => { let v = 0; for (let k = da; k < da + n; k++) { const c = caso(seme * 977 + k), mie = []; for (let j = 0; j < i; j++) { const P = proposte(r, j + 1, mie, primo ? 0 : 1 + (k % 40)); mie.push(P[(c() * P.length) | 0]); } v += partita(new Terra(defViaggio(r, i, mie, seme).def), g, g, seme * 31 + k).v === 1; } parentPort.postMessage(v); });
} else if (isMainThread) {
  const controlla = process.argv[2] === '--controlla', semi = Number(process.argv[2]) || 6, n1 = Number(process.argv[3]) || 100, n2 = Number(controlla ? process.argv[3] : process.argv[4]) || 400, TH = Number(process.env.TH) || 4;
  const liberi = Array.from({ length: TH }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { terre: 1 } })), tutti = [...liberi], coda = [];
  const avvia = () => { while (liberi.length && coda.length) { const w = liberi.pop(), [m, ok] = coda.shift(); w.once('message', (v) => { liberi.push(w); ok(v); avvia(); }); w.postMessage(m); } }, chiedi = (m) => new Promise((ok) => { coda.push([m, ok]); avvia(); });
  const quota = async (m, n) => { const pezzo = 50, P = []; for (let da = 0; da < n; da += pezzo) P.push(chiedi({ ...m, da, n: Math.min(pezzo, n - da) })); return (await Promise.all(P)).reduce((a, b) => a + b, 0) / n; };
  const due = async (m, n) => { const [a, b] = await Promise.all([quota({ ...m, primo: true }, n / 2), quota({ ...m, primo: false }, n / 2)]); return { a, b, peggio: Math.max(Math.abs(a - 0.5), Math.abs(b - 0.5)) }; }, scelte = process.argv[controlla ? 4 : 5];
  const solo = scelte && !scelte.startsWith('--') ? scelte.split(',') : null, vecchie = JSON.parse(readFileSync(new URL('../src/dati/terre.json', import.meta.url), 'utf8')), fuori = REGIONI.map((_, r) => (solo ? [...vecchie[r]] : [])), righe = [];
  await Promise.all(REGIONI.flatMap((R, r) => R.terre.map(async (_, i) => {
    if (solo && !solo.includes(R.id + (i + 1))) return;
    const S = controlla ? [vecchie[r][i]] : Array.from({ length: semi }, (_, k) => 1000 * (r + 1) + i * 50 + k), L = controlla ? S.map((x) => [x]) : await Promise.all(S.map(async (seme) => [seme, await due({ r, i, seme }, n1)]));
    if (!controlla) L.sort((a, b) => a[1].peggio - b[1].peggio); const F = await Promise.all(L.slice(0, 3).map(async ([seme]) => [seme, await due({ r, i, seme }, n2)])); F.sort((a, b) => a[1].peggio - b[1].peggio);
    const [seme, q] = F[0], pc = (x) => `${(100 * x).toFixed(0)}%`; fuori[r][i] = seme; righe.push([r * 10 + i, `${R.id} ${i + 1}: seme ${seme}, chi gioca vince ${pc(q.a)} nel primo viaggio, ${pc(q.b)} ricominciando (±${(196 * Math.sqrt(0.5 / n2)).toFixed(0)})`, q.a, q.b]);
  })));
  tutti.forEach((w) => w.terminate()); if (!controlla && !process.argv.includes('--prova')) writeFileSync(new URL('../src/dati/terre.json', import.meta.url), JSON.stringify(fuori) + '\n');
  righe.sort((a, b) => a[0] - b[0]); console.log(righe.map((x) => x[1]).join('\n')); for (const [k, che] of [[2, 'primo viaggio'], [3, 'ricominciando']]) { const Q = righe.map((x) => x[k]); console.log(`${che}: da ${(100 * Math.min(...Q)).toFixed(0)}% a ${(100 * Math.max(...Q)).toFixed(0)}%, media ${(100 * Q.reduce((a, b) => a + b, 0) / Q.length).toFixed(1)}%`); }
}
