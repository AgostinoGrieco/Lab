// Ciò che cambia fra la pagina e l'app installata: vibrazione, tasto indietro, condivisione, salvataggio.
const C = () => globalThis.Capacitor?.isNativePlatform?.() ? globalThis.Capacitor : null;
export const nellApp = () => !!C();
export const piattaforma = () => C()?.getPlatform?.() || 'web';
let vibraSi = true; export const accendiVibra = (si) => { vibraSi = si; };
export function vibra(forza = 'lieve') {
  if (!vibraSi) return; const H = C()?.Plugins?.Haptics;
  try { if (H) { if (forza === 'esito') H.notification({ type: 'SUCCESS' }); else H.impact({ style: { lieve: 'LIGHT', medio: 'MEDIUM', forte: 'HEAVY' }[forza] || 'LIGHT' }); } else if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.({ lieve: 8, medio: 18, forte: 30, esito: [20, 60, 30] }[forza]); } catch { /* telefono senza vibrazione */ }
}
export function deposito() { const P = C()?.Plugins?.Preferences; return P ? { leggi: async (k) => (await P.get({ key: k })).value, scrivi: (k, v) => P.set({ key: k, value: v }).catch(() => {}) } : null; }
export function ascoltaIndietro(fn) { C()?.Plugins?.App?.addListener?.('backButton', () => { if (!fn()) C().Plugins.App.exitApp(); }); }
export function ascoltaPausa(fn) { document.addEventListener('visibilitychange', () => document.hidden && fn()); C()?.Plugins?.App?.addListener?.('pause', fn); }
export function ascoltaRitorno(fn) { document.addEventListener('visibilitychange', () => !document.hidden && fn()); C()?.Plugins?.App?.addListener?.('resume', fn); }
export async function condividi(testo) { // prima il menu del telefono, poi gli appunti, poi il testo da copiare a mano
  const N = C()?.Plugins?.Share; // le app Android non hanno la condivisione delle pagine: serve il componente ufficiale
  try { if (N) { await N.share({ text: testo }); return 'fatto'; } if (navigator.share) { await navigator.share({ text: testo }); return 'fatto'; } } catch (e) { if (e?.name === 'AbortError' || /cancel/i.test(e?.message)) return 'annullato'; }
  try { await navigator.clipboard.writeText(testo); return 'copiato'; } catch { return 'amano'; }
}
