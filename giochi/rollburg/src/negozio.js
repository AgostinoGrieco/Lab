// Il solo acquisto del gioco: 4,99 €, una volta. Nessuna moneta, nessuna scadenza, nessun abbonamento.
// Nell'app parla con App Store e Google Play; nella pagina di prova l'acquisto è finto e viene detto.
import { app, S, clic, apriFoglio, congeda, rifaiPagina } from './app.js';
import { h, icona, bottone, inVista } from './ui.js';
import { t } from './testi.js';
import { M, salva } from './memoria.js';
import { suona } from './suoni.js';
import { nellApp } from './telefono.js';

export const ARTICOLO = 'gioco_completo', DI_PROVA = '4,99 €';
const P = () => (nellApp() ? globalThis.Capacitor?.Plugins?.NativePurchases : null);
let prezzo = '', stato = 'fermo', scriviPrezzo = null; // stato: fermo | sospeso
// Google: comprato davvero solo con purchaseState 1 (0 = in attesa). Apple: valido se non è stato rimborsato.
export const valida = (x) => x?.productIdentifier === ARTICOLO && !x.revocationDate && (x.purchaseState === undefined || x.purchaseState === '1' || x.purchaseState === 'PURCHASED');
// perché un acquisto non è andato: Google lo scrive nel codice («USER_CANCELED»), Apple nel messaggio («User cancelled»)
export function motivo(e) { const s = `${e?.code ?? ''} ${e?.message ?? e}`.toLowerCase(); return /cancel|annull/.test(s) ? 'annullato' : /pending/.test(s) ? 'sospeso' : /already/.test(s) ? 'mio' : 'errore'; }
// appena è suo si vede: la pagina aperta si ridisegna senza lucchetti
const ridisegna = () => { salva(true); if (!app.pagina?.matches('.inizio')) rifaiPagina(); };
function dai(si) { if (si && !M.sbloccato) { M.sbloccato = true; ridisegna(); } return M.sbloccato; }
const elenco = async () => (await P().getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true })).purchases || [];
async function chiediPrezzo() { // si richiede a ogni apertura del foglio: all'avvio poteva mancare la rete
  const N = P(); if (!N || prezzo) return; try { const { products } = await N.getProducts({ productIdentifiers: [ARTICOLO], productType: 'inapp' }); prezzo = products?.find((x) => x.identifier === ARTICOLO)?.priceString || ''; scriviPrezzo?.(); } catch { /* senza prezzo il pulsante lo tace: lo dice lo store prima di far pagare */ }
}

// Un rimborso. Apple toglie l'acquisto da quelli attivi, e solo nella storia completa lo segna con la data: lì si va a vedere, e il gioco si richiude.
// Google lo toglie e basta, ma un elenco vuoto capita anche a chi ha solo cambiato account: nel dubbio il gioco resta aperto.
const reso = (x) => x?.productIdentifier === ARTICOLO && !!x.revocationDate;
async function forseReso() { if (!M.sbloccato || (await elenco()).some(valida)) return; const tutti = (await P().getPurchases({ productType: 'inapp', onlyCurrentEntitlements: false })).purchases || []; if (tutti.some(reso) && !tutti.some(valida)) { M.sbloccato = false; ridisegna(); } }

// All'avvio chi ha già comprato ritrova tutto senza premere niente.
export async function avviaNegozio() {
  const N = P(); if (!N) return; try {
    N.addListener?.('transactionUpdated', (x) => { if (valida(x)) { dai(true); if (stato === 'sospeso') { stato = 'fermo'; S.negozio(); } } else if (reso(x)) forseReso().catch(() => {}); });
    if ((await elenco()).some(valida)) dai(true); else await forseReso();
  } catch { /* senza rete il gioco resta come l'ultima volta */ } chiediPrezzo();
}
export async function compra() {
  const N = P(); if (!N) { if (nellApp()) return 'errore'; dai(true); return 'fatto'; } let e = 'mio'; /* nell'app l'acquisto finto non esiste: se manca il pezzo dei pagamenti non si apre niente */
  try { const x = await N.purchaseProduct({ productIdentifier: ARTICOLO, productType: 'inapp', isConsumable: false }); if (valida(x)) { dai(true); return 'fatto'; } if (x?.purchaseState !== undefined) e = 'sospeso'; } catch (x) { e = motivo(x); }
  if (e === 'sospeso') stato = 'sospeso'; return e !== 'mio' ? e : (await ripristina()) === 'fatto' ? 'fatto' : 'errore'; // «mio»: lo store dice che c'è già, si va a vedere
}
export async function ripristina() { const N = P(); if (!N) return M.sbloccato ? 'fatto' : 'niente'; try { await N.restorePurchases(); return (await elenco()).some(valida) && dai(true) ? 'fatto' : 'niente'; } catch { return 'errore'; } }

S.negozio = (dopo) => {
  scriviPrezzo = null;
  if (M.sbloccato) return apriFoglio([h('div.esito', {}, icona('spunta', 44), h('h2', {}, t('completo')), h('p', {}, t('graziePieno'))), bottone('primo.pieno', t('avanti'), clic(() => { congeda(); dopo?.(); }))]);
  const avviso = h('p.spiega', { hidden: true, role: 'status' }), dici = (s) => { avviso.textContent = s; avviso.hidden = !s; inVista(avviso); };
  const voce = (i, a, b) => h('li', {}, icona(i, 24), h('span', {}, h('b', {}, t(a)), h('small', {}, t(b))));
  const cifra = h('b', { hidden: true }); (scriviPrezzo = () => { cifra.textContent = nellApp() ? prezzo : DI_PROVA; cifra.hidden = !cifra.textContent; })(); chiediPrezzo();
  const arriva = (r, no) => { if (r === 'fatto') { suona('vittoria'); S.negozio(dopo); } else dici(r === 'annullato' ? '' : t(r === 'sospeso' ? 'acqSospeso' : no)); };
  const paga = bottone('primo.pieno.due', [h('span', {}, t('sblocca')), cifra], clic(async () => { paga.disabled = true; dici(''); const r = await compra(); paga.disabled = false; paga.replaceWith(paga); /* su Android restava disegnato premuto: rimesso al suo posto torna su */ arriva(r, 'acqErrore'); }));
  apriFoglio([h('h2', {}, t('giocoCompleto')), h('p', {}, t('unaVolta')),
    h('ul.vantaggi', {}, voce('bandiera', 'v1', 'v1t'), voce('puzzle', 'v2', 'v2t'), voce('calendario', 'v3', 'v3t'), voce('dado', 'v4', 'v4t')), nellApp() ? null : h('p.prova', {}, t('acqFinto')), avviso, paga,
    h('div.sotto', {}, bottone('testuale', t('ripristina'), clic(async () => { const r = await ripristina(); arriva(r, r === 'niente' ? 'ripNiente' : 'ripErrore'); })), bottone('testuale', t('nonOra'), clic(congeda)))], { classe: 'negozio' });
};
