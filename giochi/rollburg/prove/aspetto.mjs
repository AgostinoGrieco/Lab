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
await fine();
