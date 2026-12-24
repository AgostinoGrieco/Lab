// Il salvataggio: una partita a metà si ritrova uguale, un salvataggio rovinato non blocca il gioco, chi ha comprato non perde l'acquisto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Partita, Terra, REGOLE } from '../src/regole.js';
import { Cervello, LIVELLI } from '../src/cervello.js';
import { terraLibera } from '../src/libere.js';

const CHIAVE = 'rollburg-1', posto = (inizio = {}) => { const m = new Map(Object.entries(inizio)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
let n = 0; const memoria = () => import(`../src/memoria.js?${++n}`); // ogni volta come se il gioco fosse appena partito
const attimo = (ms = 200) => new Promise((ok) => setTimeout(ok, ms));

test('una partita chiusa a metà si riapre identica, in ogni terra', async () => {
  for (const tipo of ['prato', 'laguna', 'duna']) {
    globalThis.localStorage = posto(); const x = terraLibera(tipo, 1, tipo === 'duna' ? [{ 5: 3 }, { 3: 1 }, { 4: 2 }] : null), te = new Terra(x.def), p = new Partita(te), c = new Cervello(te), mosse = [];
    while (p.giro < 5) for (const m of c.subito(p.s, LIVELLI[2]).a) { p.gioca(m); p.n = 0; mosse.push(m); }
    const a = await memoria(); await a.apri(); a.M.partita = { regole: REGOLE, cfg: { tipo: 'libera', livello: 3, ...x }, mosse }; await attimo();
    const b = await memoria(); await b.apri(); const s = b.M.partita, q = new Partita(new Terra(s.cfg.def)); for (const m of s.mosse) { q.gioca(m); q.n = 0; }
    assert.deepEqual([...q.s], [...p.s], tipo); assert.deepEqual(q.punti(), p.punti()); assert.equal(q.turno, p.turno); assert.equal(s.regole, REGOLE);
  }
});

test('salvataggi rovinati, vuoti o di un’altra versione: si parte lo stesso', async () => {
  for (const s of ['', '{', 'null', '[]', '{"v":2,"lezioni":5}', '{"v":1,"viaggio":null,"fucina":null}']) { globalThis.localStorage = posto({ [CHIAVE]: s }); const a = await memoria(); await a.apri(); assert.equal(a.M.lezioni, 0, s); assert.equal(a.M.sbloccato, false, s); assert.ok(a.M.viaggio && a.M.fucina, 'mancano dati di base con ' + s); }
  globalThis.localStorage = { getItem() { throw new Error('negato'); }, setItem() { throw new Error('negato'); } }; const a = await memoria(); await a.apri(); a.M.lezioni = 3; await attimo(); assert.equal(a.M.lezioni, 3, 'memoria negata: si gioca, ma non si salva');
});

test('ciò che si aggiunge dopo ha un valore anche nei salvataggi vecchi', async () => {
  globalThis.localStorage = posto({ [CHIAVE]: '{"v":1,"lezioni":5,"vinte":{"2":4}}' }); const a = await memoria(); await a.apri();
  assert.equal(a.M.lezioni, 5); assert.equal(a.M.vinte[2], 4); assert.equal(a.M.suoni, true); assert.equal(a.M.fucina.length, 3);
});

test('cancellare tutto non toglie l’acquisto né la lingua', async () => {
  globalThis.localStorage = posto(); const a = await memoria(); await a.apri(); Object.assign(a.M, { sbloccato: true, lingua: 'en', lezioni: 5, vinte: { 3: 9 } }); a.azzera();
  const b = await memoria(); await b.apri(); assert.equal(b.M.sbloccato, true); assert.equal(b.M.lingua, 'en'); assert.equal(b.M.lezioni, 0); assert.deepEqual(b.M.vinte, {});
});

test('nell’app si salva nel deposito del telefono e si legge da lì', async () => {
  globalThis.localStorage = posto(); const D = new Map(), dep = { leggi: async (k) => D.get(k) ?? null, scrivi: (k, v) => D.set(k, v) }; const a = await memoria(); await a.apri(dep); a.M.lezioni = 4; a.salva(true);
  globalThis.localStorage = posto(); const b = await memoria(); await b.apri(dep); assert.equal(b.M.lezioni, 4, 'il deposito basta anche se la pagina ha perso la sua memoria');
});
