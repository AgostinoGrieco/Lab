// La grafica in evidenza del Play Store (1024×500, senza trasparenza): una partita vera col rivale seduto al tavolo e il titolo accanto. Uso: node strumenti/vetrina/grafica.cjs <cartella> [lingue]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { PAG, LANCIO, giocata, riprendi, testi } = require('./comune.cjs');
(async () => {
  const [fuori, lingue = 'it,en'] = process.argv.slice(2); fs.mkdirSync(fuori, { recursive: true });
  const partita = await giocata({ seme: 14, giro: 7, livello: 2, opz: { laghi: 2 } }), T = await testi(), b = await chromium.launch(LANCIO);
  for (const l of lingue.split(',')) {
    const x = await b.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 2, locale: l === 'it' ? 'it-IT' : 'en-GB' }), p = await x.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message));
    await p.addInitScript(() => localStorage.setItem('rollburg-1', JSON.stringify({ v: 1, lezioni: 9, suoni: false }))); await p.goto(PAG); await p.waitForFunction(() => document.documentElement.dataset.pronto === '1');
    await riprendi(p, partita); await p.waitForFunction(() => __gioco.tavolo.fase === 'mia'); await p.waitForTimeout(600);
    await p.evaluate((motto) => { const S = __gioco.scena; S.segna([]); document.getElementById('radice').style.display = 'none'; for (const e of document.querySelectorAll('.tavolo, .numero, .cifre, .fumetto')) e.style.display = 'none'; S.dopoInquadra = null; S.posto = 168; S.inquadra({ su: 165, giu: -380, sx: 462, dx: -10 }); S.ospite.siede(2, 180); for (const f of S.fasce) f.visible = false; S.tela.scale.z = 60; S.tela.position.z = 0; S.disegna();
      const d = document.createElement('div'); d.innerHTML = '<h1 style="font:600 104px/1 Titolo;letter-spacing:-.02em;margin:0;color:#1F2A30">Rollburg</h1><p style="font:600 40px/1.15 Titolo;margin:20px 0 0;color:#263E88"></p>'; d.lastChild.textContent = motto; d.style.cssText = 'position:fixed;left:56px;top:0;height:500px;display:flex;flex-direction:column;justify-content:center;z-index:99'; document.body.append(d); }, T.motto[l === 'it' ? 0 : 1]);
    await p.waitForTimeout(900); await p.evaluate(() => __gioco.scena.disegna()); await p.waitForTimeout(300); const grande = (await p.screenshot()).toString('base64'); await x.close();
    const y = await b.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 }), q = await y.newPage(); await q.setContent(`<style>*{margin:0}img{width:1024px;height:500px;display:block}</style><img src="data:image/png;base64,${grande}">`); await q.waitForFunction(() => document.images[0].complete);
    const f = path.join(fuori, `grafica-${l}.jpg`); await q.screenshot({ path: f, type: 'jpeg', quality: 93 }); await y.close(); console.log(f);
  }
  await b.close();
})();
