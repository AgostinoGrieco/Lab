// Aiuti per chi gioca: solo cose che si potrebbero vedere guardando bene il tavolo.
import { GIRA, SOPRA, FACCE, batte, difesa } from './regole.js';

// i miei paesi che il rivale può prendere al prossimo turno, con il numero più alto che può farci arrivare
export function pericoli(p, io) {
  const t = p.t, riv = 3 - io, a = riv === 1 ? 0 : t.dA, b = riv === 1 ? t.dA : t.D, r = new Map();
  for (let k = a; k < b; k++) {
    let ora = [[p.casella(k), p.verso(k)]]; const visti = new Set([p.casella(k) * 24 + p.verso(k)]);
    for (let passo = 0; passo < t.azioni; passo++) { const poi = [];
      for (const [c, o] of ora) for (let d = 0; d < 4; d++) {
        const j = t.vicini[c * 4 + d]; if (j < 0) continue; const o2 = GIRA[o * 4 + d], su = SOPRA[o2], q = p.occ[j], z = t.simboli[k * 8 + su];
        if (q >= 0 && q !== k) { if (p.di(q) === riv) continue; if (!batte(su, p.sopra(q)) && z !== FACCE.MARTELLO) continue; }
        if (p.padrone(j) === io && (batte(su, difesa(p.numero(j), p.segni(j))) || z === FACCE.SPIA)) r.set(j, Math.max(r.get(j) || 0, su));
        const h = j * 24 + o2; if (!visti.has(h)) { visti.add(h); poi.push([j, o2]); } }
      ora = poi; }
  }
  return r;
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
  const io = p.di(k), conto = () => { const [a, b] = p.punti(); return io === 1 ? a - b : b - a; }, prima = conto(), r = new Map(), via = [];
  (function avanti() {
    for (let d = 0; d < 4; d++) {
      const a = anteprima(p, k, d); if (!a || a.tipo === 'mio' || a.tipo === 'chiuso') continue;
      const qui = p.n, presa = !!a.presa || a.tipo === 'batte'; p.gioca(k * 4 + d); via.push(d); const resa = conto() - prima, v = r.get(a.c);
      if (!v || (presa !== v.presa ? presa : resa !== v.resa ? resa > v.resa : via.length < v.via.length)) r.set(a.c, { via: [...via], presa, resa, n: a.n });
      if (p.turno === io && !p.finita && via.length < massimo) avanti();
      via.pop(); p.annulla(qui);
    }
  })();
  return r;
}
// il turno di chi deve muovere, guardando tutte le strade: quanti paesi può togliere al massimo e il miglior punteggio che può raggiungere
export function risposta(p) {
  const chi = p.turno, conto = () => { const [a, b] = p.punti(); return chi === 1 ? [a, b] : [b, a]; }, [, tuoi] = conto(), visti = new Set(), buf = new Uint8Array(64); let toglie = 0, meglio = conto();
  (function avanti() {
    for (const m of buf.slice(0, p.legali(buf))) {
      const qui = p.n; p.gioca(m); const [s, i] = conto(); toglie = Math.max(toglie, tuoi - i); if (s - i > meglio[0] - meglio[1]) meglio = [s, i];
      if (p.turno === chi && !p.finita && !visti.has(p.impronta)) { visti.add(p.impronta); avanti(); }
      p.annulla(qui);
    }
  })();
  return { toglie, meglio };
}
// quali numeri fanno cadere il paese su una casella; se sopra c'è un dado, lo stesso numero deve battere anche quello
export const cade = (p, c) => { const q = p.occ[c]; return [1, 2, 3, 4, 5, 6].filter((n) => batte(n, difesa(p.numero(c), p.segni(c))) && (q < 0 || p.di(q) !== p.padrone(c) || batte(n, p.sopra(q)))); };
