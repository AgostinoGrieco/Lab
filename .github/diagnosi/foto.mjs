// DIAGNOSI TEMPORANEA (si toglie appena si è capito): su GitHub, ogni tanto, la foto della pausa di Rollburg esce senza il velo scuro, che nella pagina c'è.
// Rifà la sequenza della prova «Android col motore vecchio, schermi larghi». Quando la foto non torna la salva, scrive lo stato della pagina e ne fa altre finché torna.
// Uso: LENTO=4 node foto.mjs <nome> <minuti> <cartella per le foto>
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const casa = pathToFileURL(resolve(process.env.GIOCO || 'giochi/rollburg') + '/'), { apri, STATI } = await import(new URL('prove/base.mjs', casa)), { leggiPng } = await import(new URL('strumenti/telefono/occhi.mjs', casa));
const [, , nome = 'a', minuti = '5', dove = 'foto'] = process.argv, fine = Date.now() + minuti * 60000; mkdirSync(dove, { recursive: true });
const androide = (versione) => { globalThis.__strisce = null; Object.defineProperty(navigator, 'userAgent', { get: () => `Mozilla/5.0 (Linux; Android 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/${versione}.0.0.0 Mobile Safari/537.36` }); globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { Finestra: { colora: async (o) => { globalThis.__strisce = o; } } } }; };
const conti = {}; let giro = 0;
while (Date.now() < fine) for (const [w, h] of [[842, 641], [701, 781]]) {
  if (Date.now() > fine) break; giro++; const t0 = Date.now(), x = await apri({ w, h, prima: androide, arg: 138, dati: STATI.tutto });
  const stato = () => x.gioco(() => { const v = document.querySelector('.velo'), s = __gioco.scena; return { velo: v ? +getComputedStyle(v).opacity : null, foglio: !!document.querySelector('.foglio'), animazioni: document.getAnimations().map((a) => `${a.animationName}:${a.playState}${a.pending ? '*' : ''}`).join(' '), ultimoGiro: Math.round(performance.now() - document.timeline.currentTime), strisce: __strisce && [__strisce.su, __strisce.giu].map((n) => [n >> 16, (n >> 8) & 255, n & 255].join()).join(' | '), moti: s.moti.size, inCoda: s.inCoda, sporco: s.sporco, visibile: document.visibilityState, giroGioco: __gioco.tavolo.fase }; });
  const guarda = async (che) => {
    const a = Date.now(); await x.ferma(); const b = Date.now(); await x.dorme(900); const prima = await stato(), c = Date.now(), foto = async () => { const png = await x.p.screenshot(), p = leggiPng(png); return { png, v: [[0.02, 1], [0.98, 1], [0.02, h - 2], [0.98, h - 2]].map(([k, y]) => p(Math.round(w * k), y)) }; };
    const f = await foto(), d = Date.now(), dopo = await stato(), attesi = dopo.strisce.split(' | ').flatMap((s) => [s, s]).map((s) => s.split(',').map(Number)), giusta = (v) => v.every((p, i) => p.every((n, k) => Math.abs(n - attesi[i][k]) <= 16));
    const C = (conti[che] ||= { foto: 0, sbagliate: 0 }); C.foto++; if (giusta(f.v)) return; C.sbagliate++; writeFileSync(`${dove}/${nome}-${giro}-${w}-${che.replace(/ /g, '-')}-1.png`, f.png);
    let q = f, n = 1; const da = Date.now(); while (!giusta(q.v) && n < 40) { await new Promise((ok) => setTimeout(ok, 100)); q = await foto(); n++; } writeFileSync(`${dove}/${nome}-${giro}-${w}-${che.replace(/ /g, '-')}-${n}.png`, q.png);
    console.log(`[${nome}] SBAGLIATA giro ${giro} ${w}×${h} «${che}»: animazioni ${b - a} ms, attesa ${c - b} ms, foto ${d - c} ms; foto ${f.v.map((p) => p.join()).join(' | ')}; prima ${JSON.stringify(prima)}; dopo ${JSON.stringify(dopo)}; ${giusta(q.v) ? `giusta alla foto numero ${n}, ${Date.now() - da} ms dopo` : 'mai giusta in 40 foto'}`);
  };
  try {
    await x.gioco(() => __gioco.S.inizio()); await guarda('menu'); await x.gioco(() => __gioco.S.libera()); await guarda('partita libera'); await x.gioco(() => document.querySelector('.foglio .primo').click()); await x.libero(); await guarda('partita');
    for (let i = 1; i < 4; i++) { await x.gioco(() => __gioco.S.pausa()); await guarda('pausa ' + i); await x.gioco(() => __gioco.app.foglio.querySelector('.velo').click()); await guarda('pausa chiusa ' + i); }
  } catch (e) { console.log(`[${nome}] ERRORE giro ${giro}: ${String(e.message).split('\n')[0]}`); }
  if (giro < 3) console.log(`[${nome}] giro ${giro} ${w}×${h}: ${Date.now() - t0} ms`); await x.c.close();
}
console.log(`[${nome}] FINE ${giro} giri: ` + Object.entries(conti).map(([k, c]) => `${k} ${c.sbagliate}/${c.foto}`).join(', ')); process.exit(0);
