// «La mossa che ti è sfuggita»: a fine partita lo stesso motore dell'avversario ripassa i turni di chi ha giocato
// e ne sceglie uno solo, quello che è costato di più. È una stima, non un verdetto: per questo si dice «circa».
import { Partita } from './regole.js';
import { Cervello } from './cervello.js';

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
export function* rivedi(terra, mosse, io, o = { mosse: 40 }) {
  const c = new Cervello(terra); let peggio = null;
  for (const x of turni(terra, mosse)) {
    if (x.chi !== io) continue; const g = c.pensa(x.s, o); let q; do { q = g.next(); yield; } while (!q.done);
    const meglio = q.value.a, a = valore(c, x.s, meglio), b = valore(c, x.s, x.m), perso = a - b; yield;
    if (perso > (peggio?.perso ?? 0)) peggio = { ...x, meglio, perso, paesi: perso / 10, decisivo: a > 5e4 && b < 5e4 };
  }
  return peggio && (peggio.decisivo || peggio.paesi >= 1) ? peggio : null; // sotto un paese di differenza non è un errore da segnalare
}
