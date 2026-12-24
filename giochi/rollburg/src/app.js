// Ciò che le schermate hanno in comune: tavoli, pagine, fogli.
import { h } from './ui.js';
import * as suoni from './suoni.js';

export const app = { scena: null, tavolo: null, enigma: null, pagina: null, foglio: null, radice: null, vetrina: 0 };
export const S = {}; // le schermate, per nome
export const seme = () => 1 + Math.floor(Math.random() * 1e9);
export const clic = (fn) => (e) => { suoni.sveglia(); suoni.suona('tasto'); fn(e); };
export function chiudiFoglio() { app.foglio?.remove(); app.foglio = null; }
export function mostraPagina(el) { chiudiFoglio(); app.pagina?.remove(); app.pagina = el; if (el) app.radice.append(el); }
export function apriFoglio(contenuto, { velo = true, chiudibile = true, classe = '' } = {}) {
  chiudiFoglio(); const f = h('div.foglio' + (classe ? '.' + classe : ''), { role: 'dialog', 'aria-modal': 'true' }, contenuto);
  app.foglio = h('div', {}, velo && h('div.velo', { on: { click: () => chiudibile && chiudiFoglio() } }), f); app.foglio.chiudibile = chiudibile; app.radice.append(app.foglio); return f;
}
export function spegniVetrina() { app.vetrina++; app.scena.finisciSubito(); app.scena.velocita = 1; }
export function apriTavolo(quale, cfg, mosse) { spegniVetrina(); mostraPagina(null); suoni.sveglia(); (quale === app.tavolo ? app.enigma : app.tavolo).esci(); return quale.inizia(cfg, mosse); }
export const inGioco = () => (!app.tavolo.radice.hidden ? app.tavolo : !app.enigma.radice.hidden ? app.enigma : null);
