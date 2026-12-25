import test from 'node:test';
import assert from 'node:assert/strict';
import { Partita, Terra, ORIENTA, SOPRA, GIRA, SPECCHIO, FACCE, PASSA, batte, caso, difesa } from '../src/regole.js';
import { terraDaSeme, nuovaTerra } from '../src/terre.js';
import { REGIONI, TERRE, defViaggio, proposte } from '../src/viaggio.js';

const N = 0, E = 1, S = 2, O = 3;
// un dado vero con questa faccia sopra e questa a nord (la faccia a est viene di conseguenza: 4 modi, 1 solo per coppia)
const dado = (s, n) => { const i = ORIENTA.findIndex((o) => o[0] === s && o[1] === n); assert.ok(i >= 0, `dado impossibile ${s}${n}`); return i; };
// campo 3x3 con un dado a testa: comodo per prove precise
const campo = (o1, c1, o2, c2, extra = {}) => new Partita(new Terra({ W: 3, H: 3, dadi: [{ p: 1, c: c1, o: o1, facce: extra.facce }, { p: 2, c: c2, o: o2 }], giri: 3, ...extra }));

test('il dado è un dado vero: 24 posizioni, facce opposte che sommano 7, quattro giri e torna com\'era', () => {
  assert.equal(ORIENTA.length, 24);
  for (let o = 0; o < 24; o++) for (let d = 0; d < 4; d++) {
    let x = o; for (let i = 0; i < 4; i++) x = GIRA[x * 4 + d];
    assert.equal(x, o); assert.equal(GIRA[GIRA[o * 4 + d] * 4 + ((d + 2) & 3)], o);
  }
  // rotolando verso nord sale la faccia che stava a sud
  const o = dado(1, 2), e = ORIENTA[o][2]; assert.equal(SOPRA[GIRA[o * 4 + N]], 5); assert.equal(SOPRA[GIRA[o * 4 + S]], 2); assert.equal(SOPRA[GIRA[o * 4 + E]], 7 - e); assert.equal(SOPRA[GIRA[o * 4 + O]], e);
});
test('batte solo il numero più alto, tranne l\'1 che batte il 6', () => {
  for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) assert.equal(batte(a, b), a > b || (a === 1 && b === 6), `${a} contro ${b}`);
});
test('fonda, cresce, passa e conquista', () => {
  const o = dado(1, 2), est = ORIENTA[o][2], p = campo(o, 7, dado(2, 1), 1);
  let ev = []; p.gioca(O, ev);                                 // verso ovest esce la faccia est
  assert.deepEqual(ev.map((e) => e.t), ['rotola', 'fonda']); assert.equal(p.numero(6), est); assert.equal(p.padrone(6), 1);
  ev = []; p.gioca(E, ev);                                     // torna indietro: di nuovo 1, il paese da 1 resta 1
  assert.deepEqual(ev.map((e) => e.t), ['rotola']); assert.equal(p.numero(7), 1);
  const q = campo(o, 7, dado(2, 1), 1, { paesi: [[6, 2, est], [4, 2, 4]] });
  ev = []; q.gioca(O, ev); assert.deepEqual(ev.map((e) => e.t), ['rotola', 'passa']); assert.equal(q.padrone(6), 2, 'numero uguale: non si conquista');
  ev = []; q.gioca(E, []); q.gioca(N, ev); assert.equal(ev[1].t, 'conquista'); assert.equal(q.numero(4), 5); assert.equal(q.presi, 1);
});
test('un dado battuto torna a casa e non sparisce', () => {
  const p = campo(dado(1, 2), 4, dado(2, 1), 1);
  assert.equal(p.sopra(1), 2);
  const buf = new Uint8Array(16), n = p.legali(buf); assert.ok(buf.subarray(0, n).includes(N)); // esce 5: batte il 2
  p.gioca(N, []); assert.equal(p.battuti, 1); assert.notEqual(p.casella(1), 1); assert.equal(p.occ[p.casella(1)], 1); assert.equal(p.padrone(1), 1);
});
test('non si entra su un dado rivale con un numero uguale o più basso', () => {
  const buf = new Uint8Array(16);
  const p = campo(dado(1, 5), 4, dado(2, 1), 1); let n = p.legali(buf); assert.ok(!buf.subarray(0, n).includes(N), 'esce 2 contro 2');
  const q = campo(dado(1, 5), 4, dado(3, 1), 1); n = q.legali(buf); assert.ok(!buf.subarray(0, n).includes(N), 'esce 2 contro 3');
  const r = campo(dado(2, 6), 4, dado(6, 2), 1); n = r.legali(buf); assert.ok(buf.subarray(0, n).includes(N), 'l\'1 batte il 6');
});
test('tre rotolamenti a turno, dodici giri, e la partita finisce sempre', () => {
  for (let g = 0; g < 40; g++) {
    const t = nuovaTerra(g + 1, { laghi: (g % 4) * 2, citta: (g % 3) * 2 }), p = new Partita(t), r = caso(g), buf = new Uint8Array(64); let turni = 1, chi = p.turno, passi = 0;
    while (!p.finita) { const n = p.legali(buf); p.gioca(n ? buf[(r() * n) | 0] : PASSA); if (++passi > 1000) assert.fail('non finisce'); if (p.turno !== chi) { chi = p.turno; turni++; } }
    assert.ok(turni === 24 || turni === 25); const [a, b] = p.punti(); assert.ok(a + b <= t.N * 3); assert.notEqual(p.vincitore(), 0);
  }
});
test('annullare rimette tutto com\'era, anche con le facce speciali', () => {
  const r = caso(5), segni = Object.values(FACCE).filter(Boolean);
  for (let g = 0; g < 60; g++) {
    const f = () => Array.from({ length: 3 }, () => ({ [1 + ((r() * 6) | 0)]: segni[(r() * segni.length) | 0], [1 + ((r() * 6) | 0)]: segni[(r() * segni.length) | 0] }));
    const p = new Partita(nuovaTerra(g + 1, { facce1: f(), facce2: f(), laghi: 2, liberi: 2 })), buf = new Uint8Array(64);
    while (!p.finita) {
      const n = p.legali(buf), s = p.s.join(), h = p.impronta, occ = p.occ.join(), m = p.n;
      for (let i = 0; i < n; i++) { p.gioca(buf[i]); p.annulla(m); assert.equal(p.s.join(), s); assert.equal(p.impronta, h); assert.equal(p.occ.join(), occ); }
      p.gioca(n ? buf[(r() * n) | 0] : PASSA); if (p.n > 6000) p.n = 0;
      for (let k = 0; k < p.t.D; k++) assert.equal(p.occ[p.casella(k)], k); // due dadi non stanno mai sulla stessa casella
      for (let c = 0; c < p.t.N; c++) { assert.ok(p.numero(c) <= 6); if (p.padrone(c)) assert.ok(p.numero(c) >= 1); assert.ok(!p.t.acqua[c] || !p.s[c]); }
    }
  }
});
test('terre simmetriche: girando il tavolo di mezzo giro non cambia niente', () => {
  for (let g = 1; g < 80; g++) {
    const d = terraDaSeme(g, { laghi: 4, citta: 4, liberi: 2 }), n = d.W * d.H, a = new Set(d.acqua);
    for (const i of a) assert.ok(a.has(n - 1 - i));
    const c = new Map(d.citta); for (const [i, v] of c) assert.equal(c.get(n - 1 - i), v);
    for (let k = 0; k < 3; k++) { assert.equal(d.dadi[k + 3].c, n - 1 - d.dadi[k].c); assert.equal(d.dadi[k + 3].o, SPECCHIO[d.dadi[k].o]); assert.ok(!a.has(d.dadi[k].c)); }
  }
});
test('ogni faccia speciale fa quello che promette', () => {
  const prova = (z, prepara) => { const o = dado(1, 2), p = new Partita(new Terra({ W: 3, H: 4, dadi: [{ p: 1, c: 10, o, facce: { 5: z } }, { p: 2, c: 0, o: dado(2, 1) }], paesi: prepara || [], giri: 4 })), ev = []; p.gioca(N, ev); return { p, ev }; };
  { const { p } = prova(FACCE.MURA); assert.equal(p.segni(7) & 1, 1); }
  { const { p } = prova(FACCE.ORO); assert.equal(p.segni(7) & 2, 2); assert.deepEqual(p.punti()[0], 3); }
  { const { p } = prova(FACCE.COLONI); assert.equal(p.s[4], 9); assert.equal(p.s[6], 9); assert.equal(p.s[8], 9); }
  { const { p } = prova(FACCE.CANNONE, [[4, 2, 1], [6, 2, 5], [8, 1, 3]]); assert.equal(p.s[4], 0); assert.equal(p.numero(6), 4); assert.equal(p.numero(8), 3); }
  { const { p } = prova(FACCE.BANDIERA, [[4, 1, 6], [6, 1, 2], [8, 2, 3]]); assert.equal(p.numero(4), 6); assert.equal(p.numero(6), 3); assert.equal(p.numero(8), 3); }
  { const { p } = prova(FACCE.SPIA, [[7, 2, 6]]); assert.equal(p.padrone(7), 1); assert.equal(p.numero(7), 5); }
  { const { p } = prova(FACCE.VENTO); assert.equal(p.azioni, 2, 'su una casella vuota il vento non spinge'); }
  { const { p } = prova(FACCE.VENTO, [[7, 1, 2]]); assert.equal(p.azioni, 3); p.gioca(S); p.gioca(N); assert.equal(p.azioni, 1, 'il vento spinge una volta sola per turno'); }
  // le mura: un 4 si difende come un 5, un 3 come un 4; quando il paese cambia padrone le mura spariscono
  { const { p } = prova(FACCE.NIENTE, [[7, 2, 4, 1]]); assert.equal(p.padrone(7), 2); assert.equal(p.segni(7), 1); }
  { const { p } = prova(FACCE.NIENTE, [[7, 2, 3, 1]]); assert.equal(p.padrone(7), 1); assert.equal(p.segni(7), 0); }
  { const { p, ev } = prova(FACCE.CANNONE, [[6, 2, 4, 1]]); assert.equal(p.numero(6), 4); assert.equal(p.segni(6), 0); assert.ok(ev.some((e) => e.t === 'crollaMura')); }
  assert.equal(difesa(5, 1), 6); assert.equal(difesa(6, 1), 6); assert.equal(difesa(5, 2), 5);
});

