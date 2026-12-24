// La sfida del giorno: la stessa per tutti, scelta dalla data del telefono. Nessuna serie da difendere, nessun premio da perdere.
import { linguaOra } from './testi.js';
export const PRIMO = Date.UTC(2026, 11, 24), DAL = -90; // l'elenco dei giorni passati comincia tre mesi prima del primo giorno e non si accorcia mai
export const oggi = () => { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - PRIMO) / 864e5); };
export const quale = (g, n) => ((g % n) + n) % n;
export const dataDi = (g) => new Date(PRIMO + g * 864e5);
const paese = () => (linguaOra() === 'it' ? 'it-IT' : 'en-GB');
export const meseDi = (g) => dataDi(g).toLocaleDateString(paese(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^./, (x) => x.toUpperCase());
export const scrivi = (g, corta) => dataDi(g).toLocaleDateString(paese(), { day: 'numeric', month: corta ? 'short' : 'long', timeZone: 'UTC' }).replace(/^1 (?=\D)/, paese().startsWith('it') ? '1º ' : '1 ');
