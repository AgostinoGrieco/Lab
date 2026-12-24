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
      for (const m of mosse) { const n = p.legali(buf); assert.ok(m === PASSA || buf.subarray(0, n).includes(m)); assert.equal(p.turno, chi); p.gioca(m); p.n = 0; }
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

// quante volte per partita succede una cosa a chi gioca con quel livello, contro un avversario medio senza abitudini
function abitudini(L, n) {
  const q = { turni: 0, unDado: 0, fonda: 0, battuti: 0, passi: 0, bordo: 0, centro: 0, nati: 0, alti: 0 }, medio = { svista: 0.35, viste: 24 };
  for (let i = 0; i < n; i++) {
    const t = nuovaTerra(900 + i, { laghi: 2 }), p = new Partita(t), io = new Cervello(t), lui = new Cervello(t), r = caso(77 + i), mio = 1 + (i & 1);
    while (!p.finita) {
      const tocca = p.turno === mio, ev = [], usati = new Set(); for (const m of fino(turnoComputer(tocca ? io : lui, p.s, tocca ? L : medio, r))) { if (m !== PASSA) usati.add(m >> 2); p.gioca(m, ev); p.n = 0; }
      if (!tocca) continue; q.turni++; q.unDado += usati.size === 1;
      for (const e of ev) {
        q.fonda += e.t === 'fonda'; q.battuti += e.t === 'batte'; if (['fonda', 'conquista', 'cresce'].includes(e.t)) { q.nati++; q.alti += e.n > 4; }
        if (e.t === 'rotola') { const x = e.a % t.W, y = (e.a / t.W) | 0; q.passi++; q.bordo += !x || !y || x === t.W - 1 || y === t.H - 1; q.centro += Math.abs(x - (t.W - 1) / 2) <= 1 && Math.abs(y - (t.H - 1) / 2) <= 1; }
      }
    }
  }
  return q;
}
test('ogni avversario fa davvero quello che dice la sua descrizione', () => {
  const prove = { 2: [(q) => q.bordo / q.passi, 1.15], 3: [(q) => q.unDado / q.turni, 1.4], 4: [(q) => -q.fonda / q.turni, 0.88], 5: [(q) => q.battuti / q.turni, 1.2], 6: [(q) => q.centro / q.passi, 1.2], 7: [(q) => q.alti / q.nati, 1.05] };
  for (const l in prove) { const L = LIVELLI[l - 1], [f, volte] = prove[l], n = l > 6 ? 16 : l > 5 ? 30 : 40, a = f(abitudini(L, n)), b = f(abitudini({ ...L, modo: undefined }, n)); assert.ok(a > b * volte, `livello ${l} (${L.modo}): ${a.toFixed(2)} contro ${b.toFixed(2)}`); }
});
test('per fare a modo suo nessuno rinuncia a una vittoria', () => {
  let viste = 0;
  for (let i = 0; i < 40; i++) {
    const t = nuovaTerra(300 + i, { laghi: 2, giri: 4 }), p = new Partita(t), c = new Cervello(t), r = caso(i);
    while (p.giro < 3 && !p.finita) for (const m of fino(turnoComputer(c, p.s, { svista: 1, viste: 6 }, r))) { p.gioca(m); p.n = 0; }
    while (!p.finita) { // ultimo giro: se una fine di turno vince, la trova anche chi ha un suo modo di giocare
      const chi = p.turno, neutro = c.subito(p.s, {}); if (neutro.v > 5e4) { viste++; for (const L of LIVELLI) if (L.modo) assert.ok(c.subito(p.s, { modo: L.modo }).v > 5e4, L.modo); }
      for (const m of neutro.a) { p.gioca(m); p.n = 0; } assert.ok(p.finita || p.turno !== chi);
    }
  }
  assert.ok(viste > 5, 'vittorie viste: ' + viste);
});
