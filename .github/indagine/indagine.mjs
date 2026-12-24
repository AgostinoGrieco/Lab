// Indagine temporanea: su un Android 13 simulato il tavolo 3D non si vede finché non si ruota lo schermo. Da che cosa dipende?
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
// quanta parte della fascia fra il titolo e i tasti ha ancora il colore di fondo della pagina: 1 = la tela non si vede, vicino a 0 = si vede
function vuoto() { const g = schermo(); let o = 0; while (o < 4000 && g.readUInt32LE(o) * g.readUInt32LE(o + 4) * 4 + 16 !== g.length - o) o++; const W = g.readUInt32LE(o), H = g.readUInt32LE(o + 4), t = o + 16; let n = 0, v = 0, somma = [0, 0, 0]; for (let y = Math.round(H * 0.2); y < H * 0.5; y += 12) for (let x = 8; x < W - 8; x += 12) { const i = t + (y * W + x) * 4; n++; for (let k = 0; k < 3; k++) somma[k] += g[i + k]; if (Math.abs(g[i] - 141) < 5 && Math.abs(g[i + 1] - 183) < 5 && Math.abs(g[i + 2] - 176) < 5) v++; } return { vuoto: +(v / n).toFixed(2), media: somma.map((x) => Math.round(x / n)).join(',') }; }
const foto = (n) => { const g = schermo('-p'); writeFileSync(`${D}/${n}.png`, g.subarray(Math.max(0, g.indexOf(Buffer.from([0x89, 0x50, 0x4e, 0x47]))))); };
const spegni = async () => { sh(`am force-stop ${APP}`); await dormi(1200); };
const accendi = async () => { sh(`am start -W -n ${APP}/.MainActivity`); await collega(); const ok = await aspetta(`document.documentElement.dataset.pronto === '1' || document.documentElement.dataset.semplice`, 100); await dormi(5000); return ok; };
const esito = [], segna = (nome, extra = '') => { const v = vuoto(); esito.push([nome, v.vuoto < 0.5]); dici('ESITO', nome, '|', v.vuoto < 0.5 ? 'SI VEDE' : 'non si vede', '|', JSON.stringify(v), extra); return v.vuoto < 0.5; };
// che cosa c'è davvero nella tela, letto da dentro la pagina subito dopo un disegno: se qui il tavolo c'è, il difetto è nel mostrarla
const dentro = `const S = __gioco.scena, c = S.canvas, d = document.createElement('canvas'); d.width = 24; d.height = 48; const x = d.getContext('2d'); S.r.render(S.sc, S.cam); const e = S.r.getContext().getError(); x.drawImage(c, 0, 0, 24, 48); const p = x.getImageData(0, 0, 24, 48).data, m = [0, 0, 0, 0]; for (let i = 0; i < p.length; i++) m[i % 4] += p[i]; const G = S.r.getContext(), b = c.getBoundingClientRect(); return { media: m.map((v) => Math.round(v / (24 * 48))).join(','), errore: e, persa: G.isContextLost(), tela: c.width + 'x' + c.height, memoria: G.drawingBufferWidth + 'x' + G.drawingBufferHeight, riquadro: Math.round(b.width) + 'x' + Math.round(b.height), modo: JSON.stringify(G.getContextAttributes()), campioni: G.getParameter(G.SAMPLES) + '/' + G.getParameter(G.MAX_SAMPLES) }`;
const metti = (v) => val(`localStorage.setItem('variante', ${JSON.stringify(v)})`);
const Q = (o) => new URLSearchParams(o).toString();

