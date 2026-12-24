// Il Viaggio: mappa, scheda di una terra, forgia.
import { app, S, clic, apriFoglio, chiudiFoglio, mostraPagina, apriTavolo } from './app.js';
import { h, icona, bottone } from './ui.js';
import { t } from './testi.js';
import { M, salva } from './memoria.js';
import { REGIONI, TERRE, defViaggio, proposte, facceRivale } from './viaggio.js';
import { faccia, piantina } from './figure.js';
import { volto } from './volti.js';
import { suona } from './suoni.js';

export const statoRegione = (r) => (M.viaggio[REGIONI[r].id] ||= { passo: 0, facce: [], margini: {}, giro: 0, perse: 0 });
export const compresa = (r) => REGIONI[r].gratis || M.sbloccato;
export const aperta = (r) => r === 0 || M.sbloccato || statoRegione(r - 1).passo >= 5 || statoRegione(r - 1).giro > 0; // chi ha comprato comincia da dove vuole
// la prossima terra: nella regione dove si è giocato per ultimo, se ne ha ancora, poi nelle altre in ordine
export function prossima() { for (const r of [M.regione, ...REGIONI.keys()]) { if (!REGIONI[r]) continue; const s = statoRegione(r); if (s.passo < TERRE && s.giro === 0 && compresa(r) && aperta(r)) return { r, i: s.passo }; } return null; }
const posto = (k) => t(['dadoSx', 'dadoCe', 'dadoDx'][k]);
const nomeDado = (k, dadi) => (dadi === 2 ? t(['dadoSx', 'dadoDx'][k]) : posto(k));
const rigaFacce = (L, p, dadi) => h('div.facceriga', {}, L.length ? L.map(([k, n, z]) => bottone('facciona', [faccia(n, { p, forgiata: true, misura: 40 }), h('span', {}, icona('f' + z, 18), t('f' + z))], (e) => { const d = e.currentTarget.closest('.foglio').querySelector('.spiega'); d.textContent = `${nomeDado(k, dadi)}. ${t('f' + z + 'd', n)}`; d.hidden = false; suona('tasto'); })) : h('span.vuoto', {}, t('dadiLisci')));

