// Gli avversari: ognuno è un dado arancio con una faccia, un cappello e un umore. Solo disegno, la forza sta in cervello.js.
import { disegno } from './figure.js';
const CORPO = '#E4590F', BORDO = '#A23C06', NERO = '#2A1608', AV = '#FFF9EC';
const tratto = (d, c = NERO, s = 2.8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round"/>`, pieno = (d, c) => `<path d="${d}" fill="${c}"/>`, tondo = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const chiaro = (d, c = '#FFFDF6') => `<path d="${d}" fill="${c}" stroke="#CDC3AB" stroke-width="1.400" stroke-linejoin="round"/>`; // il bianco ha un bordo, se no si perde sullo sfondo avorio
const occhi = (dx, dy) => tondo(23, 42, 6.4, AV) + tondo(41, 42, 6.4, AV) + tondo(23 + dx, 42 + dy, 3.2, NERO) + tondo(41 + dx, 42 + dy, 3.2, NERO);
const UMORE = {
  normale: [occhi(-1.4, 1.4), tratto('M26 54.500q6 4.500 12 0')],
  chiusi: [tratto('M17.500 42.500q5.500 3 11 0M35.500 42.500q5.500 3 11 0', NERO, 3), tratto('M26 54.500q6 4.500 12 0')],
  pensa: [occhi(1.8, -2.4), tratto('M29 56.500h8')],
  felice: [tratto('M17.500 43.500q5.500-7 11 0M35.500 43.500q5.500-7 11 0', NERO, 3.2), pieno('M23.500 52.500h17a8.500 8 0 0 1-17 0z', NERO) + pieno('M27.500 58.500q4.500-2.500 9 0a8.500 8 0 0 1-9 0z', '#F2A63C')],
  triste: [occhi(0.4, 2.2) + tratto('M16.500 34.500l9-3.500M47.500 34.500l-9-3.500', NERO, 2.6), tratto('M26.500 58q5.500-5 11 0') + pieno('M51.500 41c3 4 4 5.800 4 7.600a4 4 0 0 1-8 0c0-1.800 1-3.600 4-7.600z', '#A9DAF0')],
  ahi: [tratto('M18 37.500l8 4.500-8 4.500M46 37.500l-8 4.500 8 4.500', NERO, 3.2), tratto('M24 57l4-3.500 4 3.500 4-3.500 4 3.500')],
};
const CAPPELLO = [ // dall'apprendista alla leggenda
  () => pieno('M11 25C8 12 21 5 34 6.500c13 1.500 21 8 18.500 16C45 27 19 28.500 11 25z', '#3C8560') + tratto('M35 7l2.500-5', '#3C8560', 3.6) + tratto('M11.500 24.500c11 3.500 31 2.500 41-2', '#275C42', 3.4),
  () => pieno('M1.500 22.500C8 29.500 56 29.500 62.500 22.500 56 17 8 17 1.500 22.500z', '#DDAF3E') + pieno('M16.500 21.500C16.500 9 22.500 3.500 32 3.500S47.500 9 47.500 21.500c-9 3-22 3-31 0z', '#F2CF6B') + pieno('M16.400 17.500c9 3.500 22.200 3.500 31.200 0v4.500c-9 3.200-22.200 3.200-31.200 0z', '#8F5B41') + tratto('M37.500 56l15 4.500', '#DDAF3E', 2.6),
  () => chiaro('M14 22C5 19 6 7.500 16.500 8.500 20 1.500 33 .5 38 5.500c10-1.500 17 8 11 17z') + `<rect x="11" y="18.500" width="42" height="8" rx="4" fill="#E2DCCB"/>` + tondo(15.5, 51, 2.6, '#FFFDF6') + tondo(19.5, 55.5, 1.6, '#FFFDF6') + tondo(49, 50.5, 2.2, '#FFFDF6'),
  () => pieno('M13.500 23C13 11 21 5.500 32 5.500S51 11 50.500 23z', '#8E2A3C') + tratto('M9 24.500q23-7 46 0', '#6A1B2A', 5.4) + chiaro('M45 15.500C46 6 53.500.8 62 1.500 61 9.500 56 15.500 47 18z') + pieno('M32 51.500c-3-3-8-3-10.500-.2-2 2-4 2.200-6.500.9 2 5.500 10.800 6.500 17 2.600 6.200 3.900 15 2.900 17-2.600-2.500 1.300-4.500 1.100-6.500-.9-2.500-2.800-7.500-2.800-10.500.2z', '#4A2110'),
  () => pieno('M31 7C33 0 45-2.500 54 3c-6 .5-12 4-15 8z', '#C8321F') + pieno('M9 27C7.500 12 18 5 32 5s24.500 7 23 22z', '#93A5B0') + pieno('M29.500 5h5v21h-5z', '#C9D6DD') + tratto('M9.500 26.500h45', '#667984', 4.6),
  (umore) => pieno('M4 26C9 9 21 6 32 6s23 3 28 20C46 19 18 19 4 26z', '#26323A') + tratto('M9.500 22.500C20 15.500 44 15.500 54.500 22.500', '#E3B758', 2.4) + tondo(32, 12.5, 3.6, '#E3B758') + `<circle cx="41" cy="42" r="8.800" fill="none" stroke="#F0CC6E" stroke-width="2.600"/>` + tratto('M48.500 47c3 4.500 3.500 9 2.500 13.500', '#F0CC6E', 1.8) + (umore === 'triste' ? '' : tratto('M16.500 32.500l10 1.500', NERO, 2.8)),
  () => chiaro('M7 25L32 2.500 57 25z') + pieno('M32 2.500L57 25H36z', '#E9E3D3') + `<rect x="5" y="22.500" width="54" height="6.500" rx="2.500" fill="#D9D2BF"/>` + tratto('M22 19.500h10M26 15h7', '#A9A392', 1.8) + `<circle cx="23" cy="42" r="8.400" fill="none" stroke="#26323A" stroke-width="2.600"/><circle cx="41" cy="42" r="8.400" fill="none" stroke="#26323A" stroke-width="2.600"/>` + tratto('M31 41q1-1.200 2 0', '#26323A', 2.4),
  () => pieno('M11.500 26L8 7.500l12.500 9L32 2.500l11.500 14L56 7.500 52.500 26z', '#EBC155') + tratto('M12 25.500h40', '#B98A2B', 4.4) + tondo(32, 17.5, 3, '#C8321F') + tondo(20.5, 20, 2.1, '#27429F') + tondo(43.5, 20, 2.1, '#27429F') + pieno('M9 47c1 16 10 24 23 24s22-8 23-24c-4.500 6-10 5.500-13.500 3.500-4 3-15 3-19 0C19 52.500 13.500 53 9 47z', '#F6F3EA'),
];
export function volto(livello, umore = 'normale', misura = 48) {
  const [o, b] = UMORE[umore] || UMORE.normale, testa = `<rect x="8" y="22" width="48" height="46" rx="13" fill="${BORDO}"/><rect x="8" y="18" width="48" height="46" rx="13" fill="${CORPO}"/>`;
  const c = CAPPELLO[livello - 1]?.(umore) || ''; return disegno(livello === 8 ? testa + o + c + b : testa + o + b + c, misura, (misura * 72) / 64, 'volto', '0 0 64 72');
}
