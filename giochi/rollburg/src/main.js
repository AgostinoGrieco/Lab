// Avvio del gioco, menu, partite libere, impostazioni.
import { Scena, AMBIENTI } from './scena.js';
import { Tavolo, battuta } from './tavolo.js';
import { Enigma } from './enigma.js';
import { Partita, Terra, REGOLE } from './regole.js';
import { Cervello, LIVELLI } from './cervello.js';
import { terraDaSeme, TIPI } from './terre.js';
import { terraLibera } from './libere.js';
import { h, icona, bottone, colonne, inVista } from './ui.js';
import { t, usaLingua, linguaOra, linguaTelefono } from './testi.js';
import { apri, M, salva, azzera, effimera } from './memoria.js';
import * as suoni from './suoni.js';
import { deposito, ascoltaBordi, ascoltaIndietro, ascoltaPausa, ascoltaRitorno, accendiVibra, colStrisce, sgombra, strisce } from './telefono.js';
import { app, S, clic, apriFoglio, chiudiFoglio, congeda, mostraPagina, rifaiPagina, apriTavolo, inGioco, coricato, giroAMeta, ascoltaDito, ritrova } from './app.js';
import { esitoEnigma, registraEnigma } from './schede.js';
import { oggi, scrivi } from './giorni.js';
import { prossima, chiudiTerra, statoRegione, quanteTerre } from './mappa.js';
import { REGIONI } from './viaggio.js';
import { avviaNegozio } from './negozio.js';
import './info.js';
import './regolamento.js';
import { riquadroSfuggita, guardaTavolo } from './dopo.js';
import { volto } from './volti.js';
import { quante } from './fucina.js';
import { PADRONE } from './teste.js';
import { segna as segnaForza } from './forza.js';

const canvas = document.getElementById('campo'); app.radice = document.getElementById('radice'); ascoltaDito();
const interruttore = (nome, valore, cambia) => { const b = h('button.riga-imp', { type: 'button', role: 'switch', 'aria-checked': String(valore), on: { click: () => { valore = !valore; b.setAttribute('aria-checked', String(valore)); cambia(valore); suoni.suona('tasto'); } } }, nome, h('i.levetta')); return b; };