test('una città vale tre paesi e ha sempre le mura, anche quando cambia padrone', () => {
  const prova = (paesi, z = 0) => { const p = new Partita(new Terra({ W: 3, H: 4, citta: [[7, 3], [4, 3]], dadi: [{ p: 1, c: 10, o: dado(1, 2), facce: { 5: z } }, { p: 2, c: 0, o: dado(2, 1) }], paesi, giri: 4 })), ev = []; p.gioca(N, ev); return p; };
  { const p = prova([]); assert.equal(p.numero(7), 5); assert.equal(p.segni(7), 1); assert.equal(p.punti()[0], 4); }
  { const p = prova([[7, 2, 4]]); assert.equal(p.padrone(7), 2, 'il 5 non prende una città da 4: con le mura si difende come un 5'); assert.equal(p.segni(7), 1); assert.equal(p.punti()[1], 4); }
  { const p = prova([[7, 2, 3]]); assert.equal(p.padrone(7), 1); assert.equal(p.segni(7), 1, 'chi la prende si tiene le mura'); p.annulla(0); assert.equal(p.padrone(7), 2); assert.equal(p.segni(7), 1); }
  { const p = prova([], FACCE.COLONI); assert.equal(p.s[4], 9); assert.equal(p.segni(4), 1); }
  { const p = prova([[4, 2, 4]], FACCE.CANNONE); assert.equal(p.numero(4), 4); assert.equal(p.segni(4), 0, 'il cannone butta giù prima le mura'); }
});

