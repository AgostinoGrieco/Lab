// La mappa del Viaggio: ogni regione è un piccolo plastico coi pezzi del tavolo. Blu le terre vinte, arancio quelle da prendere, il dado su quella che tocca a te.
import { app } from './app.js';
import { ORIENTA } from './regole.js';
import { REGIONI, TERRE } from './viaggio.js';

const W = 5, H = 3, N = W * H;
// da 1 a 8 la strada delle terre, dal lato di chi gioca fino alla città; ~ è acqua
const STRADE = {
  prato: ['.5678', '34~..', '21..~'],
  duna: ['876..', '.~54.', '.123.'],
  neve: ['~678.', '.543.', '..~21'],
  laguna: ['78~~.', '654~~', '~~321'],
  sera: ['678.~', '54~..', '.321.'],
};
const VERSO = Array.from({ length: 7 }, (_, n) => ORIENTA.findIndex(([s, a, e]) => s === n && a !== 7 && e < 4));
export function pianta(r) { const L = STRADE[REGIONI[r].id].join(''), terre = Array(TERRE), acqua = new Uint8Array(N); for (let c = 0; c < N; c++) { if (L[c] === '~') acqua[c] = 1; else if (L[c] !== '.') terre[L[c] - 1] = c; } return { terre, acqua }; }

const pronti = new Map(); // l'ultimo disegno di ogni regione: tornando sulla mappa non si rifà
// vinte: quante terre sono già tue; dado: la terra dove si gioca (o -1); chiusa: i paesi restano grigi
export function plastico(r, { vinte, dado, chiusa, largo }) {
  const chi = `${vinte}-${dado}-${chiusa}-${largo}-${app.scena.dpr}`; if (pronti.get(r)?.chi === chi) return pronti.get(r);
  const { terre, acqua } = pianta(r), valore = new Uint8Array(N).fill(1), di = new Uint8Array(N), num = new Uint8Array(N), segni = new Uint8Array(N), occ = new Int8Array(N).fill(-1), D = dado >= 0 ? 1 : 0;
  terre.forEach((c, i) => { di[c] = i < vinte ? 1 : chiusa ? 3 : 2; num[c] = Math.min(6, i + 1); if (i === TERRE - 1) segni[c] = 1; }); valore[terre[TERRE - 1]] = 3; if (D) occ[terre[dado]] = 0;
  const terra = { W, H, N, D, dA: D, acqua, valore, simboli: new Uint8Array(8) }, pezzo = { occ, padrone: (c) => di[c], numero: (c) => num[c], segni: (c) => segni[c], casella: () => terre[dado], verso: () => VERSO[Math.min(6, dado + 1)] };
  const tela = document.createElement('canvas'), x = app.scena.ritratto(tela, terra, pezzo, { ambiente: REGIONI[r].id, seme: 41 + r * 13, largo }); if (!x) return null; tela.setAttribute('aria-hidden', 'true');
  const fatto = { chi, tela, alto: x.alto, punti: terre.map((c) => x.punti[c]) }; pronti.set(r, fatto); return fatto;
}