// ---------- menu, con una partita vera che si gioca da sola dietro
S.inizio = () => {
  app.tavolo.esci(); app.enigma.esci(); const g = M.giorni[oggi()], via = prossima();
  const voce = (ic, nome, sotto, fn) => bottone('voce', [icona(ic), h('span', {}, t(nome), sotto && h('small', {}, sotto))], clic(primaVolta(fn)));
  const el = h('section.pagina.inizio', {},
    h('div.testata', {}, h('h1', {}, t('titolo')), effimera ? h('p.nonsalva', {}, t('nonSalva')) : h('p', {}, t('motto'))),
    bottone('tondo.angolo', icona('ingranaggio'), clic(() => S.impostazioni()), { 'aria-label': t('impostazioni'), style: { right: 'var(--alto)' } }),
    bottone('tondo.angolo', icona('grafico'), clic(() => S.statistiche()), { 'aria-label': t('statistiche'), style: { left: 'var(--sx)' } }),
    h('div.piede', {}, bottone('primo', M.lezioni < 5 ? t('gioca') : M.partita ? t('riprendi') : t('gioca'), clic(() => (M.lezioni < 5 ? S.lezione(Math.min(4, M.lezioni)) : M.partita ? S.riprendi() : avanti()))),
      h('button.voce.larga', { type: 'button', on: { click: clic(primaVolta(() => S.viaggio())) } }, icona('bandiera'), h('span', {}, t('viaggio'), h('small', {}, via ? `${t(REGIONI[via.r].id)} ${via.i + 1}` : t('terreFatte', quanteTerre()))), icona('freccia', 20)),
      voce('calendario', 'giorno', g ? t('fattaOggi') : scrivi(oggi(), true), () => S.giorno()), voce('puzzle', 'rompicapo', null, () => S.rompicapo()), voce('dado', 'libera', null, () => S.libera()), voce('due', 'due', null, () => S.due())));
  mostraPagina(el, S.inizio); accendiVetrina();
};
// «Gioca» porta dritto alla prossima terra, con la mappa dietro: chi vuole scegliere tocca «Il Viaggio»
const avanti = () => { const v = prossima(); if (!v) return S.libera(); S.viaggio(); S.terra(v.r, v.i); }; // finite le terre, «Gioca» fa giocare lo stesso
// chi non ha mai aperto le lezioni e tocca altro non finisce davanti a un rompicapo senza sapere le regole: prima gli si chiede
const primaVolta = (vai) => () => (M.lezioni ? vai() : apriFoglio([h('h2', {}, t('primaT')), h('p', {}, t('primaD')), bottone('primo.pieno', t('primaSi'), clic(() => S.lezione(0))), bottone('secondo.pieno', t('saltaLez'), clic(() => { M.lezioni = 9; salva(); chiudiFoglio(); vai(); }))], { croce: true }));
// con le scritte grandi del telefono il titolo finirebbe sotto i tasti tondi: si stringe quanto basta. E le voci che non ci stanno in due colonne vanno in fila; coricato la fila sarebbe più alta dello schermo, quindi prima si tolgono i disegni. Se non basta nemmeno così, scorre
function stringiTitolo() {
  const P = app.pagina.querySelector('.piede'), stretta = () => [...P.querySelectorAll('.voce')].some((v) => v.scrollWidth > v.clientWidth), giu = coricato(); P.classList.remove('una', 'nuda', 'lunga'); if (giu && stretta()) P.classList.add('nuda'); if (stretta()) { P.classList.remove('nuda'); P.classList.add('una'); } if (giu) { const q = app.pagina.getBoundingClientRect(); P.classList.toggle('lunga', P.lastElementChild.getBoundingClientRect().bottom > q.bottom - 4 || P.firstElementChild.getBoundingClientRect().top < q.top + 4); }
  app.pagina.classList.remove('scorrevole'); if (!giu && P.getBoundingClientRect().bottom > app.pagina.getBoundingClientRect().bottom + 1) app.pagina.classList.add('scorrevole');
  const A = app.pagina.querySelector('.testata'), H = A.querySelector('h1'), angoli = [...app.pagina.querySelectorAll('.angolo')].map((e) => e.getBoundingClientRect()), testo = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
  const stringi = () => { H.style.setProperty('--stretto', 1); const q = testo(H), T = A.getBoundingClientRect(), b0 = H.getBoundingClientRect(), m = (b0.left + b0.right) / 2; let largo = Math.min(m - T.left, T.right - m) - 8; for (const b of angoli) if (b.top < q.bottom) largo = Math.min(largo, b.right < m ? m - b.right - 10 : b.left - m - 10); if (q.width / 2 > largo) H.style.setProperty('--stretto', Math.max(A.classList.contains('scansa') ? 0.3 : 0.5, (2 * largo) / q.width)); };
  A.classList.remove('scansa'); stringi(); if (giu && [...A.children].some((e) => { const q = testo(e); return angoli.some((b) => q.left < b.right + 6 && q.right > b.left - 6 && q.top < b.bottom && q.bottom > b.top); })) { A.classList.add('scansa'); stringi(); } // coricato e stretto: nome e motto si spostano accanto al tasto
}
function margineMenu() { app.pagina.style.setProperty('--altoschermo', innerHeight + 'px'); stringiTitolo(); const p = app.pagina.querySelector('.piede').getBoundingClientRect(), a = app.pagina.querySelector('.testata').getBoundingClientRect(), { w, hh } = app.scena, giu = coricato(), accanto = !giu && p.left >= a.right - 1; app.pagina.classList.toggle('piena', giu ? hh - a.bottom - 16 < 80 : !accanto && p.top - a.bottom < 102); /* il tavolo chiede almeno 80 punti, più i margini */ return giu ? { su: a.bottom + 4, giu: 12, sx: 14, dx: w - p.left + 14 } : accanto ? { su: a.bottom + 12, giu: 30, sx: a.left + 14, dx: w - p.left + 14 } : { su: a.bottom + 12, giu: hh - p.top + 10, lato: 14 }; }
async function accendiVetrina() {
  const mia = ++app.vetrina, nomi = Object.keys(AMBIENTI), sc = app.scena; let g = 0; sc.ospite.umore('normale'); // non si porta dietro la faccia dell'ultima partita
  while (mia === app.vetrina) {
    const s = 4 + g * 7, te = new Terra(terraDaSeme(s, { W: 6, H: 6, laghi: g % 2 ? 4 : 2, giri: 9 })), p = new Partita(te), c = new Cervello(te), buf = []; for (let i = 0; i < 8; i++) for (const m of c.subito(p.s, LIVELLI[3]).a) { p.gioca(m); p.n = 0; }
    sc.mostra(te, nomi[g % nomi.length], s); sc.dopoInquadra = null; sc.inquadraCon(margineMenu(), PADRONE, true); sc.allinea(p); if (sc.riduci || app.pagina.classList.contains('piena')) return; /* chi chiede meno movimento trova un tavolo fermo */ await sc.pausa(1500);
    while (mia === app.vetrina && !p.finita) for (const m of c.subito(p.s, LIVELLI[3]).a) { buf.length = 0; p.gioca(m, buf); p.n = 0; await sc.racconta([...buf], p, 420); if (mia !== app.vetrina) return; await sc.pausa(620); if (mia !== app.vetrina) return; }
    await sc.pausa(2600); g++;
  }
}

