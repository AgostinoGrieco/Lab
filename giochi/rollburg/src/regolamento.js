// Le regole scritte, da rileggere quando si vuole: dalla pausa e dalle impostazioni.
import { S, clic, apriFoglio, chiudiFoglio, inGioco } from './app.js';
import { h, icona, bottone } from './ui.js';
import { t } from './testi.js';
import { FACCE } from './regole.js';
import { faccia, disegno } from './figure.js';

const segno = (dentro) => disegno(`<rect x="1" y="1" width="26" height="26" rx="6" fill="#DCE3C4"/>${dentro}`, 34, 34, 'segno', '0 0 28 28');
const SEGNI = [
  ['rCitta', '<rect x="4" y="4" width="20" height="20" rx="4" fill="#F3EEE1" stroke="#D9A02C" stroke-width="3.500"/>'],
  ['rMura', '<path d="M5 22V9h3.600v3h3.600V9h3.600v3h3.600V9H23v13z" fill="#C6D2F3" stroke="#263E88" stroke-width="1.800" stroke-linejoin="round"/>'],
  ['rLiberi', '<rect x="4" y="4" width="20" height="20" rx="4" fill="#CFCBBF"/><circle cx="10" cy="18" r="2.200" fill="#6F6D68"/><circle cx="18" cy="10" r="2.200" fill="#6F6D68"/>'],
  ['rAcqua', '<rect x="4" y="4" width="20" height="20" rx="4" fill="#5FA9B4"/><path d="M7 12c2-2 3.500-2 5 0s3 2 4.500 0 3-2 4.500 0M7 17.500c2-2 3.500-2 5 0s3 2 4.500 0 3-2 4.500 0" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/>'],
];
const dado = (n, p) => faccia(n, { p, misura: 38 }), sfida = (a, b) => h('span.sfida', {}, dado(a, 1), h('i', {}, '›'), dado(b, 2));
// lo stesso testo delle facce sui dadi, senza un numero preciso: «Quando esce, il paese ha le mura»
const effetto = (z) => t('f' + z + 'd', '¤').replace(' il ¤', '').replace('¤', t('essa'));
const parte = (nome, ...x) => h('section', {}, h('h3', {}, t(nome)), x);
S.regole = () => {
  const torna = inGioco() ? () => S.pausa() : () => S.impostazioni();
  apriFoglio([h('h2', {}, t('regole')),
    parte('rTurno', h('p', {}, t('rTurnoT'))), parte('rPaesi', h('p', {}, t('rPaesiT'))),
    parte('rBatte', h('p', {}, t('rBatteT')), h('div.sfide', { 'aria-hidden': 'true' }, sfida(5, 4), sfida(3, 2), sfida(1, 6))),
    parte('rDadi', h('p', {}, t('rDadiT'))), parte('rVince', h('p', {}, t('rVinceT'))),
    parte('rTavolo', h('ul', {}, SEGNI.map(([k, d]) => h('li', {}, segno(d), h('span', {}, t(k)))))),
    parte('rFacce', h('p', {}, t('rFacceT')), h('ul', {}, Object.values(FACCE).filter(Boolean).map((z) => h('li', {}, h('i.simb', {}, icona('f' + z, 24)), h('span', {}, h('b', {}, t('f' + z)), effetto(z)))))),
    parte('rComandi', h('p', {}, t('rComandiT'))),
    h('div.bottoni', {}, bottone('secondo', t('indietro'), clic(torna)), bottone('primo', t(inGioco() ? 'continua' : 'chiudi'), clic(chiudiFoglio)))], { classe: 'regolamento' });
};
