// Le terre delle partite libere: solo quelle in parità, provate prima da due computer uguali (strumenti/genera-libere.js).
import LIBERE from './dati/libere.json' with { type: 'json' };
import { terraDaSeme, TIPI } from './terre.js';
let ultime = []; // le ultime viste non tornano subito
export function terraLibera(tipo, comincia, facce = null) {
  const L = LIBERE[tipo].filter((s) => !ultime.includes(s)), seme = L[Math.floor(Math.random() * L.length)]; ultime = [...ultime, seme].slice(-40);
  return { seme, ambiente: tipo, def: terraDaSeme(seme, { ...TIPI[tipo], comincia, spareggio: comincia, facce1: facce, facce2: facce }) };
}
