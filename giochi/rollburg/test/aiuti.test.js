// Gli aiuti non devono mai dire il falso: un aiuto sbagliato è peggio di nessun aiuto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Partita, PASSA, caso } from '../src/regole.js';
import { Cervello, turnoComputer } from '../src/cervello.js';
import { nuovaTerra } from '../src/terre.js';
import { REGIONI, defViaggio, proposte } from '../src/viaggio.js';
import { pericoli, risposta, arrivi, anteprima } from '../src/aiuti.js';
import { rivedi, turni } from '../src/analisi.js';
import { Terra, FACCE } from '../src/regole.js';

const fino = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
// una posizione vera: una terra del Viaggio con le sue facce, giocata a caso per qualche turno
function posizione(seme) {
  const r = caso(seme), R = (r() * REGIONI.length) | 0, i = (r() * 8) | 0, mie = []; for (let j = 0; j < i; j++) { const P = proposte(R, j + 1, mie, 0); mie.push(P[(r() * P.length) | 0]); }
  const t = new Terra(defViaggio(R, i, mie).def), p = new Partita(t), buf = new Uint8Array(64), passi = 6 + ((r() * 40) | 0);
  for (let k = 0; k < passi && !p.finita; k++) { const n = p.legali(buf), m = n ? buf[(r() * n) | 0] : PASSA; p.gioca(m); if (p.finita) { p.annulla(p.n - 1); break; } p.n = 0; } return p;
}
// la stessa domanda fatta nel modo più lento e più sicuro: provare davvero ogni fila di rotolamenti del rivale, senza scorciatoie
function perdibili(p0, io) {
  const p = new Partita(p0.t), r = new Set(); p.carica(p0.s); if (p.turno === io && !p.finita) p.gioca(PASSA); if (p.finita) return r; const chi = p.turno, miei = []; for (let c = 0; c < p.t.N; c++) if (p.padrone(c) === io) miei.push(c);
  (function giu(q) { const buf = new Uint8Array(64), n = q.legali(buf); for (let i = 0; i < n; i++) { const x = new Partita(q.t); x.carica(q.s); x.gioca(buf[i]); for (const c of miei) if (x.padrone(c) !== io) r.add(c); if (x.turno === chi && !x.finita) giu(x); } })(p); return r;
}
test('i pericoli accesi sul tavolo sono tutti veri e non ne manca nessuno, anche con le facce forgiate', () => {
  let accesi = 0; for (let s = 1; s <= 40; s++) { const p = posizione(s), io = p.turno, a = [...pericoli(p, io)].sort((x, y) => x - y), b = [...perdibili(p, io)].sort((x, y) => x - y); assert.deepEqual(a, b, `posizione ${s}`); accesi += a.length; }
  assert.ok(accesi > 40, 'le posizioni di prova devono contenere pericoli veri');
});
test('il Cannone del rivale cancella i paesi da 1 vicini: anche quelli sono in pericolo', () => {
  let cancellati = 0; for (let s = 1000; s < 1400 && cancellati < 5; s++) { const p = posizione(s), io = p.turno; if (![...p.t.simboli].includes(FACCE.CANNONE)) continue; const acceso = pericoli(p, io), q = new Partita(p.t); q.carica(p.s); q.gioca(PASSA); if (q.finita) continue; const chi = q.turno;
    (function giu(z) { const buf = new Uint8Array(64), n = z.legali(buf); for (let i = 0; i < n; i++) { const x = new Partita(z.t); x.carica(z.s); x.gioca(buf[i]); for (let c = 0; c < p.t.N; c++) if (p.padrone(c) === io && x.padrone(c) === 0) { cancellati++; assert.ok(acceso.has(c), `posizione ${s}: il paese ${c} sparisce col Cannone e non è acceso`); } if (x.turno === chi && !x.finita) giu(x); } })(q); }
  assert.ok(cancellati >= 5, 'nelle posizioni di prova il Cannone deve cancellare qualcosa');
});
test('«può prenderti fino a N paesi» non supera mai i paesi in pericolo', () => {
  for (let s = 100; s < 160; s++) { const p = posizione(s), io = p.turno, q = new Partita(p.t); q.carica(p.s); q.gioca(PASSA); if (q.finita) continue; const { toglie } = risposta(q); let tutti = 0; for (const c of pericoli(p, io)) tutti += p.t.valore[c]; assert.ok(toglie <= tutti, `posizione ${s}: ${toglie} > ${tutti}`); if (tutti) assert.ok(toglie > 0, `posizione ${s}: pericoli accesi ma la frase dice zero`); }
});
test('un numero acceso prende davvero un paese o batte davvero un dado', () => {
  let visti = 0; for (let s = 200; s < 340; s++) { const p = posizione(s), io = p.turno; for (let k = 0; k < p.t.D; k++) { if (p.di(k) !== io) continue; for (const [c, m] of arrivi(p, k)) { if (!m.presa) continue; visti++;
    const q = new Partita(p.t); q.carica(p.s); const eraDado = p.occ[c] >= 0 && p.di(p.occ[c]) !== io, eraSuo = p.padrone(c) === 3 - io; for (const d of m.via) { const a = anteprima(q, k, d); assert.ok(a && a.tipo !== 'mio' && a.tipo !== 'chiuso'); q.gioca(k * 4 + d); } assert.ok(eraDado || eraSuo || q.padrone(c) === io, `posizione ${s}, casella ${c}`); assert.ok(eraDado || q.padrone(c) === io, `posizione ${s}: il numero acceso sulla casella ${c} non prende`); } } }
  assert.ok(visti > 100, 'le posizioni di prova devono avere numeri accesi');
});
test('il rivale non risponde sempre uguale: la stessa posizione, partite diverse', () => {
  for (const livello of [4, 5, 6, 7, 8]) { let diverse = 0; for (let s = 0; s < 4; s++) { const t = nuovaTerra(70 + s), c = new Cervello(t), p = new Partita(t), risposte = new Set(); for (let k = 0; k < 8; k++) risposte.add(fino(turnoComputer(c, p.s, livello, caso(1000 * k + 7))).join()); if (risposte.size > 1) diverse++; } assert.ok(diverse >= 2, `il livello ${livello} fa sempre la stessa mossa`); }
});
test('la mossa sfuggita: i conti mostrati si possono rifare sul tavolo', () => {
  let trovate = 0; for (let s = 0; s < 14; s++) { const t = nuovaTerra(300 + s, { giri: 8 }), p = new Partita(t), c = new Cervello(t), r = caso(s), mosse = []; while (!p.finita) for (const m of fino(turnoComputer(c, p.s, p.turno === 1 ? 2 : 6, r))) { mosse.push(m); p.gioca(m); p.n = 0; }
    const x = fino(rivedi(t, mosse, 1, { mosse: 12 })); if (!x) continue; trovate++; const d = ([a, b]) => a - b; if (!x.decisivo) assert.ok(d(x.conQuesta) > d(x.conLaTua), 'la mossa proposta deve rendere di più'); assert.equal(d(x.conQuesta) - d(x.conLaTua), x.paesi);
    if (!x.decisivo) { const L = turni(t, mosse), qui = L.findIndex((y) => y.da === x.da), q = new Partita(t); if (L[qui + 2]) q.carica(L[qui + 2].s); else q.carica(p.s); assert.ok(d(x.conQuesta) > d(q.punti()), 'non si chiama occasione persa quella che è andata meglio del previsto'); }
    // rifaccio il turno e la risposta più dura: devono uscire gli stessi paesi scritti nel foglio
    for (const [piano, scritto] of [[x.m, x.conLaTua], [x.meglio, x.conQuesta]]) { const q = new Partita(t); q.carica(x.s); for (const m of piano) { if (q.finita || q.turno !== 1) break; q.gioca(m); } if (q.finita) { assert.deepEqual(q.punti(), scritto); continue; } let meglio = null; const chi = q.turno; (function giu(z) { const [a, b] = z.punti(); if (!meglio || b - a > meglio[1] - meglio[0]) meglio = [a, b]; if (z.turno !== chi || z.finita) return; const buf = new Uint8Array(64), n = z.legali(buf); for (let i = 0; i < n; i++) { const y = new Partita(t); y.carica(z.s); y.gioca(buf[i]); giu(y); } })(q); assert.equal(meglio[1] - meglio[0], scritto[1] - scritto[0]); } }
  assert.ok(trovate >= 3, 'chi gioca male deve sentirsi dire qualcosa');
});
