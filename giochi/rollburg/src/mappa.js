// Il Viaggio: mappa, scheda di una terra, forgia.
import { app, S, clic, apriFoglio, chiudiFoglio, congeda, mostraPagina, apriTavolo } from './app.js';
import { h, icona, bottone, inVista } from './ui.js';
import { t, cheFa } from './testi.js';
import { M, salva } from './memoria.js';
import { REGIONI, TERRE, defViaggio, proposte, facceRivale } from './viaggio.js';
import { faccia, piantina } from './figure.js';
import { volto } from './volti.js';
import { suona } from './suoni.js';
import { plastico } from './plastico.js';

export const statoRegione = (r) => (M.viaggio[REGIONI[r].id] ||= { passo: 0, facce: [], margini: {}, giro: 0, perse: 0 });
export const compresa = (r) => REGIONI[r].gratis || M.sbloccato;
export const aperta = (r) => r === 0 || M.sbloccato || statoRegione(r - 1).passo >= 5 || statoRegione(r - 1).giro > 0; // chi ha comprato comincia da dove vuole
// la prossima terra: nella regione dove si è giocato per ultimo, se ne ha ancora, poi nelle altre in ordine; quelle ricominciate da capo vengono dopo quelle mai finite
export function prossima() { const L = [...REGIONI.keys()].filter((r) => statoRegione(r).passo < TERRE && compresa(r) && aperta(r)), r = L.includes(M.regione) ? M.regione : L.find((r) => statoRegione(r).giro === 0) ?? L[0]; return r === undefined ? null : { r, i: statoRegione(r).passo }; }
export const quanteTerre = (chiuse) => REGIONI.filter((_, r) => compresa(r) !== !!chiuse).length * TERRE; // quelle che si possono giocare, o quelle che restano nel gioco completo
const posto = (k) => t(['dadoSx', 'dadoCe', 'dadoDx'][k]);
const nomeDado = (k, dadi) => (dadi === 2 ? t(['dadoSx', 'dadoDx'][k]) : posto(k));
const rigaFacce = (L, p, dadi) => h('div.facceriga', {}, L.length ? L.map(([k, n, z]) => bottone('facciona', [faccia(n, { p, forgiata: true, misura: 40 }), h('span', {}, icona('f' + z, 18), t('f' + z))], (e) => { const b = e.currentTarget, d = b.closest('.foglio').querySelector('.spiega:not(.chi)'); d.remove(); let u = b; while (u.nextElementSibling?.offsetTop === b.offsetTop) u = u.nextElementSibling; u.after(d); /* sotto la riga toccata: finiva al posto della frase sul rivale, in cima al foglio */ d.textContent = `${nomeDado(k, dadi)}. ${cheFa(z, n, p === 2)}`; d.hidden = false; inVista(d); suona('tasto'); })) : h('span.vuoto', {}, t('dadiLisci')));

