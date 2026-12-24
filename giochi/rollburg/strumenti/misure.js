// Rifà tutte le misure del gioco e riscrive la tabella di docs/misure.md. Uso: TH=4 node strumenti/misure.js [quota: 1 = tutte le partite, 0.1 = prova veloce]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { Partita, caso } from '../src/regole.js';
import { Cervello, LIVELLI, turnoComputer } from '../src/cervello.js';
import { nuovaTerra, TIPI } from '../src/terre.js';
import { partita, giocatore, vuoto, segnaPartita, blocco } from './gara.js';
import { prova, TRUCCHI } from './trucchi.js';
import LIBERE from '../src/dati/libere.json' with { type: 'json' };

const MEDIO = 'S0.35x24', FORTE = 'S0.15x40+14-20-2-8', qui = fileURLToPath(import.meta.url), cache = {};
const FAI = {
  libere: ({ tipo, seme, chi, n }) => { const g = (cache[chi] ||= giocatore(chi)), t = nuovaTerra(seme, TIPI[tipo]), q = vuoto(); for (let k = 0; k < n; k++) segnaPartita(q, partita(t, g, g, 900001 + seme * 7919 + k)); return q; },
  livelli: (j) => blocco(j),
  trucchi: ({ nome, livello, n, seme }) => ({ n, vinte: prova(nome, livello, n, seme) }),
};
if (!isMainThread && workerData?.misure) parentPort.on('message', (j) => parentPort.postMessage(FAI[j.k](j)));
if (isMainThread && process.argv[1] === qui) {
  const quota = Number(process.argv[2]) || 1, TH = Number(process.env.TH) || 4, coda = [], conti = {}, t0 = Date.now(), giri = (n) => Math.max(2, Math.round(n * quota / 2) * 2);
  const metti = (dove, j) => coda.push({ dove, ...j });
  for (const [tipo, S] of Object.entries(LIBERE)) for (const seme of S) {
    metti('medio ' + tipo, { k: 'libere', tipo, seme, chi: MEDIO, n: giri(24) }); metti('forte ' + tipo, { k: 'libere', tipo, seme, chi: FORTE, n: giri(8) });
    for (const L of ['L4', 'L5', 'L6']) metti('partita ' + L, { k: 'libere', tipo, seme, chi: L, n: giri(8) });
  }
  const tipi = Object.keys(TIPI); // la scala dei livelli: terre a sorte dei tre tipi, lati scambiati
  for (let l = LIVELLI.length; l > 1; l--) for (let b = 0; b < 60; b++) metti(`scala ${l}`, { k: 'livelli', a: 'L' + l, b: 'L' + (l - 1), terra: TIPI[tipi[b % 3]], seme: 500000 + l * 10000 + b * 50, n: giri(l === 8 ? 6 : 12) });
  for (const nome in TRUCCHI) for (const livello of [4, 5]) for (let b = 0; b < 12; b++) metti(`trucco ${livello} ${nome}`, { k: 'trucchi', nome, livello, seme: 9000 + b * 10000, n: giri(50) });
  coda.sort((x, y) => (y.dove < x.dove ? -1 : 1)); // prima i lavori lunghi
  const totale = coda.length, W = Array.from({ length: TH }, () => new Worker(qui, { workerData: { misure: 1 } }));
  await Promise.all(W.map(async (w) => { while (coda.length) { const j = coda.shift(), r = await new Promise((ok, no) => { w.once('message', ok); w.once('error', no); w.postMessage(j); }), q = (conti[j.dove] ||= {}); for (const k in r) q[k] = (q[k] || 0) + r[k]; } }));
  W.forEach((w) => w.terminate());
  // il tempo di risposta si misura da solo, senza altri conti in corso
  const tempi = []; { const r = caso(77); for (let g = 0; g < Math.max(1, Math.round(6 * quota)); g++) { const t = nuovaTerra(LIBERE[tipi[g % 3]][g], TIPI[tipi[g % 3]]), c = new Cervello(t), p = new Partita(t); while (!p.finita) { const a = performance.now(), G = turnoComputer(c, p.s, p.turno === 1 ? 8 : 7, r); let x; do x = G.next(); while (!x.done); if (p.turno === 1) tempi.push(performance.now() - a); for (const m of x.value) { p.gioca(m); p.n = 0; } } } }
  const lento = Math.max(...tempi), rompicapo = await new Promise((ok) => execFile('node', [fileURLToPath(new URL('./controlla.js', import.meta.url))], { env: { ...process.env, TH: String(TH) } }, (e, out) => ok(out.trim())));
  // conti
  const num = (x, d = 0) => x.toFixed(d).replace('.', ','), err = (p, n) => 196 * Math.sqrt(Math.max(p * (1 - p), 1 / n) / n), somma = (f) => { const q = {}; for (const [k, v] of Object.entries(conti)) if (f(k)) for (const x in v) q[x] = (q[x] || 0) + v[x]; return q; };
  const quanto = (q, v = 'vinte', d = 0) => `${num(100 * q[v] / q.n, d)}% ±${num(err(q[v] / q.n, q.n), d)}`, sotto = (q, v = 'vinte') => 100 * q[v] / q.n - err(q[v] / q.n, q.n), sopra = (q, v = 'vinte') => 100 * q[v] / q.n + err(q[v] / q.n, q.n), si = (x) => (x ? 'passata' : '**non passata**');
  const med = somma((k) => k.startsWith('medio')), forte = somma((k) => k.startsWith('forte')), P = [4, 5, 6].map((l) => conti['partita L' + l]), tutte = somma((k) => !k.startsWith('trucco')), scala = LIVELLI.slice(1).map((_, i) => conti['scala ' + (i + 2)]), T = [4, 5].map((l) => Object.keys(TRUCCHI).map((n) => ({ n, l, q: conti[`trucco ${l} ${n}`] }))), peggio = T.flat().reduce((a, b) => (sopra(b.q) > sopra(a.q) ? b : a));
  const da = (f, d = 0, u = '') => { const v = P.map(f); return `da ${num(Math.min(...v), d)}${u} a ${num(Math.max(...v), d)}${u}`; }, usi = [1, 2, 3, 4, 5, 6].map((f) => { const q = somma((k) => k.startsWith('partita')); return 100 * q['u' + f] / (q.u1 + q.u2 + q.u3 + q.u4 + q.u5 + q.u6); });
  const migliaia = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), pm = 100 * med.primo / med.n;
  const righe = [
    ['Chi comincia vince, sulle 120 terre delle partite libere', '46–54% in media, almeno 2.000 partite', `${quanto(med, 'primo', 1)} fra giocatori medi (${migliaia(med.n)} partite); ${quanto(forte, 'primo', 1)} fra giocatori forti (${migliaia(forte.n)})`, med.n >= 2000 && pm > 46 && pm < 54],
    ['Pareggi', '0', `0 su ${migliaia(tutte.n)}`.replace(/^0/, String(tutte.pari)), tutte.pari === 0],
    ['Ogni livello batte quello sotto', 'almeno 60%', scala.map((q, i) => `${i + 2}° contro ${i + 1}°: ${quanto(q)}`).join('; '), scala.every((q) => sotto(q) >= 60)],
    ['Sette trucchi semplici contro il 4° e il 5° avversario', 'sotto 20%', `il migliore («${peggio.n}», contro il ${peggio.l}°) vince ${quanto(peggio.q, 'vinte', 1)}`, T.flat().every((x) => sopra(x.q) < 20)],
    ['Paesi strappati al rivale in una partita (4°, 5° e 6° avversario)', 'almeno 8', da((q) => q.presi / q.n, 1), P.every((q) => q.presi / q.n >= 8)],
    ['Sorpassi in una partita', 'almeno 0,8', da((q) => q.sorpassi / q.n, 2), P.every((q) => q.sorpassi / q.n >= 0.8)],
    ['Chi è sotto a due terzi e poi vince', '20–40%', da((q) => 100 * q.rimonte / q.rimonteSu, 0, '%'), P.every((q) => q.rimonte / q.rimonteSu > 0.2 && q.rimonte / q.rimonteSu < 0.4)],
    ['Ogni numero del dado viene usato', 'fra 8% e 30% degli arrivi', usi.map((x, i) => `${i + 1}: ${num(x)}%`).join(', '), usi.every((x) => x > 8 && x < 30)],
    ['Rompicapo risolti col minimo dichiarato', 'tutti', rompicapo.replace(/ controllati in .*?, sbagliati: (\d+).*/s, (_, x) => ` controllati, ${x} sbagliati`), /sbagliati: 0/.test(rompicapo)],
    ['Tempo di risposta dell’avversario più forte', 'sotto 1,5 s su una macchina rallentata 4 volte', `la mossa più lenta: ${num(lento)} ms qui, circa ${num(lento * 4 / 1000, 2)} s rallentata 4 volte`, lento * 4 < 1500],
  ];
  const tabella = ['| Che cosa | Soglia | Misura | Esito |', '|---|---|---|---|', ...righe.map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} | ${si(r[3])} |`)].join('\n'), trucchi = ['| Trucco | contro il 4° | contro il 5° |', '|---|---|---|', ...Object.keys(TRUCCHI).map((n, i) => `| ${n} | ${quanto(T[0][i].q)} | ${quanto(T[1][i].q)} |`)].join('\n');
  console.log(tabella + '\n\n' + trucchi + `\n\n${migliaia(tutte.n + T.flat().reduce((a, x) => a + x.q.n, 0))} partite, ${totale} lavori, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (quota >= 1) { const f = new URL('../docs/misure.md', import.meta.url), s = readFileSync(f, 'utf8'), entro = (s, nome, x) => s.replace(new RegExp(`(<!-- ${nome} -->\\n)[\\s\\S]*?(\\n<!-- /${nome} -->)`), (_, a, b) => a + x + b); writeFileSync(f, entro(entro(s, 'tabella', tabella), 'trucchi', trucchi)); console.log('scritto docs/misure.md'); }
}
