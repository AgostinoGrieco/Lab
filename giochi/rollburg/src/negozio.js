// Il solo acquisto del gioco: 4,99 €, una volta. Nessuna moneta, nessuna scadenza, nessun abbonamento.
// Nell'app parla con App Store e Google Play; nella pagina di prova l'acquisto è finto e viene detto.
import { app, S, clic, apriFoglio, chiudiFoglio } from './app.js';
import { h, icona, bottone } from './ui.js';
import { t } from './testi.js';
import { M, salva } from './memoria.js';
import { suona } from './suoni.js';
import { nellApp } from './telefono.js';

export const ARTICOLO = 'gioco_completo';
const P = () => (nellApp() ? globalThis.Capacitor?.Plugins?.NativePurchases : null);
let prezzo = '', stato = 'fermo'; // fermo | sospeso
// Google: comprato davvero solo con purchaseState 1 (0 = in attesa). Apple: valido se non è stato rimborsato.
export const valida = (x) => x?.productIdentifier === ARTICOLO && !x.revocationDate && (x.purchaseState === undefined || x.purchaseState === '1' || x.purchaseState === 'PURCHASED');
function dai(si) { if (si && !M.sbloccato) { M.sbloccato = true; salva(true); } return M.sbloccato; }
const elenco = async () => (await P().getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true })).purchases || [];

// all'avvio: chi ha già comprato ritrova tutto senza premere niente; un rimborso chiude soltanto se lo store risponde davvero
export async function avviaNegozio() {
  const N = P(); if (!N) return; try {
    N.addListener?.('transactionUpdated', (x) => { if (valida(x)) { dai(true); if (stato === 'sospeso') { stato = 'fermo'; S.negozio(); } } });
    const L = await elenco(), mio = L.some(valida); if (mio) dai(true); else if (M.sbloccato && L.some((x) => x.productIdentifier === ARTICOLO && x.revocationDate)) { M.sbloccato = false; salva(true); }
    const { products } = await N.getProducts({ productIdentifiers: [ARTICOLO], productType: 'inapp' }); prezzo = products?.[0]?.priceString || '';
  } catch { /* senza rete il gioco resta come l'ultima volta */ }
}
export async function compra() {
  const N = P(); if (!N) { dai(true); return 'fatto'; }
  try { const x = await N.purchaseProduct({ productIdentifier: ARTICOLO, productType: 'inapp', isConsumable: false }); if (valida(x)) { dai(true); return 'fatto'; } if (x?.purchaseState !== undefined) { stato = 'sospeso'; return 'sospeso'; } return (await elenco()).some(valida) && dai(true) ? 'fatto' : 'errore'; }
  catch (e) { const s = String(e?.message || e).toLowerCase(); if (s.includes('cancel') || s.includes('annull')) return 'annullato'; if (s.includes('pending')) { stato = 'sospeso'; return 'sospeso'; } if (s.includes('already')) { dai(true); return 'fatto'; } return 'errore'; }
}
export async function ripristina() { const N = P(); if (!N) return M.sbloccato ? 'fatto' : 'niente'; try { await N.restorePurchases(); return (await elenco()).some(valida) && dai(true) ? 'fatto' : 'niente'; } catch { return 'errore'; } }

S.negozio = (dopo) => {
  if (M.sbloccato) return apriFoglio([h('div.esito', {}, icona('spunta', 44), h('h2', {}, t('completo')), h('p', {}, t('graziePieno'))), bottone('primo.pieno', t('avanti'), clic(() => { chiudiFoglio(); dopo?.(); }))]);
  const avviso = h('p.spiega', { hidden: true, role: 'status' }), dici = (s) => { avviso.textContent = s; avviso.hidden = false; };
  const voce = (i, a, b) => h('li', {}, icona(i, 24), h('span', {}, h('b', {}, t(a)), h('small', {}, t(b))));
  const paga = bottone('primo.pieno.due', [h('span', {}, t('sblocca')), h('b', {}, prezzo || '4,99 €')], clic(async () => {
    paga.disabled = true; const r = await compra(); paga.disabled = false; if (r === 'fatto') { suona('vinci'); S.negozio(dopo); } else if (r !== 'annullato') dici(t(r === 'sospeso' ? 'acqSospeso' : 'acqErrore')); }));
  apriFoglio([h('h2', {}, t('giocoCompleto')), h('p', {}, t('unaVolta')),
    h('ul.vantaggi', {}, voce('bandiera', 'v1', 'v1t'), voce('puzzle', 'v2', 'v2t'), voce('calendario', 'v3', 'v3t'), voce('dado', 'v4', 'v4t')), nellApp() ? null : h('p.prova', {}, t('acqFinto')), avviso, paga,
    h('div.sotto', {}, bottone('testuale', t('ripristina'), clic(async () => { const r = await ripristina(); if (r === 'fatto') S.negozio(dopo); else dici(t(r === 'niente' ? 'ripNiente' : 'acqErrore')); })), bottone('testuale', t('nonOra'), clic(chiudiFoglio)))], { classe: 'negozio' });
};
