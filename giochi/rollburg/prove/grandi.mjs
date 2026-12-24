// Chi tiene le scritte grandi sul telefono: niente fuori dallo schermo, niente tagliato, tasti sempre premibili. Il telefono moltiplica ogni carattere: qui si fa lo stesso.
import { apri, caso, ok, fine, guasti, STATI } from './base.mjs';
export const ingrandisci = (F) => {
  const rel = (x) => /^[\d.]+(em|%)$/.test(x) || /^(inherit|initial|unset|smaller|larger|revert)/.test(x), giro = (L) => { for (const r of L) { if (r.cssRules) giro(r.cssRules); if (r.style?.fontSize && !rel(r.style.fontSize)) r.style.setProperty('font-size', `calc((${r.style.fontSize}) * ${F})`, r.style.getPropertyPriority('font-size')); } };
  for (const s of document.styleSheets) giro(s.cssRules); const st = document.createElement('style'); st.textContent = `html{font-size:${16 * F}px}`; document.head.prepend(st);
  const uno = (e) => { if (!(e instanceof HTMLElement)) return; const v = e.style.fontSize; if (v && /^[\d.]+px$/.test(v) && e.__z !== v) { e.style.fontSize = e.__z = parseFloat(v) * F + 'px'; e.__z = e.style.fontSize; } }, tutti = (e) => { uno(e); e.querySelectorAll?.('[style]').forEach(uno); }; tutti(document.body);
  new MutationObserver((L) => { for (const m of L) { if (m.type === 'attributes') uno(m.target); for (const a of m.addedNodes) if (a.nodeType === 1) tutti(a); } }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
};
const VISTE = { menu: (S) => S.inizio(), impostazioni: (S) => { S.inizio(); S.impostazioni(); }, negozio: (S) => { S.inizio(); S.negozio(); }, libera: (S) => { S.inizio(); S.libera(); }, viaggio: (S) => S.viaggio(), terra: (S) => { S.viaggio(); S.terra(0, 4); }, rompicapo: (S) => S.rompicapo(), archivio: (S) => S.archivio(), statistiche: (S) => S.statistiche(), info: (S) => S.info(), regole: (S) => S.regole(), partita: (S) => S.giocaTerra(0, 5), ultimo: (S) => { const T = __gioco.tavolo; T.n1.textContent = '21'; T.n2.textContent = '20'; T.giroT.textContent = document.documentElement.lang === 'en' ? 'Last round' : 'Ultimo giro'; }, pausa: (S) => S.pausa() };
for (const [m, F] of [['360x640', 1.3], ['360x640', 1.6], ['412x915', 1.6], ['344x882', 1.3]]) for (const lingua of ['it', 'en']) await caso(`${m} ${lingua} scritte ×${F}`, async () => {
  const [w, h] = m.split('x').map(Number), x = await apri({ w, h, lingua, dati: STATI.avanti }), male = []; await x.gioco(ingrandisci, F); await x.corri();
  for (const [nome, vai] of Object.entries(VISTE)) { await x.p.evaluate(`(${vai})(__gioco.S)`); await x.dorme(['viaggio', 'partita'].includes(nome) ? 900 : 120); await x.ferma(); for (const g of await guasti(x.p)) male.push(`${nome}: ${g}`); if (process.env.FOTO) await x.foto(`grandi-${nome}-${m}-${lingua}-${F}`); }
  ok(!male.length, `${m} ${lingua} ×${F}` + (male.length ? ': ' + male.slice(0, 8).join('; ') : `: ${Object.keys(VISTE).length} viste a posto`)); await x.chiudi();
});
// i nomi delle facce forgiate sotto il tavolo: se ingranditi non ci stanno, restano numero e simbolo
const FUCINA = [{ 1: 2, 5: 2, 6: 6 }, { 2: 1, 3: 3, 4: 5 }, { 4: 6, 5: 8, 6: 8 }];
for (const [m, F] of [['344x882', 1], ['344x882', 1.3], ['360x640', 1.6], ['412x915', 1.6]]) await caso(`${m} facce forgiate, scritte ×${F}`, async () => {
  const [w, h] = m.split('x').map(Number), x = await apri({ w, h, dati: { ...STATI.tutto, fucina: FUCINA, ultimaTerra: 'prato', ultimoLivello: 7, saMete: 2, saSotto: 2 } }), male = []; let nomi = 0; if (F > 1) await x.gioco(ingrandisci, F); await x.corri(); await x.gioco(() => { __gioco.S.libera(); document.querySelector('.foglio .primo').click(); }); await x.libero();
  for (const k of [0, 1, 2]) { await x.gioco((k) => { const T = __gioco.tavolo; T.sel = -1; T.seleziona((T.p.di(0) === T.io ? 0 : T.terra.dA) + k); }, k); await x.dorme(120); for (const g of await guasti(x.p)) male.push(`dado ${k + 1}: ${g}`); nomi += await x.gioco(() => [...document.querySelectorAll('.faccia span')].filter((e) => e.offsetParent).length); } if (process.env.FOTO) await x.foto(`grandi-forgiate-${m}-${F}`);
  ok(!male.length && (F > 1 || nomi === 9), `${m} ×${F}: ` + (male.length ? male.slice(0, 6).join('; ') : `le facce dei tre dadi stanno nello schermo, ${nomi} nomi su 9 in vista`)); await x.chiudi();
});
await fine();
