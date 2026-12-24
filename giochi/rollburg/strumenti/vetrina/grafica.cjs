// La grafica in evidenza del Play Store (1024×500): una partita vera del gioco con il titolo accanto. Uso: node strumenti/vetrina/grafica.cjs <cartella> [lingue]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), PAG = 'file://' + path.join(R, 'dist/pagina/index.html'), MOTTO = { it: 'Dadi senza fortuna', en: 'Dice without luck' };
(async () => {
  const [fuori, lingue = 'it,en'] = process.argv.slice(2); fs.mkdirSync(fuori, { recursive: true });
  const { terraDaSeme } = await import('../../src/terre.js'), { Terra, Partita, caso } = await import('../../src/regole.js'), { Cervello, turnoComputer } = await import('../../src/cervello.js');
  const def = terraDaSeme(14, { laghi: 2 }), t = new Terra(def), P = new Partita(t), c = new Cervello(t), r = caso(14), mosse = []; while (!(P.giro >= 7 && P.turno === 1)) { const g = turnoComputer(c, P.s, { svista: 0.1, viste: 30, mosse: 8, risposte: 10 }, r); let x; do x = g.next(); while (!x.done); for (const m of x.value) { mosse.push(m); P.gioca(m); P.n = 0; } }
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const l of lingue.split(',')) {
    const x = await b.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 2, locale: l === 'it' ? 'it-IT' : 'en-GB' }), p = await x.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message));
    await p.addInitScript(() => localStorage.setItem('rollburg-1', JSON.stringify({ v: 1, lezioni: 9, suoni: false }))); await p.goto(PAG); await p.waitForFunction(() => document.documentElement.dataset.pronto === '1');
    await p.evaluate(({ cfg, mosse }) => { __gioco.M.partita = { cfg, mosse }; __gioco.S.riprendi(); }, { cfg: { tipo: 'libera', livello: 6, seme: 14, ambiente: 'prato', def }, mosse }); await p.waitForTimeout(1200);
    await p.evaluate((motto) => { const S = __gioco.scena; S.segna([]); document.getElementById('radice').style.display = 'none'; for (const e of document.querySelectorAll('.tavolo, .numero, .cifre')) e.style.display = 'none'; S.dopoInquadra = null; S.inquadra({ su: 14, giu: 18, sx: 470, dx: 24 }); S.disegna?.();
      const d = document.createElement('div'); d.innerHTML = `<h1 style="font:600 104px/1 Titolo;letter-spacing:-.02em;margin:0;color:#1F2A30">Rollburg</h1><p style="font:600 40px/1.15 Titolo;margin:20px 0 0;color:#263E88">${motto}</p>`; d.style.cssText = 'position:fixed;left:56px;top:0;height:500px;display:flex;flex-direction:column;justify-content:center;z-index:99'; document.body.append(d); }, MOTTO[l]);
    await p.waitForTimeout(900); const png = path.join(fuori, `grafica-${l}.png`); await p.screenshot({ path: png }); await x.close(); console.log(png);
  }
  await b.close();
})();