S.viaggio = () => {
  app.tavolo.esci(); app.enigma.esci(); const corpo = h('div.corpo.mappa'), via = prossima(); let vai = null;
  REGIONI.forEach((R, r) => {
    const s = statoRegione(r), si = compresa(r), ap = aperta(r), n = s.passo; const nodi = h('div.sentiero');
    R.terre.forEach((_, i) => { const vinta = i < n, ora = i === n && ap && si, b = bottone('tappa' + (vinta ? '.vinta' : ora ? '.ora' : '') + (i === TERRE - 1 ? '.capo' : ''), vinta ? icona('spunta', 22) : i === TERRE - 1 ? icona('bandiera', 24) : String(i + 1), clic(() => (vinta || ora ? S.terra(r, i) : !si ? S.negozio() : null)), { 'aria-label': `${t('terra')} ${i + 1}`, disabled: !(vinta || ora) && si }); if (via && via.r === r && ora) vai = b; nodi.append(b); });
    corpo.append(h('section.regione.' + R.id, {}, h('div.testa', {}, h('div', {}, h('h3', {}, t(R.id)), h('p', {}, t('reg_' + R.id))), si ? h('span.conta', {}, `${Math.min(n, TERRE)}/${TERRE}`) : icona('lucchetto', 20)), si && ap ? nodi : !si ? bottone('chiuso', [h('span', {}, t('chiusaRegione')), icona('freccia', 20)], clic(() => S.negozio())) : h('p.poi', {}, t('primaVinci')), si && n >= TERRE ? bottone('ricomincia', t('rifaiRegione'), clic(() => rifai(r))) : null));
  });
  mostraPagina(h('section.pagina.elenco', {}, h('header.barra', {}, bottone('tondo', icona('indietro'), clic(() => S.inizio()), { 'aria-label': t('indietro') }), h('h2', {}, t('viaggio'))), corpo), S.viaggio); vai?.scrollIntoView({ block: 'center' });
};
// si perdono le facce forgiate: prima si chiede
function rifai(r) {
  const s = statoRegione(r); apriFoglio([h('h2', {}, t('rifaiT', t(REGIONI[r].id))), h('p', {}, t('rifaiD', TERRE)),
    h('div.bottoni', {}, bottone('secondo', t('rifaiSi'), clic(() => { Object.assign(s, { passo: 0, facce: [], giro: s.giro + 1, perse: 0 }); salva(); S.viaggio(); })), bottone('primo', t('tengo'), clic(chiudiFoglio)))]);
}
const mieFacce = (r, i) => statoRegione(r).facce.slice(0, i);
S.terra = (r, i) => {
  const R = REGIONI[r], s = statoRegione(r); if (i === s.passo && s.facce.length < s.passo) return S.forgia(r); // chi ha chiuso prima di forgiare ritrova qui la sua faccia
  const c = R.terre[i], mie = mieFacce(r, i), sue = facceRivale(r, i), { def } = defViaggio(r, i, mie), calmo = i === s.passo && s.perse >= 2 && c.liv > 1; let meno = false;
  const scelta = calmo && bottone('scelta', [h('span', {}, t('piuCalmo'), h('small', {}, t('piuCalmoT')))], (e) => { meno = !meno; e.currentTarget.setAttribute('aria-pressed', String(meno)); suona('tasto'); }, { 'aria-pressed': 'false' });
  apriFoglio([h('div.testaterra', {}, piantina(def, R.id), h('div', {}, h('h2', {}, `${t(R.id)} ${i + 1}`), h('p.contro', {}, volto(c.liv, 'normale', 30), t('con' + c.liv)), h('p', {}, t('giriN', c.giri)), c.citta ? h('p.chiave', {}, h('i.oro'), t('cittaT')) : null, c.liberi ? h('p.chiave', {}, h('i.grigio'), t('liberiT')) : null)),
    h('p.spiega.chi', {}, t('l' + c.liv + 'd').replace(/^./, (x) => x.toUpperCase()) + '.'),
    i > 0 || sue.length ? h('div', {}, h('div.etichetta', {}, t('tueFacce')), rigaFacce(mie, 1, c.dadi)) : null, sue.length ? h('div', {}, h('div.etichetta', {}, t('sueFacce')), rigaFacce(sue, 2, c.dadi)) : null, h('p.spiega', { hidden: true }), scelta,
    bottone('primo.pieno', t('gioca'), clic(() => S.giocaTerra(r, i, meno)))]);
};
S.giocaTerra = (r, i, meno) => { M.regione = r; const R = REGIONI[r], { def, seme } = defViaggio(r, i, mieFacce(r, i)); apriTavolo(app.tavolo, { tipo: 'viaggio', r, i, livello: Math.max(1, R.terre[i].liv - (meno ? 1 : 0)), seme, ambiente: R.id, def }); };

// dopo una vittoria nuova si forgia; ritorna true se la forgia va mostrata
export function chiudiTerra(cfg, vinta, punti) {
  const s = statoRegione(cfg.r); if (!vinta) { if (cfg.i === s.passo) s.perse++; salva(); return false; }
  s.margini[cfg.i] = Math.max(s.margini[cfg.i] || 0, punti[0] - punti[1]); if (cfg.i !== s.passo) { salva(); return false; }
  s.passo++; s.perse = 0; salva(); return s.passo < TERRE;
}
S.forgia = (r) => {
  const s = statoRegione(r), n = s.facce.length + 1; if (n > s.passo || s.passo >= TERRE) return S.viaggio(); // n: la vittoria che aspetta la sua faccia
  const dadi = REGIONI[r].terre[n].dadi, P = proposte(r, n, s.facce, s.giro); let sel = -1;
  const ok = bottone('primo.pieno', t('forgio'), clic(() => { if (sel < 0) return; s.facce.push(P[sel]); salva(true); suona('oro'); chiudiFoglio(); S.viaggio(); S.terra(r, s.passo); }), { disabled: true });
  const carte = P.map(([k, n, z], i) => bottone('carta', [faccia(n, { forgiata: true, misura: 60 }), h('span', {}, h('b', {}, icona('f' + z, 20), t('f' + z)), h('small', {}, `${nomeDado(k, dadi)}, ${t('facciaN', n)}`), h('small.che', {}, t('f' + z + 'd', n)))], () => { sel = i; carte.forEach((c, j) => c.setAttribute('aria-pressed', String(j === i))); ok.disabled = false; suona('mura'); }, { 'aria-pressed': 'false' }));
  apriFoglio([h('h2', {}, t('forgia')), h('p', {}, t('forgiaT')), h('div.colonna.carte', {}, carte), ok], { chiudibile: false });
};