// ---------- partite
S.riprendi = () => apriTavolo(app.tavolo, M.partita.cfg, M.partita.mosse, M.partita.aperte);
const gruppo = (voci, scelto, nome, fatto) => { const b = voci.map((v) => bottone('scelta', nome(v), () => { suoni.suona('tasto'); fatto(v); segna(v); })), segna = (v) => b.forEach((x, i) => x.setAttribute('aria-pressed', String(voci[i] === v))); segna(scelto); return b; };
// scelta della partita: avversario (se c'è), terra, dadi
function sceglie(titolo, livelli, gioca) {
  if (M.forgiati && !M.sbloccato) M.forgiati = false; const torna = () => { S.inizio(); titolo === 'due' ? S.due() : S.libera(); }, cambia = bottone('testuale', '', clic(() => S.fucina(torna))), mostraF = () => { cambia.hidden = !M.forgiati; cambia.textContent = t('facceN', quante()); }; mostraF();
  const dadi = gruppo([false, true], M.forgiati, (v) => (v ? [t('forgiati'), M.sbloccato ? null : icona('lucchetto', 16)] : t('lisci')), (v) => { if (v && !M.sbloccato) { M.forgiati = false; return S.negozio(torna); } M.forgiati = v; mostraF(); inVista(cambia); });
  const spiega = h('p.spiega', {}, t('tipo_' + (M.ultimaTerra || 'prato'))), chi = h('p.spiega.chi'), presenta = (i) => chi.replaceChildren(h('b', {}, t('l' + i)), ': ' + t('l' + i + 'd') + '.' + (M.giocate[i] ? ' ' + t('vinteSu', M.vinte[i] || 0, M.giocate[i]) + '.' : '')); presenta(M.ultimoLivello);
  const f = apriFoglio([h('h2', {}, t(titolo)), h('div.scelte', {}, livelli && h('div', {}, h('div.etichetta', {}, t('livello')), h('div.visi', {}, gruppo(LISTA_LIV, M.ultimoLivello, (i) => [volto(i, 'normale', 50), volto(i, 'felice', 50), h('span', {}, t('l' + i))], (v) => { M.ultimoLivello = v; presenta(v); inVista(chi); })), chi),
    h('div.dove', {}, h('div', {}, h('div.etichetta', {}, t('terra')), h('div.file', {}, gruppo(Object.keys(TIPI), M.ultimaTerra || 'prato', (k) => t(k), (v) => { M.ultimaTerra = v; spiega.textContent = t('tipo_' + v); inVista(spiega); })), spiega), h('div', {}, h('div.etichetta', {}, t('dadi')), h('div.file.dueF', {}, dadi), cambia))),
    bottone('primo.pieno', t('gioca'), clic(() => { const comincia = (M.volte = (M.volte || 0) + 1) % 2 ? 1 : 2; gioca(terraLibera(M.ultimaTerra || 'prato', comincia, M.forgiati ? structuredClone(M.fucina) : null)); }))], { croce: true }); if (livelli) (app.foglio.misurato = () => colonne(f.querySelector('.visi')))();
}
const LISTA_LIV = LIVELLI.map((x) => x.id), DURO = 5; // dal quinto in su vince chi pensa: a chi segue solo i numeri accesi non basta più
S.libera = () => sceglie('libera', true, (x) => apriTavolo(app.tavolo, { tipo: 'libera', livello: M.ultimoLivello, ...x }));
S.due = () => sceglie('due', false, (x) => apriTavolo(app.tavolo, { tipo: 'due', livello: 0, ...x }));
S.pausa = () => {
  const T = inGioco(); if ((app.foglio && !app.foglio.chiudibile) || !T || T.fase === 'finita') return; const cfg = T.cfg, chi = T.terra.spareggio; // finita la partita arriva già il foglio del risultato
  const daCapo = () => { chiudiFoglio(); if (cfg.lezione !== undefined) return S.lezione(cfg.lezione); if (cfg.parte) return apriTavolo(T, { ...cfg, caso: undefined }, cfg.parte); if (T === app.tavolo) M.partita = null; apriTavolo(T, { ...cfg, caso: undefined }); }, giro = T === app.tavolo && cfg.salva !== false ? giroAMeta() : 0;
  apriFoglio([h('h2', {}, t('pausa')), T.guida ? h('p', {}, cfg.livello ? t(chi === T.io ? 'pariTu' : 'pariLui') : t('pariChi', t(chi === 1 ? 'blu' : 'arancio'))) : null, h('div.imp', {}, rigaVai('regole', () => S.regole()), impostazioniComuni()), bottone('primo.pieno', t('continua'), clic(congeda)), h('div.bottoni', {}, bottone('secondo', t('ricomincia'), clic(() => (!giro ? daCapo() : apriFoglio([h('h2', {}, t('daCapoT')), h('p', {}, t('daCapoD', giro, T.terra.giri)), h('div.bottoni', {}, bottone('secondo', t('rifaiSi'), clic(daCapo)), bottone('primo', t('continuoQuesta'), clic(congeda)))])))), bottone('secondo', t(cfg.tipo === 'viaggio' ? 'mappa' : 'casa'), clic(() => (cfg.l !== undefined ? S.rompicapo() : cfg.tipo === 'viaggio' ? S.viaggio() : S.inizio()))))]);
};
const rigaVai = (nome, fn) => h('button.riga-imp', { type: 'button', on: { click: clic(fn) } }, t(nome), icona('freccia', 20));
function impostazioniComuni() {
  return [interruttore(t('suoni'), M.suoni, (v) => { M.suoni = v; suoni.accendi(v); }), interruttore(t('vibrazione'), M.vibra, (v) => { M.vibra = v; accendiVibra(v); }), interruttore(t('automatico'), M.auto, (v) => { M.auto = v; }), interruttore(t('cifre'), M.numeri, (v) => { M.numeri = v; inGioco()?.mostraCifre(); }), interruttore(t('riduci'), app.scena.riduci, (v) => { M.riduci = v; applica(); })];
}
S.impostazioni = () => { const altra = linguaOra() === 'it' ? 'en' : 'it'; apriFoglio([h('h2', {}, t('impostazioni')), h('div.imp', {}, impostazioniComuni(), h('button.riga-imp', { type: 'button', on: { click: clic(() => { M.lingua = altra; usaLingua(altra); tavoli(); S.inizio(); S.impostazioni(); }) } }, t('lingua'), h('b', {}, linguaOra() === 'it' ? 'Italiano' : 'English')), rigaVai('lezioni', () => S.lezione(0)), rigaVai('regole', () => S.regole()), rigaVai('info', () => S.info())), bottone('secondo.pieno', t('chiudi'), clic(congeda))]); };

