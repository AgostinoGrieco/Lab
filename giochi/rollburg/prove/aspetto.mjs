// Ogni pagina e ogni foglio su nove misure di schermo: niente fuori, niente tagliato, tasti da 48, scritte leggibili.
import { apri, caso, ok, fine, guasti, STATI, FOTO } from './base.mjs';
const MISURE = ['320x568', '344x882', '360x640', '412x915', '673x890', '829x690', '768x1024', '915x412', '780x360'], scelte = process.argv.slice(2).filter((x) => /\d+x\d+/.test(x));
const VISTE = {
  menu: (S) => S.inizio(), impostazioni: (S) => { S.inizio(); S.impostazioni(); }, negozio: (S) => { S.inizio(); S.negozio(); }, libera: (S) => { S.inizio(); S.libera(); }, due: (S) => { S.inizio(); S.due(); }, fucina: (S) => { S.inizio(); S.fucina(() => {}); },
  viaggio: (S) => S.viaggio(), terra: (S) => { S.viaggio(); S.terra(1, 5); }, terraBella: (S) => { S.viaggio(); S.terra(0, 7); }, rompicapo: (S) => S.rompicapo(), archivio: (S) => S.archivio(), statistiche: (S) => S.statistiche(), info: (S) => S.info(), regole: (S) => S.regole(),
};
void FOTO; const misure = scelte.length ? scelte : MISURE, uno = async (m, lingua, stato) => caso(`${m} ${lingua} ${stato}`, async () => {
  const [w, h] = m.split('x').map(Number), x = await apri({ w, h, lingua, dati: STATI[stato] }); await x.corri(); let male = 0;
  for (const [nome, vai] of Object.entries(VISTE)) { if (process.env.VISTA && process.env.VISTA !== nome) continue; await x.p.evaluate(`(${vai})(__gioco.S)`); await x.dorme(nome === 'viaggio' ? 450 : 60); await x.ferma(); const L = await guasti(x.p); if (L.length) { male++; ok(false, `${m} ${lingua} ${stato}, ${nome}: ${L.slice(0, 6).join('; ')}`); } if (process.env.FOTO) await x.foto(`${nome}-${m}-${lingua}-${stato}`); }
  if (!male) ok(true, `${m} ${lingua} ${stato}: ${Object.keys(VISTE).length} viste a posto`); await x.chiudi();
});
for (const m of misure) { await uno(m, 'it', 'avanti'); if (['344x882', '360x640', '780x360', '320x568'].includes(m)) await uno(m, 'en', 'tutto'); }
// Pieghevole aperto e coricato: il foglio più lungo ci sta tutto, senza l'ultima riga a metà sotto il tasto
if (!scelte.length) await caso('fogli interi sul pieghevole aperto e sui telefoni coricati', async () => {
  for (const [w, h] of [[890, 673], [829, 690], [882, 344], [915, 412], [780, 360]]) { const x = await apri({ w, h, dati: STATI.avanti }), r = []; for (let l = 1; l <= 8; l++) { await x.gioco((l) => { __gioco.M.ultimoLivello = l; __gioco.S.inizio(); __gioco.S.libera(); }, l); await x.ferma(); r.push(await x.gioco(() => { const e = document.querySelector('.foglio .scorre'); return e.scrollHeight - e.clientHeight; })); } ok(Math.max(...r) <= 1, `${w}x${h}: «Partita libera» si vede intera con ogni avversario (avanzano ${Math.max(...r)} punti)`); await x.chiudi(); }
});
// iPhone pieghevole, misure lette sul simulatore. Da chiuso ora e segnale stanno sopra il gioco: si nascondono, e in alto si gira al largo della fotocamera. Da aperto tornano.
const iphone = () => { const via = (globalThis.__barre = []); globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { SystemBars: { hide: async (o) => { via.push('nascoste ' + o.bar); }, show: async (o) => { via.push('mostrate ' + o.bar); } } } }; };
const conBordi = async (w, h) => { const x = await apri({ w, h, dati: STATI.avanti, prima: iphone }), cdp = await x.c.newCDPSession(x.p); return [x, (top, right, bottom) => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, topMax: top, right, rightMax: right, bottom, bottomMax: bottom, left: 0, leftMax: 0 } })]; };
if (!scelte.length) await caso('iPhone normale', async () => { // al primo avvio il bordo in alto arriva dopo il gioco: l'ora non deve sparire nemmeno per un attimo
  const [x, bordi] = await conBordi(402, 874); await x.dorme(1200); await bordi(62, 0, 34); await x.dorme(200); await x.p.setViewportSize({ width: 402, height: 873 }); await x.dorme(900); ok(!(await x.gioco(() => __barre.length)) && !(await x.gioco(() => document.documentElement.hasAttribute('data-foro'))), 'ora e segnale non si toccano, anche se i bordi arrivano tardi'); await x.chiudi();
});
if (!scelte.length) await caso('iPhone pieghevole', async () => {
  const [x, bordi] = await conBordi(466, 678);
  await bordi(0, 84, 34); await x.p.reload(); await x.pronta(); await x.dorme(1200); ok((await x.gioco(() => __barre.join())) === 'nascoste StatusBar', 'chiuso: ora e segnale nascosti una volta sola'); await x.corri(); const male = [];
  // la fotocamera sta fra 399 e 437 punti da sinistra e fra 29 e 66 dall'alto: lì non deve esserci niente da leggere o da premere
  const sotto = () => x.gioco(() => [...document.querySelectorAll('button, h1, h2, h3, p, .tabella, .punti')].filter((e) => { const b = e.getBoundingClientRect(); return e.offsetParent && b.width && b.right > 397 && b.left < 439 && b.bottom > 27 && b.top < 68 && (e.matches('button') || e.innerText.trim() && (() => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].some((q) => q.right > 397 && q.left < 439 && q.bottom > 27 && q.top < 68); })()); }).map((e) => e.innerText.trim().slice(0, 20) || e.getAttribute('aria-label')));
  for (const [nome, vai] of [...Object.entries(VISTE), ['partita', (S) => S.giocaTerra(0, 5)], ['pausa', (S) => S.pausa()], ['lezione', (S) => S.lezione(0)]]) { await x.p.evaluate(`(${vai})(__gioco.S)`); await x.dorme(['viaggio', 'partita'].includes(nome) ? 700 : 100); await x.ferma(); for (const g of [...(await guasti(x.p)), ...(await sotto()).map((e) => 'sotto la fotocamera: ' + e)]) male.push(`${nome}: ${g}`); if (process.env.FOTO) { await x.piano(); await x.dorme(200); await x.foto(`duo-${nome}`); await x.corri(); } }
  ok(!male.length, 'chiuso: ' + (male.length ? male.slice(0, 8).join('; ') : 'ogni vista a posto, niente sotto la fotocamera'));
  await bordi(24, 0, 24); await x.p.setViewportSize({ width: 669, height: 951 }); await x.dorme(900); ok((await x.gioco(() => __barre.at(-1))) === 'mostrate StatusBar' && !(await x.gioco(() => document.documentElement.hasAttribute('data-foro'))), 'aperto: ora e segnale tornano'); await x.chiudi();
});
await fine();
