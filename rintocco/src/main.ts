import './style.css'
import { App } from './ui/app.ts'
import { setLang, systemLang, t } from './ui/i18n.ts'

const root = document.getElementById('app')!
// I numeri sulle campane sono disegnati con il carattere del gioco: prima deve essere pronto.
await Promise.allSettled([document.fonts.load('40px Caprasimo', '0123456789'), document.fonts.load('600 16px Figtree')])
try {
  const app = new App(root)
  await app.boot()
  // Solo durante lo sviluppo: le prove automatiche leggono da qui dove sono ganci e corde.
  if (import.meta.env.DEV) Object.assign(window, { rintocco: app })
} catch (e) {
  setLang(systemLang())
  root.innerHTML = `<p class="sorry">${t('noGl')}</p>`
  console.error(e)
}
