// Schermate per gli store, prese dal gioco vero. Uso: node strumenti/vetrina/schermate.cjs <cartella> <formati> <lingue> [scene]
// formati: telefono (Play, 1080×2160), iphone (1320×2868), ipad (2064×2752), tablet (Play 10", 1600×2560), pieghevole (2007×2853)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), PAG = 'file://' + path.join(R, 'dist/pagina/index.html');
const FORMATI = { telefono: [1080, 2160, 2.7], iphone: [1320, 2868, 3], ipad: [2064, 2752, 2], tablet: [1600, 2560, 2], pieghevole: [2007, 2853, 2.4] };
// ogni scena: titolo nelle due lingue, colore di fondo, come arrivarci
const SCENE = {
  1: { t: ['Dadi senza\nfortuna', 'Dice without\nluck'], c: '#253D86', s: '#FBF9F3', fa: 'meta' },
  2: { t: ['Il numero sopra\ndiventa un paese', 'The number on top\nbecomes a village'], c: '#A9D6C1', s: '#1F2A30', fa: 'scelta' },
  3: { t: ['Forgia le facce\ndei tuoi dadi', 'Forge the faces\nof your dice'], c: '#F2A12C', s: '#1F2A30', fa: 'forgia' },
  4: { t: ['Quaranta terre\nda conquistare', 'Forty lands\nto win'], c: '#2C6B4A', s: '#FBF9F3', fa: 'viaggio' },
  5: { t: ['Un rompicapo\nnuovo ogni giorno', 'A new puzzle\nevery day'], c: '#F3EEE1', s: '#1F2A30', fa: 'rompicapo' },
  6: { t: ['Rivedi la mossa\nche ti è sfuggita', 'See the move\nyou missed'], c: '#253D86', s: '#FBF9F3', fa: 'sfuggita' },
  7: { t: ['Otto avversari,\nnessun aiuto nascosto', 'Eight rivals,\nno hidden help'], c: '#A9D6C1', s: '#1F2A30', fa: 'rivali' },
};
const VIAGGIO = { prato: { passo: 8, facce: [[0, 3, 3], [1, 4, 6], [2, 4, 1], [0, 5, 3], [1, 5, 1], [2, 3, 3], [0, 6, 6]], margini: { 0: 5, 1: 3, 2: 8, 3: 2, 4: 6, 5: 1, 6: 4, 7: 3 }, giro: 0, perse: 0 }, duna: { passo: 3, facce: [[0, 3, 5], [1, 5, 2], [2, 4, 6]], margini: { 0: 4, 1: 2, 2: 7 }, giro: 0, perse: 0 } };
let mod = null;
async function giocata({ seme, giro, opz = {}, ambiente = 'prato', debole = false }) {
  mod ||= { ...(await import('../../src/regole.js')), ...(await import('../../src/cervello.js')), ...(await import('../../src/terre.js')) };
  const def = mod.terraDaSeme(seme, opz), t = new mod.Terra(def), P = new mod.Partita(t), c = new mod.Cervello(t), r = mod.caso(seme), mosse = [];
  while (!P.finita && !(P.giro >= giro && P.turno === 1)) { const L = debole && P.turno === 1 ? { svista: 0.4, viste: 12 } : { svista: 0.1, viste: 30, mosse: 8, risposte: 10 }, g = mod.turnoComputer(c, P.s, L, r); let x; do x = g.next(); while (!x.done); for (const m of x.value) { mosse.push(m); P.gioca(m); P.n = 0; } }
  return { cfg: { tipo: 'libera', livello: 6, seme, ambiente, def }, mosse };
}
const FA = {
  // una partita vera fra due computer, fermata all'inizio del turno di chi gioca (o finita)
  async partita(p, o) { const x = await giocata(o); await p.evaluate((y) => { __gioco.M.partita = y; __gioco.S.riprendi(); }, x); await p.waitForTimeout(900); },
  async meta(p) { await FA.partita(p, { seme: 14, giro: 8, opz: { laghi: 2 } }); },
  async scelta(p) { await FA.partita(p, { seme: 21, giro: 3 }); const q = await p.evaluate(() => { const T = __gioco.tavolo; return T.scena.proietta(T.p.casella(1), 0.74); }); await p.touchscreen.tap(q.x, q.y); await p.waitForTimeout(700); },
  async forgia(p) { await FA.partita(p, { seme: 9, giro: 9, opz: { facce1: [{ 3: 3, 5: 1 }, { 4: 6 }, { 6: 6, 2: 3 }], facce2: [{ 3: 3, 5: 1 }, { 4: 6 }, { 6: 6, 2: 3 }], citta: 4 }, ambiente: 'duna' }); await p.evaluate(() => { const v = __gioco.M.viaggio.duna; v.passo = 4; v.facce.length = 3; __gioco.S.forgia(1); }); await p.waitForTimeout(700); const c = await p.$('.carta'); if (c) await c.click(); await p.waitForTimeout(500); },
  async viaggio(p) { await p.evaluate(() => { __gioco.M.sbloccato = true; __gioco.S.viaggio(); }); await p.waitForTimeout(700); await p.evaluate(() => { document.querySelector('.corpo').scrollTop = 0; }); await p.waitForTimeout(200); },
  async rompicapo(p) { await p.evaluate(() => { __gioco.S.giorno?.(); }); await p.waitForTimeout(500); const b = await p.$('.foglio .primo'); if (b) await b.click(); await p.waitForTimeout(1500); },
  async sfuggita(p) { await FA.partita(p, { seme: 33, giro: 99, debole: true }); await p.waitForFunction(() => document.querySelector('.sfuggita .bottoni:not([hidden])'), null, { timeout: 60000 }); await p.waitForTimeout(600); },
  async rivali(p) { await p.evaluate(() => { __gioco.M.ultimoLivello = 6; __gioco.S.libera(); }); await p.waitForTimeout(700); },
};
(async () => {
  const [fuori, formati = 'telefono', lingue = 'it', scene = Object.keys(SCENE).join(',')] = process.argv.slice(2); fs.mkdirSync(fuori, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), font = ['Fraunces-Soft-600-Display'].map((f) => fs.readFileSync(path.join(R, 'src/font', f + '.woff2')).toString('base64'))[0];
  for (const f of formati.split(',')) for (const l of lingue.split(',')) for (const n of scene.split(',')) {
    const [W, H, d] = FORMATI[f], S = SCENE[n], w = Math.round(W / d), h = Math.round(H / d), testa = Math.round(h * 0.2), gw = Math.round(w * 0.86), gh = h - testa; // il gioco occupa il telefono finto fino al bordo in basso
    const c = await b.newContext({ viewport: { width: gw, height: Math.round(gh * 1.0) }, deviceScaleFactor: d, hasTouch: true, locale: l === 'it' ? 'it-IT' : 'en-GB' }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message));
    await p.addInitScript((x) => localStorage.setItem('rollburg-1', JSON.stringify(x)), { v: 1, lezioni: 9, suoni: false, lingua: l, viaggio: VIAGGIO, sbloccato: true, giocate: { 1: 4, 2: 6, 3: 5, 4: 7, 5: 6, 6: 3 }, vinte: { 1: 4, 2: 5, 3: 4, 4: 5, 5: 3, 6: 1 }, forzaDati: {} });
    await p.goto(PAG); await p.waitForFunction(() => document.documentElement.dataset.pronto === '1'); await FA[S.fa](p); const dentro = (await p.screenshot()).toString('base64'); await c.close();
    const c2 = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d }), q = await c2.newPage();
    await q.setContent(`<style>@font-face{font-family:Titolo;src:url(data:font/woff2;base64,${font})}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;background:${S.c};overflow:hidden;display:flex;flex-direction:column;align-items:center}h1{height:${testa}px;display:flex;align-items:center;text-align:center;white-space:pre-line;font:600 ${Math.round(Math.min(w * 0.098, h * 0.052))}px/1.12 Titolo;color:${S.s};letter-spacing:-.01em}div{width:${gw}px;height:${gh}px;border-radius:${Math.round(w * 0.075)}px ${Math.round(w * 0.075)}px 0 0;overflow:hidden;box-shadow:0 10px 50px rgba(20,28,34,.35),0 0 0 ${Math.round(w * 0.014)}px #1F2A30}img{width:100%;display:block}</style><h1>${S.t[l === 'it' ? 0 : 1]}</h1><div><img src="data:image/png;base64,${dentro}"></div>`);
    await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(100); const nome = `${f}-${l}-${n}.png`; await q.screenshot({ path: path.join(fuori, nome) }); await c2.close(); console.log(nome, W, H);
  }
  await b.close();
})();
