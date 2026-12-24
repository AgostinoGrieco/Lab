// Il Viaggio: cinque regioni, otto terre ciascuna. Ogni regione comincia coi dadi lisci; a ogni vittoria si forgia una faccia.
// Il rivale ha sempre tante facce forgiate quante sono le vittorie che servono per arrivare fin lì: pari armi.
import { FACCE, caso } from './regole.js';
import { terraDaSeme } from './terre.js';
import SEMI from './dati/terre.json' with { type: 'json' };

const { MURA, CANNONE, COLONI, VENTO, ORO, BANDIERA, SPIA, MARTELLO } = FACCE;
export const TERRE = 8;
// W, H, dadi, giri, livello del rivale, laghi, città da 3, paesi liberi
const T = (W, H, dadi, giri, liv, laghi = 0, citta = 0, liberi = 0) => ({ W, H, dadi, giri, liv, laghi, citta, liberi });
export const REGIONI = [
  { id: 'prato', gratis: true, simboli: [COLONI, BANDIERA, MURA], terre: [T(5, 5, 2, 8, 1), T(5, 6, 2, 9, 2), T(5, 6, 3, 9, 2), T(6, 6, 3, 10, 3), T(5, 7, 3, 10, 3, 2), T(6, 6, 3, 10, 3, 2), T(6, 7, 3, 11, 4), T(6, 7, 3, 12, 4, 2)] },
  { id: 'duna', gratis: true, simboli: [ORO, CANNONE, BANDIERA], terre: [T(5, 6, 2, 9, 2, 0, 1), T(5, 6, 3, 10, 3, 0, 2), T(6, 6, 3, 10, 3, 0, 2), T(5, 7, 3, 10, 3, 0, 3), T(6, 6, 3, 10, 4, 2, 2), T(6, 7, 3, 11, 4, 0, 4), T(6, 7, 3, 12, 4, 2, 2), T(6, 7, 3, 12, 5, 0, 4)] },
  { id: 'neve', simboli: [SPIA, MARTELLO, COLONI], terre: [T(5, 6, 3, 10, 3, 0, 0, 4), T(6, 6, 3, 10, 4, 0, 0, 6), T(5, 7, 3, 10, 4, 2, 0, 4), T(6, 7, 3, 12, 4, 0, 0, 8), T(6, 6, 3, 10, 5, 0, 2, 4), T(6, 7, 3, 12, 5, 4, 0, 4), T(6, 7, 3, 12, 5, 0, 2, 6), T(6, 7, 3, 12, 6, 2, 0, 8)] },
  { id: 'laguna', simboli: [VENTO, MURA, CANNONE], terre: [T(6, 6, 3, 10, 4, 4), T(5, 7, 3, 10, 5, 5), T(6, 7, 3, 12, 5, 6), T(6, 6, 3, 10, 5, 4, 2), T(6, 7, 3, 12, 6, 6, 2), T(6, 7, 3, 12, 6, 8), T(6, 7, 3, 12, 6, 6, 0, 4), T(6, 7, 3, 12, 7, 6, 2, 2)] },
  { id: 'sera', simboli: [MURA, CANNONE, COLONI, VENTO, ORO, BANDIERA, SPIA, MARTELLO], terre: [T(6, 6, 3, 10, 5, 2, 2, 2), T(6, 7, 3, 12, 6, 4, 2), T(6, 7, 3, 12, 6, 2, 4), T(6, 7, 3, 12, 6, 4, 0, 6), T(6, 7, 3, 12, 7, 2, 2, 4), T(6, 7, 3, 12, 7, 6, 2), T(6, 7, 3, 12, 7, 2, 4, 4), T(6, 7, 3, 12, 8, 4, 2, 4)] },
];
// Dove può stare un simbolo. Misurato con partite fra computer (strumenti/facce.js): restano solo gli abbinamenti
// che, su tutti e tre i dadi, fanno vincere fra il 53% e il 72%. Una faccia sola sposta quindi pochi punti: scelta vera, mai obbligata.
export const DOVE = { [MURA]: [3, 4, 5], [CANNONE]: [1, 2, 3, 4, 5, 6], [COLONI]: [2, 3, 4, 5, 6], [VENTO]: [1, 6], [ORO]: [2, 3, 4], [BANDIERA]: [1, 3, 4, 6], [SPIA]: [1, 2, 3, 6], [MARTELLO]: [2, 3, 4] };

const pesca = (r, simboli, dadi, prese) => { for (let g = 0; g < 300; g++) { const k = (r() * dadi) | 0, z = simboli[(r() * simboli.length) | 0], D = DOVE[z], n = D[(r() * D.length) | 0]; if (!prese.some((x) => x[0] === k && x[1] === n)) return [k, n, z]; } return null; };
// tre proposte diverse fra loro: simboli diversi quando si può
export function proposte(regione, vinte, prese, giro = 0) {
  const R = REGIONI[regione], r = caso(regione * 1000 + vinte * 37 + giro * 7001 + 11), L = [], dadi = Math.max(R.terre[Math.min(TERRE - 1, vinte)].dadi, 2);
  for (let g = 0; g < 60 && L.length < 3; g++) { const x = pesca(r, R.simboli, dadi, [...prese, ...L]); if (!x || (g < 40 && L.some((y) => y[2] === x[2]))) continue; L.push(x); } return L;
}
export function facceRivale(regione, terra) { const R = REGIONI[regione], r = caso(regione * 1000 + terra * 91 + 5), L = [], dadi = R.terre[terra].dadi; for (let i = 0; i < terra; i++) { const x = pesca(r, R.simboli, dadi, L); if (x) L.push(x); } return L; }
export const perDado = (L, dadi) => Array.from({ length: dadi }, (_, k) => Object.fromEntries(L.filter((x) => x[0] === k).map((x) => [x[1], x[2]])));
export function defViaggio(regione, terra, mie, seme = SEMI[regione]?.[terra] ?? regione * 100 + terra + 1) {
  const { liv, ...c } = REGIONI[regione].terre[terra]; void liv; return { seme, def: terraDaSeme(seme, { ...c, facce1: perDado(mie, c.dadi), facce2: perDado(facceRivale(regione, terra), c.dadi) }) };
}
