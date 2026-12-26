// DIAGNOSI TEMPORANEA (si toglie appena si è capito): su GitHub, ogni tanto, si apre la pausa di Rollburg e sullo schermo il foglio e il velo non compaiono mai, anche se nella pagina ci sono.
// Apre e chiude la pausa tante volte. Se il foglio non compare: prova un segno rosso (lo schermo è vivo?), aspetta, tocca lo stile del velo e del foglio, e ogni volta guarda che cosa si vede.
// Uso: LENTO=4 node foto.mjs <nome> <minuti> <cartella per le foto> <variante>
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const casa = pathToFileURL(resolve(process.env.GIOCO || 'giochi/rollburg') + '/'), { apri, STATI } = await import(new URL('prove/base.mjs', casa)), { leggiPng } = await import(new URL('strumenti/telefono/occhi.mjs', casa));
const [, , nome = 'a', minuti = '5', dove = 'foto', variante = 'com-e'] = process.argv, fine = Date.now() + minuti * 60000; mkdirSync(dove, { recursive: true });
const STILI = { 'com-e': '', finta: '.foglio, .velo { opacity: 0; }', ferma: '.foglio, .velo { animation: none !important; }', pagina: '@keyframes vela { from { opacity: 0; outline-offset: 0px; } } @keyframes sale { from { transform: translateY(40%); opacity: 0; outline-offset: 0px; } }' }, [w, h] = nome.startsWith('a') ? [842, 641] : [701, 781];
let aperte = 0, mai = 0, tardi = 0, pagine = 0; const tempi = [], esiti = {};
while (Date.now() < fine) {
  const x = await apri({ w, h, dati: STATI.tutto }); pagine++; if (STILI[variante]) await x.p.addStyleTag({ content: STILI[variante] });
  const vede = async () => { const [fx, fy] = await x.gioco(() => { const b = document.querySelector('.foglio').getBoundingClientRect(); return [Math.round(b.left + 10), Math.round(b.top + b.height / 2)]; }), png = await x.p.screenshot(), p = leggiPng(png), a = p(Math.round(w * 0.02), 1), f = p(fx, fy), r = p(20, 320); return { png, velo: a[1] < 175, foglio: Math.min(...f) > 225, rosso: r[0] > 170 && r[1] < 60 }; }, dice = (q) => [q.velo && 'velo', q.foglio && 'foglio', q.rosso && 'rosso'].filter(Boolean).join('+') || 'niente';
  try {
    await x.gioco(() => __gioco.S.libera()); await x.ferma(); await x.gioco(() => document.querySelector('.foglio .primo').click()); await x.libero();
    for (let i = 0; i < 6 && Date.now() < fine; i++) {
      const t0 = Date.now(); await x.gioco(() => __gioco.S.pausa()); await x.ferma(); tempi.push(Date.now() - t0); await x.dorme(900); aperte++; let q = await vede(), n = 1; while (!(q.velo && q.foglio) && n < 15) { await new Promise((ok) => setTimeout(ok, 150)); q = await vede(); n++; }
      if (n > 1 && q.velo && q.foglio) { tardi++; console.log(`[${nome}] in ritardo: pagina ${pagine}, apertura ${i + 1}, giusta alla foto ${n}, ${Date.now() - t0} ms`); }
      if (!(q.velo && q.foglio)) {
        mai++; const k = `${dove}/${nome}-${mai}`; writeFileSync(k + '-0-ferma.png', q.png); const passi = [`all'inizio ${dice(q)}`], passo = async (che, fai, ms) => { await x.gioco(fai); await x.dorme(ms); q = await vede(); passi.push(`${che}: ${dice(q)}`); (esiti[che] ||= {})[dice(q)] = ((esiti[che] ||= {})[dice(q)] || 0) + 1; writeFileSync(`${k}-${passi.length - 1}.png`, q.png); };
        await passo('segno rosso', () => { const d = document.createElement('div'); d.id = 'segno'; d.style.cssText = 'position:fixed;left:0;top:300px;width:40px;height:40px;background:#f00;z-index:99999'; document.body.append(d); }, 1000);
        await passo('dopo 10 secondi', () => {}, 5000); await passo('velo 0,99', () => { document.querySelector('.velo').style.opacity = '.99'; }, 1000); await passo('senza animazione', () => { for (const e of document.querySelectorAll('.velo, .foglio')) e.style.animation = 'none'; }, 1000);
        await passo('foglio 0,99', () => { document.querySelector('.foglio').style.opacity = '.99'; }, 1000); await passo('tolto e rimesso', () => { const e = __gioco.app.foglio, p = e.parentNode; e.remove(); p.append(e); }, 1000);
        console.log(`[${nome}] MAI COMPARSO: pagina ${pagine}, apertura ${i + 1}, animazioni finite dopo ${tempi.at(-1)} ms; ${passi.join('; ')}; dopo ${Date.now() - t0} ms`); await x.gioco(() => document.getElementById('segno').remove());
      }
      await x.gioco(() => __gioco.app.foglio.querySelector('.velo').click()); await x.dorme(300);
    }
  } catch (e) { console.log(`[${nome}] ERRORE pagina ${pagine}: ${String(e.message).split('\n')[0]}`); }
  await x.c.close();
}
tempi.sort((a, b) => a - b); console.log(`[${nome}] FINE «${variante}» ${w}×${h}: ${aperte} aperture in ${pagine} pagine, ${mai} mai comparse, ${tardi} in ritardo; animazioni finite dopo ${tempi[tempi.length >> 1]} ms (al massimo ${tempi.at(-1)}); ${JSON.stringify(esiti)}`); process.exit(0);
