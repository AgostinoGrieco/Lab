// Prepara i rompicapo una volta sola, qui sul computer. Ognuno è risolto dal risolutore prima di entrare nel gioco.
// Uso: node strumenti/genera-rompicapo.js <secondi per gruppo>
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inventa } from '../src/rompicapo.js';

// per ogni gruppo: quanti ne servono, com'è il campo e che cosa rende un rompicapo degno di entrare
export const GRUPPI = {
  primi: { quanti: 30, campi: [{ W: 4, H: 4, paesi: 1, laghi: 1, min: 2, max: 4 }, { W: 4, H: 4, paesi: 2, laghi: 1, min: 3, max: 5 }, { W: 4, H: 5, paesi: 2, laghi: 2, min: 4, max: 6 }, { W: 4, H: 5, paesi: 3, laghi: 2, min: 5, max: 7 }], buono: (x) => x.soluzioni <= 4, voto: (x) => x.tranello * 2 - x.soluzioni },
  sentieri: { quanti: 30, campi: [{ W: 5, H: 5, paesi: 3, laghi: 4, min: 6, max: 9 }, { W: 5, H: 6, paesi: 4, laghi: 5, min: 7, max: 10 }], buono: (x) => x.soluzioni <= 3 && x.tranello >= 2, voto: (x) => Math.min(6, x.tranello) * 2 - x.soluzioni },
  guardie: { quanti: 30, campi: [{ W: 5, H: 5, paesi: 3, laghi: 4, guardie: 1, min: 6, max: 10 }, { W: 5, H: 6, paesi: 3, laghi: 5, guardie: 2, min: 7, max: 11 }], buono: (x) => x.soluzioni <= 3 && x.tranello >= 1, voto: (x) => Math.min(6, x.tranello) * 2 - x.soluzioni },
  coppia: { quanti: 30, campi: [{ W: 4, H: 5, paesi: 3, laghi: 2, dadi: 2, min: 4, max: 7 }, { W: 5, H: 5, paesi: 4, laghi: 5, dadi: 2, min: 5, max: 8 }], buono: (x) => x.soluzioni <= 14 && x.tranello >= 1, voto: (x) => Math.min(6, x.tranello) * 2 - x.soluzioni * 0.4 },
  imprese: { quanti: 30, campi: [{ W: 6, H: 6, paesi: 5, laghi: 7, min: 10, max: 14 }, { W: 5, H: 7, paesi: 5, laghi: 6, min: 10, max: 14 }, { W: 6, H: 6, paesi: 4, laghi: 7, guardie: 1, min: 10, max: 14 }], buono: (x) => x.soluzioni <= 3 && x.tranello >= 2, voto: (x) => Math.min(7, x.tranello) * 2 - x.soluzioni },
  giorni: { quanti: 800, campi: [{ W: 5, H: 5, paesi: 3, laghi: 3, min: 5, max: 9 }, { W: 5, H: 6, paesi: 4, laghi: 4, min: 7, max: 10 }, { W: 5, H: 5, paesi: 3, laghi: 4, guardie: 1, min: 6, max: 9 }, { W: 5, H: 6, paesi: 3, laghi: 3, min: 6, max: 10 }], buono: (x) => x.soluzioni <= 4 && x.tranello >= 1, voto: (x) => Math.min(6, x.tranello) * 2 - x.soluzioni },
};
if (!isMainThread) { const { nome, passo, da, secondi } = workerData, G = GRUPPI[nome], t0 = Date.now(), L = []; let n = 0; for (let s = da; Date.now() - t0 < secondi * 1000; s += passo) { n++; const campo = (s / passo | 0) % G.campi.length, x = inventa(s, G.campi[campo]); if (x && G.buono(x)) L.push({ ...x, campo, seme: s }); } parentPort.postMessage({ L, n }); } else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sec = Number(process.argv[2]) || 20, TH = Number(process.env.TH) || 3, esito = {}, dir = new URL('../src/dati/', import.meta.url);
  for (const nome of Object.keys(GRUPPI)) {
    const G = GRUPPI[nome], R = await Promise.all(Array.from({ length: TH }, (_, i) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { nome, passo: TH, da: i + 1 + nome.length * 1000003, secondi: nome === 'giorni' ? sec * 2 : sec } }); w.on('message', ok); w.on('error', no); }))), tutti = R.flatMap((x) => x.L), provati = R.reduce((a, x) => a + x.n, 0);
    // stessi minimi ben distribuiti: si prendono i migliori di ogni campo, poi si ordinano dal più corto al più lungo
    const scelti = []; for (let c = 0; c < G.campi.length; c++) scelti.push(...tutti.filter((x) => x.campo === c).sort((a, b) => G.voto(b) - G.voto(a) || a.seme - b.seme).slice(0, Math.ceil(G.quanti / G.campi.length)));
    if (nome === 'giorni') scelti.sort((a, b) => (Math.imul(a.seme, 2654435761) >>> 0) - (Math.imul(b.seme, 2654435761) >>> 0)); else scelti.sort((a, b) => a.minimo + Math.min(6, a.tranello) * 0.45 - (b.minimo + Math.min(6, b.tranello) * 0.45) || a.seme - b.seme);
    esito[nome] = scelti.slice(0, G.quanti).map((x) => x.corto); const m = esito[nome].map((x) => x[6]); console.log(nome, 'provati', provati, 'buoni', tutti.length, 'scelti', esito[nome].length, 'minimi', Math.min(...m), '-', Math.max(...m));
  }
  const { giorni, ...libri } = esito; writeFileSync(new URL('rompicapo.json', dir), JSON.stringify(libri)); writeFileSync(new URL('giorni.json', dir), JSON.stringify(giorni));
}
