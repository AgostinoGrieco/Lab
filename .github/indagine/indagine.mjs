// Indagine temporanea, secondo giro: su Android 13 e 14 simulati la grafica pulisce la tela ma non ci disegna il tavolo. Quale memoria della scheda è sbagliata? E il riparo del gioco basta?
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [apk, D = 'foto'] = process.argv.slice(2), APP = 'com.rollburg.app'; mkdirSync(D, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', timeout: 180000 }), sh = (s) => adb('shell', s), dormi = (ms) => new Promise((ok) => setTimeout(ok, ms)), dici = (...a) => console.log('PROVA', ...a);
const schermo = (...a) => spawnSync('adb', ['exec-out', 'screencap', ...a], { maxBuffer: 1e8 }).stdout;
let ws = null, nid = 0; const attesa = new Map();
const manda = (method, params = {}) => new Promise((ok, no) => { const id = ++nid; attesa.set(id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => attesa.delete(id) && no(new Error('nessuna risposta: ' + method)), 60000); });
async function collega() {
  ws?.close(); for (let g = 0; g < 120; g++) { try {
    const pid = sh(`pidof ${APP} || true`).trim().split(' ')[0]; if (!pid) throw 0; adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
    const L = await (await fetch('http://127.0.0.1:9333/json')).json(), pag = L.find((x) => x.type === 'page' && x.url.includes('localhost')); if (!pag) throw 0;
    ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const x = attesa.get(m.id); attesa.delete(m.id); if (x) m.error ? x[1](new Error(m.error.message)) : x[0](m.result); } }; await manda('Runtime.enable'); return;
  } catch { await dormi(1000); } } throw new Error('non mi collego');
}
const val = async (codice) => { const r = await manda('Runtime.evaluate', { expression: `(async () => { ${codice} })()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const aspetta = async (cond, s = 90) => { for (let g = 0; g < s * 2; g++) { if (await val(`return !!(${cond})`).catch(() => false)) return true; await dormi(500); } return false; };
function vuoto() { const g = schermo(); let o = 0; while (o < 4000 && g.readUInt32LE(o) * g.readUInt32LE(o + 4) * 4 + 16 !== g.length - o) o++; const W = g.readUInt32LE(o), H = g.readUInt32LE(o + 4), t = o + 16; let n = 0, v = 0; for (let y = Math.round(H * 0.2); y < H * 0.5; y += 12) for (let x = 8; x < W - 8; x += 12) { const i = t + (y * W + x) * 4; n++; if (Math.abs(g[i] - 141) < 5 && Math.abs(g[i + 1] - 183) < 5 && Math.abs(g[i + 2] - 176) < 5) v++; } return +(v / n).toFixed(2); }
const foto = (n) => { const g = schermo('-p'); writeFileSync(`${D}/${n}.png`, g.subarray(Math.max(0, g.indexOf(Buffer.from([0x89, 0x50, 0x4e, 0x47]))))); };
const spegni = async () => { sh(`am force-stop ${APP}`); await dormi(1000); };
const accendi = async (ms = 4000) => { sh(`am start -W -n ${APP}/.MainActivity`); await collega(); await aspetta(`document.documentElement.dataset.pronto === '1' || document.documentElement.dataset.semplice`, 100); await dormi(ms); };
const metti = async (v) => { await val(`localStorage.setItem('variante', ${JSON.stringify(v)})`); await dormi(7000); }; // la memoria della pagina arriva sul disco con calma: spegnere subito la perde
// riga(): quanto cambia il colore lungo una riga in mezzo al tavolo, letta da dentro subito dopo un disegno. 0 = niente tavolo
const RIGA = `const S = __gioco.scena, G = S.r.getContext(), riga = () => { const W = G.drawingBufferWidth, H = G.drawingBufferHeight, y = Math.round((1 - S.punto(0, 0, 0).y / S.hh) * H), b = new Uint8Array(W * 4); __vero.call(G, 0, y, W, 1, G.RGBA, G.UNSIGNED_BYTE, b); let d = 0; for (let i = 4; i < b.length; i += 4) d = Math.max(d, Math.abs(b[i] - b[0]), Math.abs(b[i + 1] - b[1]), Math.abs(b[i + 2] - b[2])); return d; }, passo = () => new Promise((ok) => requestAnimationFrame(ok)), giro = async (n = 12, ombre = true) => { let s = ''; for (let i = 0; i < n; i++) { S.r.shadowMap.needsUpdate = ombre; S.r.render(S.sc, S.cam); s += riga() > 12 ? '#' : '.'; await passo(); } return s; };`;
const STATO = `const N = ['VIEWPORT', 'SCISSOR_BOX', 'SCISSOR_TEST', 'DEPTH_TEST', 'DEPTH_FUNC', 'DEPTH_WRITEMASK', 'DEPTH_RANGE', 'DEPTH_CLEAR_VALUE', 'STENCIL_TEST', 'CULL_FACE', 'CULL_FACE_MODE', 'FRONT_FACE', 'COLOR_WRITEMASK', 'BLEND', 'RASTERIZER_DISCARD', 'SAMPLE_ALPHA_TO_COVERAGE', 'SAMPLE_COVERAGE', 'POLYGON_OFFSET_FILL', 'DRAW_BUFFER0', 'SAMPLES', 'DEPTH_BITS', 'STENCIL_BITS']; const o = {}; for (const n of N) { const v = G.getParameter(G[n]); o[n] = v?.length ? [...v].join(',') : v; }`;
// un triangolo grande e rosso, disegnato a mano senza il motore 3D
const TRIANGOLO = `const triangolo = (prima) => { const pr = G.createProgram(); for (const [t, c] of [[G.VERTEX_SHADER, '#version 300 es\\nvoid main(){gl_Position=vec4(float(gl_VertexID%2)*4.-1.,float(gl_VertexID/2)*4.-1.,0.,1.);}'], [G.FRAGMENT_SHADER, '#version 300 es\\nprecision mediump float;out vec4 c;void main(){c=vec4(1.,0.,0.,1.);}']]) { const s = G.createShader(t); G.shaderSource(s, c); G.compileShader(s); G.attachShader(pr, s); } G.linkProgram(pr); const va = G.createVertexArray(); S.r.render(S.sc, S.cam); G.useProgram(pr); G.bindVertexArray(va); G.disable(G.CULL_FACE); prima?.(); G.drawArrays(G.TRIANGLES, 0, 3); const b = new Uint8Array(4); __vero.call(G, G.drawingBufferWidth >> 1, G.drawingBufferHeight >> 1, 1, 1, G.RGBA, G.UNSIGNED_BYTE, b); S.r.resetState(); return [...b].join(',') + ' errore ' + G.getError(); };`;

const t0 = Date.now(); sh('settings put system accelerometer_rotation 0; settings put system user_rotation 0'); adb('install', '-r', apk); sh(`pm clear ${APP}`); await accendi(5000);
dici('telefono Android', sh('getprop ro.build.version.release').trim(), 'api', sh('getprop ro.build.version.sdk').trim(), await val(`return innerWidth + 'x' + innerHeight + ' ' + devicePixelRatio + ' ' + navigator.userAgent.match(/Chrome\\/[\\d.]+/)?.[0]`));
// 1. col riparo del gioco, com'è adesso
let visti = 0, tutti = 0; const conRiparo = async (nome, attesa) => { await dormi(attesa); const v = vuoto(), r = await val(`const S = __gioco.scena; return JSON.stringify({ riparate: S.riparate, viste: S.viste, vuote: S.vuote, tolto: S.tolto })`); tutti++; if (v < 0.5) visti++; dici('RIPARO', nome, '|', v < 0.5 ? 'SI VEDE' : 'non si vede', v, r); };
await conRiparo('primo avvio', 0); foto('01-riparo');
for (let i = 2; i <= 6; i++) { await spegni(); await accendi(); await conRiparo('avvio ' + i, 0); if (i === 6) for (const s of [5, 15]) await conRiparo(`avvio 6, dopo altri ${s} s`, s * 1000); }
dici('RIPARO', `${visti} volte su ${tutti}`);
// 2. senza il riparo: che cosa c'è di sbagliato?
await metti('oggi=1'); const PROVE = {
  'niente': `return await giro(40);`, 'stato': STATO + `return JSON.stringify(o);`, 'senza ombre': `return await giro(20, false);`,
  'triangolo a mano': TRIANGOLO + `return triangolo();`, 'triangolo, vista rimessa': TRIANGOLO + `return triangolo(() => { G.viewport(0, 0, 2, 2); G.viewport(0, 0, G.drawingBufferWidth, G.drawingBufferHeight); });`, 'triangolo senza profondità': TRIANGOLO + `return triangolo(() => { G.disable(G.DEPTH_TEST); G.disable(G.STENCIL_TEST); });`,
  'vista rimessa': `await giro(3); G.viewport(0, 0, 2, 2); G.viewport(0, 0, G.drawingBufferWidth, G.drawingBufferHeight); return await giro(12, false);`,
  'ritaglio rimesso': `await giro(3); G.enable(G.SCISSOR_TEST); G.scissor(0, 0, 2, 2); G.scissor(0, 0, G.drawingBufferWidth, G.drawingBufferHeight); G.disable(G.SCISSOR_TEST); return await giro(12, false);`,
  'profondità sempre buona': `const f = G.depthFunc; G.depthFunc = () => {}; f.call(G, G.ALWAYS); return await giro(12, false);`,
  'memoria nuova senza toccare la vista': `const c = S.canvas, h = c.height; c.height = h - 2; S.r.render(S.sc, S.cam); const a = riga(); c.height = h; return a + ' ' + await giro(12);`,
  'memoria nuova subito, due volte': `S.r.setDrawingBufferSize(S.w, S.hh - 1, S.dpr); S.r.setDrawingBufferSize(S.w, S.hh, S.dpr); return await giro(12);`,
  'memoria più piccola': `S.r.setDrawingBufferSize(S.w, S.hh - 1, S.dpr); return await giro(24);`,
  'stato rimesso dal motore': `S.r.resetState(); return await giro(12);`,
  'tela di prova da 300x150': `document.createElement('canvas').getContext('webgl2'); return await giro(24);` };
for (const [nome, codice] of Object.entries(PROVE)) { try { await spegni(); await accendi(3000); const prima = vuoto(), app = await val('return __variante'); const r = await val(RIGA + codice); await dormi(1200); dici('ESITO', nome, '| prima', prima, '| da dentro', r, '| dopo', vuoto(), app === 'oggi=1' ? '' : 'VARIANTE NON MESSA ' + app); } catch (e) { dici('ERRORE', nome, String(e.message).slice(0, 300)); } }
foto('02-senza-riparo');
// 3. si vedrebbe dal primo avvio cambiando il modo di accendere la grafica?
for (const [nome, o] of Object.entries({ 'senza bordi lisci': { antialias: false }, 'tela opaca': { alpha: false }, 'potenza normale': { powerPreference: 'default' }, 'tela che resta': { preserveDrawingBuffer: true } })) { try { await metti('oggi=1&ctx=' + encodeURIComponent(JSON.stringify(o))); const E = []; for (let i = 0; i < 2; i++) { await spegni(); await accendi(3000); E.push(vuoto() + ' ' + await val(RIGA + 'return await giro(16)')); } dici('ESITO avvio', nome, '|', E.join(' | '), '|', await val('return __variante.length')); } catch (e) { dici('ERRORE', nome, String(e.message).slice(0, 200)); } }
// 4. una pagina minima, senza il nostro gioco: una tela 3D tutta rossa con un triangolo verde
try { await metti('semplice=si'); await spegni(); await accendi(3000); foto('03-minima'); dici('ESITO pagina minima', await val('return document.title + " " + window.__esito')); } catch (e) { dici('ERRORE minima', String(e.message).slice(0, 200)); }
dici('fine', ((Date.now() - t0) / 1000).toFixed(0), 'secondi'); process.exit(0);
