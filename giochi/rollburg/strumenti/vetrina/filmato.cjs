// Filmato del gioco vero, fotogramma per fotogramma (886×1920, 30 al secondo: la misura che chiede l'App Store).
// Uso: node strumenti/vetrina/filmato.cjs <cartella> [it|en] [scene] [passo]     passo 2 = un fotogramma sì e uno no, per provare
//      node strumenti/vetrina/filmato.cjs <cartella> [it|en] unisci               attacca le scene già fatte in un filmato solo
// Il tempo della pagina è finto e avanza di 1/30 di secondo a scatto: viene fluido anche su una macchina lenta. I suoni sono quelli del gioco, presi mentre suonano.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { PAG, LANCIO, OROLOGIO, giocata, riprendi } = require('./comune.cjs'), FPS = 30;
const DADI = [{ 3: 3, 5: 1 }, { 4: 6 }, { 6: 2, 2: 3 }];
const SCENE = { // didascalie di due righe al massimo: la terza finisce sul cappello del rivale
  1: { t: ['Il numero sopra\ndiventa un paese.', 'The number on top\nbecomes a village.'], seme: 27, giro: 0, ambiente: 'prato', opz: {} },
  2: { t: ['Il numero più alto vince.\nMa l’1 batte il 6.', 'The higher number wins.\nBut a 1 beats a 6.'], seme: 119, giro: 7, ambiente: 'prato', opz: {}, coda: 1 }, // il terzo passo è un 1 che prende un 6
  3: { t: ['Forgia le facce:\nmura, cannoni, coloni.', 'Forge the faces:\nwalls, cannons, settlers.'], seme: 22, giro: 5, ambiente: 'duna', opz: { citta: 4, facce1: DADI, facce2: DADI } },
  4: { t: ['Niente fortuna.\nVince chi pensa meglio.', 'No luck.\nThe better thinker wins.'], seme: 518, giro: 11, ambiente: 'prato', opz: {}, chiudi: true, fine: true }, // all'ultimo turno si è sotto di 2 e si vince, qualunque cosa risponda il rivale
};
// al posto dell'audio del telefono: si segna quali suoni partono, quando e quanto forti
const ORECCHIO = () => {
  const L = (window.__suoni = []); window.AudioContext = class {
    sampleRate = 44100; state = 'running'; currentTime = 0; destination = {}; resume() {} suspend() {}
    createGain() { return { gain: { value: 1 }, connect() {} }; } createDynamicsCompressor() { return { connect() {} }; }
    createBuffer(c, n) { const d = new Float32Array(n); return { d, getChannelData: () => d }; }
    createBufferSource() { const s = { playbackRate: { value: 1 }, connect(g) { s.g = g; }, start() { L.push({ t: performance.now(), d: s.buffer.d, v: s.g.gain.value }); } }; return s; }
  };
};
const SR = 44100;
async function pista(p, da, secondi, file) { // mescola i suoni segnati e scrive un WAV stereo lungo quanto la scena
  const L = await p.evaluate((da) => { const U = []; return __suoni.filter((x) => x.t >= da - 1).map((x) => { let i = U.indexOf(x.d), b = null; if (i < 0) { i = U.push(x.d) - 1; let s = ''; const y = new Uint8Array(x.d.buffer); for (let k = 0; k < y.length; k += 8192) s += String.fromCharCode(...y.subarray(k, k + 8192)); b = btoa(s); } return { t: (x.t - da) / 1000, v: x.v, i, b }; }); }, da);
  const N = Math.round(secondi * SR), m = new Float32Array(N), U = []; for (const x of L) { if (x.b) { const b = Buffer.from(x.b, 'base64'); U[x.i] = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } const d = U[x.i], o = Math.round(x.t * SR); for (let k = 0; k < d.length && o + k < N; k++) if (o + k >= 0) m[o + k] += d[k] * x.v * 1.1; }
  const w = Buffer.alloc(44 + N * 4); w.write('RIFF', 0); w.writeUInt32LE(36 + N * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(SR, 24); w.writeUInt32LE(SR * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(N * 4, 40);
  for (let k = 0; k < N; k++) { const v = Math.round(32000 * Math.tanh(m[k]) * Math.min(1, (N - k) / (SR * 0.12))); w.writeInt16LE(v, 44 + k * 4); w.writeInt16LE(v, 46 + k * 4); } fs.writeFileSync(file, w); return L.length;
}
function unisci(fuori, lingua) { // la forma che chiede l'App Store: H.264 alto profilo, 10-12 Mbit, audio AAC a 256
  const F = Object.keys(SCENE).flatMap((n) => ['-i', path.join(fuori, `scena-${lingua}-${n}.mp4`)]), n = F.length / 2, uscita = path.join(fuori, `filmato-${lingua}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...F, '-filter_complex', Array.from({ length: n }, (_, i) => `[${i}:v][${i}:a]`).join('') + `concat=n=${n}:v=1:a=1[v][a]`, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p', '-b:v', '11M', '-maxrate', '12M', '-bufsize', '22M', '-r', String(FPS), '-c:a', 'aac', '-b:a', '256k', '-ar', '44100', '-ac', '2', '-movflags', '+faststart', uscita]);
  console.log(uscita, execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size', '-of', 'csv=p=0', uscita]).toString().trim());
}
(async () => {
  if (process.argv[4] === 'unisci') return unisci(process.argv[2], process.argv[3]);
  const [fuori, lingua = 'it', scene = '1,2,3,4', passo = '1'] = process.argv.slice(2), P = Number(passo); fs.mkdirSync(fuori, { recursive: true });
  const b = await chromium.launch(LANCIO);
  for (const n of scene.split(',')) {
    const S = SCENE[n], G = await giocata(S, true), dove = path.join(fuori, `f-${lingua}-${n}`); fs.rmSync(dove, { recursive: true, force: true }); fs.mkdirSync(dove);
    const c = await b.newContext({ viewport: { width: 443, height: 960 }, deviceScaleFactor: 2, hasTouch: true, locale: lingua === 'it' ? 'it-IT' : 'en-GB' }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message));
    await p.addInitScript(OROLOGIO); await p.addInitScript(ORECCHIO); await p.addInitScript((x) => localStorage.setItem('rollburg-1', JSON.stringify(x)), { v: 1, lezioni: 9, suoni: true, vibra: false, lingua, giocate: {}, vinte: {}, forzaDati: {}, viaggio: {} });
    await p.goto(PAG); for (let i = 0; i < 200 && !(await p.evaluate(() => document.documentElement.dataset.pronto === '1')); i++) { await p.evaluate(() => __scatto(50)); await p.waitForTimeout(20); }
    await riprendi(p, G); await p.evaluate((testo) => {
      __gioco.M.saMete = 2; __gioco.tavolo.scena.lenti = -1e9; // non deve abbassare la qualità
      const s = document.createElement('style'); s.textContent = '.fumetto{display:none!important}#dito{position:fixed;z-index:99;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgba(255,255,255,.34);border:2.5px solid rgba(31,42,48,.38);box-shadow:0 3px 10px rgba(31,42,48,.18);pointer-events:none;opacity:0}#didascalia{position:fixed;z-index:98;left:0;right:0;top:84px;text-align:center;white-space:pre-line;font:600 31px/1.16 Titolo;color:#1F2A30;pointer-events:none;opacity:0}'; document.head.append(s);
      const d = document.createElement('div'); d.id = 'dito'; const t = document.createElement('div'); t.id = 'didascalia'; t.textContent = testo; document.body.append(t, d);
    }, S.t[lingua === 'it' ? 0 : 1]);
    await p.evaluate(() => document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); // i suoni si svegliano al primo tocco
    for (let i = 0; i < 40; i++) await p.evaluate(() => __scatto(33)); const via = await p.evaluate(() => performance.now());
    let k = 0, tempo = 0; const dito = { x: 330, y: 760, o: 0 }, didascalia = { o: 0 };
    const scatta = async () => { k++; tempo += 1 / FPS; didascalia.o = Math.max(0, Math.min(1, didascalia.o + (didascalia.via ? -0.2 : 0.12))); await p.evaluate(({ d, t, ms }) => { const D = document.getElementById('dito').style; D.left = d.x + 'px'; D.top = d.y + 'px'; D.opacity = d.o; D.transform = `scale(${d.giu ? 0.82 : 1})`; document.getElementById('didascalia').style.opacity = t; return __scatto(ms); }, { d: dito, t: didascalia.o, ms: 1000 / FPS }); if (k % P === 0) await p.screenshot({ path: path.join(dove, String(k / P).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 }); };
    const fermo = async (s) => { for (let i = 0; i < Math.round(s * FPS); i++) await scatta(); };
    const tocco = (tipo) => p.evaluate(({ tipo, x, y }) => __gioco.tavolo.scena.canvas.dispatchEvent(new PointerEvent(tipo, { pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'touch' })), { tipo, x: dito.x, y: dito.y });
    const vai = async (x, y, s, trascina) => { const x0 = dito.x, y0 = dito.y, N = Math.max(1, Math.round(s * FPS)); for (let i = 1; i <= N; i++) { const u = i / N, e = u * u * (3 - 2 * u); dito.x = x0 + (x - x0) * e; dito.y = y0 + (y - y0) * e; dito.o = Math.min(1, dito.o + 0.2); if (trascina) await tocco('pointermove'); await scatta(); } };
    const dove3 = (c, alto) => p.evaluate(({ c, alto }) => __gioco.tavolo.scena.proietta(c, alto), { c, alto }), libero = async () => { for (let i = 0; i < 90 && (await p.evaluate(() => __gioco.tavolo.occupato)); i++) await scatta(); };
    await fermo(0.5); let prima = -1;
    for (const m of G.turno) {
      const k0 = m >> 2, d = m & 3, st = await p.evaluate((k0) => { const T = __gioco.tavolo, c = T.p.casella(k0); return { c, W: T.terra.W }; }, k0), c2 = st.c + [-st.W, 1, st.W, -1][d];
      if (prima !== k0) { if (prima >= 0) { dito.giu = false; await tocco('pointerup'); await fermo(0.12); } const q = await dove3(st.c, 0.5); await vai(q.x, q.y, 0.42); dito.giu = true; await tocco('pointerdown'); await fermo(0.3); } else await fermo(0.12);
      const a = await dove3(st.c, 0.1), z = await dove3(c2, 0.1); await vai(dito.x + (z.x - a.x) * 1.02, dito.y + (z.y - a.y) * 1.02, 0.3, true); await libero(); await fermo(0.22); prima = k0;
    }
    dito.giu = false; await tocco('pointerup'); await fermo(0.35);
    if (S.chiudi) { const q = await p.evaluate(() => { const r = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Fine turno|End turn/.test(x.textContent))?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); if (q) { await vai(q.x, q.y, 0.4); dito.giu = true; await fermo(0.1); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Fine turno|End turn/.test(x.textContent)).click()); dito.giu = false; await p.evaluate(() => { __gioco.scena.fretta = 1.5; }); /* il rivale muove un po' più svelto: il filmato deve stare sotto i 30 secondi */ } }
    for (let i = 0; i < 8; i++) { dito.o = Math.max(0, dito.o - 0.15); await scatta(); }
    if (S.fine) { for (let i = 0; i < 300 && !(await p.evaluate(() => !!document.querySelector('.foglio'))); i++) await scatta(); didascalia.via = true; /* il risultato parla da solo, e il rivale sale dove c'era la scritta */ await fermo(1.7); } else if (S.chiudi) { for (let i = 0; i < 200 && !(await p.evaluate(() => __gioco.tavolo.fase === 'mia')); i++) await scatta(); await fermo(0.3); } else await fermo(S.coda || 0.5);
    const voce = path.join(fuori, `scena-${lingua}-${n}.wav`), quanti = await pista(p, via, tempo, voce); await c.close(); console.log(`scena ${n} ${lingua}: ${k} fotogrammi, ${tempo.toFixed(1)} s, ${quanti} suoni`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS / P), '-i', path.join(dove, '%04d.jpg'), '-i', voce, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '14', '-r', String(FPS), '-c:a', 'pcm_s16le', '-f', 'mov', path.join(fuori, `scena-${lingua}-${n}.mp4`)]); fs.rmSync(dove, { recursive: true, force: true }); fs.rmSync(voce);
  }
  await b.close();
})();
