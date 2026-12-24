// Dopo la partita: la mossa sfuggita, da rivedere sul tavolo o da rigiocare. E le statistiche.
import { app, S, clic, apriTavolo, mostraPagina, compare } from './app.js';
import { h, icona, bottone, stellina } from './ui.js';
import { t } from './testi.js';
import { M } from './memoria.js';
import { Partita, PASSA } from './regole.js';
import { rivedi } from './analisi.js';
import { LIVELLI } from './cervello.js';
import { stima, probabilita } from './forza.js';
import { SQUADRE } from './scena.js';
import { volto } from './volti.js';
import { NOMI_LIBRI, stelleLibro } from './schede.js';
import { REGIONI, TERRE } from './viaggio.js';
import { statoRegione } from './mappa.js';

const fotogramma = () => new Promise((ok) => requestAnimationFrame(ok));
// riquadro da mettere nel foglio di fine partita: si riempie da solo quando il conto è pronto
export function riquadroSfuggita(e) {
  let z = null; const T = app.tavolo, vita = T.vita, testo = h('p', {}, t('cercoSf')), nome = h('span', {}, t(e.mio ? 'tuaPartita' : 'sfuggita')) /* chi ha vinto non legge per prima cosa che ha sbagliato */, conti = h('div.confronto', { 'aria-hidden': 'true' }, riga('laTua', ['–', '–'], T.io), riga('laMigliore', ['–', '–'], T.io));
  const vedi = bottone('secondo', t('mostrami'), clic(() => mostra(T, z)), { disabled: true }), qui = bottone('secondo', t('daQui'), clic(() => { const parte = e.mosse.slice(0, z.da); apriTavolo(T, { ...e.cfg, tipo: 'prova', origine: e.cfg.origine || e.cfg.tipo, salva: false, parte }, parte); }), { disabled: true }), tasti = h('div.bottoni', {}, vedi, qui);
  const el = h('section.sfuggita', { 'aria-busy': 'true' }, h('h3', {}, icona('lampada', 20), nome), testo, conti, tasti); // ha già la sua misura: il foglio non salta quando arriva la risposta
  (async () => {
    const g = rivedi(T.terra, e.mosse, T.io); let x; await app.scena.pausa(500);
    do { const q = performance.now(); do x = g.next(); while (!x.done && performance.now() - q < 7); if (!x.done) await fotogramma(); if (!el.isConnected && T.vita !== vita) return; } while (!x.done);
    z = x.value; el.removeAttribute('aria-busy'); if (!z) { nome.textContent = t('sfuggitaNo'); testo.textContent = t('nessunaSf'); conti.remove(); tasti.remove(); T.saluta(); return; } // il foglio è più corto: il tavolo si riprende il posto
    if (e.mio) nome.textContent = t('ancoraMeglio'); testo.textContent = t(e.mio ? 'sfMeglio' : z.decisivo ? 'sfDecisiva' : 'sfuggitaT', z.giro + 1, z.paesi); if (e.mio || z.decisivo) { conti.remove(); T.saluta(); } /* chi ha vinto 15 a 15 non capirebbe un «14 a 15» come consiglio */ else { conti.removeAttribute('aria-hidden'); conti.replaceChildren(riga('laTua', z.conLaTua, T.io), riga('laMigliore', z.conQuesta, T.io)); } vedi.disabled = qui.disabled = false;
  })(); return el;
}
const riga = (nome, [miei, suoi], io) => h('div', {}, h('span', {}, t(nome)), h('b', {}, h('i.gettone.g' + io), String(miei)), h('b', {}, String(suoi), h('i.gettone.g' + (3 - io))));
// il foglio del risultato si abbassa per guardare il tavolo, e torna su con un tocco o col tasto indietro del telefono
function abbassa(T, prima) {
  const W = app.foglio, f = W.querySelector('.foglio'), b = bottone('primo.ritorno', t('tornaEsito'), clic(() => W.torna())); f.hidden = true; T.scopri(); W.append(b); compare();
  W.torna = () => { W.torna = null; b.remove(); prima?.(); f.hidden = false; T.saluta(); compare(); }; return W;
}
export const guardaTavolo = () => { abbassa(app.tavolo); };
// durante la ripetizione il tavolo mostra la partita di allora: barra e numeri compresi. Un tocco la affretta; alla fine resta com'è, finché non si torna al risultato
async function mostra(T, z) {
  const vita = T.vita, sc = app.scena, vera = T.p, p = new Partita(T.terra), aggiorna = () => { T.aggiorna(); T.mostraCifre(); }; let basta = false;
  const W = abbassa(T, () => { basta = true; T.ripete = false; sc.finisciSubito(); sc.velocita = 1; T.dici(''); sc.segna([]); T.p = vera; sc.allinea(vera); aggiorna(); }), qui = () => !basta && T.vita === vita && app.foglio === W;
  p.carica(z.s); T.p = p; T.ripete = true; sc.finisciSubito(); sc.velocita = 1; sc.allinea(p); aggiorna(); T.dici(t('eriQui', z.giro + 1)); sc.segna([]); await sc.pausa(1100);
  for (const m of z.meglio) { if (!qui()) return; if (m === PASSA) break; const k = m >> 2, ev = []; sc.segna([{ c: p.casella(k), colore: SQUADRE[T.io].ui }]); sc.solleva(k, true); await sc.pausa(420); if (!qui()) return; sc.segna([]); sc.pose[k].alto = 0; p.gioca(m, ev); p.n = 0; T.togliCifre(ev); await sc.racconta(ev, p, 420); if (!qui()) return; aggiorna(); await sc.pausa(360); }
  if (!qui()) return; sc.velocita = 1; T.ripete = false; T.dici(t('cosiMeglio'));
}

