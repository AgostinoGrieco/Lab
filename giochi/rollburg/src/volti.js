// Gli avversari fuori dal tavolo (fogli, mappa, statistiche, barra): ritratti delle stesse teste solide di teste.js, in un foglio solo che fa strumenti/volti.
// Una riga per avversario, una colonna per espressione. Solo disegno, la forza sta in cervello.js.
import { h } from './ui.js';
const UMORI = ['normale', 'chiusi', 'pensa', 'felice', 'triste', 'ahi']; // lo stesso ordine di teste.js
export const volto = (livello, umore = 'normale', misura = 54) => h('i.volto', { 'aria-hidden': 'true', '--m': misura + 'px', style: { backgroundPosition: `${UMORI.indexOf(umore) * 20}% ${((livello - 1) * 100) / 7}%` } });
