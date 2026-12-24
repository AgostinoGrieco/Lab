// Filmato del gioco vero, fotogramma per fotogramma (886×1920, 30 al secondo: la misura che chiede l'App Store).
// Uso: node strumenti/vetrina/filmato.cjs <cartella> [it|en] [scene] [passo]     passo 2 = un fotogramma sì e uno no, per provare
// Il tempo della pagina è finto e avanza di 1/30 di secondo a scatto: viene fluido anche su una macchina lenta. I suoni si mettono dopo.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..', '..'), PAG = 'file://' + path.join(R, 'dist/pagina/index.html'), FPS = 30;
const DADI = [{ 3: 3, 5: 1 }, { 4: 6 }, { 6: 2, 2: 3 }];
const SCENE = {
  1: { t: ['Fai rotolare un dado.\nIl numero sopra\ndiventa un paese.', 'Roll a die.\nThe number on top\nbecomes a village.'], seme: 27, giro: 1, ambiente: 'prato', opz: {} },
  2: { t: ['Il numero più alto\nconquista.', 'The higher number\nconquers.'], seme: 27, giro: 9, ambiente: 'prato', opz: {}, chiudi: true },
  3: { t: ['Forgia le facce:\nmura, cannoni, coloni.', 'Forge the faces:\nwalls, cannons, settlers.'], seme: 22, giro: 5, ambiente: 'duna', opz: { citta: 4, facce1: DADI, facce2: DADI } },
  4: { t: ['Niente fortuna.\nVince chi pensa meglio.', 'No luck.\nThe better thinker wins.'], seme: 27, giro: 12, ambiente: 'prato', opz: {}, chiudi: true, fine: true },
};
const OROLOGIO = () => { // sostituisce l'orologio della pagina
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
async function giocata({ seme, giro, opz }) { // una partita fra due computer forti, fermata all'inizio del turno da filmare, con le mosse di quel turno
  mod ||= { ...(await import('../../src/regole.js')), ...(await import('../../src/cervello.js')), ...(await import('../../src/terre.js')) };
  const def = mod.terraDaSeme(seme, opz), P = new mod.Partita(new mod.Terra(def)), c = new mod.Cervello(P.t), r = mod.caso(seme), mosse = [];
  for (;;) { const g = mod.turnoComputer(c, P.s, { svista: 0.1, viste: 30, mosse: 8, risposte: 10 }, r); let x; do x = g.next(); while (!x.done); if (P.turno === 1 && P.giro === giro) return { regole: mod.REGOLE, mosse, def, turno: x.value }; for (const m of x.value) { mosse.push(m); P.gioca(m); P.n = 0; } }
}
(async () => {
  const [fuori, lingua = 'it', scene = '1,2,3,4', passo = '1'] = process.argv.slice(2), P = Number(passo); fs.mkdirSync(fuori, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const n of scene.split(',')) {
    const S = SCENE[n], G = await giocata(S), dove = path.join(fuori, `f-${lingua}-${n}`); fs.rmSync(dove, { recursive: true, force: true }); fs.mkdirSync(dove);
    const c = await b.newContext({ viewport: { width: 443, height: 960 }, deviceScaleFactor: 2, hasTouch: true, locale: lingua === 'it' ? 'it-IT' : 'en-GB' }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message));
    await p.addInitScript(OROLOGIO); await p.addInitScript((x) => localStorage.setItem('rollburg-1', JSON.stringify(x)), { v: 1, lezioni: 9, suoni: false, vibra: false, lingua, giocate: {}, vinte: {}, forzaDati: {}, viaggio: {} });
    await p.goto(PAG); for (let i = 0; i < 200 && !(await p.evaluate(() => document.documentElement.dataset.pronto === '1')); i++) { await p.evaluate(() => __scatto(50)); await p.waitForTimeout(20); }
    await p.evaluate(({ G, S, testo }) => {
      __gioco.M.partita = { regole: G.regole, cfg: { tipo: 'libera', livello: 6, seme: S.seme, ambiente: S.ambiente, def: G.def }, mosse: G.mosse }; __gioco.S.riprendi(); __gioco.tavolo.scena.lenti = -1e9; // non deve abbassare la qualità
      const s = document.createElement('style'); s.textContent = '#dito{position:fixed;z-index:99;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgba(255,255,255,.55);border:2.5px solid rgba(31,42,48,.5);box-shadow:0 3px 10px rgba(31,42,48,.25);pointer-events:none;opacity:0}#didascalia{position:fixed;z-index:98;left:0;right:0;top:84px;text-align:center;white-space:pre-line;font:600 31px/1.16 Titolo;color:#1F2A30;pointer-events:none;opacity:0}'; document.head.append(s);
      const d = document.createElement('div'); d.id = 'dito'; const t = document.createElement('div'); t.id = 'didascalia'; t.textContent = testo; document.body.append(t, d);
    }, { G, S, testo: S.t[lingua === 'it' ? 0 : 1] });
    for (let i = 0; i < 40; i++) await p.evaluate(() => __scatto(33));
    let k = 0, tempo = 0; const dito = { x: 330, y: 760, o: 0 }, didascalia = { o: 0 };
    const scatta = async () => { k++; tempo += 1 / FPS; didascalia.o = Math.min(1, didascalia.o + 0.12); await p.evaluate(({ d, t, ms }) => { const D = document.getElementById('dito').style; D.left = d.x + 'px'; D.top = d.y + 'px'; D.opacity = d.o; D.transform = `scale(${d.giu ? 0.82 : 1})`; document.getElementById('didascalia').style.opacity = t; return __scatto(ms); }, { d: dito, t: didascalia.o, ms: 1000 / FPS }); if (k % P === 0) await p.screenshot({ path: path.join(dove, String(k / P).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 }); };
    const fermo = async (s) => { for (let i = 0; i < Math.round(s * FPS); i++) await scatta(); };
    const tocco = (tipo) => p.evaluate(({ tipo, x, y }) => __gioco.tavolo.scena.canvas.dispatchEvent(new PointerEvent(tipo, { pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'touch' })), { tipo, x: dito.x, y: dito.y });
    const vai = async (x, y, s, trascina) => { const x0 = dito.x, y0 = dito.y, N = Math.max(1, Math.round(s * FPS)); for (let i = 1; i <= N; i++) { const u = i / N, e = u * u * (3 - 2 * u); dito.x = x0 + (x - x0) * e; dito.y = y0 + (y - y0) * e; dito.o = Math.min(1, dito.o + 0.2); if (trascina) await tocco('pointermove'); await scatta(); } };
    const dove3 = (c, alto) => p.evaluate(({ c, alto }) => __gioco.tavolo.scena.proietta(c, alto), { c, alto }), libero = async () => { for (let i = 0; i < 90 && (await p.evaluate(() => __gioco.tavolo.occupato)); i++) await scatta(); };
    await fermo(0.7); let prima = -1;
    for (const m of G.turno) {
      const k0 = m >> 2, d = m & 3, st = await p.evaluate((k0) => { const T = __gioco.tavolo, c = T.p.casella(k0); return { c, W: T.terra.W }; }, k0), c2 = st.c + [-st.W, 1, st.W, -1][d];
      if (prima !== k0) { if (prima >= 0) { dito.giu = false; await tocco('pointerup'); await fermo(0.12); } const q = await dove3(st.c, 0.5); await vai(q.x, q.y, 0.42); dito.giu = true; await tocco('pointerdown'); await fermo(0.3); } else await fermo(0.12);
      const a = await dove3(st.c, 0.1), z = await dove3(c2, 0.1); await vai(dito.x + (z.x - a.x) * 1.02, dito.y + (z.y - a.y) * 1.02, 0.3, true); await libero(); await fermo(0.22); prima = k0;
    }
    dito.giu = false; await tocco('pointerup'); await fermo(0.35);
    if (S.chiudi) { const q = await p.evaluate(() => { const r = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Fine turno|End turn/.test(x.textContent))?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); if (q) { await vai(q.x, q.y, 0.4); dito.giu = true; await fermo(0.1); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Fine turno|End turn/.test(x.textContent)).click()); dito.giu = false; } }
    for (let i = 0; i < 8; i++) { dito.o = Math.max(0, dito.o - 0.15); await scatta(); }
    if (S.fine) { for (let i = 0; i < 300 && !(await p.evaluate(() => !!document.querySelector('.foglio'))); i++) await scatta(); await fermo(1.9); } else if (S.chiudi) { for (let i = 0; i < 200 && !(await p.evaluate(() => __gioco.tavolo.fase === 'mia')); i++) await scatta(); await fermo(0.3); } else await fermo(0.5);
    await c.close(); console.log(`scena ${n} ${lingua}: ${k} fotogrammi, ${tempo.toFixed(1)} s`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS / P), '-i', path.join(dove, '%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-r', String(FPS), path.join(fuori, `scena-${lingua}-${n}.mp4`)]); fs.rmSync(dove, { recursive: true, force: true });
  }
  await b.close();
})();
