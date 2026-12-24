// Tutto ciò che dipende dal telefono: salvataggi, vibrazione, tasto indietro, condivisione. Nel browser usa l'equivalente web.
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { Preferences } from '@capacitor/preferences'
import { Share } from '@capacitor/share'

const native = Capacitor.isNativePlatform()
const android = Capacitor.getPlatform() === 'android'
const quiet = () => {}
// Su iPhone gli scatti leggeri funzionano solo dopo questo avvio.
if (native && !android) Haptics.selectionStart().catch(quiet)

export const store = {
  async get(key: string): Promise<string | null> {
    try { return native ? (await Preferences.get({ key })).value : localStorage.getItem(key) } catch { return null }
  },
  set(key: string, value: string): void {
    if (native) Preferences.set({ key, value }).catch(quiet)
    else try { localStorage.setItem(key, value) } catch { /* navigazione privata: si gioca lo stesso, senza salvare */ }
  },
  remove(key: string): void {
    if (native) Preferences.remove({ key }).catch(quiet)
    else try { localStorage.removeItem(key) } catch { /* come sopra */ }
  },
}

export type Touch = 'tick' | 'light' | 'medium' | 'heavy' | 'good' | 'bad'
const WEB_MS: Record<Touch, number | number[]> = { tick: 6, light: 10, medium: 18, heavy: 30, good: [14, 60, 24], bad: [20, 50, 20] }
/** Su Android i colpetti già pronti durano 50-100 ms, un ronzio in una catena veloce: qui la durata si sceglie. */
const ANDROID_MS: Record<Touch, number> = { tick: 10, light: 14, medium: 22, heavy: 36, good: 40, bad: 30 }
let last = 0
/** 0 = niente, 1 = lieve, 2 = piena: la forza del motorino cambia molto da un telefono all'altro. */
export type Buzz = 0 | 1 | 2
let buzz: Buzz = 2
export const setHaptics = (level: Buzz) => { buzz = level }

export function touch(kind: Touch): void {
  if (!buzz) return
  const now = performance.now()
  // Nelle catene veloci una vibrazione continua dà fastidio: al massimo una ogni 55 ms.
  if (now - last < 55 && (kind === 'tick' || kind === 'light')) return
  last = now
  if (!native) { const ms = WEB_MS[kind]; try { navigator.vibrate?.(buzz === 1 && typeof ms === 'number' ? Math.ceil(ms / 2) : ms) } catch { /* non tutti i browser la permettono */ } return }
  const loud = buzz === 2
  if (loud && (kind === 'good' || kind === 'bad')) Haptics.notification({ type: kind === 'good' ? NotificationType.Success : NotificationType.Warning }).catch(quiet)
  else if (android) Haptics.vibrate({ duration: loud ? ANDROID_MS[kind] : Math.max(8, Math.round(ANDROID_MS[kind] / 2)) }).catch(quiet)
  else if (!loud) (kind === 'tick' ? Haptics.selectionChanged() : Haptics.impact({ style: ImpactStyle.Light })).catch(quiet)
  else if (kind === 'tick') Haptics.selectionChanged().catch(quiet)
  else Haptics.impact({ style: { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy, good: ImpactStyle.Medium, bad: ImpactStyle.Medium }[kind] }).catch(quiet)
}

/** Per il telefono una pressione oltre il mezzo secondo non è un clic, e il pulsante resterebbe muto. Qui vale alzando il dito, come nelle app. */
export function slowPress(): void {
  let held: { button: HTMLElement; id: number; at: number } | null = null, late: HTMLElement | null = null, done: HTMLElement | null = null
  window.addEventListener('pointerdown', (e) => {
    const button = e.pointerType === 'mouse' ? null : (e.target as Element).closest<HTMLElement>('button, a, summary')
    held = button && { button, id: e.pointerId, at: e.timeStamp }
    late = done = null
  }, true)
  window.addEventListener('pointercancel', () => { held = null }, true)
  window.addEventListener('pointerup', (e) => {
    const h = held
    held = null
    if (!h || h.id !== e.pointerId || e.timeStamp - h.at < 350 || !h.button.contains(document.elementFromPoint(e.clientX, e.clientY))) return
    late = h.button
    setTimeout(() => { if (late !== h.button) return; late = null; done = h.button; h.button.click() }, 80)
  }, true)
  // Se arriva anche il clic vero ne conta uno solo.
  window.addEventListener('click', (e) => {
    if (!e.isTrusted) return
    late = null
    if (done?.contains(e.target as Node)) { done = null; e.stopImmediatePropagation(); e.preventDefault() }
  }, true)
}

/** `onBack` risponde sì se c'era qualcosa da chiudere; altrimenti si esce dall'app. */
export function onBack(handler: () => boolean): void {
  if (native) App.addListener('backButton', () => { if (!handler()) App.exitApp().catch(quiet) }).catch(quiet)
}

export function onSleep(sleep: () => void, wake: () => void): void {
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()))
  window.addEventListener('pagehide', sleep)
  if (native) App.addListener('appStateChange', (s) => (s.isActive ? wake() : sleep())).catch(quiet)
}

/** Restituisce 'copied' se il testo è finito negli appunti. */
export async function share(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (native) { await Share.share({ text }); return 'shared' }
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text }); return 'shared' }
  } catch (e) { if ((e as Error).name === 'AbortError' || /cancel/i.test(String(e))) return 'shared' }
  try { await navigator.clipboard.writeText(text); return 'copied' } catch { return 'failed' }
}
