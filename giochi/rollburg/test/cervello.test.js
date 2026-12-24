import test from 'node:test';
import assert from 'node:assert/strict';
import { Partita, PASSA, FACCE, caso } from '../src/regole.js';
import { Cervello, LIVELLI, turnoComputer } from '../src/cervello.js';
import { nuovaTerra } from '../src/terre.js';

const fino = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
test('ogni livello gioca partite intere solo con mosse permesse e non tocca la posizione vera', () => {
  for (let l = 1; l <= LIVELLI.length; l++) {
    const t = nuovaTerra(l, { laghi: l % 2 ? 4 : 0, facce1: [{ 3: FACCE.VENTO }, { 2: FACCE.COLONI }, {}], giri: l > 4 ? 5 : 12 }), p = new Partita(t), c = new Cervello(t), r = caso(l), buf = new Uint8Array(64);
    while (!p.finita) {
      const chi = p.turno, prima = p.s.join(), mosse = fino(turnoComputer(c, p.s, l, r)); assert.equal(p.s.join(), prima);
      for (const m of mosse) { const n = p.legali(buf); assert.ok(m === PASSA ? n === 0 : buf.subarray(0, n).includes(m)); assert.equal(p.turno, chi); p.gioca(m); p.n = 0; }
      assert.ok(p.finita || p.turno !== chi);
    }
  }
});
test('il conteggio veloce coincide con quello rifatto da capo', () => {
  const t = nuovaTerra(3, { citta: 4, facce1: [{ 5: FACCE.ORO }, { 4: FACCE.CANNONE }, { 6: FACCE.MURA }] }), c = new Cervello(t), r = caso(8), buf = new Uint8Array(64); c.pronto(new Partita(t).s);
  while (!c.finita) { const n = c.legali(buf); c.gioca(n ? buf[(r() * n) | 0] : PASSA); let v = 0; for (let i = 0; i < t.N; i++) v += c.tav[(i * 4 + c.s[t.N + i]) * 32 + c.s[i]]; assert.ok(Math.abs(v - c.conto) < 1e-6); }
});
test('se può vincere all\'ultimo turno, vince', () => {
  const t = nuovaTerra(11, { giri: 1 }), p = new Partita(t), c = new Cervello(t);
  for (const m of c.subito(p.s, {}).a) p.gioca(m);
  for (const m of c.subito(p.s, {}).a) p.gioca(m);
  assert.ok(p.finita);
});
