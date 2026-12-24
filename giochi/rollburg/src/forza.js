// Forza di gioco: una stima onesta, con il suo margine d'errore. Conta solo le partite libere contro il computer.
// La forza di ogni avversario viene da migliaia di partite fra computer (docs/misure.md); 400 punti = vince 10 volte su 11.
export const FORZE = [0, 400, 795, 1105, 1435, 1625, 1810, 2015, 2295];
const LOG = Math.log(10) / 400, attesa = (a, b) => 1 / (1 + Math.exp((b - a) * LOG));
export function stima(dati) { // dati: { livello: [vinte, giocate] }, già alleggeriti dal tempo
  const m0 = 850, s0 = 500; let r = m0, n = 0; for (const l in dati) n += dati[l][1]; if (!n) return null;
  for (let g = 0; g < 40; g++) { let d = -(r - m0) / (s0 * s0), h = 1 / (s0 * s0); for (const l in dati) { const [v, k] = dati[l], p = attesa(r, FORZE[l]); d += LOG * (v - k * p); h += LOG * LOG * k * p * (1 - p); } r += Math.max(-200, Math.min(200, d / h)); if (Math.abs(d / h) < 0.5) { const e = 1.96 / Math.sqrt(h); return { forza: Math.round(r), errore: Math.round(e), partite: n }; } }
  return { forza: Math.round(r), errore: 400, partite: n };
}
// ogni partita nuova pesa un po' più delle vecchie: la stima segue chi migliora
export function segna(dati, livello, vinta) { for (const l in dati) dati[l] = [dati[l][0] * 0.97, dati[l][1] * 0.97]; const x = dati[livello] || [0, 0]; dati[livello] = [x[0] + (vinta ? 1 : 0), x[1] + 1]; return dati; }
export const probabilita = (forza, livello) => attesa(forza, FORZE[livello]);