// chi disegna il tavolo vede solo gli eventi: se a un evento manca qualcosa, il tavolo mostra una partita diversa da quella vera (era così per le mura delle città appena fondate)
test('gli eventi di una mossa bastano a ridisegnare il tavolo', () => {
  const B = new Uint8Array(64), r = caso(5); let mosse = 0;
  for (let g = 0; g < 3; g++) for (let R = 0; R < REGIONI.length; R++) for (let i = 0; i < TERRE; i++) {
    const mie = []; for (let j = 0; j < i; j++) mie.push(proposte(R, j + 1, mie)[(r() * 3) | 0]); const p = new Partita(new Terra(defViaggio(R, i, mie).def)), { N: n, D } = p.t, C = Array.from({ length: n }, (_, c) => [p.padrone(c), p.numero(c), p.segni(c)]), L = Array.from({ length: D }, (_, k) => p.casella(k));
    while (!p.finita) {
      const q = p.legali(B), ev = []; p.gioca(q ? B[(r() * q) | 0] : PASSA, ev); p.n = 0; mosse++;
      for (const e of ev) { const v = C[e.c]; if (e.t === 'rotola') L[e.k] = e.a; else if (e.t === 'batte') L[e.q] = e.a; else if (['fonda', 'conquista', 'cresce'].includes(e.t)) C[e.c] = [e.p, e.n, e.f ?? v[2]]; else if (e.t === 'cala') v[1] = e.n; else if (e.t === 'sparisce') v[0] = v[1] = 0; else if (e.t === 'crollaMura') v[2] &= 2; else if (e.t === 'mura') v[2] |= 1; else if (e.t === 'oro') v[2] |= 2; }
      assert.deepEqual(C, Array.from({ length: n }, (_, c) => [p.padrone(c), p.numero(c), p.segni(c)]), `${REGIONI[R].id} ${i + 1}: ${JSON.stringify(ev)}`); assert.deepEqual(L, Array.from({ length: D }, (_, k) => p.casella(k)));
    }
  }
  assert.ok(mosse > 5000, `${mosse} mosse`);
});
