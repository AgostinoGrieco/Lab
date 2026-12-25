// Privacy e licenze: gli store le vogliono anche dentro il gioco, in un posto facile da trovare.
import { S, clic, mostraPagina } from './app.js';
import { h, icona, bottone, inVista } from './ui.js';
import { t } from './testi.js';
import { EDITORE as E } from './editore.js';
import LICENZE from './licenze.txt';

/* global __VERSIONE__ */
const fuori = (u, nome) => (u ? h('a.riga-imp', { href: u, target: '_blank', rel: 'noopener' }, nome, icona('freccia', 20)) : null);
S.info = () => {
  const testi = h('pre', { hidden: true }, LICENZE), apri = bottone('riga-imp', [t('licenzeTesto'), icona('freccia', 20)], clic(() => { testi.hidden = !testi.hidden; apri.setAttribute('aria-expanded', String(!testi.hidden)); if (!testi.hidden) inVista(apri, 'start'); }), { 'aria-expanded': 'false' });
  mostraPagina(h('section.pagina.elenco.info', {}, h('header.barra', {}, bottone('tondo', icona('indietro'), clic(() => { S.inizio(); S.impostazioni(); }), { 'aria-label': t('indietro') }), h('h2', {}, t('info'))),
    h('div.corpo', {}, h('section.scheda', {}, h('h3', {}, t('priv')), h('ul', {}, ['priv1', 'priv2', 'priv3', 'priv4', 'priv5'].map((k) => h('li', {}, t(k)))), fuori(E.privacy, t('privLink')), fuori(E.termini, t('termini'))),
      h('section.scheda', {}, h('h3', {}, t('licenze')), h('p', {}, t('licenzeT')), apri, testi),
      h('p.versione', {}, ['Rollburg ' + __VERSIONE__, E.nome, E.email].filter(Boolean).join(' · ')))));
};
