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
// Nell'app c'è il tasto del telefono. Nella pagina il gesto «indietro» portava fuori dal gioco anche a partita in corso: quando c'è qualcosa da chiudere si tiene pronta
// una voce in più nella storia del browser. Il gesto consuma quella, il gioco fa ciò che farebbe l'app, e la voce torna al suo posto. Si aggiunge dopo un tocco vero: senza, i browser la saltano. E mai mentre l'altra sta tornando: la freccia premuta dal gioco ne aggiungeva una senza tocco, e due «indietro» di fila portavano fuori
export function ascoltaIndietro(fn) {
  if (nellApp()) { const A = C().Plugins?.App; A?.addListener?.('backButton', () => { if (!fn()) A.exitApp(); }); return; }
  let pronta = history.state?.rollburg === 1, torna = -1e4; // `torna`: da quando la voce sta tornando al suo posto
  addEventListener('click', (e) => e.isTrusted && setTimeout(() => { if (pronta || performance.now() - torna < 1000 || !fn(true)) return; try { history.pushState({ rollburg: 1 }, ''); pronta = true; } catch { /* un riquadro che non lo permette */ } }));
  addEventListener('popstate', (e) => { if (e.state?.rollburg === 1) pronta = true; else if (pronta) { pronta = false; if (fn()) { torna = performance.now(); history.forward(); } else history.back(); } });
}
export function ascoltaPausa(fn) { document.addEventListener('visibilitychange', () => document.hidden && fn()); C()?.Plugins?.App?.addListener?.('pause', fn); }
export function ascoltaRitorno(fn) { document.addEventListener('visibilitychange', () => !document.hidden && fn()); C()?.Plugins?.App?.addListener?.('resume', fn); }
// iPhone pieghevole, da chiuso: in alto non c'è una fascia riservata, e ora e segnale stanno in colonna a destra, sopra il gioco. Lì si nascondono,
// e la riga in alto gira al largo della fotocamera (--foro). Sugli altri telefoni ora e segnale hanno il loro posto e restano dove sono.
let scoperto = false;
export function sgombra() {
  const B = C()?.Plugins?.SystemBars, r = document.documentElement; if (!B || piattaforma() !== 'ios') return;
  const bordo = (l) => { const e = document.createElement('i'); e.style.cssText = `position:fixed;height:env(safe-area-inset-${l})`; r.append(e); const h = e.getBoundingClientRect().height; e.remove(); return h; };
  const copre = innerWidth < 600 && innerHeight > innerWidth && bordo('top') < 10 && bordo('right') > 40; if (copre === scoperto) return; scoperto = copre; // il bordo a destra c'è solo lì: sugli altri iPhone quello in alto può arrivare in ritardo, e da solo farebbe sparire l'ora per un attimo
  if (copre) r.style.setProperty('--foro', bordo('right') + 'px'); r.toggleAttribute('data-foro', copre); B[copre ? 'hide' : 'show']({ bar: 'StatusBar' })?.catch?.(() => {});
}
// I bordi riservati (fotocamera, barra in basso) sugli iPhone possono arrivare un attimo dopo l'avvio, e lo schermo intanto non cambia misura: il titolo scendeva,
// il tavolo restava dov'era e il cappello gli finiva sopra. Un quadratino invisibile grande quanto i bordi si accorge di quando cambiano
export function ascoltaBordi(fn) {
  const e = document.createElement('i'), b = (l) => `env(safe-area-inset-${l})`, misura = () => { const r = e.getBoundingClientRect(); return r.width + 'x' + r.height; };
  e.style.cssText = `position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;width:calc(${b('left')} + 3 * ${b('right')});height:calc(${b('top')} + 3 * ${b('bottom')})`; document.documentElement.append(e);
  let ultima = misura(); new ResizeObserver(() => { if (ultima !== (ultima = misura())) fn(); }).observe(e);
}
export async function condividi(testo) { // prima il menu del telefono, poi gli appunti, poi il testo da copiare a mano
  const N = C()?.Plugins?.Share; // le app Android non hanno la condivisione delle pagine: serve il componente ufficiale
  try { if (N) { await N.share({ text: testo }); return 'fatto'; } if (navigator.share) { await navigator.share({ text: testo }); return 'fatto'; } } catch (e) { if (e?.name === 'AbortError' || /cancel/i.test(e?.message)) return 'annullato'; }
  try { await navigator.clipboard.writeText(testo); return 'copiato'; } catch { return 'amano'; }
}
