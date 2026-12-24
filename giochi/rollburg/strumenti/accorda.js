// Accorda i pesi del computer facendolo giocare contro se stesso (metodo SPSA): a ogni giro due versioni un po' diverse si sfidano.
// Uso: TH=2 node strumenti/accorda.js <giri> <partite per giro>
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { PESI, Cervello } from '../src/cervello.js';
import { Partita, caso } from '../src/regole.js';
import { nuovaTerra } from '../src/terre.js';

const O = { mosse: 8, risposte: 10 };
// ogni voce: nome, valore di partenza, ampiezza della prova
const V = [['s1', PESI.solido[1], 0.5], ['s2', PESI.solido[2], 0.5], ['s3', PESI.solido[3], 0.6], ['s4', PESI.solido[4], 0.7], ['s5', PESI.solido[5], 0.9], ['s6', PESI.solido[6], 1], ['vicino', PESI.vicino, 0.5], ['vicino2', PESI.vicino2, 0.25], ['vuota', PESI.vuota, 0.25], ['presa', PESI.presa, 0.35], ['calo', PESI.calo, 0.12], ['resta', PESI.resta, 0.12]];
export const daVettore = (x) => ({ ...PESI, solido: [0, ...x.slice(0, 6)], vicino: x[6], vicino2: x[7], vuota: x[8], presa: x[9], calo: Math.min(1, x[10]), resta: Math.max(0, Math.min(1, x[11])) });
function sfida(A, B, n, seme) {
  let v = 0; for (let i = 0; i < n; i++) { const t = nuovaTerra(seme + (i >> 1), { laghi: (i >> 1) % 3 * 2, citta: (i >> 1) % 4 === 3 ? 4 : 0, comincia: 1 + ((i >> 2) & 1), spareggio: 1 + ((i >> 2) & 1) }), a = new Cervello(t, A), b = new Cervello(t, B), g = i & 1 ? [b, a] : [a, b], p = new Partita(t);
    while (!p.finita) { const chi = p.turno; for (const m of g[chi - 1].subito(p.s, O).a) { p.gioca(m); p.n = 0; } } v += (p.vincitore() === 1) === !(i & 1) ? 1 : 0; } return v;
}
if (!isMainThread) parentPort.on('message', (m) => parentPort.postMessage(sfida(daVettore(m.a), daVettore(m.b), m.n, m.seme)));
else {
  const giri = Number(process.argv[2]) || 60, n = Number(process.argv[3]) || 80, TH = Number(process.env.TH) || 2, W = Array.from({ length: TH }, () => new Worker(fileURLToPath(import.meta.url), { workerData })), r = caso(99);
  const gioca = async (a, b, tot, seme) => { const k = Math.ceil(tot / TH / 2) * 2, R = await Promise.all(W.map((w, i) => new Promise((ok) => { w.once('message', ok); w.postMessage({ a, b, n: k, seme: seme + i * 100000 }); }))); return R.reduce((x, y) => x + y, 0) / (k * TH); };
  let x = V.map((v) => v[1]); const base = [...x], media = x.map(() => 0); let quanti = 0;
  for (let g = 0; g < giri; g++) { const c = 1 / (g + 1) ** 0.101, passo = 0.9 / (g + 1 + giri * 0.1) ** 0.602 * (giri * 0.1 + 1) ** 0.602, d = x.map(() => (r() < 0.5 ? -1 : 1)), a = x.map((v, i) => Math.max(0, v + c * V[i][2] * d[i])), b = x.map((v, i) => Math.max(0, v - c * V[i][2] * d[i])), s = 2 * (await gioca(a, b, n, 1 + g * 500)) - 1;
    x = x.map((v, i) => Math.max(0, v + passo * s / c * V[i][2] * d[i])); if (g >= giri / 2) { quanti++; x.forEach((v, i) => { media[i] += v; }); } if (g % 10 === 9) console.log(g + 1, x.map((v) => v.toFixed(2)).join(' ')); }
  const fine = media.map((v) => v / quanti); console.log('MEDIA', V.map((v, i) => v[0] + ':' + fine[i].toFixed(2)).join(' ')); const w = await gioca(fine, base, 600, 5e6); console.log('contro i pesi di partenza:', (100 * w).toFixed(1) + '% ±4 su 600'); W.forEach((w2) => w2.terminate());
}