// ---------- fine partita
function registra(e) { // una volta sola, appena la partita finisce
  if (e.segnata) return; e.segnata = true; if (e.enigma) return registraEnigma(e); const { mio, punti, cfg } = e;
  if (cfg.tipo === 'prima') M.lezioni = 9; e.passo = cfg.tipo === 'viaggio' && chiudiTerra(cfg, mio, punti); if (cfg.tipo === 'libera') { M.giocate[cfg.livello] = (M.giocate[cfg.livello] || 0) + 1; if (mio) M.vinte[cfg.livello] = (M.vinte[cfg.livello] || 0) + 1; segnaForza(M.forzaDati, cfg.livello, mio); M.fila = M.filaL === cfg.livello && M.fila > 0 === mio ? M.fila + (mio ? 1 : -1) : mio ? 1 : -1; M.filaL = cfg.livello; } if (cfg.tipo === 'viaggio') M.larghe = mio && punti[0] - punti[1] >= 5 ? (M.larghe || 0) + 1 : 0; if (cfg.tipo !== 'prova') M.partita = null; salva(true);
}
function esito(e) {
  registra(e); if (e.enigma) return esitoEnigma(e); const { vince, mio, punti, cfg } = e, d = Math.abs(punti[0] - punti[1]), forgia = e.passo === 'forgia', conquista = e.passo === 'conquista', tutte = conquista && !prossima(), invito = tutte && !M.sbloccato && !statoRegione(cfg.r).giro; // l'invito al gioco completo arriva una volta sola, quando le terre aperte a tutti sono finite
  const titolo = conquista ? t('regioneFinita') : cfg.livello ? (mio ? t('vinto') : t('perso')) : t('vinceP', t(vince === 1 ? 'blu' : 'arancio'));
  const ancora = () => { if (cfg.tipo === 'prima') return S.viaggio(); if (cfg.tipo === 'prova') return apriTavolo(app.tavolo, { ...cfg, tipo: cfg.origine, salva: undefined, caso: undefined, parte: undefined }); apriTavolo(app.tavolo, { ...cfg, caso: undefined, ...terraLibera(cfg.ambiente, 3 - (cfg.def.comincia || 1), cfg.def.dadi.filter((d) => d.p === 1).map((d) => d.facce)) }); };
  const tasti = cfg.tipo === 'prova' && cfg.r !== undefined ? [bottone('primo.pieno', t('mappa'), clic(() => S.viaggio()))] : cfg.tipo !== 'viaggio' ? [cfg.tipo === 'prima' && !mio ? bottone('secondo', t('riprova'), clic(() => apriTavolo(app.tavolo, { ...cfg, caso: undefined }))) : bottone('secondo', t('casa'), clic(() => S.inizio())), bottone('primo', t(cfg.tipo === 'prima' ? 'avanti' : 'ancora'), clic(ancora))] : forgia ? [bottone('primo.pieno', t('forgia'), clic(() => S.forgia(cfg.r)))] : invito ? [bottone('secondo', t('mappa'), clic(() => S.viaggio())), bottone('primo', t('negozio'), clic(() => S.negozio(() => S.viaggio())))] : mio ? [bottone('primo.pieno', t('mappa'), clic(() => S.viaggio()))] : [bottone('secondo', t('mappa'), clic(() => S.viaggio())), bottone('primo', t('riprova'), clic(() => { S.viaggio(); S.terra(cfg.r, cfg.i); }))];
  // chi nel Viaggio vince largo due volte di fila è più bravo dei primi rivali: gli si dice dove sta quello che lo impegna. Non più, appena ne ha affrontato uno così
  const facile = cfg.tipo === 'viaggio' && mio && !conquista && cfg.livello < DURO && M.larghe % 3 === 2 && !LISTA_LIV.some((l) => l >= DURO && M.giocate[l]);
  // due vittorie di fila: si propone il rivale più forte; due sconfitte: quello più tranquillo
  const passo = cfg.tipo !== 'libera' ? 0 : M.fila >= 2 && cfg.livello < LIVELLI.length ? 1 : M.fila <= -2 && cfg.livello > 1 ? -1 : 0, altro = passo && bottone((passo > 0 ? 'primo' : 'secondo') + '.pieno', t('prova', t('l' + (cfg.livello + passo))), clic(() => { cfg.livello = M.ultimoLivello = cfg.livello + passo; ancora(); })) || facile && bottone('secondo.pieno', t('prova', t('l' + DURO)), clic(() => { M.ultimoLivello = DURO; apriTavolo(app.tavolo, { tipo: 'libera', livello: DURO, ...terraLibera(M.ultimaTerra || 'prato', 1, null) }); })); if (passo > 0) tasti[1].className = 'secondo';
  const foglio = apriFoglio([h('div.esito', {}, h('h2', {}, titolo), h('p', {}, d === 0 ? t('aPari') : d === 1 ? t('distaccoUno') : t('distacco', d))), cfg.livello ? h('div.parla', {}, volto(cfg.livello, mio ? 'triste' : 'felice', 84), h('p', {}, battuta(cfg, mio ? 'p' : 'v'))) : null, h('div.tabellone', {}, h('span', {}, h('i.gettone.g1'), punti[0]), h('u', {}, '–'), h('span', {}, punti[1], h('i.gettone.g2'))), bottone('testuale.vedi', t('vediTavolo'), clic(guardaTavolo)), cfg.tipo === 'prova' ? h('p.prova', {}, t('eraProva')) : tutte && (invito || M.sbloccato) ? h('p.prova', {}, t(invito ? 'finiteAperte' : 'finiteTutte', quanteTerre(), quanteTerre(true))) : null, cfg.livello && (cfg.tipo !== 'prima' || !mio) ? riquadroSfuggita(e) : null, passo > 0 ? h('p.prova', {}, t('dueDiFila', t('con' + cfg.livello))) : facile ? h('p.prova', {}, t('troppoFacile')) : null, altro || null, h('div.bottoni', {}, tasti)], { velo: false, chiudibile: false, classe: mio ? 'festoso' + (cfg.livello || e.vince === 1 ? '' : '.arancio') : '' }); app.tavolo.saluta(foglio, cfg.livello ? battuta(cfg, mio ? 'p' : 'v') : '');
}

