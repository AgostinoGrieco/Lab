// Ciò che le schermate hanno in comune: tavoli, pagine, fogli.
import { h, bottone, icona } from './ui.js';
import { t } from './testi.js';
import { M } from './memoria.js';
import { Partita, Terra } from './regole.js';
import * as suoni from './suoni.js';

export const app = { scena: null, tavolo: null, enigma: null, pagina: null, rifai: null, daRifare: false, foglio: null, radice: null, vetrina: 0 };
export const S = {}; // le schermate, per nome
export const seme = () => 1 + Math.floor(Math.random() * 1e9);
export const clic = (fn) => (e) => { suoni.sveglia(); suoni.suona('tasto'); fn(e); };
// Due tocchi in fretta: il secondo cade su ciò che è appena comparso, e «Rompicapo» due volte apriva la pagina dell'acquisto. Lo stesso a chi tocca il tavolo mentre il risultato sale da solo.
// Per meno di mezzo secondo ciò che è nuovo non risponde, a meno che il dito non si sia spostato: chi sa già dove andare non aspetta. L'ora è quella del tocco, così vale anche se il telefono era occupato
const dito = { x: -99, y: -99, dentro: false, vale: true }, nuovo = { t: -1e9, solo: false };
app.nuovo = nuovo; // lo leggono le prove, per toccare quando toccherebbe una persona
export const compare = () => { nuovo.t = performance.now(); nuovo.solo = !dito.dentro; };
export function ascoltaDito() {
  addEventListener('pointerdown', (e) => {
    if (!e.isTrusted) return; dito.vale = e.timeStamp - nuovo.t > 400 || (!nuovo.solo && Math.hypot(e.clientX - dito.x, e.clientY - dito.y) > 40);
    if (dito.vale) { dito.x = e.clientX; dito.y = e.clientY; } else e.stopPropagation();
  }, true);
  addEventListener('click', (e) => { if (!dito.vale && e.detail) { e.stopPropagation(); e.preventDefault(); return; } dito.dentro = true; setTimeout(() => { dito.dentro = false; }); }, true);
}
// telefono in orizzontale: comandi ai lati, il tavolo prende tutta l'altezza
export const coricato = () => matchMedia('(orientation: landscape) and (min-width: 560px) and (max-height: 560px), (orientation: landscape) and (min-width: 520px) and (max-height: 360px)').matches;
export function chiudiFoglio() { if (app.foglio) compare(); app.foglio?.remove(); app.foglio = null; }
// chi gioca chiude il foglio (un tasto, il fondo scuro, il tasto indietro). Sopra un tavolo finito torna il risultato, che altrimenti non si leggerebbe più; durante la festa arriva da solo. Se la pagina aspettava di aggiornarsi lo fa adesso
export function congeda() { chiudiFoglio(); const T = inGioco(); if (T?.fase === 'finita') { if (T.esito) T.finita(T.esito); } else if (app.daRifare) rifaiPagina(); }
// la partita dimostrativa vive solo dietro il menu: sotto le altre pagine non si vede, e terrebbe acceso il telefono per niente
export function mostraPagina(el, rifai = null) { chiudiFoglio(); if (el && !el.classList.contains('inizio')) spegniVetrina(); app.pagina?.remove(); app.pagina = el; app.rifai = rifai; app.daRifare = false; if (el) app.radice.append(el); segui(el?.querySelector('.corpo')); compare(); }
// girando il telefono o aprendo un pieghevole una pagina lunga cambia altezza, e chi leggeva si ritroverebbe altrove. Mentre scorre si tiene a mente che cosa c'è a metà schermo (e se la regione guardata era quella con l'invito a giocare), poi si torna lì
const posti = new WeakMap();
const misureDi = (c) => c.clientWidth + 'x' + c.clientHeight;
function aMetaSchermo(c) {
  const q = c.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, lontano = (z) => 1e4 * Math.max(0, z.top - y, y - z.bottom) + Math.max(0, z.left - x, x - z.right); let e = c;
  while (e === c || !e.matches('button')) { let k = null, m = Infinity; for (const f of e.children) { const z = f.getBoundingClientRect(); if (z.height && f.tagName !== 'CANVAS' /* la mappa lo ridisegna: non è più lo stesso */ && lontano(z) < m) { m = lontano(z); k = f; } } if (!k || (m >= 1e4 && e !== c)) break; e = k; }
  const z = e.getBoundingClientRect(), via = c.querySelector('.via'), v = via?.getBoundingClientRect(), r = via?.closest('section').getBoundingClientRect(), intero = (k) => k.top >= q.top && k.bottom <= q.bottom; return { largo: misureDi(c), e, parte: (y - z.top) / z.height, invito: !!v && intero(v) && (intero(r) || (r.top <= y && r.bottom >= y)) };
}
function segui(c) { c?.addEventListener('scroll', () => { const P = posti.get(c); if (!P || P.largo === misureDi(c)) posti.set(c, aMetaSchermo(c)); }, { passive: true }); }
export function ritrova() {
  for (const c of document.querySelectorAll('.pagina .corpo, .foglio .scorre')) { const P = posti.get(c); if (P && P.largo !== misureDi(c)) { if (P.invito && app.pagina?.centra) app.pagina.centra(); else if (P.e.isConnected) { const q = c.getBoundingClientRect(), z = P.e.getBoundingClientRect(); c.scrollTop += z.top + P.parte * z.height - q.top - q.height / 2; } } if (P) posti.set(c, { ...aMetaSchermo(c), ...(P.invito && { invito: true }) }); }
}
// la stessa pagina, ridisegnata dov'era: dopo un acquisto, o quando comincia un giorno nuovo. Sotto un foglio aperto aspetta che lo si chiuda
export function rifaiPagina() { if (!app.rifai) return; if (app.foglio && !app.foglio.querySelector('.negozio')) { app.daRifare = true; return; } const dove = () => app.pagina.querySelector('.corpo') || app.pagina, y = dove().scrollTop; app.rifai(); dove().scrollTop = y; }
// `croce`: per i fogli che non hanno un tasto per tornare indietro. Che basti toccare fuori non lo sa chi gioca
export function apriFoglio(contenuto, { velo = true, chiudibile = true, classe = '', croce = false } = {}) {
  chiudiFoglio(); const tutto = [contenuto].flat(9).filter(Boolean); let n = tutto.length; while (n > 1 && tutto[n - 1].matches('.primo, .secondo, .bottoni, .sotto')) n--; // i tasti finali restano sempre in vista
  const f = h('div.foglio' + (classe ? '.' + classe : ''), { role: 'dialog', 'aria-modal': 'true' }, h('div.scorre', {}, tutto.slice(0, n)), n < tutto.length ? h('div.fondo', {}, tutto.slice(n)) : null);
  segui(f.firstElementChild); if (croce) f.firstElementChild.append(bottone('tondo.croce', icona('chiudi', 22), clic(congeda), { 'aria-label': t('chiudi') }));
  app.foglio = h('div', {}, velo && h('div.velo', { on: { click: () => chiudibile && congeda() } }), f); app.foglio.chiudibile = chiudibile; app.radice.append(app.foglio); compare(); return f;
}
export function spegniVetrina() { app.vetrina++; app.scena.finisciSubito(); app.scena.velocita = 1; app.scena.ospite.siede(0); }
// a che giro è la partita lasciata a metà; 0 se non c'è o se non ha ancora un giro intero
export function giroAMeta() { const x = M.partita; if (!x) return 0; const p = new Partita(new Terra(x.cfg.def)); for (const m of x.mosse) { p.gioca(m); p.n = 0; } return p.giro && Math.min(p.giro + 1, x.cfg.def.giri); }
export function apriTavolo(quale, cfg, mosse, aperte) {
  const giro = quale === app.tavolo && cfg.salva !== false && !mosse && giroAMeta(); // una partita cominciata non sparisce perché se ne apre un'altra: prima si chiede
  if (giro) { const x = M.partita.cfg; return void apriFoglio([h('h2', {}, t('aMeta')), h('p', {}, t('aMetaT', t(x.livello ? 'con' + x.livello : 'due'), giro, x.def.giri)), h('div.bottoni', {}, bottone('secondo', t('altraPartita'), clic(() => { M.partita = null; apriTavolo(quale, cfg); })), bottone('primo', t('riprendiQuella'), clic(() => S.riprendi())))], { croce: true }); }
  spegniVetrina(); mostraPagina(null); suoni.sveglia(); (quale === app.tavolo ? app.enigma : app.tavolo).esci(); return quale.inizia(cfg, mosse, aperte);
}
export const inGioco = () => (!app.tavolo.radice.hidden ? app.tavolo : !app.enigma.radice.hidden ? app.enigma : null);
