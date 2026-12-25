// Prova l'app su un Android acceso (vero o simulato): la apre, tocca, gioca, ruota, ingrandisce le scritte, chiude e riapre.
// Uso: node strumenti/telefono/prova-android.mjs <file apk> <cartella per le foto>
// Variabili: PIEGA=1 prova anche a piegare lo schermo; SOLO=vecchio controlla l'avviso sui telefoni troppo vecchi.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tutti } from '../../src/testi.js'; // i nomi dei tasti si leggono dal gioco: scritti a mano qui, erano rimasti quelli vecchi
import { DADI, leggiGrezzo, dadiInVista } from './occhi.mjs';

const [apk, D = 'foto'] = process.argv.slice(2), APP = 'com.rollburg.app'; mkdirSync(D, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', timeout: 180000 }), sh = (s) => adb('shell', s), dormi = (ms) => new Promise((ok) => setTimeout(ok, ms));
const dici = (...a) => console.log('PROVA', ...a), errori = [], controlla = (ok, che) => { dici(ok ? 'sì' : 'NO', che); if (!ok) errori.push(che); };
// su un pieghevole, che ha due schermi, prima della foto arriva un avviso scritto: si salta
const schermo = (...a) => spawnSync('adb', ['exec-out', 'screencap', ...a], { maxBuffer: 1e8 }).stdout;
const foto = (n) => { const g = schermo('-p'); writeFileSync(`${D}/${n}.png`, g.subarray(Math.max(0, g.indexOf(Buffer.from([0x89, 0x50, 0x4e, 0x47]))))); };

let ws = null, nid = 0; const attesa = new Map(), viva = () => ws?.readyState === 1;
// Perché il telefono ha chiuso l'app: lo tiene scritto Android, dall'11 in poi. Nell'elenco ci sono anche gli aiutanti della pagina, chiusi subito dopo: si legge la riga dell'app, non la prima
const motivo = (testo) => testo.split('ApplicationExitInfo #').find((r) => r.includes(`process=${APP} `))?.match(/ reason=\d+ \((.*?)\)(?= subreason| status|\n)[\s\S]*?description=(.*)/);
const perche = async () => { await dormi(1500); const x = motivo(sh(`dumpsys activity exit-info ${APP} || true`)); return x ? `${x[1]}: ${x[2].trim().slice(0, 220)}` : 'il telefono non lo dice'; };
const manda = (method, params = {}) => new Promise((ok, no) => { if (!viva()) return no(new Error('l’app non è più aperta')); const id = ++nid; attesa.set(id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => attesa.delete(id) && no(new Error('nessuna risposta: ' + method)), 60000); });
async function collega() { // si attacca alla pagina dentro l'app, come fa Chrome con «Ispeziona»
  ws?.close(); for (let g = 0; g < 150; g++) {
    try {
      const pid = sh(`pidof ${APP} || true`).trim().split(' ')[0]; if (!pid) { if (g % 25 === 24) { dici('l’app non risulta aperta: la riapro'); sh(`am start -W -n ${APP}/.MainActivity`); } throw new Error('app non ancora aperta'); } adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
      const L = await (await fetch('http://127.0.0.1:9333/json')).json(), pag = L.find((x) => x.type === 'page' && x.url.includes('localhost')); if (!pag) throw new Error('pagina non ancora pronta');
      const w = ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((ok, no) => { w.onopen = ok; w.onerror = w.onclose = no; setTimeout(no, 20000); });
      w.onclose = () => { if (ws !== w) return; for (const [, no] of attesa.values()) no(new Error('l’app si è chiusa')); attesa.clear(); }; // chi aspettava una risposta lo sa subito, invece di aspettare un minuto a domanda
      ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const x = attesa.get(m.id); attesa.delete(m.id); if (x) m.error ? x[1](new Error(m.error.message)) : x[0](m.result); } else if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; errori.push('errore nella pagina: ' + (d.exception?.description || d.text)); dici('ERRORE', d.exception?.description || d.text); } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') dici('console', m.params.args.map((a) => a.value || a.preview?.properties.map((q) => `${q.name}: ${q.value}`).join(', ') || a.description).join(' ')); };
      await manda('Runtime.enable'); return;
    } catch { await dormi(1000); }
  } foto('00-non-si-collega'); dici('attività in primo piano:', sh('dumpsys activity activities | grep -m3 -E "ResumedActivity|topResumed" || true').trim()); throw new Error('non riesco a collegarmi alla pagina');
}
const val = async (codice) => { const r = await manda('Runtime.evaluate', { expression: `(async () => { ${codice} })()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const arriva = async (cond, secondi) => { const t = Date.now(); for (let g = 0; g < secondi * 2 && Date.now() - t < secondi * 4000; g++) { if (await val(`return !!(${cond})`).catch(() => false)) return true; if (!viva()) return false; await dormi(500); } return false; };
const aspetta = async (cond, che, secondi = 90) => { if (await arriva(cond, secondi)) return true; if (!viva()) throw new Error(`aspettavo: ${che}, ma l’app si è chiusa. ${await perche()}`); controlla(false, 'aspettavo: ' + che); return false; };
const dito = (type, x, y) => manda('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const tocca = async (x, y) => { await dito('touchStart', x, y); await dormi(60); await dito('touchEnd'); await dormi(250); };
const posata = async (n) => { await val(`await Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0))), new Promise((ok) => setTimeout(ok, 8000))]); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))`); foto(n); }; // la foto si scatta quando fogli e pagine sono fermi: su un telefono lento «Partita libera» veniva a metà strada
const premi = async (sel, testo) => { const q = await val(`const L = [...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.offsetParent !== null && new RegExp(${JSON.stringify(testo || '')}).test(e.textContent)); if (!L[0]) return null; L[0].scrollIntoView({ block: 'nearest' }); const b = L[0].getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }`); if (!q) { controlla(false, `tasto «${testo || sel}» in vista`); return; } await tocca(q.x, q.y); await dormi(400); };
// I pezzi del menu sono disegnati dove la pagina crede che siano? Si guardano i colori veri dello schermo. La pagina comincia sotto la barra dell'ora:
// di quanto non si sa, quindi si cerca UNO spostamento solo che vada bene per tutti i punti insieme. Se i pezzi sono sparpagliati non si trova.
const menuGiusto = async (quando) => {
  const q = await val(`const b = document.querySelector('.piede .primo').getBoundingClientRect(), v = [...document.querySelectorAll('.piede .voce')].map((e) => e.getBoundingClientRect()); return { d: devicePixelRatio, blu: [[b.x + 26, b.y + 14], [b.right - 26, b.y + 14], [b.x + 26, b.bottom - 16], [b.right - 26, b.bottom - 16]], chiari: v.flatMap((e) => [[e.right - 8, e.y + 14], [e.right - 8, e.bottom - 14]]) }`);
  const vedi = leggiGrezzo(schermo()), colore = ([x, y], giu) => vedi(Math.round(x * q.d), Math.round((y + giu) * q.d)) || [0, 0, 0], blu = ([r, , b]) => b > 90 && b > r + 50, chiaro = ([r, v, b]) => r > 225 && v > 225 && b > 215;
  let ok = -1; for (let giu = 0; giu <= 80 && ok < 0; giu++) if (q.blu.every((p) => blu(colore(p, giu))) && q.chiari.every((p) => chiaro(colore(p, giu)))) ok = giu;
  controlla(ok >= 0, `il menu è disegnato al posto giusto (${quando})${ok >= 0 ? `, ${ok} punti sotto il bordo dello schermo` : ' ' + JSON.stringify([...q.blu, ...q.chiari].map((p) => colore(p, 0)))}`); return ok >= 0;
};
// Il tavolo 3D si vede? Nel menu i dadi si muovono da soli: ne bastano quattro su sei, e si riprova
const tavoloSiVede = async (quando, quanti) => { let r; for (let g = 0; g < 4; g++) { const d = await val('return ' + DADI), punti = await val('return devicePixelRatio'), coricato = await val('return innerWidth > innerHeight'); r = dadiInVista(leggiGrezzo(schermo()), d, Math.round(80 * punti), coricato ? Math.round(80 * punti) : 0); const n = await val('return __gioco.scena.riparate'); if (n) dici(`   il gioco si è accorto ${n} volte del tavolo vuoto e l'ha rifatto`); if (r.visti >= (quanti || r.tutti)) break; await dormi(700); } controlla(r.visti >= (quanti || r.tutti), `il tavolo 3D si vede (${quando}): ${r.visti} dadi su ${r.tutti}`); };
const pronta = () => aspetta(`document.documentElement.dataset.pronto === '1'`, 'il gioco è pronto', 120);
// Un telefono simulato appena acceso riavvia da solo i servizi Google, e Android chiude con loro ogni app che in quel momento li sta usando (la pagina dentro l'app chiede lì i caratteri). Capita a qualunque app, quindi si riapre; per ogni altro motivo la prova si ferma.
// E se l'installazione finisce quando l'app è già aperta, Android ne rifà la schermata: il programma è lo stesso (stesso numero), la pagina ricomincia e il collegamento cade. Capita solo alla prima apertura: dopo, è un difetto
const processo = () => sh(`pidof ${APP} || true`).trim().split(' ')[0]; let nuova = true;
const apri = async () => {
  for (let volta = 1; ; volta++) {
    sh(`am start -W -n ${APP}/.MainActivity`); await collega(); const chi = processo(); if (await arriva(`document.documentElement.dataset.pronto === '1'`, 120)) await dormi(4000);
    if (viva()) { nuova = false; return pronta(); } if (nuova && chi && processo() === chi) { nuova = false; dici('   installazione appena finita: Android ha rifatto la schermata dell’app, senza chiuderla. Mi ricollego'); continue; } const x = await perche(); dici('   l’app si è chiusa da sola.', x); if (volta > 2 || !x.startsWith('DEPENDENCY DIED')) throw new Error('l’app si chiude da sola: ' + x);
  }
};
const mosse = () => val('return __gioco.M.partita?.mosse.length ?? -1');
// Gira il telefono e aspetta che la pagina se ne accorga. Un Android 14 simulato ha ignorato il primo comando: allora si prova l'altro, e si dice quale ha funzionato
const gira = async (r, prima) => {
  for (const c of [`settings put system user_rotation ${r}`, `cmd window user-rotation lock ${r}`, `wm set-user-rotation lock ${r}`]) { try { sh(c); } catch { continue; } for (let g = 0; g < 8; g++) { await dormi(1000); if ((await val('return innerWidth > innerHeight')) !== prima) { dici('   girato con:', c); await dormi(1500); return true; } } }
  dici('   non gira:', sh('settings get system accelerometer_rotation; settings get system user_rotation; dumpsys window displays | grep -m4 -iE "mUserRotation|mRotation=|mLastOrientation" || true').trim().replace(/\s+/g, ' ')); return false;
};
// Coricato le barre del telefono tolgono altezza, e quanta si sa solo qui: le frasi lunghe stanno dentro il loro fondo, dentro lo schermo e non sopra i tasti
const frasiIntere = async (quando) => {
  const r = await val(`const T = __gioco.tavolo, male = []; for (const s of ${JSON.stringify(['puoArrivare', 'cadeDado', 'ultimaTua', 'saMete', 'lontanoMete'].flatMap((k) => tutti()[k]).map((s) => s.replace('{0}', 28).replace('{1}', 27)))}) { T.dici(s); const D = T.dritta, a = D.getBoundingClientRect(), z = document.createRange(); z.selectNodeContents(D); const q = z.getBoundingClientRect(), v = 3 + parseFloat(getComputedStyle(D).fontSize) * 0.12; if (a.top < 0 || a.bottom > innerHeight || a.right > innerWidth || q.top < a.top - v || q.bottom > a.bottom + v) male.push(s + ' ' + [a.top, a.bottom, q.top, q.bottom].map(Math.round)); for (const b of T.basso.querySelectorAll('button, .resto')) { const w = b.getBoundingClientRect(); if (w.width && Math.min(w.right, a.right) - Math.max(w.left, a.left) > 1 && Math.min(w.bottom, a.bottom) - Math.max(w.top, a.top) > 1) male.push(s + ' sopra ' + b.className); } } const carattere = getComputedStyle(T.dritta).fontSize; T.dici(''); return { male, misura: innerWidth + 'x' + innerHeight, carattere, tasti: T.bAnnulla.parentElement.className }`);
  controlla(!r.male.length, `le frasi lunghe si leggono intere (${quando}, ${r.misura}, lettere da ${r.carattere}, «${r.tasti}»)${r.male.length ? ': ' + r.male.slice(0, 4).join(' | ') : ''}`);
};
async function turno() { // un turno intero col dito: sceglie il cervello del gioco, tocca la prova
  await aspetta(`__gioco.tavolo.fase === 'finita' || (__gioco.tavolo.fase === 'mia' && !__gioco.tavolo.occupato)`, 'tocca a me'); if (await val(`return __gioco.tavolo.fase === 'finita'`)) return;
  const L = await val('const T = __gioco.tavolo; return T.cervello.subito(T.p.s, { mosse: 8, risposte: 10 }).a.filter((m) => m !== 255)');
  for (const m of L) { const q = await val(`const T = __gioco.tavolo, S = T.scena, k = ${m >> 2}, d = ${m & 3}, c = T.p.casella(k), j = T.terra.vicini[c * 4 + d], nem = T.p.occ[j] >= 0; return { a: S.proietta(c, 0.74), b: S.proietta(j, nem ? 0.6 : 0.16), sel: T.sel === k }`); if (!q.sel) await tocca(q.a.x, q.a.y); await tocca(q.b.x, q.b.y); await aspetta('!__gioco.tavolo.occupato', 'il dado si ferma'); }
  for (let g = 0; g < 2 && ['mia', 'conferma'].includes(await val('return __gioco.tavolo.fase')); g++) await premi('.riga .primo'); // «Fine turno», e di nuovo se avanzano rotolamenti
}