S.viaggio = () => {
  app.tavolo.esci(); app.enigma.esci(); const corpo = h('div.corpo.mappa'), via = prossima(), carte = [];
  REGIONI.forEach((R, r) => {
    const s = statoRegione(r), si = compresa(r), ap = aperta(r), n = Math.min(TERRE, s.passo), dado = si && ap && n < TERRE ? n : -1, posto = h('div.plastico' + (dado < 0 && n < TERRE ? '.fermo' : ''));
    const tappe = R.terre.map((_, i) => {
      const vinta = i < n, ora = i === dado, capo = i === TERRE - 1, qui = ora && via?.r === r, segno = vinta ? icona('spunta', 15) : capo ? icona('bandiera', 15) : String(i + 1);
      return bottone('tappa' + (vinta ? '.vinta' : '') + (ora ? '.ora' : '') + (capo ? '.capo' : ''), [ora ? null : h('span.targa', {}, segno), qui ? h('span.via', {}, t('gioca')) : null], clic(() => (vinta || ora ? S.terra(r, i) : si ? null : S.negozio())), { 'aria-label': `${t('terra')} ${i + 1}`, disabled: !(vinta || ora) && si });
    }); posto.append(...tappe); carte.push({ r, posto, tappe, stato: { vinte: n, dado, chiusa: !si || !ap } });
    corpo.append(h('section.regione.' + R.id, {}, h('div.testa', {}, h('div', {}, h('h3', {}, t(R.id)), h('p', {}, t('reg_' + R.id))), si ? h('span.conta', {}, `${n}/${TERRE}`) : h('span.conta', {}, icona('lucchetto', 18))), posto,
      !si ? bottone('chiuso', [h('span', {}, t('chiusaRegione')), icona('freccia', 20)], clic(() => S.negozio())) : !ap ? h('p.poi', {}, t('primaVinci')) : n >= TERRE ? bottone('ricomincia', t('rifaiRegione'), clic(() => rifai(r))) : null));
  });
  const el = h('section.pagina.elenco.viaggio', {}, h('header.barra', {}, bottone('tondo', icona('indietro'), clic(() => S.inizio()), { 'aria-label': t('indietro') }), h('h2', {}, t('viaggio'))), corpo); mostraPagina(el, S.viaggio);
  // prima la regione dove si gioca (finite tutte quelle aperte, la prima che resta), poi le altre una alla volta: la pagina si apre subito anche su un telefono lento
  const mia = carte.find((c) => (via ? c.r === via.r : c.stato.chiusa)) || carte[0], centra = () => { const R = mia.posto.closest('.regione'); R.scrollIntoView({ block: 'center' }); const v = R.querySelector('.via')?.getBoundingClientRect(), q = corpo.getBoundingClientRect(); if (v) corpo.scrollTop += Math.max(0, v.bottom + 6 - q.bottom) - Math.max(0, q.top + 6 - v.top); /* coricato la regione è più alta dello schermo: l'invito a giocare si vede intero lo stesso */
    const w = R.querySelector('.via')?.getBoundingClientRect(), alto = corpo.getBoundingClientRect(), riga = [...corpo.querySelectorAll('.testa, .ricomincia, .poi, .chiuso')].map((e) => e.getBoundingClientRect()).find((b) => b.top < alto.top - 1 && b.bottom > alto.top + 1);
    if (riga) { const giu = riga.bottom - alto.top, su = alto.top - riga.top + 6, da = corpo.scrollTop; if (!w || w.top - giu >= alto.top + 6) corpo.scrollTop = da + giu; if (corpo.scrollTop < da + giu - 1) corpo.scrollTop = !w || w.bottom + su <= alto.bottom - 6 ? da - su : da; } /* una riga tagliata in cima si salta, o si fa vedere tutta */ }; dipingi(mia, el); centra();
  el.centra = centra; el.misurata = () => { for (const c of carte) dipingi(c, el); }; (async () => { for (const c of carte) if (c !== mia) { await new Promise((ok) => requestAnimationFrame(ok)); if (!el.isConnected) return; dipingi(c, el); } })();
};
function dipingi({ r, posto, tappe, stato }, pagina) {
  const largo = Math.round(posto.clientWidth), x = largo && plastico(r, { ...stato, largo }); if (!x) return; posto.querySelector('canvas')?.remove(); posto.prepend(x.tela); posto.classList.add('pronto'); pagina.style.setProperty('--forma', `${largo} / ${x.alto}`);
  tappe.forEach((b, i) => { const p = x.punti[i], su = i === stato.dado ? 0.42 : 0.12; Object.assign(b.style, { left: 100 * (p.x - p.w / 2) + '%', width: 100 * p.w + '%', top: 100 * (p.y - p.h * (0.5 + su)) + '%', height: 100 * p.h * (1 + su) + '%' }); });
  const via = posto.querySelector('.via'); if (!via) return; posto.style.marginTop = ''; via.style.animation = 'none';
  // l'invito sta sopra il dado, o dal lato dove non nasconde il numero di un'altra terra
  const bordo = pagina.getBoundingClientRect(), targhe = tappe.map((b) => b.querySelector('.targa')?.getBoundingClientRect()).filter(Boolean), coperto = (dove) => { via.dataset.dove = dove; const v = via.getBoundingClientRect(); return targhe.reduce((a, z) => a + Math.max(0, Math.min(v.right, z.right) - Math.max(v.left, z.left)) * Math.max(0, Math.min(v.bottom, z.bottom) - Math.max(v.top, z.top)), v.left < bordo.left + 4 || v.right > bordo.right - 4 ? 1e6 : 0); };
  let meno = Infinity, scelto = 'su'; for (const dove of ['su', 'dx', 'sx', 'giu']) { const q = coperto(dove); if (q < meno - 1) { meno = q; scelto = dove; } } via.dataset.dove = scelto;
  const v = via.getBoundingClientRect(), s = posto.previousElementSibling.getBoundingClientRect(), manca = s.right > v.left ? s.bottom + 8 - v.top : 0; via.style.animation = ''; if (manca > 0) posto.style.marginTop = Math.ceil(manca) + 'px'; // e non copre mai il nome della regione
}
// si perdono le facce forgiate: prima si chiede
function rifai(r) {
  const s = statoRegione(r); apriFoglio([h('h2', {}, t('rifaiT', t(REGIONI[r].id))), h('p', {}, t('rifaiD', TERRE)),
    h('div.bottoni', {}, bottone('secondo', t('rifaiSi'), clic(() => { Object.assign(s, { passo: 0, facce: [], giro: s.giro + 1, perse: 0 }); salva(); S.viaggio(); })), bottone('primo', t('tengo'), clic(congeda)))]);
}
const mieFacce = (r, i) => statoRegione(r).facce.slice(0, i);
S.terra = (r, i) => {
  const R = REGIONI[r], s = statoRegione(r); if (i === s.passo && s.facce.length < s.passo) return S.forgia(r); // chi ha chiuso prima di forgiare ritrova qui la sua faccia
  const c = R.terre[i], mie = mieFacce(r, i), sue = facceRivale(r, i), { def } = defViaggio(r, i, mie), calmo = i === s.passo && s.perse >= 2 && c.liv > 1; let meno = false;
  const scelta = calmo && bottone('scelta', [h('span', {}, t('piuCalmo'), h('small', {}, t('piuCalmoT')))], (e) => { meno = !meno; e.currentTarget.setAttribute('aria-pressed', String(meno)); suona('tasto'); }, { 'aria-pressed': 'false' });
  apriFoglio([h('div.testaterra', {}, piantina(def, R.id), h('div', {}, h('h2', {}, h('span', {}, `${t(R.id)} ${i + 1}`)), h('p.contro', {}, volto(c.liv, 'normale', 36), t('con' + c.liv)), h('p', {}, t('giriN', c.giri)), c.citta ? h('p.chiave', {}, h('i.oro'), t('cittaT')) : null, c.liberi ? h('p.chiave', {}, h('i.grigio'), t('liberiT')) : null)),
    h('p.spiega.chi', {}, t('l' + c.liv + 'd').replace(/^./, (x) => x.toUpperCase()) + '.'),
    i > 0 || sue.length ? h('div', {}, h('div.etichetta', {}, t('tueFacce')), rigaFacce(mie, 1, c.dadi)) : null, sue.length ? h('div', {}, h('div.etichetta', {}, t('sueFacce')), rigaFacce(sue, 2, c.dadi)) : null, h('p.spiega', { hidden: true }), scelta,
    bottone('primo.pieno', t('gioca'), clic(() => S.giocaTerra(r, i, meno)))], { croce: true });
};
S.giocaTerra = (r, i, meno) => { M.regione = r; const R = REGIONI[r], { def, seme } = defViaggio(r, i, mieFacce(r, i)); apriTavolo(app.tavolo, { tipo: 'viaggio', r, i, livello: Math.max(1, R.terre[i].liv - (meno ? 1 : 0)), seme, ambiente: R.id, def }); };

