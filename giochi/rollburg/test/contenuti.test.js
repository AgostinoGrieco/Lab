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
import { t, tutti, cheFa } from '../src/testi.js';
import { fogli } from '../prove/casi/fogli.js';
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

// sul dado del rivale si leggevano le frasi scritte per il proprio: «i paesi vicini non tuoi perdono 1», quando a perderlo erano proprio i miei
test('le facce forgiate del rivale sono raccontate dalla parte di chi legge', () => {
  for (const [i, dichi, miei] of [[0, /\btu(o|oi|a|e)\b|rival/, /\bnon tuoi\b|\bi tuoi\b|un tuo paese/], [1, /\byour(s)?\b|rival/, /aren’t yours|your own|your neighbouring/]]) for (const f of Object.values(FACCE).filter(Boolean)) {
    const mia = tutti()[`f${f}d`][i], sua = tutti()[`f${f}r`]?.[i]; if (dichi.test(mia)) assert.ok(sua && sua !== mia, `faccia ${f}: sul dado del rivale si legge «${mia}»`); if (sua) assert.ok(!miei.test(sua), `faccia ${f}: ${sua}`);
  }
  assert.match(cheFa(FACCE.CANNONE, 4, true), /non suoi perdono 1/); assert.match(cheFa(FACCE.CANNONE, 4), /non tuoi perdono 1/); assert.equal(cheFa(FACCE.MURA, 4, true), cheFa(FACCE.MURA, 4));
});
test('testi: nessuna voce scritta due volte (la seconda cancella la prima) e nessuna rimasta senza uso', () => {
  const src = new URL('../src/', import.meta.url), leggi = (f) => readFileSync(new URL(f, src), 'utf8'), K = [...leggi('testi.js').matchAll(/(?<=[ {,])([A-Za-z]\w*): \['/g)].map((m) => m[1]);
  assert.ok(K.length > 300, 'le voci si leggono: ' + K.length); assert.deepEqual(K.filter((k, i) => K.indexOf(k) !== i), [], 'doppie');
  const codice = readdirSync(src).filter((f) => f.endsWith('.js') && f !== 'testi.js').map(leggi).join('\n'), composte = /^(l\dd?|con\d|b\d[ivp][23]?|il\d|f\d[dr]?|libro\d|reg_\w+|tipo_\w+|tocca[12])$/;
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
  /* e chi cambia misura allo schermo usa x.schermo, che aspetta che il gioco se ne sia accorto (la scimmia no: cambia a caso apposta) */
  const D2 = new URL('../prove/', import.meta.url), senza = readdirSync(D2).filter((f) => f.endsWith('.mjs') && !['base.mjs', 'scimmia.mjs'].includes(f) && readFileSync(new URL(f, D2), 'utf8').includes('setViewportSize'));
  assert.deepEqual(senza, [], 'cambiano misura senza aspettare il gioco: ' + senza.join(', '));
});
// Su macchine lentissime il browser, finita un'animazione mossa dalla scheda grafica, a volte salta l'ultimo fotogramma: ciò che partiva da invisibile restava invisibile (la pausa, 18 volte su 453). Se nel primo passo cambia anche outline-offset la muove la pagina, e non succede più (lo prova aspetto.mjs)
test('ciò che entra partendo da invisibile lo muove la pagina, non la scheda grafica', () => {
  const css = readFileSync(new URL('../src/stile.css', import.meta.url), 'utf8'), L = [...css.matchAll(/@keyframes (\w+) \{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)].map(([, nome, corpo]) => ({ nome, passi: [...corpo.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2] + ';']) }));
  const nascosto = (d) => /opacity: 0\s*;|scale[XY]?\(0\)/.test(d), passo = (k, re) => k.passi.find(([q]) => re.test(q))?.[1] || '', entra = L.filter((k) => nascosto(passo(k, /^(from|0%)/)) && !nascosto(passo(k, /\bto\b|100%/)));
  assert.ok(entra.length >= 6, 'trovate solo: ' + entra.map((k) => k.nome)); assert.deepEqual(entra.filter((k) => !/outline-offset: [1-9]/.test(passo(k, /^(from|0%)/))).map((k) => k.nome), []);
});
// Le forme di schermo scritte nel brief devono stare nelle liste delle prove. Quella del pieghevole chiuso largo e corto era nel brief e in nessuna prova: lì, nel menu, il tavolo finiva sotto «Gioca»
test('le forme di schermo del brief si provano davvero', () => {
  const leggi = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), coppie = (s, re) => [...s.matchAll(re)].map((m) => [Number(m[1]), Number(m[2])]), forme = coppie(leggi('brief.md').match(/^- Forme da provare.*$/m)[0], /(\d{3,4})×(\d{3,4})/g); assert.ok(forme.length >= 5);
  for (const f of ['prove/aspetto.mjs', 'prove/tavolo.mjs']) { const provate = coppie(leggi(f).match(/MISURE = .*$/m)[0], /'(\d+)x(\d+)'/g); for (const [w, h] of forme) assert.ok(provate.some(([a, b]) => a === w && b <= h && b >= h - 60), `${f} non prova ${w}×${h}`); } // le barre del telefono tolgono una cinquantina di punti d'altezza
});
// su GitHub le prove nel browser sono divise fra più macchine: una prova dimenticata non girerebbe mai, e il giro sarebbe verde lo stesso
test('ogni prova nel browser gira anche su GitHub, una volta sola', () => {
  const prove = readdirSync(new URL('../prove/', import.meta.url)).filter((f) => f.endsWith('.mjs') && !['base.mjs', 'tutte.mjs'].includes(f)).map((f) => f.replace('.mjs', '')).sort();
  const gruppi = readFileSync(new URL('../../../.github/workflows/rollburg.yml', import.meta.url), 'utf8').match(/\n +prove: \[(.+)\]/)[1].split(/[ ,]+/).sort();
  assert.deepEqual(gruppi, prove);
});
// il gioco promette un motore web minimo (capacitor.config.json: sotto quello compare l'avviso di aggiornare). Prometteva la 100, ma i fogli usavano già «:has()», che esiste dalla 105.
// È un elenco di novità, non tutte quelle che esistono: chi usa qualcosa di nuovo che qui manca lo aggiunge. Ogni voce porta un esempio, così si vede che la riconosce
const NOVITA_CSS = [['has', 105, /:has\(/, 'a:has(b){}'], ['@container', 105, /@container\b/, '@container x (width>1px){}'], ['unità d’altezza e larghezza dinamiche', 108, /\d(dv|sv|lv)(h|w|i|b|min|max)\b/, 'a{height:100dvw}'], ['unità lh', 109, /\d(r?lh|r?cap|ric|rex|rch)\b/, 'a{height:2lh}'], ['hyphenate-limit-chars', 109, /hyphenate-limit-chars/, 'a{hyphenate-limit-chars:5}'],
  ['initial-letter', 110, /initial-letter/, 'a{initial-letter:2}'], ['colori nuovi', 111, /\b(color-mix|oklch|oklab|lch|lab|color)\(/, 'a{color:oklch(1 0 0)}'], ['seno e coseno', 111, /(?<![\w-])a?(sin|cos|tan|tan2)\(/, 'a{width:calc(sin(1)*1px)}'], [':nth-child(… of …)', 111, /:nth-(last-)?child\([^)]* of /, 'a:nth-child(2 of .b){}'], ['animation-composition', 112, /animation-composition/, 'a{animation-composition:add}'],
  ['linear() nelle animazioni', 113, /(?<![\w-])linear\(/, 'a{animation-timing-function:linear(0,1)}'], ['image-set() senza prefisso', 113, /(?<![\w-])image-set\(/, 'a{background:image-set(x)}'], ['text-wrap', 114, /text-wrap|white-space-collapse/, 'a{text-wrap:balance}'], ['popover', 114, /:popover-open/, 'a:popover-open{}'], ['animazioni legate allo scorrimento', 115, /(animation|scroll|view)-timeline|animation-range/, 'a{animation-timeline:view()}'],
  ['offset-position', 116, /offset-position/, 'a{offset-position:auto}'], ['@starting-style', 117, /@starting-style|transition-behavior|allow-discrete/, '@starting-style{}'], ['subgrid', 117, /subgrid/, 'a{grid-template-rows:subgrid}'], ['@scope', 118, /@scope\b/, '@scope (a){}'], ['colori derivati', 119, /\((\s*)from\s/, 'a{color:rgb(from red r g b)}'], [':user-invalid', 119, /:user-(in)?valid/, 'a:user-invalid{}'], ['clip-path rect() e xywh()', 119, /clip-path:\s*(rect|xywh|shape)\(/, 'a{clip-path:xywh(0 0 1px 1px)}'],
  ['radici e potenze', 120, /(?<![\w-])(pow|sqrt|hypot|log|exp)\(/, 'a{width:calc(sqrt(4)*1px)}'], [':dir()', 120, /:dir\(/, 'a:dir(rtl){}'], ['mask senza la forma col prefisso accanto', 120, /\{(?![^}]*-webkit-mask)[^}]*(?<![\w-])mask(-\w+)*\s*:/, 'a{mask:none}'], ['scrollbar-color', 121, /scrollbar-(color|width)/, 'a{scrollbar-color:red blue}'], ['field-sizing', 123, /field-sizing/, 'a{field-sizing:content}'], ['light-dark()', 123, /light-dark\(/, 'a{color:light-dark(red,blue)}'], ['ancore', 125, /anchor-name|position-anchor|position-area|@position-try|(?<![\w-])anchor\(/, 'a{anchor-name:--b}'],
  ['round() e mod()', 125, /(?<![\w-])(round|mod|rem)\(/, 'a{width:round(5px,2px)}'], ['font-size-adjust', 127, /font-size-adjust/, 'a{font-size-adjust:.5}'], ['interpolate-size', 129, /interpolate-size|calc-size\(/, 'a{interpolate-size:allow-keywords}'], ['::details-content', 131, /::details-content/, 'a::details-content{}'], ['text-box', 133, /text-box/, 'a{text-box:trim-both cap alphabetic}'], ['if() e @function', 137, /(?<![\w-])if\(|@function\b/, 'a{color:if(x)}']];
const NOVITA_JS = [['findLast', 97, /\.findLast(Index)?\(/, 'a.findLast(f)'], ['toSorted, toReversed, with', 110, /\.(toSorted|toReversed|toSpliced|with)\(/, 'a.with(0, 1)'], ['isWellFormed', 111, /\.(is|to)WellFormed\(/, 's.isWellFormed()'], ['startViewTransition', 111, /startViewTransition\(/, 'document.startViewTransition(f)'], ['popover', 114, /\.(show|hide|toggle)Popover\(/, 'e.showPopover()'], ['scrollend', 114, /['"`]scrollend['"`]/, "a('scrollend')"], ['ArrayBuffer.transfer', 114, /\.transfer(ToFixedLength)?\(/, 'b.transfer()'], ['AbortSignal.any', 116, /AbortSignal\.any\(/, 'AbortSignal.any([])'],
  ['groupBy', 117, /\b(Object|Map)\.groupBy\(/, 'Map.groupBy(a, f)'], ['Promise.withResolvers', 119, /Promise\.withResolvers\(/, 'Promise.withResolvers()'], ['URL.canParse', 120, /URL\.(canParse|parse)\(/, 'URL.canParse(u)'], ['Array.fromAsync', 121, /Array\.fromAsync\(/, 'Array.fromAsync(a)'], ['operazioni fra insiemi', 122, /\.(union|intersection|difference|symmetricDifference|isSubsetOf|isSupersetOf|isDisjointFrom)\(/, 'new Set().union(b)'], ['Iterator', 122, /\bIterator\.|\.(values|keys|entries)\(\)\.(map|filter|take|drop|flatMap|reduce|toArray|forEach|some|every|find)\((?!.*Object)/, 'm.values().map(f)'], ['Promise.try', 128, /Promise\.try\(/, 'Promise.try(f)'],
  ['caretPositionFromPoint', 128, /caretPositionFromPoint\(/, 'document.caretPositionFromPoint(1, 1)'], ['scheduler.yield', 129, /scheduler\.yield\(/, 'scheduler.yield()'], ['Intl.DurationFormat', 129, /Intl\.DurationFormat/, 'new Intl.DurationFormat()'], ['moveBefore', 133, /\.moveBefore\(/, 'e.moveBefore(a, b)'], ['requestClose', 134, /\.requestClose\(/, 'd.requestClose()'], ['Float16Array', 135, /Float16Array|f16round/, 'new Float16Array(1)'], ['RegExp.escape', 136, /RegExp\.escape\(/, 'RegExp.escape(s)'], ['base64 negli elenchi di byte', 140, /\.(to|from)(Base64|Hex)\(/, 'b.toBase64()']];
const dentroUnAltra = (stile) => { const pila = [], L = []; let da = 0; for (let i = 0; i < stile.length; i++) { if (stile[i] === ';') da = i + 1; else if (stile[i] === '{') { const chi = stile.slice(da, i).trim(); if (pila.length && !pila.at(-1).startsWith('@')) L.push(chi); pila.push(chi); da = i + 1; } else if (stile[i] === '}') { pila.pop(); da = i + 1; } } return L; }; // regole scritte dentro altre regole: dalla 112
const novita = (stile, codice) => [...NOVITA_CSS.filter(([, , r]) => r.test(stile)), ...NOVITA_JS.filter(([, , r]) => r.test(codice)), ...(dentroUnAltra(stile).length ? [['regole CSS una dentro l’altra', 112]] : [])].map(([nome, da]) => `${nome} (${da})`);
test('il motore web promesso basta per ciò che il gioco usa', () => {
  for (const [nome, da, , esempio] of NOVITA_CSS) assert.ok(novita(esempio, '').includes(`${nome} (${da})`), 'non la riconosce: ' + nome); for (const [nome, da, , esempio] of NOVITA_JS) assert.ok(novita('', esempio).includes(`${nome} (${da})`), 'non la riconosce: ' + nome); assert.deepEqual(novita('.a{color:red;.b{color:blue}}', ''), ['regole CSS una dentro l’altra (112)']); assert.deepEqual(novita('@media (width:1px){.a{background:linear-gradient(red,blue);transform:rotate(1deg);-webkit-mask:none;mask:none}}', 'a.map(f); s.startsWith(b); Math.round(1)'), []);
  const leggi = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), stile = [leggi('src/stile.css'), ...['src/index.html', 'src/vecchio.html'].flatMap((f) => [...leggi(f).matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]))].join('\n').replace(/\/\*[\s\S]*?\*\//g, ''), codice = readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => leggi('src/' + f)).join('\n');
  const promesso = JSON.parse(leggi('capacitor.config.json')).android.minWebViewVersion, SENZA_DANNI = ['text-wrap (114)']; // «balance» e «pretty»: chi non le conosce va a capo come sempre. Tolte per prova, aspetto e scritte grandi restano a posto
  const usate = novita(stile, codice), troppo = usate.filter((s) => Number(s.match(/\((\d+)\)$/)[1]) > promesso && !SENZA_DANNI.includes(s)); assert.ok(usate.includes('has (105)'), 'legge davvero lo stile del gioco: ' + usate.join(', ')); assert.deepEqual(troppo, []); assert.ok(leggi('strumenti/costruisci.js').includes(`'chrome${promesso}'`), 'il codice si costruisce per lo stesso motore');
});
// una prova che apre i fogli da un elenco scritto a mano non si accorge di quelli che l'elenco non sa: ne mancavano quattro su undici
test('ogni foglio che si può chiudere è nell’elenco che le prove aprono e chiudono', () => {
  const src = new URL('../src/', import.meta.url), punti = [];
  for (const f of readdirSync(src).filter((f) => f.endsWith('.js'))) { const s = readFileSync(new URL(f, src), 'utf8'); for (const m of s.matchAll(/(?<!function )apriFoglio\(/g)) { let k = m.index + m[0].length, p = 1, q = ''; for (; k < s.length && p; k++) { const c = s[k]; if (q) { if (c === '\\') k++; else if (c === q) q = ''; } else if ('\'"`'.includes(c)) q = c; else if (c === '(') p++; else if (c === ')') p--; } const suo = s.slice(m.index + m[0].length, k).replace(/apriFoglio\([\s\S]*$/, ''), coda = s.slice(m.index, k).slice(-160); if (!/chiudibile: false/.test(coda)) punti.push(`${f} ${suo.match(/h\('h2', \{\}, (?:h\('span', \{\}, )?`?(?:\$\{)?t\('?([\w.]+)/)?.[1]}`); } }
  assert.ok(punti.length >= 11, 'i fogli si trovano: ' + punti.length); assert.deepEqual([...new Set(fogli().map((f) => f[1]))].sort(), [...new Set(punti)].sort());
});
