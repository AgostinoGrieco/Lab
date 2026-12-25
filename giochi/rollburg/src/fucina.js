// La Fucina: si scelgono le facce speciali dei tre dadi. Il rivale ha gli stessi dadi, quindi la partita resta pari.
import { app, S, clic, mostraPagina } from './app.js';
import { h, icona, bottone, inVista } from './ui.js';
import { t } from './testi.js';
import { M, salva } from './memoria.js';
import { faccia } from './figure.js';
import { suona } from './suoni.js';
import { DOVE } from './viaggio.js';

const POSTI = ['dadoSx', 'dadoCe', 'dadoDx'];
export const quante = () => M.fucina.reduce((a, d) => a + Object.keys(d).length, 0);
export function aCaso() { // da due a quattro facce, solo su numeri dove il simbolo è equilibrato
  const L = [{}, {}, {}], z = Object.keys(DOVE).map(Number), quanteF = 3 + ((Math.random() * 3) | 0); for (let g = 0, n = 0; g < 200 && n < quanteF; g++) { const d = L[n % 3], s = z[(Math.random() * z.length) | 0], N = DOVE[s], f = N[(Math.random() * N.length) | 0]; if (d[f]) continue; d[f] = s; n++; } return L;
}
S.fucina = (torna) => {
  let sel = [0, 6]; const spiega = h('p.spiega'), righe = h('div.dadi3'), simboli = h('div.simboli');
  const disegna = () => {
    const [k, n] = sel, z = M.fucina[k][n] || 0;
    righe.replaceChildren(...POSTI.map((p, a) => h('section', {}, h('div.etichetta', {}, t(p)), h('div.sei', {}, [1, 2, 3, 4, 5, 6].map((b) => { const s = M.fucina[a][b]; return bottone('faccina', [faccia(b, { forgiata: !!s, misura: 44 }), h('i', {}, s ? icona('f' + s, 18) : null)], () => { sel = [a, b]; suona('tasto'); disegna(); inVista(simboli); inVista(spiega); }, { 'aria-pressed': String(a === k && b === n), 'aria-label': `${t(p)}, ${t('facciaN', b)}${s ? ', ' + t('f' + s) : ''}` }); })))));
    simboli.replaceChildren(...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((s) => bottone('simbolo', [s ? icona('f' + s, 24) : icona('chiudi', 22), h('span', {}, s ? t('f' + s) : t('liscia'))], () => { if (s) M.fucina[k][n] = s; else delete M.fucina[k][n]; salva(); suona(s ? 'mura' : 'tasto'); disegna(); inVista(righe.querySelector('[aria-pressed="true"]')); }, { 'aria-pressed': String(s === z) })));
    spiega.textContent = z ? t('f' + z + 'd', n) : t('lisciaT');
  }; disegna();
  mostraPagina(h('section.pagina.elenco.fucina', {}, h('header.barra', {}, bottone('tondo', icona('indietro'), clic(() => torna()), { 'aria-label': t('indietro') }), h('h2', {}, t('v4'))), h('div.corpo', {}, h('p', {}, t('fucinaT')), righe, h('div.destra', {}, spiega, simboli), h('div.bottoni', {}, bottone('secondo', t('aCaso'), clic(() => { M.fucina = aCaso(); disegna(); })), bottone('primo', t('fatto'), clic(() => torna()))))));
};
void app;