// dopo una vittoria nuova si forgia; con l'ottava la regione è conquistata
export function chiudiTerra(cfg, vinta, punti) {
  const s = statoRegione(cfg.r); if (!vinta) { if (cfg.i === s.passo) s.perse++; salva(); return false; }
  s.margini[cfg.i] = Math.max(s.margini[cfg.i] || 0, punti[0] - punti[1]); if (cfg.i !== s.passo) { salva(); return false; }
  s.passo++; s.perse = 0; salva(); return s.passo < TERRE ? 'forgia' : 'conquista';
}
S.forgia = (r) => {
  const s = statoRegione(r), n = s.facce.length + 1; if (n > s.passo || s.passo >= TERRE) return S.viaggio(); // n: la vittoria che aspetta la sua faccia
  const dadi = REGIONI[r].terre[n].dadi, P = proposte(r, n, s.facce, s.giro); let sel = -1;
  const ok = bottone('primo.pieno', t('forgio'), clic(() => { if (sel < 0) return; s.facce.push(P[sel]); salva(true); suona('oro'); chiudiFoglio(); S.viaggio(); S.terra(r, s.passo); }), { disabled: true });
  const carte = P.map(([k, n, z], i) => bottone('carta', [faccia(n, { forgiata: true, misura: 60 }), h('span', {}, h('b', {}, icona('f' + z, 20), t('f' + z)), h('small', {}, `${nomeDado(k, dadi)}, ${t('facciaN', n)}`), h('small.che', {}, t('f' + z + 'd', n)))], () => { sel = i; carte.forEach((c, j) => c.setAttribute('aria-pressed', String(j === i))); ok.disabled = false; suona('mura'); }, { 'aria-pressed': 'false' }));
  apriFoglio([h('h2', {}, t('forgia')), h('p', {}, t('forgiaT')), h('div.colonna.carte', {}, carte), ok], { chiudibile: false });
};
