// Ricontrolla tutti gli 800 giorni e i 150 rompicapo col risolutore. Uso: TH=4 node strumenti/controlla.js
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { espandi, risolvi } from '../src/rompicapo.js';
import LIBRI from '../src/dati/rompicapo.json' with { type: 'json' };
import GIORNI from '../src/dati/giorni.json' with { type: 'json' };
const TUTTI = [...GIORNI, ...Object.values(LIBRI).flat()];
if (!isMainThread) { const male = []; for (let i = workerData.i; i < TUTTI.length; i += workerData.n) { const { def, minimo } = espandi(TUTTI[i]), s = risolvi(def, { massimo: minimo, tetto: 4e6 }); if (s?.minimo !== minimo) male.push(i); } parentPort.postMessage(male); }
else { const n = Number(process.env.TH) || 4, t0 = Date.now(), R = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { i, n } }); w.on('message', ok); w.on('error', no); }))); const male = R.flat(); console.log(`${TUTTI.length} controllati in ${((Date.now() - t0) / 1000).toFixed(0)} s, sbagliati: ${male.length}`, male.join(' ')); process.exitCode = male.length ? 1 : 0; }
