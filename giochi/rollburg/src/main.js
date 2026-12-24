// Avvio del gioco e schermate.
import { Scena, AMBIENTI } from './scena.js';
import { Tavolo } from './tavolo.js';
import { Partita, Terra } from './regole.js';
import { Cervello, LIVELLI } from './cervello.js';
import { terraDaSeme } from './terre.js';
import { h, icona, bottone } from './ui.js';
import { t, usaLingua, linguaOra, linguaTelefono } from './testi.js';
import { apri, M, salva, azzera } from './memoria.js';
import * as suoni from './suoni.js';
import { deposito, ascoltaIndietro, ascoltaPausa, accendiVibra } from './telefono.js';

const radice = document.getElementById('radice'), canvas = document.getElementById('campo');
let scena, tavolo, pagina = null, foglio = null, vetrina = 0;
const seme = () => 1 + Math.floor(Math.random() * 1e9);
const S = {}; // schermate, per nome

function mostraPagina(el) { chiudiFoglio(); pagina?.remove(); pagina = el; if (el) radice.append(el); }
export function apriFoglio(contenuto, { velo = true, chiudibile = true, classe = '' } = {}) {
  chiudiFoglio(); const f = h('div.foglio' + (classe ? '.' + classe : ''), { role: 'dialog', 'aria-modal': 'true' }, contenuto);
  foglio = h('div', {}, velo && h('div.velo', { on: { click: () => chiudibile && chiudiFoglio() } }), f); foglio.chiudibile = chiudibile; radice.append(foglio); return f;
}
export function chiudiFoglio() { foglio?.remove(); foglio = null; }
const clic = (fn) => () => { suoni.sveglia(); suoni.suona('tasto'); fn(); };
const interruttore = (nome, valore, cambia) => { const b = h('button.riga-imp', { type: 'button', role: 'switch', 'aria-checked': String(valore), on: { click: () => { valore = !valore; b.setAttribute('aria-checked', String(valore)); cambia(valore); suoni.suona('tasto'); } } }, nome, h('i.levetta')); return b; };

// ---------- inizio, con una partita vera che si gioca da sola dietro
S.inizio = () => {
  tavolo.esci(); const el = h('section.pagina.inizio', {},
    h('div.testata', {}, h('h1', {}, t('titolo')), h('p', {}, t('motto'))),
    bottone('tondo.angolo', icona('ingranaggio'), clic(() => S.impostazioni()), { 'aria-label': t('impostazioni'), style: { right: 'var(--dx)' } }),
    h('div.piede', {}, bottone('primo', M.partita ? t('riprendi') : t('gioca'), clic(() => (M.partita ? S.riprendi() : S.libera()))),
      bottone('voce', [icona('dado'), h('span', {}, t('libera'))], clic(() => S.libera())), bottone('voce', [icona('due'), h('span', {}, t('due'))], clic(() => S.due()))));
  mostraPagina(el); const p = el.querySelector('.piede').getBoundingClientRect(), a = el.querySelector('.testata').getBoundingClientRect(); accendiVetrina(a.bottom, scena.hh - p.top);
};
async function accendiVetrina(su, giu) {
  const mia = ++vetrina; let g = 0; const nomi = Object.keys(AMBIENTI);
  while (mia === vetrina) {
    const s = 4 + g * 7, te = new Terra(terraDaSeme(s, { laghi: g % 2 ? 4 : 2, citta: 0, giri: 10 })), p = new Partita(te), c = new Cervello(te), buf = []; for (let i = 0; i < 9; i++) for (const m of c.subito(p.s, LIVELLI[3]).a) { p.gioca(m); p.n = 0; }
    scena.mostra(te, nomi[g % nomi.length], s); scena.inquadra({ su: su + 6, giu: giu + 10, lato: 14 }); scena.allinea(p); await scena.pausa(1500);
    while (mia === vetrina && !p.finita) for (const m of c.subito(p.s, LIVELLI[3]).a) { buf.length = 0; p.gioca(m, buf); p.n = 0; await scena.racconta([...buf], p, 420); if (mia !== vetrina) return; await scena.pausa(620); if (mia !== vetrina) return; }
    await scena.pausa(2600); g++;
  }
}
const spegniVetrina = () => { vetrina++; scena.finisciSubito(); };