function applica() { const r = M.riduci ?? matchMedia('(prefers-reduced-motion: reduce)').matches; app.scena.riduci = r; document.body.classList.toggle('piano', r); if (app.pagina?.classList.contains('inizio')) accendiVetrina(); }
function tavoli() { app.tavolo?.butta(); app.enigma?.butta(); const f = { finita: esito, registra, pausa: () => S.pausa() }; app.tavolo = new Tavolo(app.scena, app.radice, f); app.enigma = new Enigma(app.scena, app.radice, f); }
function misura() { sgombra(); app.scena.misura(innerWidth, innerHeight); const T = inGioco(); if (T) T.misura(); else if (app.pagina?.classList.contains('inizio')) { const era = app.pagina.classList.contains('piena'); app.scena.inquadraCon(margineMenu(), PADRONE, true); if (era !== app.pagina.classList.contains('piena')) accendiVetrina(); } else app.pagina?.misurata?.(); app.foglio?.misurato?.(); ritrova(); }

// di che colore è la pagina sul bordo alto e su quello basso dello schermo: uno sopra l'altro, il velo, il foglio, la sezione, e in fondo il panno della terra (telefono.js: strisce). Si guarda all'estremità sinistra, dove non ci sono tasti. In fondo al Viaggio il colore è di un pezzo aggiunto dallo stile (::after)
function bordi() {
  const rgb = (s) => (s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g).map(Number));
  return [1, innerHeight - 2].map((y) => { let c = [0, 0, 0], resta = 1; for (const e of document.elementsFromPoint(2, y)) { const v = rgb(e === canvas ? app.scena.A?.panno || '#b9d3c6' : getComputedStyle(e, e.matches('.mappa') ? '::after' : null).backgroundColor), a = v[3] ?? 1; c = c.map((x, i) => x + v[i] * a * resta); resta *= 1 - a; if (!resta) break; } return c.reduce((n, v) => n * 256 + Math.round(v), 0); });
}

