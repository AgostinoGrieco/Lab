// Le lezioni: si impara facendo, una cosa alla volta. Ogni campo è controllato dal risolutore nelle prove.
import { ORIENTA } from './regole.js';
const o = (s, n, e) => ORIENTA.findIndex((x) => x[0] === s && x[1] === n && x[2] === e);
const campo = (mio, paesi, rivali = [], acqua = []) => ({ W: 3, H: 4, acqua, citta: [], paesi: paesi.map(([c, n]) => [c, 2, n]), dadi: [{ p: 1, c: 10, o: mio }, ...rivali.map(([c, v]) => ({ p: 2, c, o: v }))], azioni: 250, primeAzioni: 250, giri: 1 });
export const LEZIONI = [
  { testo: 'lez0a', poi: 'lez0b', def: campo(o(2, 3, 1), []), meta: { tipo: 'arriva', c: 4 }, minimo: 2, dito: [10, 7], strada: 7 },
  { testo: 'lez1', def: campo(o(2, 1, 4), [[7, 5]]), minimo: 1 },
  { testo: 'lez2', def: campo(o(6, 2, 4), [[7, 5]]), minimo: 3 },
  { testo: 'lez3', def: campo(o(6, 2, 4), [[4, 6]]), minimo: 2 },
  { testo: 'lez4', def: campo(o(3, 5, 1), [], [[3, o(5, 4, 1)]]), meta: { tipo: 'batti' }, minimo: 3 },
];
// la prima partita vera: campo piccolo, due dadi, sei giri, avversario che si distrae
export const PRIMA = { W: 4, H: 5, dadi: 2, giri: 6 };
