// Aiuti per chi gioca: solo cose che si potrebbero vedere guardando bene il tavolo.
import { Partita, PASSA, GIRA, SOPRA, FACCE, batte, difesa } from './regole.js';

// tutte le strade di un turno intero per chi deve muovere, con tutti i suoi dadi e le sue facce: dopo ogni rotolamento chiama visita()
function strade(p, visita) {
  const chi = p.turno, visti = new Set(), buf = new Uint8Array(64);
  (function avanti() { for (const m of buf.slice(0, p.legali(buf))) { const qui = p.n; p.gioca(m); visita(); if (p.turno === chi && !p.finita && !visti.has(p.impronta)) { visti.add(p.impronta); avanti(); } p.annulla(qui); } })();
}
// i miei paesi che posso perdere al prossimo turno, presi dal rivale o cancellati dal suo Cannone: gli stessi che conta la frase «può prenderti fino a N paesi»
export function pericoli(p, io) {
  const q = new Partita(p.t), r = new Set(), miei = []; q.carica(p.s); if (q.turno === io && !q.finita) q.gioca(PASSA); if (q.finita) return r;
  for (let c = 0; c < q.t.N; c++) if (q.padrone(c) === io) miei.push(c); strade(q, () => { for (const c of miei) if (q.padrone(c) !== io) r.add(c); }); return r;
}
// che cosa succede se il dado k rotola verso d: serve per i numeri in anteprima
export function anteprima(p, k, d) {
  const t = p.t, io = p.di(k), c = p.casella(k), j = t.vicini[c * 4 + d]; if (j < 0) return null;
  const n = SOPRA[GIRA[p.verso(k) * 4 + d]], q = p.occ[j], z = t.simboli[k * 8 + n], base = { c: j, d, n, z };
  if (q >= 0) { if (p.di(q) === io) return { ...base, tipo: 'mio' }; if (!batte(n, p.sopra(q)) && z !== FACCE.MARTELLO) return { ...base, tipo: 'chiuso', contro: p.sopra(q) }; }
  const w = p.padrone(j), b = p.numero(j), contro = difesa(b, p.segni(j)), presa = w && w !== io && (batte(n, contro) || z === FACCE.SPIA);
  const tipo = q >= 0 ? 'batte' : w === 0 ? 'fonda' : w === io ? (n > b ? 'cresce' : 'niente') : presa ? 'conquista' : 'niente';
  return { ...base, tipo, presa, era: b };
}

// dove può arrivare il dado k coi rotolamenti che restano: per ogni casella la strada migliore, e se in fondo prende qualcosa
export function arrivi(p, k, massimo = 5) {
  const io = p.di(k), conto = () => { const [a, b] = p.punti(); return io === 1 ? a - b : b - a; }, prima = conto(), r = new Map(), via = [], sopra = new Set(); for (let q = 0; q < p.t.D; q++) if (p.di(q) !== io) sopra.add(p.casella(q)); // dove adesso c'è un dado rivale: uno battuto per strada e ritrovato a casa sua non è una presa
  (function avanti() {
    for (let d = 0; d < 4; d++) {
      const a = anteprima(p, k, d); if (!a || a.tipo === 'mio' || a.tipo === 'chiuso') continue;
      const qui = p.n, presa = !!a.presa || (a.tipo === 'batte' && sopra.has(a.c)); p.gioca(k * 4 + d); via.push(d); const resa = conto() - prima, v = r.get(a.c);
      if (!v || (presa !== v.presa ? presa : resa !== v.resa ? resa > v.resa : via.length < v.via.length)) r.set(a.c, { via: [...via], presa, resa, n: a.n });
      if (p.turno === io && !p.finita && via.length < massimo) avanti();
      via.pop(); p.annulla(qui);
    }
  })();
  return r;
}
// il turno di chi deve muovere, guardando tutte le strade: quanti paesi può togliere al massimo e il miglior punteggio che può raggiungere
export function risposta(p) {
  const chi = p.turno, conto = () => { const [a, b] = p.punti(); return chi === 1 ? [a, b] : [b, a]; }, [, tuoi] = conto(); let toglie = 0, meglio = conto();
  strade(p, () => { const [s, i] = conto(); toglie = Math.max(toglie, tuoi - i); if (s - i > meglio[0] - meglio[1]) meglio = [s, i]; });
  return { toglie, meglio };
}
// quali numeri fanno cadere il paese su una casella; se sopra c'è un dado, lo stesso numero deve battere anche quello
export const cade = (p, c) => { const q = p.occ[c]; return [1, 2, 3, 4, 5, 6].filter((n) => batte(n, difesa(p.numero(c), p.segni(c))) && (q < 0 || p.di(q) !== p.padrone(c) || batte(n, p.sopra(q)))); };
