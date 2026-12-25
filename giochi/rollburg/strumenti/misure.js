// Rifà tutte le misure del gioco e riscrive la tabella di docs/misure.md. Uso: TH=4 node strumenti/misure.js [quota: 1 = tutte le partite, 0.1 = prova veloce]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { Partita, PASSA, caso } from '../src/regole.js';
import { Cervello, LIVELLI, turnoComputer } from '../src/cervello.js';
import { nuovaTerra, TIPI } from '../src/terre.js';
import { partita, giocatore, vuoto, segnaPartita, blocco } from './gara.js';
import { prova, TRUCCHI, UN_TURNO } from './trucchi.js';
import LIBERE from '../src/dati/libere.json' with { type: 'json' };

const MEDIO = 'S0.35x24', FORTE = 'S0.15x40+14-20-2-8', qui = fileURLToPath(import.meta.url), cache = {};
// quanto si vede l'abitudine di un avversario: che cosa fa nelle sue partite, con l'abitudine e senza
function abitudine({ livello, con, n, seme }) {
  const L = { ...LIVELLI[livello - 1] }, q = { n: 0, turni: 0, unDado: 0, arrivi: 0, bordo: 0, centro: 0, prese: 0, battuti: 0, paesi: 0, alti: 0 }; if (!con) delete L.modo;
  const A = giocatore(L), B = giocatore('L' + livello);
  for (let i = 0; i < n; i++) {
    const t = nuovaTerra(seme + (i >> 1), TIPI[Object.keys(TIPI)[(i >> 1) % 3]]), io = 1 + (i & 1), g = [A(t), B(t)], p = new Partita(t), r = caso(seme * 31 + i); q.n++;
    while (!p.finita) { const mio = p.turno === io, M = g[mio ? 0 : 1](p, r), ev = []; for (const m of M) { p.gioca(m, ev); p.n = 0; } if (!mio) continue;
      const D = M.filter((m) => m !== PASSA).map((m) => m >> 2); if (D.length > 2) { q.turni++; if (new Set(D).size === 1) q.unDado++; }
      for (const e of ev) { if (e.t === 'batte') q.battuti++; if (e.t === 'conquista') q.prese++; if (['fonda', 'conquista', 'cresce'].includes(e.t)) { q.paesi++; if (e.n > 4) q.alti++; } if (e.t === 'rotola') { const x = e.a % t.W, y = (e.a / t.W) | 0; q.arrivi++; if (!x || !y || x === t.W - 1 || y === t.H - 1) q.bordo++; if (Math.abs(x - (t.W - 1) / 2) <= 1 && Math.abs(y - (t.H - 1) / 2) <= 1) q.centro++; } } }
  } return q;
}
const ACCESI = 'numeri accesi', CONTRO = [4, 5, 6, 7]; // i numeri accesi si contano a parte: sono un aiuto del gioco, non un trucco del brief
const ABITUDINI = { 2: ['arriva sui bordi', (q) => 100 * q.bordo / q.arrivi, '% degli arrivi'], 3: ['muove un dado solo per turno', (q) => 100 * q.unDado / q.turni, '% dei turni'], 4: ['strappa paesi già fatti', (q) => q.prese / q.n, ' a partita'], 5: ['batte i dadi', (q) => q.battuti / q.n, ' a partita'], 6: ['arriva nelle caselle in mezzo', (q) => 100 * q.centro / q.arrivi, '% degli arrivi'], 7: ['fa paesi da 5 e da 6', (q) => 100 * q.alti / q.paesi, '% dei paesi'] };
const FAI = {
  abitudine,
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
  for (const nome in UN_TURNO) for (const livello of CONTRO) for (let b = 0; b < 15; b++) metti(`turno ${livello} ${nome}`, { k: 'trucchi', nome, livello, seme: 9000 + b * 10000, n: giri(20) });
  for (const l in ABITUDINI) for (const con of [1, 0]) for (let b = 0; b < 6; b++) metti(`abitudine ${l} ${con}`, { k: 'abitudine', livello: Number(l), con, seme: 700000 + b * 1000, n: giri(20) });
  coda.sort((x, y) => (y.dove < x.dove ? -1 : 1)); // prima i lavori lunghi
  const totale = coda.length, W = Array.from({ length: TH }, () => new Worker(qui, { workerData: { misure: 1 } }).setMaxListeners(0));
  await Promise.all(W.map(async (w) => { while (coda.length) { const j = coda.shift(), r = await new Promise((ok, no) => { w.once('message', ok); w.removeAllListeners('error'); w.once('error', no); w.postMessage(j); }), q = (conti[j.dove] ||= {}); for (const k in r) q[k] = (q[k] || 0) + r[k]; } }));
  W.forEach((w) => w.terminate());
  // il tempo di risposta si misura da solo, senza altri conti in corso
  const tempi = []; { const r = caso(77); for (let g = 0; g < Math.max(1, Math.round(6 * quota)); g++) { const t = nuovaTerra(LIBERE[tipi[g % 3]][g], TIPI[tipi[g % 3]]), c = new Cervello(t), p = new Partita(t); while (!p.finita) { const a = performance.now(), G = turnoComputer(c, p.s, p.turno === 1 ? 8 : 7, r); let x; do x = G.next(); while (!x.done); if (p.turno === 1) tempi.push(performance.now() - a); for (const m of x.value) { p.gioca(m); p.n = 0; } } } }
  const lancia = (file, ...a) => new Promise((ok) => execFile('node', [fileURLToPath(new URL(file, import.meta.url)), ...a], { env: { ...process.env, TH: String(TH) }, maxBuffer: 1e7 }, (e, out) => ok(out.trim())));
  const lento = Math.max(...tempi), rompicapo = await lancia('./controlla.js'), leggiTerre = (s) => [...s.matchAll(/^(\S+ \d): .*?vince (\d+)% nel primo viaggio, (\d+)% ricominciando \(±(\d+)\)/gm)].map((x) => ({ nome: x[1], a: Number(x[2]), b: Number(x[3]), e: Number(x[4]) })), entro = (x) => Math.min(x.a, x.b) - x.e >= 40 && Math.max(x.a, x.b) + x.e <= 60;
  // le 40 terre: una prima misura su tutte; quelle così vicine al limite che il margine lo scavalca si rimisurano con quattro volte le partite, e vale la seconda
  const terre = leggiTerre(await lancia('./genera-terre.js', '--controlla', String(giri(2400)))), dubbie = terre.filter((x) => !entro(x)), margine = terre[0]?.e, seconde = dubbie.length ? leggiTerre(await lancia('./genera-terre.js', '--controlla', String(giri(9600)), dubbie.map((x) => x.nome.replace(' ', '')).join(','))) : []; for (const x of seconde) Object.assign(terre.find((y) => y.nome === x.nome), x); const comeTerre = `±${margine} per terra${seconde.length ? `; ${seconde.map((x) => x.nome).join(' e ')}, ${seconde.length > 1 ? 'le più vicine' : 'la più vicina'} al limite, ${seconde.length > 1 ? 'rimisurate' : 'rimisurata'} con quattro volte le partite: ±${seconde[0].e}` : ''}`;
  // conti
  const num = (x, d = 0) => x.toFixed(d).replace('.', ','), err = (p, n) => 196 * Math.sqrt(Math.max(p * (1 - p), 1 / n) / n), somma = (f) => { const q = {}; for (const [k, v] of Object.entries(conti)) if (f(k)) for (const x in v) q[x] = (q[x] || 0) + v[x]; return q; };
  const quanto = (q, v = 'vinte', d = 0) => `${num(100 * q[v] / q.n, d)}% ±${num(err(q[v] / q.n, q.n), d)}`, sotto = (q, v = 'vinte') => 100 * q[v] / q.n - err(q[v] / q.n, q.n), sopra = (q, v = 'vinte') => 100 * q[v] / q.n + err(q[v] / q.n, q.n), si = (x) => (x ? 'passata' : '**non passata**');
  const med = somma((k) => k.startsWith('medio')), forte = somma((k) => k.startsWith('forte')), P = [4, 5, 6].map((l) => conti['partita L' + l]), tutte = somma((k) => /^(medio|forte|partita|scala)/.test(k)), scala = LIVELLI.slice(1).map((_, i) => conti['scala ' + (i + 2)]), T = [4, 5].map((l) => Object.keys(TRUCCHI).filter((n) => n !== ACCESI).map((n) => ({ n, l, q: conti[`trucco ${l} ${n}`] }))), peggio = T.flat().reduce((a, b) => (sopra(b.q) > sopra(a.q) ? b : a));
  const da = (f, d = 0, u = '') => { const v = P.map(f); return `da ${num(Math.min(...v), d)}${u} a ${num(Math.max(...v), d)}${u}`; }, usi = [1, 2, 3, 4, 5, 6].map((f) => { const q = somma((k) => k.startsWith('partita')); return 100 * q['u' + f] / (q.u1 + q.u2 + q.u3 + q.u4 + q.u5 + q.u6); });
  const migliaia = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), pm = 100 * med.primo / med.n;
  const righe = [
    ['Chi comincia vince, sulle 120 terre delle partite libere', '46–54% in media, almeno 2.000 partite', `${quanto(med, 'primo', 1)} fra giocatori medi (${migliaia(med.n)} partite); ${quanto(forte, 'primo', 1)} fra giocatori forti (${migliaia(forte.n)})`, med.n >= 2000 && pm > 46 && pm < 54],
    ['Pareggi', '0', `0 su ${migliaia(tutte.n)}`.replace(/^0/, String(tutte.pari)), tutte.pari === 0],
    ['Ogni livello batte quello sotto', 'almeno 60%', scala.map((q, i) => `${i + 2}° contro ${i + 1}°: ${quanto(q)}`).join('; '), scala.every((q) => sotto(q) >= 60)],
    ['Sette trucchi semplici contro il 4° e il 5° avversario', 'sotto 20%', `il migliore («${peggio.n}», contro il ${peggio.l}°) vince ${quanto(peggio.q, 'vinte', 1)}`, T.flat().every((x) => sopra(x.q) < 20)],
    ['Seguire solo i numeri che il gioco accende, senza pensare', 'sotto 20% dal 5° avversario in su', `contro il 4° vince ${quanto(conti['trucco 4 ' + ACCESI])}, contro il 5° ${quanto(conti['trucco 5 ' + ACCESI])}`, sopra(conti['trucco 5 ' + ACCESI]) < 20],
    ['Paesi strappati al rivale in una partita (4°, 5° e 6° avversario)', 'almeno 8', da((q) => q.presi / q.n, 1), P.every((q) => q.presi / q.n >= 8)],
    ['Sorpassi in una partita', 'almeno 0,8', da((q) => q.sorpassi / q.n, 2), P.every((q) => q.sorpassi / q.n >= 0.8)],
    ['Chi è sotto a due terzi e poi vince', '20–40%', da((q) => 100 * q.rimonte / q.rimonteSu, 0, '%'), P.every((q) => q.rimonte / q.rimonteSu > 0.2 && q.rimonte / q.rimonteSu < 0.4)],
    ['Ogni numero del dado viene usato', 'fra 8% e 30% degli arrivi', usi.map((x, i) => `${i + 1}: ${num(x)}%`).join(', '), usi.every((x) => x > 8 && x < 30)],
    ['Rompicapo risolti col minimo dichiarato', 'tutti', rompicapo.replace(/ controllati in .*?, sbagliati: (\d+).*/s, (_, x) => ` controllati, ${x} sbagliati`), /sbagliati: 0/.test(rompicapo)],
    ['Le 40 terre del Viaggio a parità di forza', 'ognuna fra 40% e 60%', `chi gioca vince da ${Math.min(...terre.flatMap((x) => [x.a, x.b]))}% a ${Math.max(...terre.flatMap((x) => [x.a, x.b]))}% (${comeTerre})`, terre.length === 40 && terre.every(entro) /* passa solo se ci sta anche il margine: con il valore di mezzo soltanto, ±6 su una terra al 44% non bastava a dirlo */],
    ['Tempo di risposta dell’avversario più forte', 'sotto 1,5 s su una macchina rallentata 4 volte', `la mossa più lenta: ${num(lento)} ms qui, circa ${num(lento * 4 / 1000, 2)} s rallentata 4 volte`, lento * 4 < 1500],
  ];
  const tabella = ['| Che cosa | Soglia | Misura | Esito |', '|---|---|---|---|', ...righe.map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} | ${si(r[3])} |`)].join('\n'), trucchi = ['| Trucco | contro il 4° | contro il 5° |', '|---|---|---|', ...Object.keys(TRUCCHI).map((n) => `| ${n} | ${[4, 5].map((l) => quanto(conti[`trucco ${l} ${n}`])).join(' | ')} |`)].join('\n');
  const turno = [`| Regola | ${CONTRO.map((l) => `contro il ${l}°`).join(' | ')} |`, '|---|' + '---|'.repeat(CONTRO.length), ...Object.keys(UN_TURNO).map((n) => `| ${n} | ${CONTRO.map((l) => quanto(conti[`turno ${l} ${n}`])).join(' | ')} |`)].join('\n');
  const media = (k) => num(terre.reduce((a, x) => a + x[k], 0) / (terre.length || 1)), viaggioT = `Al primo viaggio chi gioca vince fra il ${Math.min(...terre.map((x) => x.a))}% e il ${Math.max(...terre.map((x) => x.a))}% delle volte, in media il ${media('a')}%; ricominciando una regione, fra il ${Math.min(...terre.map((x) => x.b))}% e il ${Math.max(...terre.map((x) => x.b))}%, in media il ${media('b')}%. Margine: ${comeTerre}.`;
  const abit = ['| Avversario | Abitudine | Lui | Gli altri cinque | Lui, senza l’abitudine |', '|---|---|---|---|---|', ...Object.entries(ABITUDINI).map(([l, [che, f, u]]) => { const x = [1, 0].map((c) => f(conti[`abitudine ${l} ${c}`])), altri = Object.keys(ABITUDINI).filter((z) => z !== l).map((z) => f(conti[`abitudine ${z} 1`])), d = u[0] === '%' ? 0 : 1, s = u[0] === '%' ? '%' : ''; return `| ${l}° | ${che} | ${num(x[0], d)}${u} | ${num(altri.reduce((a, b) => a + b, 0) / altri.length, d)}${s} | ${num(x[1], d)}${s} |`; })].join('\n');
  console.log(tabella + '\n\n' + trucchi + '\n\n' + turno + '\n\n' + abit + '\n\n' + viaggioT + `\n\n${migliaia(Object.values(conti).reduce((a, q) => a + q.n, 0))} partite, ${totale} lavori, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (quota >= 1) { const f = new URL('../docs/misure.md', import.meta.url), s = readFileSync(f, 'utf8').replace(/^# Misure del gioco \(.*?\)/, `# Misure del gioco (${new Date().toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' })})`), entro = (s, nome, x) => s.replace(new RegExp(`(<!-- ${nome} -->\\n)[\\s\\S]*?(\\n<!-- /${nome} -->)`), (_, a, b) => a + x + b); writeFileSync(f, [['tabella', tabella], ['trucchi', trucchi], ['turno', turno], ['abitudini', abit], ['viaggio', viaggioT]].reduce((x, [nome, y]) => entro(x, nome, y), s)); console.log('scritto docs/misure.md'); }
}