S.statistiche = () => {
  app.tavolo.esci(); app.enigma.esci(); const F = stima(M.forzaDati), tot = Object.values(M.giocate).reduce((a, b) => a + b, 0), corpo = h('div.corpo', {});
  corpo.append(h('section.scheda.forza', {}, h('h3', {}, t('forza')), F ? h('div.numerone', {}, h('b', {}, String(F.forza)), h('span', {}, '± ' + F.errore)) : null, h('p', {}, F ? t('forzaT', Math.round(100 * probabilita(F.forza, vicino(F.forza))), t('con' + vicino(F.forza))) : t('forzaNo')), F ? h('p.sottile', {}, t('forzaSolo')) : null));
  corpo.append(h('section.scheda', {}, h('h3', {}, t('libera')), h('div.righe', {}, LIVELLI.map(({ id: l }) => { const g = M.giocate[l] || 0, v = M.vinte[l] || 0; return h('div.rigaS', {}, volto(l, g && v * 2 < g ? 'felice' : 'normale', 39), h('span', {}, t('l' + l)), h('div.barra2', {}, h('i', { style: { width: g ? (100 * v) / g + '%' : '0' } })), h('b', {}, g ? `${v}/${g}` : '–')); }))));
  const st = NOMI_LIBRI.map((_, l) => stelleLibro(l)), terre = REGIONI.reduce((a, _, r) => a + (statoRegione(r).giro ? TERRE : statoRegione(r).passo), 0), giorni = Object.values(M.giorni);
  corpo.append(h('section.caselle3', {}, dato(terre + '/40', 'terreVinte'), dato([stellina(20), String(st.reduce((a, b) => a + b, 0))], 'rompicapo'), dato(String(giorni.length), giorni.length === 1 ? 'sfidaFatta' : 'sfideFatte')));
  void tot; mostraPagina(h('section.pagina.elenco', {}, h('header.barra', {}, bottone('tondo', icona('indietro'), clic(() => S.inizio()), { 'aria-label': t('indietro') }), h('h2', {}, t('statistiche'))), corpo));
};
const dato = (n, k) => h('div', {}, h('b', {}, n), h('span', {}, t(k)));
const vicino = (f) => LIVELLI.map((x) => x.id).reduce((a, l) => (Math.abs(probabilita(f, l) - 0.5) < Math.abs(probabilita(f, a) - 0.5) ? l : a), 1);
