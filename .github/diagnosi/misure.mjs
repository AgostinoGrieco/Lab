// DIAGNOSI TEMPORANEA (si toglie appena si è capito): cambiando misura allo schermo, nel menu fermo, la fascia coi rombi una volta non si vedeva nella foto. Arriva da sola dopo un po', o serve che cambi qualcos'altro nella pagina?
// Uso: LENTO=4 node misure.mjs <nome> <minuti> <cartella per le foto>
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const casa = pathToFileURL(resolve(process.env.GIOCO || 'giochi/rollburg') + '/'), { apri, STATI } = await import(new URL('prove/base.mjs', casa)), { leggiPng } = await import(new URL('strumenti/telefono/occhi.mjs', casa));
const [, , nome = 'a', minuti = '5', dove = 'foto'] = process.argv, fine = Date.now() + minuti * 60000; mkdirSync(dove, { recursive: true });
const MISURE = [[842, 580], [1180, 820], [412, 860], [842, 660], [1024, 700], [768, 1024], [673, 890], [390, 780]]; let foto = 0, tardi = 0, segno = 0, mai = 0, pagine = 0; const attese = [];
while (Date.now() < fine) {
  const x = await apri({ w: 842, h: 641, dati: STATI.avanti }); pagine++; await x.gioco(() => { __gioco.scena.riduci = true; __gioco.S.inizio(); }); await x.dorme(1500);
  try {
    for (let g = 0; g < 3; g++) for (const [w, h] of MISURE) {
      if (Date.now() > fine) break; const t0 = Date.now(); await x.p.setViewportSize({ width: w, height: h }); await x.p.waitForFunction(([w, h]) => { const S = __gioco.scena; return S.w === w && S.hh === h && !S.inMoto; }, [w, h]); const sa = Date.now() - t0;
      const y = await x.gioco(() => { const s = __gioco.scena, f = s.fasce[0]; return f.visible ? Math.round(s.punto(0, -0.606, f.position.z).y) : 0; }); if (!y) continue; let png; const vede = async () => { png = await x.p.screenshot(); const c = leggiPng(png), n = (da, a) => { let k = 0; for (let px = Math.round(da); px < a; px++) { const v = c(px, y); if (v[0] - v[2] > 40) k++; } return k; }; return n(2, w * 0.09) >= 6 && n(w * 0.955, w - 2) >= 4; };
      foto++; let q = await vede(), n = 1; const t1 = Date.now(); if (!q) writeFileSync(`${dove}/${nome}-${foto}-${w}x${h}-1.png`, png); while (!q && n < 20) { await new Promise((ok) => setTimeout(ok, 200)); q = await vede(); n++; }
      if (n === 1) continue; let che; if (q) { tardi++; attese.push(Date.now() - t1); che = `giusta da sola alla foto ${n}, ${Date.now() - t1} ms dopo`; } else {
        await x.gioco(() => { const d = document.createElement('div'); d.id = 'segno'; d.style.cssText = 'position:fixed;left:50%;top:50%;width:20px;height:20px;background:#f00;z-index:99999'; document.body.append(d); }); await x.dorme(1000); q = await vede(); await x.gioco(() => document.getElementById('segno').remove()); if (q) { segno++; che = `ferma per ${Date.now() - t1} ms, giusta solo dopo un cambio nella pagina`; } else { mai++; che = 'mai giusta'; writeFileSync(`${dove}/${nome}-${foto}-${w}x${h}-mai.png`, png); } }
      console.log(`[${nome}] ${w}×${h} pagina ${pagine} giro ${g + 1}: il gioco sa la misura dopo ${sa} ms; ${che}`);
    }
  } catch (e) { console.log(`[${nome}] ERRORE pagina ${pagine}: ${String(e.message).split('\n')[0]}`); }
  await x.c.close();
}
console.log(`[${nome}] FINE misure: ${foto} cambi in ${pagine} pagine; ${tardi} giuste da sole dopo un po' (al massimo ${Math.max(0, ...attese)} ms), ${segno} giuste solo dopo un cambio nella pagina, ${mai} mai giuste`); process.exit(0);