// il tasto indietro di Android, e il gesto nella pagina: fanno ciò che farebbe il dito. Chiudono il foglio, mettono in pausa, toccano la freccia della pagina; dal menu si esce. Con `prova` dice solo se c'è qualcosa da chiudere
function indietro(prova) {
  const f = app.foglio, fai = f?.torna ? f.torna : f?.chiudibile ? congeda : inGioco() ? (f ? S.inizio : S.pausa) : app.pagina?.classList.contains('inizio') ? null : () => { const b = app.pagina?.querySelector('.barra .tondo'); b ? b.click() : S.inizio(); };
  if (fai && !prova) fai(); return !!fai;
}

(async () => {
  await apri(deposito()); if (M.partita) try { if (M.partita.regole !== REGOLE) throw 0; giroAMeta(); } catch { M.partita = null; } /* di regole vecchie, o rovinata */ usaLingua(M.lingua || linguaTelefono()); suoni.accendi(M.suoni); accendiVibra(M.vibra);
  await Promise.all(['600 20px Titolo', '700 17px Testo'].map((f) => document.fonts.load(f).catch(() => {})));
  await new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 300); }); // il titolo si vede prima che la grafica 3D tenga occupato il telefono
  let scena; try { scena = app.scena = new Scena(canvas); } catch { app.radice.replaceChildren(h('section.pagina.elenco', {}, h('div.corpo.centro', {}, h('h2', {}, t('titolo')), h('p', {}, t('senza3d')), bottone('primo', t('riprova'), () => location.reload())))); document.documentElement.dataset.pronto = 'senza3d'; return; }
  scena.liscia = colStrisce(); scena.suona = (n, x) => { if (inGioco()) suoni.suona(n, x); }; tavoli(); applica(); sgombra(); setTimeout(sgombra, 1000); scena.misura(innerWidth, innerHeight); avviaNegozio();
  addEventListener('resize', () => { misura(); setTimeout(sgombra, 600); }); // aprendo o chiudendo un pieghevole i bordi arrivano un attimo dopo la misura
  ascoltaBordi(misura); strisce(bordi); addEventListener('orientationchange', () => setTimeout(misura, 250)); document.addEventListener('contextmenu', (e) => e.preventDefault());
  let giorno = oggi(); ascoltaRitorno(() => { if (giorno !== (giorno = oggi())) rifaiPagina(); }); ascoltaPausa(() => salva(true)); ascoltaIndietro(indietro);
  globalThis.__gioco = { app, scena, S, M, azzera, get tavolo() { return inGioco() || app.tavolo; } }; document.getElementById('avvio').remove(); S.inizio(); document.documentElement.dataset.pronto = '1';
})();
