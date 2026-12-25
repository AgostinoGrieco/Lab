import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Partita, Terra, FACCE, PASSA, caso } from '../src/regole.js';
import { Cervello, LIVELLI, turnoComputer } from '../src/cervello.js';
import { espandi, risolvi, bersagli, risolto } from '../src/rompicapo.js';
import { LEZIONI, PRIMA } from '../src/lezioni.js';
import { terraDaSeme, nuovaTerra, TIPI } from '../src/terre.js';
import { terraLibera } from '../src/libere.js';
import { REGIONI, TERRE, DOVE, proposte, facceRivale, defViaggio } from '../src/viaggio.js';
import { stima, segna, probabilita, FORZE } from '../src/forza.js';
import { rivedi, turni } from '../src/analisi.js';
import { t, tutti } from '../src/testi.js';
import LIBRI from '../src/dati/rompicapo.json' with { type: 'json' };
import GIORNI from '../src/dati/giorni.json' with { type: 'json' };
import LIBERE from '../src/dati/libere.json' with { type: 'json' };

const fino = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
const controlla = (corto, nome) => { const { def, minimo } = espandi(corto), s = risolvi(def, { massimo: minimo, tetto: 4e6 }); assert.ok(s, nome + ': non si risolve'); assert.equal(s.minimo, minimo, nome); const p = new Partita(new Terra(def)); for (const m of s.via) p.gioca(m); assert.ok(risolto(p, bersagli(def)), nome + ': la soluzione non risolve'); };

test('i 150 rompicapo si risolvono, e il minimo scritto è quello vero', () => { const L = Object.entries(LIBRI); assert.equal(L.reduce((a, [, x]) => a + x.length, 0), 150); for (const [n, x] of L) x.forEach((r, i) => controlla(r, `${n} ${i + 1}`)); });
test('sfide del giorno: 800, tutte diverse; un campione si risolve col minimo scritto (le altre: strumenti/controlla.js)', () => { assert.equal(GIORNI.length, 800); assert.equal(new Set(GIORNI.map((x) => JSON.stringify(x))).size, 800); for (let i = 0; i < 800; i += 20) controlla(GIORNI[i], 'giorno ' + i); });

test('ogni lezione si finisce col numero di rotolamenti promesso', () => {
  for (const [i, L] of LEZIONI.entries()) { const t = new Terra(L.def), b = new Uint8Array(64), arrivato = (p, ev) => (L.meta?.tipo === 'arriva' ? p.casella(0) === L.meta.c : L.meta?.tipo === 'batti' ? ev.some((e) => e.t === 'batte') : risolto(p, bersagli(L.def)));
    let ora = [new Partita(t).s], fatto = 0; for (let g = 1; g <= 6 && !fatto; g++) { const poi = new Map(); for (const s of ora) { const p = new Partita(t); p.carica(s); const n = p.legali(b), M = [...b.subarray(0, n)]; for (const m of M) { const q = new Partita(t), ev = []; q.carica(s); q.gioca(m, ev); if (arrivato(q, ev)) fatto = g; poi.set(q.s.join(), Uint8Array.from(q.s)); } } ora = [...poi.values()]; }
    assert.equal(fatto, L.minimo, 'lezione ' + (i + 1)); }
  assert.ok(new Partita(nuovaTerra(1, PRIMA)).legali(new Uint8Array(64)) > 0);
});

test('il Viaggio: 40 terre valide, pari armi, nessuna faccia doppia', () => {
  assert.equal(REGIONI.length * TERRE, 40);
  REGIONI.forEach((R, r) => { assert.equal(R.terre.length, TERRE); let prima = 0;
    for (let i = 0; i < TERRE; i++) {
      const sue = facceRivale(r, i), dadi = R.terre[i].dadi; assert.equal(sue.length, i, `${R.id} ${i + 1}: il rivale ha tante facce quante le vittorie di chi gioca`); assert.equal(new Set(sue.map((x) => x[0] + '-' + x[1])).size, i);
      for (const [k, n, z] of sue) { assert.ok(k < dadi); assert.ok(R.simboli.includes(z)); assert.ok(DOVE[z].includes(n)); }
      for (let g = 0; g < 4; g++) { const c = caso(g * 91 + i), mie = []; for (let v = 1; v <= i; v++) { const P = proposte(r, v, mie, g); assert.equal(P.length, 3); assert.equal(new Set(P.map((x) => x.join())).size, 3); for (const x of P) assert.ok(!mie.some((y) => y[0] === x[0] && y[1] === x[1]), 'faccia già forgiata'); mie.push(P[(c() * 3) | 0]); }
        const { def } = defViaggio(r, i, mie), p = new Partita(new Terra(def)); assert.ok(p.legali(new Uint8Array(64)) > 0); assert.equal(def.dadi.length, dadi * 2); }
      const l = R.terre[i].liv; assert.ok(l >= prima && l <= LIVELLI.length, `${R.id} ${i + 1}: il rivale non può diventare più debole`); prima = l;
    } });
});

