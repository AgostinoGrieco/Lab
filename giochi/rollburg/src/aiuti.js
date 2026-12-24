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
