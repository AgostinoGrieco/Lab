// Le terre delle partite libere: solo quelle in parità, sia fra giocatori medi (forti come il livello 5, senza un modo di giocare proprio) sia fra giocatori forti (livello 7, con una distrazione ogni tanto: senza niente di casuale rifarebbe sempre la stessa partita).
// Ogni terra a sorte viene giocata da due computer uguali; resta in elenco se chi comincia vince fra il 45% e il 55% fra medi (400 partite) e fra il 41% e il 59% fra forti (120 partite, che hanno un margine di 9 punti).
// Quattro passate, per non sprecare tempo sulle terre storte: 100 partite medie, 60 forti, altre 300 medie, altre 60 forti. Il file si salva a ogni terra trovata.
// Uso: TH=4 node strumenti/genera-libere.js <terre per tipo> [tipo] [--prova]      scrive src/dati/libere.json
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { nuovaTerra, TIPI } from '../src/terre.js';
import { partita, giocatore } from './gara.js';

if (!isMainThread && workerData?.libere) {
  const g = { medio: giocatore('S0.35x24'), forte: giocatore('S0.15x40+14-20-2-8') };
  parentPort.on('message', ({ def, seme, chi, da, n }) => { const t = nuovaTerra(seme, def); let v = 0; for (let k = da; k < da + n; k++) v += partita(t, g[chi], g[chi], seme * 31 + k).v === 1; parentPort.postMessage(v); });
} else if (isMainThread) {
  const [quante = 100, solo] = process.argv.slice(2).filter((x) => x[0] !== '-'), TH = Number(process.env.TH) || 4, W = Array.from({ length: TH }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { libere: 1 } })), t0 = Date.now();
  const file = new URL('../src/dati/libere.json', import.meta.url); let fuori = {}; try { fuori = JSON.parse(readFileSync(file, 'utf8')); } catch { /* prima volta */ }
  const chiedi = (w, m) => new Promise((ok) => { w.once('message', ok); w.postMessage(m); }), media = (L) => L.reduce((x, y) => x + y, 0) / L.length, pc = (x) => (100 * x).toFixed(1) + '%', oltre = JSON.parse(process.env.TERRA || '{}'), salva = () => { if (!process.argv.includes('--prova')) writeFileSync(file, JSON.stringify(fuori) + '\n'); };
  for (const tipo of solo ? [solo] : Object.keys(TIPI)) {
    const buone = [], primaM = [], primaF = [], def = { ...TIPI[tipo], ...oltre }; let seme = 0;
    await Promise.all(W.map(async (w) => { while (buone.length < Number(quante)) {
      const s = ++seme, q = (chi, da, n) => chiedi(w, { def, seme: s, chi, da, n });
      const m1 = await q('medio', 0, 100); primaM.push(m1 / 100); if (Math.abs(m1 / 100 - 0.5) > 0.1) continue;
      const f1 = await q('forte', 0, 60); primaF.push(f1 / 60); if (Math.abs(f1 / 60 - 0.5) > 0.12) continue;
      const m = (m1 + (await q('medio', 100, 300))) / 400; if (Math.abs(m - 0.5) > 0.05) continue;
      const f = (f1 + (await q('forte', 60, 60))) / 120; if (Math.abs(f - 0.5) > 0.09 || buone.length >= Number(quante)) continue;
      buone.push([s, m, f]); fuori[tipo] = buone.map((x) => x[0]).sort((a, b) => a - b); salva(); if (buone.length % 10 === 0) console.log(`${tipo}: ${buone.length} terre su ${seme} provate, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    } }));
    console.log(`${tipo}: ${buone.length} terre tenute su ${seme} provate | a sorte chi comincia vince ${pc(media(primaM))} fra medi, ${pc(media(primaF))} fra forti | tenute: ${pc(media(buone.map((x) => x[1])))} fra medi, ${pc(media(buone.map((x) => x[2])))} fra forti | ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  W.forEach((w) => w.terminate());
}