test('testi: due lingue, stessi segnaposto, nessuna chiave dimenticata', () => {
  const T = tutti(), buchi = (s) => (s.match(/\{\d\}/g) || []).sort().join(); for (const k in T) { assert.equal(T[k].length, 2, k); assert.ok(T[k][0] && T[k][1], k); assert.equal(buchi(T[k][0]), buchi(T[k][1]), k); }
  const dir = new URL('../src/', import.meta.url); for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'testi.js')) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/[^a-zA-Z.]t\('([a-zA-Z0-9_]+)'[,)]/g)) assert.ok(T[m[1]], `${f}: manca il testo «${m[1]}»`);
  for (const { id } of LIVELLI) { assert.ok(T['l' + id]); assert.ok(T['l' + id + 'd']); } for (const z of Object.values(FACCE)) if (z) assert.ok(T['f' + z] && T['f' + z + 'd']); for (const R of REGIONI) assert.ok(T[R.id] && T['reg_' + R.id]);
});

test('la forza sale vincendo, scende perdendo, e il margine si stringe', () => {
  assert.equal(FORZE.length, LIVELLI.length + 1); for (let l = 2; l < FORZE.length; l++) assert.ok(FORZE[l] > FORZE[l - 1]); assert.equal(stima({}), null);
  const gioca = (l, v, p) => { const d = {}; for (let i = 0; i < v + p; i++) segna(d, l, i % (v + p) < v); return stima(d); }, a = gioca(3, 2, 8), b = gioca(3, 5, 5), c = gioca(3, 8, 2); assert.ok(a.forza < b.forza && b.forza < c.forza); assert.ok(gioca(3, 20, 20).errore < gioca(3, 2, 2).errore); assert.ok(Math.abs(b.forza - FORZE[3]) < 120); assert.ok(probabilita(FORZE[4], 4) === 0.5);
});

test('la mossa sfuggita: chi butta via un turno se lo sente dire, chi gioca come il computer quasi mai', () => {
  let trovate = 0, false_ = 0; for (let g = 0; g < 6; g++) { const t = nuovaTerra(300 + g, { giri: 8 }), gioca = (butta) => { const p = new Partita(t), c = new Cervello(t), r = caso(g), L = []; while (!p.finita) { const via = p.turno === 1 && butta && p.giro === 4 ? [PASSA] : fino(turnoComputer(c, p.s, { mosse: 40 }, r)); for (const m of via) { L.push(m); p.gioca(m); p.n = 0; } } return L; };
    const x = gioca(true), z = fino(rivedi(t, x, 1)); if (z) { trovate++; const p = new Partita(t), b = new Uint8Array(64); p.carica(z.s); assert.equal(p.turno, 1); for (const m of z.meglio) { const n = p.legali(b); assert.ok(m === PASSA || b.subarray(0, n).includes(m)); p.gioca(m); } assert.equal(turni(t, x).find((y) => y.da === z.da).giro, z.giro); }
    const y = fino(rivedi(t, gioca(false), 1)); if (y && y.paesi >= 1.5) false_++; }
  assert.ok(trovate >= 5, `trovate ${trovate} su 6`); assert.ok(false_ <= 1, `accuse ingiuste ${false_} su 6`);
});

test('gli avversari vanno dal più debole al più forte', () => {
  const sfida = (a, b, n) => { let v = 0; for (let i = 0; i < n; i++) { const t = nuovaTerra(700 + (i >> 1), { laghi: 2 }), p = new Partita(t), c = new Cervello(t), r = caso(i); while (!p.finita) { const l = (p.turno === 1) === !(i & 1) ? a : b; for (const m of fino(turnoComputer(c, p.s, l, r))) { p.gioca(m); p.n = 0; } } v += (p.vincitore() === 1) === !(i & 1) ? 1 : 0; } return v / n; };
  for (let l = 2; l <= 7; l++) assert.ok(sfida(l, l - 1, 40) >= 0.6, `livello ${l}`);
});

test('le terre libere non finiscono mai, nemmeno dopo cento partite di fila, e non si ripetono subito', () => {
  for (const tipo of Object.keys(TIPI)) { const L = LIBERE[tipo]; assert.ok(L.length >= 40 && new Set(L).size === L.length, tipo + ': ' + L.length + ' terre');
    const viste = []; for (let k = 0; k < 100; k++) { const x = terraLibera(tipo, 1 + (k & 1)), t = new Terra(x.def); assert.ok(L.includes(x.seme)); assert.equal(t.comincia, 1 + (k & 1)); assert.ok(!viste.slice(-15).includes(x.seme), 'tornata troppo presto'); viste.push(x.seme); assert.ok(new Partita(t).legali(new Uint8Array(64)) > 0); } }
});

test('in italiano davanti al numero 1 l’articolo si accorcia, davanti agli altri no', () => {
  for (const z of [1, 2, 3, 4, 5, 6, 7, 8]) { const uno = t(`f${z}d`, 1), sei = t(`f${z}d`, 6); assert.match(uno, /Quando esce l’1/); assert.match(sei, /Quando esce il 6/); assert.doesNotMatch(uno, /\bil 1\b/); }
});

