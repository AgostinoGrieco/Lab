// La torre per chi non la vede o usa la tastiera: un pulsante trasparente per ogni gancio e ogni corda, letto da VoiceOver e TalkBack.
// Il dito normale li attraversa (pointer-events: none): per lui c'è la scena vera.
import { bellValue } from '../core/bells.ts'
import { pull } from '../core/ring.ts'
import { ROPES, ropeCost, scene, type Run } from '../core/run.ts'
import { TOWERS } from '../core/tower.ts'
import type { Stage } from '../view/stage.ts'
import { h } from './dom.ts'
import { BELL_TEXT, num, planText, say, t } from './i18n.ts'

export class Reader {
  el = h('div', { class: 'reader', role: 'group', 'aria-label': t('tower') })
  private live = h('p', { class: 'spoken', 'aria-live': 'assertive' })
  private hooks: HTMLElement[] = []
  private ropes: HTMLElement[] = []

  build(run: Run, onHook: (i: number) => void, onRope: (i: number) => void): void {
    const { hooks } = TOWERS[run.tower]
    this.hooks = hooks.map((_, i) => h('button', { onclick: () => onHook(i) }))
    this.ropes = Array.from({ length: ROPES }, (_, i) => h('button', { onclick: () => onRope(i) }))
    // Si legge dall'alto in basso, poi le corde.
    this.el.replaceChildren(...this.hooks, ...this.ropes, this.live)
  }

  place(s: Stage): void {
    const put = (el: HTMLElement, x: number, y: number, w: number, hh: number) => { el.style.cssText = `left:${(x - w / 2).toFixed(1)}px;top:${(y - hh / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px` }
    this.hooks.forEach((el, i) => put(el, ...s.center(i), s.S * 0.86, s.S * 0.86))
    this.ropes.forEach((el, i) => put(el, s.ropeX(i), (s.ropeTop() + s.f.tray) / 2, s.S * 0.86, s.f.tray - s.ropeTop()))
  }

  describe(run: Run): void {
    const { hooks, rows } = TOWERS[run.tower], sc = scene(run), inRow: number[] = []
    this.hooks.forEach((el, i) => {
      const { row } = hooks[i]!, b = run.slots[i], k = (inRow[row] = (inRow[row] ?? 0) + 1)
      const what = b ? `${say(BELL_TEXT[b.kind][0])}, ${b.kind === 'fork' ? '' : `${t('number', { n: b.note })}, `}${t('now', { n: num(bellValue(b, i, sc)) })}` : t('empty')
      el.setAttribute('aria-label', `${t('place', { r: rows - row, k })}: ${what}`)
    })
    this.ropes.forEach((el, i) => {
      const gone = run.omen === 'brokenrope' && i === 1, p = gone ? null : pull(sc, i), cost = ropeCost({ ...run, free: 0 }, i)
      el.setAttribute('aria-label', gone ? t('noRope') : `${t('pullRope', { n: i + 1 })}: ${planText(p!, run.omen === 'upside')}${cost ? `. ${t('again')}` : ''}`)
    })
  }

  /** Ciò che chi vede legge nei numeri in movimento. */
  speak(text: string): void { this.live.textContent = text }
}
