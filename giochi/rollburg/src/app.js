// Ciò che le schermate hanno in comune: tavoli, pagine, fogli.
import { h } from './ui.js';
import * as suoni from './suoni.js';

export const app = { scena: null, tavolo: null, enigma: null, pagina: null, rifai: null, foglio: null, radice: null, vetrina: 0 };
export const S = {}; // le schermate, per nome
export const seme = () => 1 + Math.floor(Math.random() * 1e9);
export const clic = (fn) => (e) => { suoni.sveglia(); suoni.suona('tasto'); fn(e); };
// telefono in orizzontale: comandi ai lati, il tavolo prende tutta l'altezza
export const coricato = () => matchMedia('(orientation: landscape) and (max-height: 560px)').matches;
export function chiudiFoglio() { app.foglio?.remove(); app.foglio = null; }
// la partita dimostrativa vive solo dietro il menu: sotto le altre pagine non si vede, e terrebbe acceso il telefono per niente
export function mostraPagina(el, rifai = null) { chiudiFoglio(); if (el && !el.classList.contains('inizio')) spegniVetrina(); app.pagina?.remove(); app.pagina = el; app.rifai = rifai; if (el) app.radice.append(el); }
// la stessa pagina, ridisegnata dov'era: dopo un acquisto, o quando comincia un giorno nuovo
export function rifaiPagina() { if (!app.rifai || (app.foglio && !app.foglio.querySelector('.negozio'))) return; const dove = () => app.pagina.querySelector('.corpo') || app.pagina, y = dove().scrollTop; app.rifai(); dove().scrollTop = y; }
export function apriFoglio(contenuto, { velo = true, chiudibile = true, classe = '' } = {}) {
  chiudiFoglio(); const tutto = [contenuto].flat(9).filter(Boolean); let n = tutto.length; while (n > 1 && tutto[n - 1].matches('.primo, .secondo, .bottoni, .sotto')) n--; // i tasti finali restano sempre in vista
  const f = h('div.foglio' + (classe ? '.' + classe : ''), { role: 'dialog', 'aria-modal': 'true' }, h('div.scorre', {}, tutto.slice(0, n)), n < tutto.length ? h('div.fondo', {}, tutto.slice(n)) : null);
  app.foglio = h('div', {}, velo && h('div.velo', { on: { click: () => chiudibile && chiudiFoglio() } }), f); app.foglio.chiudibile = chiudibile; app.radice.append(app.foglio); return f;
}
export function spegniVetrina() { app.vetrina++; app.scena.finisciSubito(); app.scena.velocita = 1; }
export function apriTavolo(quale, cfg, mosse) { spegniVetrina(); mostraPagina(null); suoni.sveglia(); (quale === app.tavolo ? app.enigma : app.tavolo).esci(); return quale.inizia(cfg, mosse); }
export const inGioco = () => (!app.tavolo.radice.hidden ? app.tavolo : !app.enigma.radice.hidden ? app.enigma : null);
