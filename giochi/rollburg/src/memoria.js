// Il salvataggio sta solo sul telefono. Nessun account, nessun dato spedito.
const CHIAVE = 'rollburg-1';
const BASE = { v: 1, lingua: null, suoni: true, vibra: true, riduci: null, auto: false, cifre: false, lezioni: 0, partita: null, forzaDati: {}, vinte: {}, giocate: {}, giorni: {}, rompicapo: {}, viaggio: {}, sbloccato: false, fucina: [{ 5: 3 }, { 3: 1 }, { 4: 2 }], forgiati: false, ultimoLivello: 2, volte: 0 };
let dati = structuredClone(BASE), fuori = null, timer = 0;
const unisci = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') unisci(a[k], b[k]); else a[k] = b[k]; return a; };
export async function apri(deposito) { // deposito: quello dell'app (Preferences), altrimenti il browser
  fuori = deposito || null; let s = null;
  try { s = fuori ? await fuori.leggi(CHIAVE) : localStorage.getItem(CHIAVE); } catch { /* memoria negata: si gioca lo stesso */ }
  if (!s && fuori) try { s = localStorage.getItem(CHIAVE); } catch { /* idem */ }
  if (s) try { const d = JSON.parse(s); if (d.v === 1) unisci(dati, d); } catch { /* salvataggio rovinato: si riparte */ }
  return dati;
}
export const M = new Proxy({}, { get: (_, k) => dati[k], set: (_, k, v) => { dati[k] = v; salva(); return true; } });
export function salva(subito = false) { clearTimeout(timer); const f = () => { const s = JSON.stringify(dati); try { localStorage.setItem(CHIAVE, s); } catch { /* spazio finito o negato */ } fuori?.scrivi(CHIAVE, s); }; if (subito) f(); else timer = setTimeout(f, 120); }
export function azzera() { const l = dati.lingua, s = dati.sbloccato; dati = structuredClone(BASE); dati.lingua = l; dati.sbloccato = s; salva(true); }