test('testi: nessuna voce scritta due volte (la seconda cancella la prima) e nessuna rimasta senza uso', () => {
  const src = new URL('../src/', import.meta.url), leggi = (f) => readFileSync(new URL(f, src), 'utf8'), K = [...leggi('testi.js').matchAll(/(?<=[ {,])([A-Za-z]\w*): \['/g)].map((m) => m[1]);
  assert.ok(K.length > 300, 'le voci si leggono: ' + K.length); assert.deepEqual(K.filter((k, i) => K.indexOf(k) !== i), [], 'doppie');
  const codice = readdirSync(src).filter((f) => f.endsWith('.js') && f !== 'testi.js').map(leggi).join('\n'), composte = /^(l\dd?|con\d|b\d[ivp][23]?|il\d|f\dd?|libro\d|reg_\w+|tipo_\w+|tocca[12])$/;
  assert.deepEqual(K.filter((k) => !composte.test(k) && !new RegExp(`['"\`]${k}['"\`]`).test(codice)), [], 'mai usate');
});

test('nessun pezzo di codice finito dentro un commento', () => { // è successo: un commento in mezzo a una riga lunga aveva spento lingua, suoni e vibrazione all'avvio, e nessuna prova se n'era accorta
  const src = new URL('../src/', import.meta.url), male = []; for (const f of readdirSync(src).filter((f) => f.endsWith('.js'))) readFileSync(new URL(f, src), 'utf8').split('\n').forEach((r, i) => { const c = r.match(/(?<![:'"`\\/])\/\/(?!\/)(.*)$/)?.[1]; if (c && /[\w.]+\([^()]*\)\s*;|\bconst \w+ =|=> \{|\bawait |\breturn /.test(c)) male.push(`${f}:${i + 1} ${c.slice(0, 80)}`); });
  assert.deepEqual(male, []);
});
// «aspetta mezzo secondo e guarda» è una scommessa sulla velocità della macchina: su GitHub, più lento, è rosso senza colpa del gioco. Dentro la pagina si usa __finche (prove/base.mjs)
test('nessuna prova nel browser aspetta un tempo fisso dentro la pagina', () => {
  const D = new URL('../prove/', import.meta.url), male = readdirSync(D).filter((f) => f.endsWith('.mjs') && f !== 'base.mjs').flatMap((f) => [...readFileSync(new URL(f, D), 'utf8').matchAll(/new Promise\(\((\w+)\) => setTimeout\(\1, ?\d+/g)].map((m) => `${f}: ${m[0]}`));
  assert.deepEqual(male, []);
});
// su GitHub le prove nel browser sono divise fra più macchine: una prova dimenticata non girerebbe mai, e il giro sarebbe verde lo stesso
test('ogni prova nel browser gira anche su GitHub, una volta sola', () => {
  const prove = readdirSync(new URL('../prove/', import.meta.url)).filter((f) => f.endsWith('.mjs') && !['base.mjs', 'tutte.mjs'].includes(f)).map((f) => f.replace('.mjs', '')).sort();
  const gruppi = readFileSync(new URL('../../../.github/workflows/rollburg.yml', import.meta.url), 'utf8').match(/\n +prove: \[(.+)\]/)[1].split(/[ ,]+/).sort();
  assert.deepEqual(gruppi, prove);
});
// il gioco promette un motore web minimo (capacitor.config.json: sotto quello compare l'avviso di aggiornare). Prometteva la 100, ma i fogli usavano già «:has()», che esiste dalla 105
test('il motore web promesso basta per ciò che il gioco usa', () => {
  const leggi = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), stile = leggi('src/stile.css').replace(/\/\*[\s\S]*?\*\//g, ''), codice = readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => leggi('src/' + f)).join('\n');
  const DA = { ':has(': 105, '@container': 105, 'dvh': 108, 'svh': 108, 'lvh': 108, 'color-mix(': 111, 'oklch(': 111, '@starting-style': 117, 'subgrid': 117, 'linear(': 113, '@scope': 118, 'field-sizing': 123, 'light-dark(': 123, 'interpolate-size': 129 }, DAJS = { '.toSorted(': 110, '.toReversed(': 110, '.toSpliced(': 110, '.findLast(': 97, 'Object.groupBy(': 117, 'Promise.withResolvers(': 119, 'URL.canParse(': 120, 'Array.fromAsync(': 121, 'Iterator.from(': 122, '.showPopover(': 114, 'startViewTransition(': 111, 'AbortSignal.any(': 116 };
  const promesso = JSON.parse(leggi('capacitor.config.json')).android.minWebViewVersion, usati = [...Object.entries(DA).filter(([k]) => (k === 'linear(' ? /(?<!-)linear\(/ : { test: (s) => s.includes(k) }).test(stile)), ...Object.entries(DAJS).filter(([k]) => codice.includes(k))];
  assert.ok(usati.length, 'almeno una voce si riconosce'); assert.deepEqual(usati.filter(([, v]) => v > promesso), []); assert.ok(leggi('strumenti/costruisci.js').includes(`'chrome${promesso}'`), 'il codice si costruisce per lo stesso motore');
});
