// Piccoli disegni piatti: facce di dado e piantine delle terre. Usati nelle schermate, non sul tavolo.
import { PUNTI } from './punti.js';
import { SOPRA } from './regole.js';
const NS = 'http://www.w3.org/2000/svg';
export const disegno = (html, w, h, cl, vb) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('width', w); s.setAttribute('height', h); s.setAttribute('class', cl); s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; };
const pallini = (n, x, y, l, c) => PUNTI[n].map(([a, b]) => `<circle cx="${x + l / 2 + a * l * 0.255}" cy="${y + l / 2 + b * l * 0.255}" r="${n === 1 ? l * 0.125 : l * 0.095}" fill="${c}"/>`).join('');
export const COL = { 1: { corpo: '#27429F', bordo: '#16275F', punti: '#FFF9EC', chiaro: '#C6D2F3', tetto: '#4A69C2' }, 2: { corpo: '#E4590F', bordo: '#A23C06', punti: '#FFF9EC', chiaro: '#FBD49A', tetto: '#C45A0F' }, 3: { chiaro: '#CFCBBF', tetto: '#8C8A84' } };
export function faccia(n, { p = 1, forgiata = false, misura = 48 } = {}) {
  const c = COL[p]; return disegno(`<rect x="2" y="5" width="44" height="42" rx="11" fill="${c.bordo}"/><rect x="2" y="1" width="44" height="42" rx="11" fill="${c.corpo}"/>${forgiata ? '<rect x="8" y="6" width="32" height="32" rx="6" fill="#EEF2F4"/>' : ''}${pallini(n, 2, 0, 44, forgiata ? '#26323A' : c.punti)}`, misura, misura, 'dadino', '0 0 48 48');
}
// piantina: caselle, laghi, città, paesi liberi, dadi di partenza
export function piantina(def, ambiente, largo = 132) {
  const { W, H } = def, A = { prato: ['#CFDCAB', '#C6D5A0', '#5FA9B4', '#A9744C'], duna: ['#EADFC8', '#E2D5BA', '#58A8A6', '#8F5B41'], neve: ['#F4F7F7', '#E3EBEE', '#8CC3D8', '#5E7389'], laguna: ['#F0EAD8', '#E8E0CB', '#3E9FB0', '#C49A6C'], sera: ['#D3CFD9', '#C8C4D1', '#4B6FA6', '#3B3454'] }[ambiente], acqua = new Set(def.acqua), citta = new Map(def.citta), lib = new Map((def.paesi || []).map((x) => [x[0], x[2]])); let o = `<rect width="${W * 10 + 4}" height="${H * 10 + 4}" rx="4" fill="${A[3]}"/>`;
  for (let i = 0; i < W * H; i++) { const x = (i % W) * 10 + 2, y = ((i / W) | 0) * 10 + 2; o += `<rect x="${x + 0.4}" y="${y + 0.4}" width="9.200" height="9.200" rx="1.400" fill="${acqua.has(i) ? A[2] : lib.has(i) ? '#CFCBBF' : A[((i % W) + ((i / W) | 0)) % 2]}"/>`; if (citta.has(i)) o += `<rect x="${x + 1.2}" y="${y + 1.2}" width="7.600" height="7.600" rx="1.200" fill="none" stroke="#D9A02C" stroke-width="1.500"/>`; if (lib.has(i)) o += pallini(lib.get(i), x + 0.5, y + 0.5, 9, '#6F6D68'); }
  for (const d of def.dadi) { const x = (d.c % W) * 10 + 2, y = ((d.c / W) | 0) * 10 + 2; o += `<rect x="${x + 0.9}" y="${y + 0.9}" width="8.200" height="8.200" rx="2" fill="${COL[d.p].corpo}"/>` + pallini(SOPRA[d.o], x + 0.9, y + 0.9, 8.2, COL[d.p].punti); }
  return disegno(o, largo, largo * (H * 10 + 4) / (W * 10 + 4), 'piantina', `0 0 ${W * 10 + 4} ${H * 10 + 4}`);
}
