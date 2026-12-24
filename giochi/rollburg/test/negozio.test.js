// L'acquisto, con un finto negozio che risponde come @capgo/native-purchases: Google mette il motivo nel codice, Apple nel messaggio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { compra, ripristina, avviaNegozio, valida, motivo, ARTICOLO } from '../src/negozio.js';
import { M } from '../src/memoria.js';
import { S } from '../src/app.js';
import { RICETTE_PER_PROVA } from '../src/suoni.js';

const errore = (message, code) => Object.assign(new Error(message), code ? { code } : {}), mio = { productIdentifier: ARTICOLO, purchaseState: '1' };
function negozio({ acquista, miei = [], rete = true, prodotti } = {}) {
  M.sbloccato = false; const via = (x) => async (...a) => { if (!rete) throw errore('Billing service unavailable.', 'BILLING_SETUP_FAILED'); return x(...a); }, st = { miei };
  globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { NativePurchases: { addListener: (_, f) => { st.avvisa = f; }, getPurchases: via(() => ({ purchases: st.miei })), getProducts: via(() => ({ products: prodotti ?? [{ identifier: ARTICOLO, priceString: '$4.99' }] })), restorePurchases: via(() => {}), purchaseProduct: via(() => acquista(st)) } } }; return st;
}
let aperti = 0; S.negozio = () => { aperti++; };
const lancia = (m, c) => () => { throw errore(m, c); };

test('acquisto: riuscito, annullato, in attesa, già fatto, fallito', async () => {
  negozio({ acquista: () => mio }); assert.equal(await compra(), 'fatto'); assert.equal(M.sbloccato, true);
  negozio({ acquista: () => ({ productIdentifier: ARTICOLO, transactionId: 'x' }) }); assert.equal(await compra(), 'fatto', 'Apple non manda lo stato');
  for (const [m, c] of [['Purchase is not purchased', 'USER_CANCELED'], ['User cancelled']]) { negozio({ acquista: lancia(m, c) }); assert.equal(await compra(), 'annullato', m); assert.equal(M.sbloccato, false); }
  for (const [m, c] of [['Purchase is pending', 'PURCHASE_PENDING'], ['Transaction pending']]) { negozio({ acquista: lancia(m, c) }); assert.equal(await compra(), 'sospeso', m); assert.equal(M.sbloccato, false); }
  negozio({ acquista: () => ({ ...mio, purchaseState: '0' }) }); assert.equal(await compra(), 'sospeso'); assert.equal(M.sbloccato, false);
  negozio({ acquista: lancia('Purchase is not purchased', 'ITEM_ALREADY_OWNED'), miei: [mio] }); assert.equal(await compra(), 'fatto', 'chi ha già pagato non resta fuori'); assert.equal(M.sbloccato, true);
  negozio({ acquista: lancia('Purchase is not purchased', 'ITEM_ALREADY_OWNED') }); assert.equal(await compra(), 'errore'); assert.equal(M.sbloccato, false);
  negozio({ acquista: lancia('Purchase is not purchased', 'NETWORK_ERROR') }); assert.equal(await compra(), 'errore'); assert.equal(M.sbloccato, false);
  negozio({ acquista: () => mio, rete: false }); assert.equal(await compra(), 'errore'); assert.equal(M.sbloccato, false); assert.equal(motivo('strano'), 'errore');
});

test('chi ha comprato lo ritrova: all’avvio, col tasto, e quando la conferma arriva dopo', async () => {
  negozio({ miei: [mio] }); await avviaNegozio(); assert.equal(M.sbloccato, true);
  negozio({ miei: [mio] }); assert.equal(await ripristina(), 'fatto'); assert.equal(M.sbloccato, true);
  negozio(); assert.equal(await ripristina(), 'niente'); negozio({ rete: false }); assert.equal(await ripristina(), 'errore'); assert.equal(M.sbloccato, false);
  negozio({ acquista: lancia('Purchase is pending', 'PURCHASE_PENDING') }); assert.equal(await compra(), 'sospeso'); aperti = 0;
  const st = negozio(); await avviaNegozio(); st.avvisa({ productIdentifier: 'altro', purchaseState: '1' }); assert.equal(M.sbloccato, false); st.avvisa({ ...mio, purchaseState: '0' }); assert.equal(M.sbloccato, false); st.avvisa(mio); assert.equal(M.sbloccato, true); assert.equal(aperti, 1, 'a pagamento confermato lo dice una volta sola'); st.avvisa(mio); assert.equal(aperti, 1);
});

test('senza rete, o con un elenco vuoto, chi ha comprato non perde niente; un rimborso di Apple richiude', async () => {
  for (const o of [{ rete: false }, {}]) { negozio(o); M.sbloccato = true; await avviaNegozio(); assert.equal(M.sbloccato, true); }
  negozio({ miei: [{ productIdentifier: ARTICOLO, revocationDate: '2027-01-02' }] }); M.sbloccato = true; await avviaNegozio(); assert.equal(M.sbloccato, false);
  assert.equal(valida({ ...mio, revocationDate: '2027-01-02' }), false); assert.equal(valida({ productIdentifier: 'altro' }), false); delete globalThis.Capacitor; M.sbloccato = false;
});

test('ogni suono chiamato dal gioco esiste', () => {
  const dir = new URL('../src/', import.meta.url); let n = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'suoni.js')) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/suona\??\.?\('([a-z]+)'/g)) { n++; assert.ok(RICETTE_PER_PROVA[m[1]] || (m[1] === 'fonda' && [1, 2, 3, 4, 5, 6].every((i) => RICETTE_PER_PROVA['fonda' + i])), `${f}: il suono «${m[1]}» non esiste`); }
  assert.ok(n > 15, 'trovati ' + n);
});