const t0 = Date.now(); sh('settings put system accelerometer_rotation 0; settings put system user_rotation 0; settings put system font_scale 1.0'); adb('install', '-r', apk); sh(`pm clear ${APP}`);
const chiudi = () => { dici(`fine: ${errori.length} problemi, ${((Date.now() - t0) / 1000).toFixed(0)} secondi`); for (const e of errori) dici('PROBLEMA', e.slice(0, 600)); ws?.close(); process.exit(errori.length ? 1 : 0); };
if (process.env.SOLO === 'vecchio') { sh(`am start -W -n ${APP}/.MainActivity`); await collega(); await dormi(3000); foto('01-telefono-vecchio'); const x = await val('return { dove: location.pathname, testo: document.body.innerText.trim(), browser: navigator.userAgent.match(/Chrome\\/\\d+/)?.[0] }'); dici(JSON.stringify(x)); controlla(x.dove.endsWith('vecchio.html') && x.testo.length > 20, 'su un telefono troppo vecchio compare l’avviso, non una pagina bianca'); chiudi(); }
await apri();
dici('telefono', sh('getprop ro.product.model').trim(), 'Android', sh('getprop ro.build.version.release').trim(), '| pagina', JSON.stringify(await val(`const g = globalThis.__gioco?.scena?.r.getContext(), x = g?.getExtension('WEBGL_debug_renderer_info'); return { misura: innerWidth + 'x' + innerHeight, punti: devicePixelRatio, browser: navigator.userAgent.match(/Chrome\\/\\d+/)?.[0], grafica: x && g.getParameter(x.UNMASKED_RENDERER_WEBGL), bordi: ['top', 'bottom'].map((l) => { const e = document.createElement('i'); e.style.cssText = 'position:fixed;height:env(safe-area-inset-' + l + ')'; document.body.append(e); const h = e.getBoundingClientRect().height; e.remove(); return h; }), parti: Object.keys(Capacitor.Plugins) }`)));
dici('avvio in secondi', ((Date.now() - t0) / 1000).toFixed(0)); await posata('01-menu'); await menuGiusto('appena aperto'); await tavoloSiVede('menu', 4);
await premi('.piede .primo'); await aspetta(`__gioco.app.enigma.p`, 'la prima lezione'); await dormi(2500); await posata('02-lezione'); await tavoloSiVede('lezione');
for (let g = 0; g < 2; g++) { await aspetta(`__gioco.app.enigma.fase === 'mia' && !__gioco.app.enigma.occupato`, 'nella lezione tocca a me'); const q = await val('const E = __gioco.app.enigma, S = E.scena || __gioco.scena, c = E.p.casella(0), j = E.p.t.vicini[c * 4]; return { a: S.proietta(c, 0.4), b: S.proietta(j, 0.3) }'); await dito('touchStart', q.a.x, q.a.y); for (let i = 1; i <= 6; i++) { await dito('touchMove', q.a.x + ((q.b.x - q.a.x) * i) / 6, q.a.y + ((q.b.y - q.a.y) * i) / 6); await dormi(30); } await dito('touchEnd'); await dormi(300); }
if (await aspetta('__gioco.M.lezioni >= 1 || __gioco.app.foglio', 'la prima lezione si finisce trascinando il dado', 45)) dici('sì la prima lezione si finisce trascinando il dado'); await dormi(1500); await posata('03-lezione-fatta');
await val('__gioco.M.lezioni = 9; __gioco.S.inizio()'); await dormi(800); await menuGiusto('dopo la lezione'); await premi('.voce', tutti().libera.join('|')); await dormi(800); await posata('04-scelta'); await premi('.foglio .primo'); await aspetta(`__gioco.tavolo.fase === 'mia'`, 'la partita comincia', 120);
await turno(); await turno(); await aspetta(`__gioco.tavolo.fase === 'mia' && !__gioco.tavolo.occupato`, 'il rivale ha risposto'); await posata('05-partita'); await tavoloSiVede('partita'); const n1 = await mosse(); controlla(n1 >= 6, `la partita è salvata (${n1} mosse)`);
sh('input keyevent KEYCODE_BACK'); await dormi(1500); controlla(await val('return !!__gioco.app.foglio'), 'il tasto indietro apre la pausa, non chiude il gioco'); await posata('06-pausa'); sh('input keyevent KEYCODE_BACK'); await dormi(1000);
const steso = await val('return innerWidth > innerHeight'); controlla(await gira(1, steso), 'lo schermo ruota'); controlla((await mosse()) === n1, 'ruotando la partita resta'); await posata('07-orizzontale'); await tavoloSiVede('orizzontale'); await frasiIntere('orizzontale'); if ((await val('return innerWidth > innerHeight')) !== steso) await gira(0, !steso);
sh('settings put system font_scale 1.3'); await dormi(6000); await collega(); await pronta(); await dormi(2500); await posata('08-scritte-grandi-menu'); await premi('.piede .primo'); await dormi(6000); await posata('09-scritte-grandi-partita'); await tavoloSiVede('scritte grandi'); await frasiIntere('scritte grandi');
if (await gira(1, steso)) { await frasiIntere('scritte grandi, orizzontale'); await posata('09b-scritte-grandi-orizzontale'); await val('__gioco.S.inizio()'); await dormi(2500); await posata('09c-scritte-grandi-menu-orizzontale'); const u = await val(`const b = [...document.querySelectorAll('.piede button')].at(-1); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return { nome: b.innerText, su: r.top, giu: innerHeight - r.bottom }`); controlla(u.su >= 0 && u.giu >= -1, `si arriva all’ultimo tasto del menu «${u.nome}» (${Math.round(u.su)}, ${Math.round(u.giu)})`); await gira(0, !steso); }
sh('settings put system font_scale 1.0'); await dormi(3000);
sh(`am force-stop ${APP}`); await dormi(1500); await apri(); controlla((await mosse()) === n1, 'chiudendo e riaprendo la partita è ancora lì'); await premi('.piede .primo'); await aspetta(`__gioco.tavolo.fase === 'mia'`, 'la partita riprende'); await dormi(1500); await posata('10-ripresa'); await tavoloSiVede('partita ripresa');
await val('__gioco.scena.fretta = 25'); for (let g = 0; g < 14 && (await val(`return __gioco.tavolo.fase`)) !== 'finita'; g++) await turno().catch(() => {}); await aspetta(`document.querySelector('.foglio .tabellone')`, 'la partita finisce', 120); await dormi(4000); await posata('11-fine');
await val('__gioco.S.negozio()'); await dormi(1500); await posata('12-negozio'); await premi('.foglio .primo'); await dormi(6000); await posata('13-acquisto-senza-store'); controlla(!(await val('return __gioco.M.sbloccato')), 'senza store non si sblocca niente');
await val('__gioco.S.info()'); await dormi(1000); await posata('14-privacy');
if (process.env.PIEGA) { await val('__gioco.S.inizio()'); for (const [i, che] of [['15', 'fold'], ['16', 'unfold']]) { adb('emu', che); await dormi(7000); await collega(); await pronta(); await dormi(2500); await posata(`${i}-${che}`); dici(che, await val(`return innerWidth + 'x' + innerHeight`)); } }
chiudi();