const t0 = Date.now(); sh('settings put system accelerometer_rotation 0; settings put system user_rotation 0'); adb('install', '-r', apk); sh(`pm clear ${APP}`); await accendi();
dici('telefono Android', sh('getprop ro.build.version.release').trim(), 'api', sh('getprop ro.build.version.sdk').trim(), await val(`const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'); return JSON.stringify({ misura: innerWidth + 'x' + innerHeight, punti: devicePixelRatio, browser: navigator.userAgent.match(/Chrome\\/[\\d.]+/)?.[0], grafica: x && g.getParameter(x.UNMASKED_RENDERER_WEBGL), versione: g?.getParameter(g.VERSION) })`), await val('return location.pathname'));
if ((await val('return location.pathname')).includes('vecchio')) { dici('browser troppo vecchio: compare l’avviso'); foto('vecchio'); process.exit(0); }
const bene = segna('com’è oggi, primo avvio'); foto('01-oggi'); dici('dentro la tela', JSON.stringify(await val(dentro)));
if (!bene || process.env.TUTTO) {
  // 1. che cosa la fa comparire, a tavolo già aperto? ogni prova da un avvio nuovo
  const CALCI = { 'solo ridisegnare': `for (let i = 0; i < 6; i++) { __gioco.scena.disegna(); await new Promise((ok) => requestAnimationFrame(ok)); }`, 'spostare di niente': `const c = __gioco.scena.canvas; c.style.transform = 'translateZ(0)'; __gioco.scena.disegna();`, 'togliere e rimettere': `const c = __gioco.scena.canvas; c.style.display = 'none'; c.offsetWidth; await new Promise((ok) => setTimeout(ok, 200)); c.style.display = ''; __gioco.scena.disegna();`, 'cambiare il fondo': `document.body.style.background = document.documentElement.style.background = '#8db7b1'; __gioco.scena.disegna();`, 'stessa misura, memoria nuova': `const S = __gioco.scena; S.r.setDrawingBufferSize(S.w, S.hh, S.dpr); S.disegna();`, 'un punto in meno e ritorno': `const S = __gioco.scena; S.r.setDrawingBufferSize(S.w, S.hh - 1, S.dpr); S.r.render(S.sc, S.cam); await new Promise((ok) => setTimeout(ok, 300)); S.r.setDrawingBufferSize(S.w, S.hh, S.dpr); S.disegna();`, 'un punto in meno': `const S = __gioco.scena; S.r.setDrawingBufferSize(S.w, S.hh - 1, S.dpr); S.disegna();` };
  for (const [nome, codice] of Object.entries(CALCI)) { try { await spegni(); await accendi(); const prima = vuoto().vuoto; await val(codice); await dormi(2500); segna('calcio: ' + nome, `prima ${prima}`); } catch (e) { dici('ERRORE', nome, String(e.message).slice(0, 200)); } }
  // 2. che cosa la farebbe comparire dal primo avvio? si cambia una cosa sola prima che parta il gioco
  const VARIANTI = { 'senza bordi lisci': Q({ ctx: '{"antialias":false}' }), 'tela opaca': Q({ ctx: '{"alpha":false}' }), 'tela che resta': Q({ ctx: '{"preserveDrawingBuffer":true}' }), 'senza richiesta di potenza': Q({ ctx: '{"powerPreference":"default"}' }), 'strato suo': Q({ css: '#campo{will-change:transform}' }), 'posizione fissa': Q({ css: '#campo{position:fixed}' }), 'corpo non fisso': Q({ css: 'body{position:static!important;height:100%}' }), 'un punto per punto': Q({ dpr: '1' }), 'senza la pagina sopra': Q({ css: '#radice{display:none}' }) };
  for (const [nome, v] of Object.entries(VARIANTI)) { try { await metti(v); await spegni(); await accendi(); segna('variante: ' + nome); } catch (e) { dici('ERRORE', nome, String(e.message).slice(0, 200)); } }
  await metti('');
}
// 3. una pagina minima, senza il nostro gioco: una tela 3D tutta rossa
for (const [nome, q] of [['pagina minima', ''], ['pagina minima senza bordi lisci', '?no']]) { try { await metti('semplice=' + (q ? 'no' : 'si')); await spegni(); await accendi(); const v = vuoto(); dici('ESITO', nome, '|', /^2\d\d,\d?\d,\d?\d$/.test(v.media) ? 'SI VEDE' : 'non si vede', '|', JSON.stringify(v)); foto(nome.replace(/ /g, '-')); } catch (e) { dici('ERRORE', nome, String(e.message).slice(0, 200)); } }
dici('fine', ((Date.now() - t0) / 1000).toFixed(0), 'secondi'); process.exit(0);
