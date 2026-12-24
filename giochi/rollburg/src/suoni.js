// Suoni costruiti dal codice: legno, ceramica, ottone. Nessun file, nessuna licenza da ricordare.
let ctx = null, uscita = null, acceso = true; const B = {};
let seme = 7; const rnd = () => { seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0; return seme / 4294967296; };
const buf = (s, sr) => new Float32Array(Math.ceil(s * sr));
const modi = (b, sr, m, td, g = 1, t0 = 0) => { for (const [f, a] of m) { const te = td / f, w = 2 * Math.PI * f / sr; for (let i = Math.floor(t0 * sr); i < b.length; i++) { const t = i / sr - t0; b[i] += g * a * Math.min(1, t / 0.0008) * Math.exp(-t / te) * Math.sin(w * (i - t0 * sr)); } } return b; };
const colpo = (b, sr, ms, g, t0 = 0, dolce = 0.45) => { const n = ms / 1000 * sr, o = Math.floor(t0 * sr); let y = 0; for (let i = 0; i < n && o + i < b.length; i++) { const x = (rnd() * 2 - 1) * (1 - i / n); y += dolce * (x - y); b[o + i] += g * y; } return b; };
const NOTE = [0, 392, 440, 523.25, 587.33, 659.26, 783.99]; // una nota per ogni numero del dado
const RICETTE = {
  tasto: (sr) => modi(colpo(buf(0.06, sr), sr, 2, 0.3), sr, [[1250, 0.7], [2300, 0.2]], 5, 0.5),
  scelta: (sr) => modi(colpo(buf(0.09, sr), sr, 1.5, 0.25), sr, [[820, 0.8], [1640, 0.3]], 9, 0.5),
  rotola: (sr) => { const b = buf(0.24, sr); colpo(b, sr, 26, 0.16, 0, 0.12); return modi(b, sr, [[410, 0.35], [690, 0.18]], 3.2, 0.5, 0.01); },
  posa: (sr) => modi(modi(colpo(buf(0.16, sr), sr, 2.5, 0.5), sr, [[930, 1], [1790, 0.5], [2850, 0.25]], 3.2, 0.7), sr, [[310, 0.9], [505, 0.5]], 3.4, 0.9),
  batte: (sr) => modi(modi(colpo(buf(0.3, sr), sr, 6, 0.9), sr, [[190, 1], [330, 0.7], [610, 0.3]], 6, 1), sr, [[1500, 0.4], [2650, 0.2]], 10, 0.6),
  // l'1 che batte il 6: botta, fischio che sale e ricade, due note di festa
  gigante: (sr) => { const b = modi(modi(colpo(buf(1.35, sr), sr, 6, 0.9), sr, [[190, 1], [330, 0.7], [610, 0.3]], 6, 1), sr, [[1500, 0.4], [2650, 0.2]], 10, 0.5), L = 0.62; let fase = 0; for (let i = 0; i < L * sr; i++) { const u = i / sr / L, f = 460 + 980 * Math.sin(Math.PI * (0.08 + 0.84 * u)); fase += 2 * Math.PI * f / sr; b[i + Math.floor(0.07 * sr)] += 0.2 * Math.sin(Math.PI * u) * (Math.sin(fase) + 0.18 * Math.sin(2 * fase)); } modi(b, sr, [[783.99, 1], [1568, 0.35], [2352, 0.12]], 120, 0.42, 0.8); return modi(b, sr, [[1046.5, 1], [2093, 0.35], [3140, 0.12]], 170, 0.46, 0.92); },
  conquista: (sr) => { const b = buf(0.95, sr); modi(b, sr, [[587.33, 1], [1174.7, 0.4], [1762, 0.15]], 110, 0.5); modi(b, sr, [[880, 1], [1760, 0.35], [2640, 0.12]], 130, 0.5, 0.075); return b; },
  crolla: (sr) => { const b = buf(0.5, sr); for (let i = 0; i < 9; i++) colpo(b, sr, 14, 0.5 - i * 0.04, i * 0.03 + rnd() * 0.02, 0.18); return modi(b, sr, [[150, 0.8], [240, 0.5]], 9, 0.6); },
  cannone: (sr) => { const b = buf(0.6, sr); colpo(b, sr, 150, 1, 0, 0.09); return modi(b, sr, [[78, 1], [118, 0.6]], 12, 1.1); },
  mura: (sr) => modi(colpo(buf(0.3, sr), sr, 12, 0.6, 0, 0.2), sr, [[240, 1], [420, 0.6], [760, 0.3]], 7, 0.8),
  oro: (sr) => modi(modi(buf(0.7, sr), sr, [[1568, 1], [3140, 0.3]], 260, 0.4), sr, [[2093, 1], [4186, 0.25]], 300, 0.4, 0.07),
  no: (sr) => modi(modi(buf(0.2, sr), sr, [[220, 1], [330, 0.3]], 12, 0.6), sr, [[185, 1], [277, 0.3]], 12, 0.6, 0.075),
  vittoria: (sr) => { const b = buf(1.9, sr); [523.25, 659.26, 783.99, 1046.5].forEach((f, i) => modi(b, sr, [[f, 1], [f * 2, 0.4], [f * 3, 0.15]], 330, 0.42, i * 0.12)); return b; },
  sconfitta: (sr) => { const b = buf(1.3, sr); [440, 349.23, 293.66].forEach((f, i) => modi(b, sr, [[f, 1], [f * 2, 0.25]], 150, 0.42, i * 0.16)); return b; },
};
for (let n = 1; n < 7; n++) RICETTE['fonda' + n] = (sr) => { const f = NOTE[n], b = modi(colpo(buf(0.55, sr), sr, 2, 0.3), sr, [[f, 1], [f * 2.01, 0.35], [f * 3.9, 0.16]], 78, 0.6); return modi(b, sr, [[310, 0.7]], 3.2, 0.7); };
function prepara(n) { if (B[n] || !ctx || !RICETTE[n]) return B[n]; const sr = ctx.sampleRate, d = RICETTE[n](sr); let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); const a = ctx.createBuffer(1, d.length, sr), c = a.getChannelData(0), k = 0.7 / (pk || 1), coda = Math.min(d.length, sr * 0.012); for (let i = 0; i < d.length; i++) c[i] = d[i] * k * Math.min(1, (d.length - i) / coda); return (B[n] = a); }
export function sveglia() { // si può accendere solo dopo un tocco
  if (!acceso) return; try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); uscita = ctx.createGain(); uscita.gain.value = 0.5; const l = ctx.createDynamicsCompressor(); uscita.connect(l); l.connect(ctx.destination); setTimeout(() => ['posa', 'rotola', 'conquista', 'fonda3', 'fonda4', 'fonda5', 'fonda6'].forEach(prepara), 60); } if (ctx.state !== 'running') ctx.resume(); } catch { ctx = null; }
}
const VOL = { tasto: 0.35, scelta: 0.4, rotola: 0.4, posa: 0.6, batte: 0.95, gigante: 0.95, conquista: 0.55, crolla: 0.7, cannone: 0.9, mura: 0.7, oro: 0.5, no: 0.45, vittoria: 0.8, sconfitta: 0.6 };
export function suona(n, x) { if (!acceso || !ctx || ctx.state !== 'running') return; if (n === 'fonda') n = 'fonda' + (x || 1); const b = prepara(n); if (!b) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = 1 + (Math.random() - 0.5) * 0.03; g.gain.value = VOL[n] ?? 0.55; s.connect(g); g.connect(uscita); s.start(); }
export function accendi(si) { acceso = si; if (!si && ctx) ctx.suspend(); else if (si) sveglia(); }
export const RICETTE_PER_PROVA = RICETTE;