// ---------- partite
function gioca(cfg, mosse) { spegniVetrina(); mostraPagina(null); suoni.sveglia(); tavolo.inizia(cfg, mosse); }
S.riprendi = () => gioca(M.partita.cfg, M.partita.mosse);
S.libera = () => {
  let liv = M.ultimoLivello, terra = M.ultimaTerra || 'prato'; const nomi = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'], tipi = { prato: {}, laguna: { laghi: 4 }, duna: { citta: 4 } };
  const lv = h('div.scelte', {}, nomi.map((n, i) => bottone('scelta', [h('span', {}, t(n)), h('span.fine', {}, M.giocate[i + 1] ? `${M.vinte[i + 1] || 0}/${M.giocate[i + 1]}` : '')], () => { liv = i + 1; segna(); suoni.suona('tasto'); }))), tr = h('div.file', {}, Object.keys(tipi).map((k) => bottone('scelta', t(k), () => { terra = k; segna(); suoni.suona('tasto'); })));
  const segna = () => { [...lv.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === liv))); [...tr.children].forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(tipi)[i] === terra))); }; segna();
  apriFoglio([h('h2', {}, t('libera')), h('div', {}, h('div.etichetta', {}, t('livello')), lv), h('div', {}, h('div.etichetta', {}, t('terra')), tr), bottone('primo.pieno', t('gioca'), clic(() => { M.ultimoLivello = liv; M.ultimaTerra = terra; const s = seme(), comincia = (M.volte = (M.volte || 0) + 1) % 2 ? 1 : 2; gioca({ tipo: 'libera', livello: liv, seme: s, ambiente: terra, def: terraDaSeme(s, { ...tipi[terra], comincia, spareggio: comincia }) }); }))]);
};
S.due = () => { const s = seme(); gioca({ tipo: 'due', livello: 0, seme: s, ambiente: 'prato', def: terraDaSeme(s) }); };
S.pausa = () => {
  const cfg = tavolo.cfg; apriFoglio([h('h2', {}, t('pausa')), h('div', {}, impostazioniComuni()), h('div.colonna', {}, bottone('primo.pieno', t('continua'), clic(chiudiFoglio)), h('div.bottoni', {}, bottone('secondo', t('ricomincia'), clic(() => { chiudiFoglio(); gioca(cfg); })), bottone('secondo', t('casa'), clic(() => S.inizio()))))]);
};
function impostazioniComuni() {
  return [interruttore(t('suoni'), M.suoni, (v) => { M.suoni = v; suoni.accendi(v); }), interruttore(t('vibrazione'), M.vibra, (v) => { M.vibra = v; accendiVibra(v); }), interruttore(t('automatico'), M.auto, (v) => { M.auto = v; }), interruttore(t('cifre'), M.cifre, (v) => { M.cifre = v; tavolo.mostraCifre(); }), interruttore(t('riduci'), scena.riduci, (v) => { M.riduci = v; applica(); })];
}
S.impostazioni = () => { const altra = linguaOra() === 'it' ? 'en' : 'it'; apriFoglio([h('h2', {}, t('impostazioni')), h('div', {}, impostazioniComuni(), h('button.riga-imp', { type: 'button', on: { click: clic(() => { M.lingua = altra; usaLingua(altra); rifai(); }) } }, t('lingua'), h('b', {}, linguaOra() === 'it' ? 'Italiano' : 'English'))), bottone('secondo.pieno', t('chiudi'), clic(chiudiFoglio))]); };

// ---------- fine partita
function esito({ vince, mio, punti, cfg }) {
  if (cfg.livello) { M.giocate[cfg.livello] = (M.giocate[cfg.livello] || 0) + 1; if (mio) M.vinte[cfg.livello] = (M.vinte[cfg.livello] || 0) + 1; } M.partita = null; salva();
  const d = Math.abs(punti[0] - punti[1]), titolo = cfg.livello ? (mio ? t('vinto') : t('perso')) : t('vinceP', t(vince === 1 ? 'cobalto' : 'ambra'));
  apriFoglio([h('div.esito', {}, h('h2', {}, titolo), h('p', {}, d === 0 ? t('aPari') : d === 1 ? t('distaccoUno') : t('distacco', d))), h('div.tabellone', {}, h('span', {}, h('i.gettone.g1'), punti[0]), h('u', {}, '–'), h('span', {}, punti[1], h('i.gettone.g2'))), h('div.bottoni', {}, bottone('secondo', t('casa'), clic(() => S.inizio())), bottone('primo', t('ancora'), clic(() => { const s = seme(), comincia = 3 - (cfg.def.comincia || 1); gioca({ ...cfg, seme: s, def: terraDaSeme(s, { laghi: cfg.def.acqua.length, citta: cfg.def.citta.length, comincia, spareggio: comincia }) }); })))], { velo: false, chiudibile: false });
}

function applica() { const r = M.riduci ?? matchMedia('(prefers-reduced-motion: reduce)').matches; scena.riduci = r; document.body.classList.toggle('piano', r); }
function rifai() { const dentro = !tavolo.radice.hidden; tavolo.radice.remove(); tavolo.esci(); tavolo = nuovoTavolo(); if (!dentro) S.inizio(); }
const nuovoTavolo = () => new Tavolo(scena, radice, { finita: esito, pausa: () => S.pausa() });
function misura() { scena.misura(innerWidth, innerHeight); if (!tavolo.radice.hidden) tavolo.misura(); else if (pagina?.classList.contains('inizio')) { const p = pagina.querySelector('.piede').getBoundingClientRect(), a = pagina.querySelector('.testata').getBoundingClientRect(); scena.inquadra({ su: a.bottom + 6, giu: scena.hh - p.top + 10, lato: 14 }); } }

(async () => {
  await apri(deposito()); usaLingua(M.lingua || linguaTelefono()); suoni.accendi(M.suoni); accendiVibra(M.vibra);
  await Promise.all(['600 20px Titolo', '700 17px Testo'].map((f) => document.fonts.load(f).catch(() => {})));
  scena = new Scena(canvas); scena.suona = (n, x) => { if (!tavolo.radice.hidden) suoni.suona(n, x); }; applica(); tavolo = nuovoTavolo(); scena.w = innerWidth; scena.hh = innerHeight; scena.misura(innerWidth, innerHeight);
  addEventListener('resize', misura); addEventListener('orientationchange', () => setTimeout(misura, 250)); document.addEventListener('contextmenu', (e) => e.preventDefault());
  ascoltaPausa(() => { if (!tavolo.radice.hidden) salva(true); }); ascoltaIndietro(() => { if (foglio?.chiudibile) { chiudiFoglio(); return true; } if (!tavolo.radice.hidden) { foglio ? S.inizio() : S.pausa(); return true; } return false; });
  globalThis.__gioco = { scena, get tavolo() { return tavolo; }, S, M, azzera }; S.inizio(); document.documentElement.dataset.pronto = '1';
})();
