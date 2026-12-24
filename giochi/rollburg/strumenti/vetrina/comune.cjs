// Cose comuni agli strumenti della vetrina: il gioco vero, una partita fra due computer, un orologio finto che si ferma dove serve.
const path = require('path');
const R = path.join(__dirname, '..', '..'), PAG = 'file://' + path.join(R, 'dist/pagina/index.html');
const LANCIO = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
// sostituisce l'orologio della pagina: il tempo avanza solo con __scatto(ms), così ogni fotogramma viene uguale anche su una macchina lenta
const OROLOGIO = () => {
  let ora = 1000, id = 1; const T = new Map(), F = new Map(), base = Date.UTC(2026, 11, 24, 9);
  performance.now = () => ora; Date.now = () => base + ora;
  window.setTimeout = (f, ms = 0, ...a) => { T.set(id, { t: ora + Math.max(0, ms || 0), f: () => f(...a) }); return id++; }; window.clearTimeout = (i) => { T.delete(i); };
  window.requestAnimationFrame = (f) => { F.set(id, f); return id++; }; window.cancelAnimationFrame = (i) => { F.delete(i); };
  const canale = new MessageChannel(), attese = []; canale.port1.onmessage = () => attese.shift()?.(); const respiro = () => new Promise((ok) => { attese.push(ok); canale.port2.postMessage(0); }); // lascia finire le promesse in sospeso
  const viste = new Map();
  window.__scatto = async (ms) => {
    ora += ms; for (let g = 0; g < 4; g++) { const L = [...T].filter(([, x]) => x.t <= ora).sort((a, b) => a[1].t - b[1].t); if (!L.length) break; for (const [i, x] of L) if (T.delete(i)) x.f(); await respiro(); }
    const L = [...F]; F.clear(); for (const [, f] of L) f(ora); await respiro();
    for (const a of document.getAnimations()) { if (!viste.has(a)) { viste.set(a, ora - ms / 2); a.pause(); } const e = a.effect?.getComputedTiming().endTime ?? 0, q = ora - viste.get(a); if (q >= e && e !== Infinity) a.finish(); else a.currentTime = q; } // le animazioni dello stile seguono lo stesso orologio
  };
};
let mod = null;
const moduli = async () => (mod ||= { ...(await import('../../src/regole.js')), ...(await import('../../src/cervello.js')), ...(await import('../../src/terre.js')) });
const FORTE = { svista: 0.1, viste: 30, mosse: 8, risposte: 10 };
// una partita vera fra due computer, fermata all'inizio del turno di chi gioca al giro chiesto (o finita). `turno`: anche le mosse che il computer farebbe adesso.
async function giocata({ seme, giro, opz = {}, ambiente = 'prato', debole = false, livello = 6 }, turno = false) {
  const m = await moduli(), def = m.terraDaSeme(seme, opz), P = new m.Partita(new m.Terra(def)), c = new m.Cervello(P.t), r = m.caso(seme), mosse = [], pensa = (L) => { const g = m.turnoComputer(c, P.s, L, r); let x; do x = g.next(); while (!x.done); return x.value; };
  while (!P.finita && !(P.giro >= giro && P.turno === 1)) for (const a of pensa(debole && P.turno === 1 ? { svista: 0.4, viste: 12 } : FORTE)) { mosse.push(a); P.gioca(a); P.n = 0; }
  return { partita: { regole: m.REGOLE, cfg: { tipo: 'libera', livello, seme, ambiente, def }, mosse }, P, turno: turno ? pensa(FORTE) : null };
}
// apre nel gioco una partita già cominciata
const riprendi = (p, x) => p.evaluate((y) => { __gioco.M.partita = y; __gioco.S.riprendi(); }, x.partita);
// occhi aperti nella foto: qui un fotogramma dura anche mezzo secondo, e il battito di ciglia del rivale ci restava dentro. Chi ride o fa una smorfia resta com'è
const svegli = (p, finto) => p.evaluate(async (finto) => { const S = __gioco.scena, O = S.ospite; if (!O.visibile) return; O.siede(O.livello, O.px); clearTimeout(O.occhi); S.disegna(); if (finto) return __scatto(1); for (let i = 0; i < 3; i++) await new Promise((ok) => requestAnimationFrame(ok)); }, !!finto);
const testi = async () => (await import('../../src/testi.js')).tutti(); // le parole del gioco, nelle due lingue
module.exports = { R, PAG, LANCIO, OROLOGIO, moduli, giocata, riprendi, svegli, testi };
