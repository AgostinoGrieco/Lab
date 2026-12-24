// «La mossa che ti è sfuggita»: a fine partita lo stesso motore dell'avversario ripassa i turni di chi ha giocato
// e ne sceglie uno solo, quello che è costato di più. Il motore propone, ma si mostra solo ciò che si vede anche contando i paesi.
import { Partita } from './regole.js';
import { Cervello } from './cervello.js';
import { risposta } from './aiuti.js';

export function turni(terra, mosse) {
  const p = new Partita(terra), L = []; let i = 0;
  while (i < mosse.length && !p.finita) { const s = Uint8Array.from(p.s), chi = p.turno, giro = p.giro, da = i, m = []; while (i < mosse.length && p.turno === chi && !p.finita) { m.push(mosse[i]); p.gioca(mosse[i++]); p.n = 0; } L.push({ s, chi, giro, da, m }); }
  return L;
}
// quanto vale un piano dopo la risposta migliore del rivale, con la stessa misura usata per scegliere
export function valore(c, s, mosse) {
  c.pronto(s); const p = c.turno; for (const m of mosse) c.gioca(m); const v = c.giudizio(p); if (c.finita) return v * 1.02;
  const R = c.finali(3 - p); let r = R[0]; for (const q of R) if (q.v > r.v) r = q; for (const a of r.a) c.gioca(a); return c.giudizio(p) + v * 0.02;
}
// i paesi, miei e suoi, dopo un turno e la risposta del rivale che gli conviene di più: un conto che si può rifare sul tavolo
function conto(p, s, mosse, io) {
  p.carica(s); for (const m of mosse) { if (p.finita || p.turno !== io) break; p.gioca(m); } const [a, b] = p.punti(); if (p.finita) return io === 1 ? [a, b] : [b, a]; const [suoi, miei] = risposta(p).meglio; return [miei, suoi];
}
export function* rivedi(terra, mosse, io, o = { mosse: 40 }) {
  const c = new Cervello(terra), q = new Partita(terra), L = turni(terra, mosse), scarto = () => { const [a, b] = q.punti(); return io === 1 ? a - b : b - a; }; let peggio = null; if (!L.length) return null;
  q.carica(L.at(-1).s); for (const m of L.at(-1).m) q.gioca(m); const fine = scarto(), vinta = q.vincitore() === io; // com'è finita davvero
  for (const [n, x] of L.entries()) {
    if (x.chi !== io) continue; let vero = fine; if (L[n + 2]) { q.carica(L[n + 2].s); vero = scarto(); } // e com'era dopo la risposta che il rivale ha dato davvero
    const g = c.pensa(x.s, o); let z; do { z = g.next(); yield; } while (!z.done);
    const meglio = z.value.a, a = valore(c, x.s, meglio), b = valore(c, x.s, x.m), perso = a - b; yield;
    if (perso <= (peggio?.perso ?? 0)) continue; const conLaTua = conto(q, x.s, x.m, io), conQuesta = conto(q, x.s, meglio, io), paesi = conQuesta[0] - conQuesta[1] - conLaTua[0] + conLaTua[1], decisivo = !vinta && a > 5e4 && b < 5e4;
    if (decisivo || (paesi >= 2 && conQuesta[0] - conQuesta[1] > vero)) peggio = { ...x, meglio, perso, paesi, conLaTua, conQuesta, decisivo };
  }
  return peggio && (peggio.decisivo || peggio.perso >= 10) ? peggio : null; // un paese solo di differenza non insegna niente: chi gioca così bene legge che non ha sbagliato
}
