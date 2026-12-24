// La sfida del giorno: la stessa per tutti, scelta dalla data del telefono. Nessuna serie da difendere, nessun premio da perdere.
import { linguaOra } from './testi.js';
export const PRIMO = Date.UTC(2026, 11, 24);
export const oggi = () => { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - PRIMO) / 864e5); };
export const quale = (g, n) => ((g % n) + n) % n;
export const dataDi = (g) => new Date(PRIMO + g * 864e5);
export const scrivi = (g, corta) => dataDi(g).toLocaleDateString(linguaOra() === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: corta ? 'short' : 'long', timeZone: 'UTC' });
