// Il salvataggio sta solo sul telefono. Nessun account, nessun dato spedito.
const CHIAVE = 'rollburg-1';
const BASE = { v: 1, lingua: null, suoni: true, vibra: true, riduci: null, auto: false, numeri: true, lezioni: 0, partita: null, forzaDati: {}, vinte: {}, giocate: {}, giorni: {}, rompicapo: {}, viaggio: {}, sbloccato: false, fucina: [{ 5: 3 }, { 3: 1 }, { 4: 2 }], forgiati: false, ultimoLivello: 2, volte: 0 };
let dati = structuredClone(BASE), fuori = null, timer = 0;
export let effimera = false; // il browser non lascia salvare niente (navigazione privata, riquadri severi): si gioca lo stesso, ma il menu lo dice
// entra solo ciò che ha la stessa forma: un pezzo rovinato non prende il posto di quello buono
const forma = (x) => (x == null ? 'niente' : Array.isArray(x) ? 'lista' : typeof x);
const unisci = (a, b) => { for (const k in b) { const A = forma(a[k]), B = forma(b[k]); if (A === 'object' && B === 'object') unisci(a[k], b[k]); else if (A === 'niente' || A === B) a[k] = b[k]; } return a; };
export async function apri(deposito) { // deposito: quello dell'app (Preferences), altrimenti il browser
  fuori = deposito || null; let s = null;
  try { s = fuori ? await fuori.leggi(CHIAVE) : localStorage.getItem(CHIAVE); } catch { /* memoria negata: si gioca lo stesso */ }
  if (!s && fuori) try { s = localStorage.getItem(CHIAVE); } catch { /* idem */ }
  if (!fuori) try { localStorage.setItem(CHIAVE + '-prova', '1'); localStorage.removeItem(CHIAVE + '-prova'); } catch { effimera = true; }
  if (s) try { const d = JSON.parse(s); if (d.v === 1) unisci(dati, d); } catch { /* salvataggio rovinato: si riparte */ }
  return dati;
}
export const M = new Proxy({}, { get: (_, k) => dati[k], set: (_, k, v) => { dati[k] = v; salva(); return true; } });
export function salva(subito = false) { clearTimeout(timer); const f = () => { const s = JSON.stringify(dati); try { localStorage.setItem(CHIAVE, s); } catch { /* spazio finito o negato */ } fuori?.scrivi(CHIAVE, s); }; if (subito) f(); else timer = setTimeout(f, 120); }
export function azzera() { const l = dati.lingua, s = dati.sbloccato; dati = structuredClone(BASE); dati.lingua = l; dati.sbloccato = s; salva(true); }
