// Schermate per gli store, prese dal gioco vero. Uso: node strumenti/vetrina/schermate.cjs <cartella> <formati> <lingue> [scene]
// Misure controllate il 24/12/2026 sulle pagine ufficiali. Escono in JPEG: Apple non accetta la trasparenza.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { R, PAG, LANCIO, OROLOGIO, giocata, riprendi, svegli, testi } = require('./comune.cjs');
// larghezza, altezza, densità, parte in alto per la scritta, quanto è largo il telefono finto (di norma 0.88: più stretto dove il rivale non avrebbe posto per sedersi)
const FORMATI = {
  telefono: [1080, 1920, 2.05, 0.168], // Play: servono almeno 3 schermate 1080×1920 per poter essere consigliati
  tablet: [1600, 2560, 2, 0.18], // Play, 10 pollici
  iphone: [1320, 2868, 3, 0.19], // App Store, schermo grande
  medio: [1206, 2622, 2.74, 0.19], // App Store, schermo medio: l'unica misura obbligatoria per iPhone
  ipad: [2064, 2752, 2, 0.17, 0.79], // App Store, 13 pollici: obbligatoria se l'app gira su iPad
  duo: [1398, 2034, 3, 0.18], duoaperto: [2007, 2853, 2.6, 0.17, 0.76], // iPhone pieghevole, fuori e dentro: obbligatorie da aprile 2027
};
const BLU = '#263E88', AMBRA = '#F2A63C', MENTA = '#A9D6C1', VERDE = '#2C6B4A', CARTA = '#F3EEE1', SCURO = '#1F2A30', AVORIO = '#FBF9F3', COTTO = '#A8430A';
// ogni scena: titolo nelle due lingue, colore di fondo e della scritta, come arrivarci
const SCENE = {
  1: { t: ['I dadi non si tirano:\nsi fanno rotolare', 'Don’t throw the dice.\nRoll them your way'], c: BLU, s: AVORIO, fa: 'rotola', orologio: true },
  2: { t: ['Il numero sopra\ndiventa un paese', 'The number on top\nbecomes a village'], c: MENTA, s: SCURO, fa: 'scelta' },
  3: { t: ['Il numero alto vince.\nMa l’1 batte il 6', 'High number wins.\nBut a 1 beats a 6'], c: AMBRA, s: SCURO, fa: 'uno', orologio: true },
  4: { t: ['Otto avversari,\notto modi di giocare', 'Eight rivals,\neight ways to play'], c: COTTO, s: AVORIO, fa: 'rivali' },
  5: { t: ['40 terre,\n16 aperte a tutti', '40 lands,\n16 open to all'], c: VERDE, s: AVORIO, fa: 'viaggio' },
  6: { t: ['Forgia le facce\ndei tuoi dadi', 'Forge the faces\nof your dice'], c: AMBRA, s: SCURO, fa: 'forgia' },
  7: { t: ['Un rompicapo nuovo\nogni giorno', 'A new puzzle\nevery day'], c: CARTA, s: SCURO, fa: 'rompicapo' },
  8: { t: ['Rivedi la mossa\nche ti è sfuggita', 'See the move\nyou missed'], c: BLU, s: AVORIO, fa: 'sfuggita' },
};
const VIAGGIO = { prato: { passo: 8, facce: [[0, 3, 3], [1, 4, 6], [2, 4, 1], [0, 5, 3], [1, 5, 1], [2, 3, 3], [0, 6, 6]], margini: { 0: 5, 1: 3, 2: 8, 3: 2, 4: 6, 5: 1, 6: 4, 7: 3 }, giro: 0, perse: 0 }, duna: { passo: 3, facce: [[0, 3, 5], [1, 5, 2], [2, 4, 6]], margini: { 0: 4, 1: 2, 2: 7 }, giro: 0, perse: 0 } };
const FORGIATI = [{ 3: 3, 5: 1 }, { 4: 6 }, { 6: 6, 2: 3 }];
const FA = {
  async partita(p, o) { await riprendi(p, await giocata(o)); if (o.giro < 13) await p.waitForFunction(() => { const T = __gioco.tavolo; return T.fase === 'mia' && !T.occupato; }, null, { timeout: 30000 }); await p.waitForTimeout(600); },
  // a metà partita, col rivale seduto al tavolo che dice la sua (se non c'è posto per farlo sedere sta zitto)
  async meta(p, o, l) { const { seme = 21, giro = 6, opz = { H: 6, giri: 10, laghi: 2 }, livello = 6 } = o || {}; await FA.partita(p, { seme, giro, opz, livello }); await p.evaluate((x) => { const T = __gioco.tavolo; T.umore('felice'); if (T.scena.posto) T.parla(x, 60000); }, (await testi())[`b${livello}i`][l === 'it' ? 0 : 1]); await p.waitForTimeout(500); },
  // un dado a metà di un rotolamento, coi paesi che si è appena lasciato dietro: è la prima cosa da capire del gioco. Tavolo quasi vuoto, partita vera
  async rotola(p, o) {
    const { seme = 7101, n = 9, m = 5, ms = 130, freccia = true } = o || {}, x = await giocata({ seme, giro: 4, opz: { W: 4, H: 5, dadi: 2, giri: 6 }, livello: 1 }); x.partita.mosse.length = n; x.partita.cfg.tipo = 'prima'; await riprendi(p, x); // il campo della prima partita: è piccolo, e i dadi sono grandi
    for (let i = 0; i < 120; i++) await p.evaluate(() => __scatto(33));
    await p.evaluate((m) => { __gioco.tavolo.scena.lenti = -1e9; __gioco.tavolo.fai(m >> 2, m & 3); }, m); for (let t = 0; t < ms; t += 10) await p.evaluate(() => __scatto(10));
    if (freccia) await p.evaluate((m) => { // l'arco che fa il dado mentre rotola: sull'immagine piccola dello store il movimento si deve capire lo stesso
      const T = __gioco.tavolo, S = T.scena, W = T.terra.W, a = T.p.casella(m >> 2), da = a - [-W, 1, W, -1][m & 3], q = S.proietta(da, 0.5), z = S.proietta(a, 0.5), v = Math.sign(z.x - q.x) || 1, L = Math.abs(z.x - q.x), C = { x: (q.x + z.x) / 2, y: (q.y + z.y) / 2 };
      const via = [C.x - v * L * 0.74, C.y - L * 0.66], cima = [C.x + v * L * 0.36, C.y - L * 1.74], fine = [C.x + v * L * 0.87, C.y - L * 0.22], g = Math.atan2(fine[1] - cima[1], fine[0] - cima[0]), r = L * 0.23, P = (d, l) => `${(fine[0] + Math.cos(g + d) * l).toFixed(1)} ${(fine[1] + Math.sin(g + d) * l).toFixed(1)}`;
      const fusto = `M${via}Q${cima} ${fine[0] - Math.cos(g) * r * 0.8} ${fine[1] - Math.sin(g) * r * 0.8}`, punta = `M${P(0, r)}L${P(2.3, r * 1.2)}L${P(-2.3, r * 1.2)}Z`, tratto = (colore, largo) => `<g stroke="${colore}" stroke-width="${L * largo}"><path d="${fusto}"/><path d="${punta}" fill="${colore}"/></g>`;
      const e = document.createElement('div'); e.innerHTML = `<svg style="position:fixed;inset:0;width:100%;height:100%;z-index:4;pointer-events:none" fill="none" stroke-linecap="round" stroke-linejoin="round">${tratto('#263E88', 0.21)}${tratto('#FBF9F3', 0.1)}</svg>`; document.body.append(e);
    }, m);
  },
  // il momento in cui l'1 fa volare via il 6: si rigioca una partita vera fino a lì e si ferma l'orologio a metà del volo
  async uno(p, o) {
    const { seme = 7, laghi = 0, n = 33, m = 10, ms = 650, H = 6 } = o || {} /* a 650 il dado che vola mostra il suo 6 */, x = await giocata({ seme, giro: 11, opz: { H, giri: H < 7 ? 10 : 12, ...(laghi ? { laghi } : {}) } }); x.partita.mosse.length = n; await riprendi(p, x);
    for (let i = 0; i < 30; i++) await p.evaluate(() => __scatto(33));
    await p.evaluate((m) => { __gioco.tavolo.scena.lenti = -1e9; __gioco.tavolo.fai(m >> 2, m & 3); }, m); for (let t = 0; t < ms; t += 20) await p.evaluate(() => __scatto(20));
    if (!(await p.evaluate(() => !!document.querySelector('.scoppio.grande')))) throw new Error('in questa posizione l’1 non batte il 6: la partita è cambiata, cercarne un’altra');
  },
  // un dado scelto, con i numeri dove può arrivare
  async scelta(p, o) { const { seme = 62, giro = 4, laghi = 4, k = 1, H = 6 } = o || {}; await FA.partita(p, { seme, giro, opz: { H, giri: H < 7 ? 10 : 12, ...(laghi ? { laghi } : {}) } }); await p.evaluate((k) => { __gioco.M.saMete = 2; __gioco.tavolo.seleziona(k); }, k); await p.waitForFunction(() => document.querySelectorAll('.num.meta').length > 2); await p.waitForTimeout(500); },
  async forgia(p, o) { const { seme = 59, giro = 7 } = o || {}; await FA.partita(p, { seme, giro, opz: { facce1: FORGIATI, facce2: FORGIATI, citta: 4 }, ambiente: 'duna' }); await p.evaluate(() => { const v = __gioco.M.viaggio.duna; v.passo = 4; v.facce.length = 3; __gioco.S.forgia(1); }); await p.waitForTimeout(700); const c = await p.$('.carta'); if (c) await c.click(); await p.waitForTimeout(500); },
  async viaggio(p) { await p.evaluate(() => { __gioco.M.sbloccato = false; __gioco.S.viaggio(); }); // com'è per chi non ha comprato: i lucchetti si vedono
    await p.waitForTimeout(700); await p.evaluate(() => { document.querySelector('.corpo').scrollTop = 0; }); await p.waitForTimeout(200); },
  async rompicapo(p) { await p.evaluate(() => { __gioco.S.giorno?.(); }); await p.waitForTimeout(500); const b = await p.$('.foglio .primo'); if (b) await b.click(); await p.waitForTimeout(1500); },
  async sfuggita(p, o) { const { seme = 35, opz = {} } = o || {}; await FA.partita(p, { seme, giro: 99, debole: true, opz }); await p.waitForFunction(() => document.querySelector('.sfuggita:not([aria-busy]) .bottoni'), null, { timeout: 60000 }); await p.waitForTimeout(600); },
  async rivali(p) { await p.evaluate(() => { __gioco.M.ultimoLivello = 7; __gioco.M.sbloccato = false; __gioco.S.libera(); }); // com'è per chi non ha comprato: il lucchetto sui dadi forgiati si vede
    await p.waitForTimeout(700); },
};
async function dentro(b, { w, h, d, l, S, o }) { // il gioco, senza cornice
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, hasTouch: true, locale: l === 'it' ? 'it-IT' : 'en-GB' }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message));
  if (S.orologio) await p.addInitScript(OROLOGIO);
  await p.addInitScript((x) => localStorage.setItem('rollburg-1', JSON.stringify(x)), { v: 1, lezioni: 9, suoni: false, lingua: l, viaggio: VIAGGIO, sbloccato: true, giocate: {}, vinte: {}, forzaDati: {} });
  await p.goto(PAG); if (S.orologio) for (let i = 0; i < 200 && !(await p.evaluate(() => document.documentElement.dataset.pronto === '1')); i++) { await p.evaluate(() => __scatto(50)); await p.waitForTimeout(20); } else await p.waitForFunction(() => document.documentElement.dataset.pronto === '1');
  await FA[S.fa](p, o, l); await svegli(p, S.orologio); const png = await p.screenshot(); await c.close(); return png;
}
module.exports = { SCENE, dentro };
if (require.main === module) (async () => {
  const [fuori, formati = 'telefono', lingue = 'it', scene = Object.keys(SCENE).join(',')] = process.argv.slice(2); fs.mkdirSync(fuori, { recursive: true });
  const b = await chromium.launch(LANCIO), font = fs.readFileSync(path.join(R, 'src/font/Fraunces-Soft-600-Display.woff2')).toString('base64');
  for (const f of formati.split(',')) for (const l of lingue.split(',')) for (const n of scene.split(',')) {
    const [W, H, d, parte, quota = 0.88] = FORMATI[f], S = SCENE[n], w = Math.round(W / d), h = Math.round(H / d), testa = Math.round(h * parte), gw = Math.round(w * quota), gh = h - testa; // il gioco occupa il telefono finto fino al bordo in basso
    const png = (await dentro(b, { w: gw, h: gh, d, l, S })).toString('base64');
    const c = await b.newContext({ viewport: { width: Math.ceil(W / d), height: Math.ceil(H / d) }, deviceScaleFactor: d }), q = await c.newPage(), r = Math.round(w * 0.07);
    await q.setContent(`<style>@font-face{font-family:Titolo;src:url(data:font/woff2;base64,${font})}*{margin:0;box-sizing:border-box}body{width:100vw;height:100vh;background:${S.c};overflow:hidden;display:flex;flex-direction:column;align-items:center}h1{height:${testa}px;padding-top:${Math.round(testa * 0.04)}px;display:flex;align-items:center;text-align:center;white-space:pre-line;font:600 ${Math.round(Math.min(w * 0.093, h * 0.052))}px/1.13 Titolo;color:${S.s};letter-spacing:-.01em}div{width:${gw}px;height:${gh + 9}px;border-radius:${r}px ${r}px 0 0;overflow:hidden;box-shadow:0 10px 50px rgba(20,28,34,.35),0 0 0 ${Math.round(w * 0.013)}px ${SCURO}}img{width:100%;display:block}</style><h1>${S.t[l === 'it' ? 0 : 1]}</h1><div><img src="data:image/png;base64,${png}"></div>`);
    await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(100); const nome = `${f}-${l}-${n}.jpg`; const intera = (await q.screenshot()).toString('base64'); await c.close();
    const e = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), z = await e.newPage(); await z.setContent(`<style>*{margin:0}body{overflow:hidden}img{display:block}</style><img src="data:image/png;base64,${intera}">`); await z.waitForFunction(() => document.images[0].complete); await z.screenshot({ path: path.join(fuori, nome), type: 'jpeg', quality: 90 }); await e.close(); console.log(nome); // la misura chiesta dallo store, al punto: con le densità non intere il ritaglio di prima ne perdeva uno o due
  }
  await b.close();
})();
