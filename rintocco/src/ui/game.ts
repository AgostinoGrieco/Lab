// La schermata di gioco: barra in alto, vassoio in basso, dita sulla torre. Le regole stanno in core/, qui si gioca.
import { bellReach, BELLS } from '../core/bells.ts'
import { award, dawn } from '../core/meta.ts'
import { pull, worth } from '../core/ring.ts'
import {
  canHang, canMove, canSpend, canTune, COST, hang, hopes, hourPay, HOURS, melt, move, moveCost, offerCost, reroll, rescue, ring, ropeCost, ROPES, rulesFor, scene, skip, stranded, surrender, takeCharm, tune, type Run,
} from '../core/run.ts'
import type { Bell } from '../core/types.ts'
import { MAX_CHARMS } from '../core/charms.ts'
import { touch } from '../native.ts'
import { Stage, type Spot } from '../view/stage.ts'
import type { App } from './app.ts'
import { CHARM_ART, COIN, ICON, OMEN_ART } from './art.ts'
import { h, pop, wait } from './dom.ts'
import { BELL_TEXT, CHARM_TEXT, num, OMEN_TEXT, planText, say, t } from './i18n.ts'
import { charmScreen, omenScreen } from './screens.ts'
import { Reader } from './reader.ts'
import { Show } from './show.ts'

type Sel = { type: 'offer' | 'hook'; i: number } | null
interface Press { id: number; x: number; y: number; at: number; spot: Spot | null; moved: boolean; lift: number }

/** Quanto bisogna tirare la corda, in pixel. */
const PULL = 44
/** Entro quanti millisecondi due tocchi sulla stessa corda la tirano. */
const TWICE = 500
/** Prezzo di una corda, come se la campana gratis fosse già a posto. */
const price = (run: Run, r: number) => ropeCost({ ...run, free: 0 }, r)

export class Game {
  el: HTMLElement
  run!: Run
  busy = false
  private app: App
  private show: Show
  private reader = new Reader()
  /** Ultimo dito appoggiato: un clic senza dito arriva da tastiera o lettore dello schermo. */
  private lastDown = -1e9
  private sel: Sel = null
  private press: Press | null = null
  /** Il tocco in corso era finito su un pulsante vicino ma appartiene alla torre: il suo clic non vale. */
  private stolen = false
  private history: string[] = []
  private tipOn = ''
  private closed = false
  private bubbleTimer = 0
  private tipTimer = 0
  /** Ultimo tocco su una corda: due tocchi rapidi la tirano, per chi non riesce a trascinare. */
  private tapped = { rope: -1, at: 0 }
  private rolled = -1e9
  /** Pausa chiesta mentre la melodia suonava. */
  private wantPause = false
  private ui: Record<'hour' | 'dots' | 'bronze' | 'score' | 'bar' | 'target' | 'calc' | 'sum' | 'mult' | 'charms' | 'omen' | 'moves' | 'board' | 'status' | 'undo' | 'side' | 'info' | 'bubble' | 'banner' | 'hand' | 'hud' | 'tray', HTMLElement>
  private cards: HTMLElement[]

  constructor(app: App) {
    this.app = app
    this.show = new Show(app.stage, app.sound)
    const e = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...c: (Node | string)[]) => h(tag, { class: cls }, ...c)
    const hour = e('b', 'hour'), dots = e('div', 'dots'), bronze = e('span', 'num'), score = e('div', 'score num'), bar = e('i', 'fill'), target = e('div', 'target')
    const sum = e('span', 'sum num'), mult = e('span', 'mult num'), calc = e('div', 'calc', sum, e('span', 'by num', '×'), mult)
    const charms = e('div', 'charms'), omen = e('div', 'omen')
    const moves = h('button', { class: 'moves', onclick: () => this.explain(t('movesTitle'), t('movesText')) })
    const board = e('div', 'board', score, e('div', 'goal', bar), target, calc)
    const pause = h('button', { class: 'round', html: ICON.pause, 'aria-label': t('pause'), onclick: () => this.pause() })
    const hud = e('header', 'hud', e('div', 'top', pause, e('div', 'when', hour, dots), h('button', { class: 'pill', onclick: () => this.explain(t('bronze'), t('bronzeText')) }, h('span', { class: 'coin', html: COIN }), bronze)), board, e('div', 'row', charms, omen))
    this.cards = [0, 1, 2].map((i) => h('div', { class: 'card', role: 'button', tabindex: 0, 'data-card': i }))
    this.cards.forEach((c, i) => {
      c.addEventListener('keydown', (k) => { if (k.key === 'Enter' || k.key === ' ') this.tapOffer(i) })
      c.addEventListener('click', () => { if (this.noFinger()) this.tapOffer(i) })
    })
    const status = e('div', 'status-text'), side = e('div', 'side')
    const undo = h('button', { class: 'round small undo', html: ICON.undo, 'aria-label': t('undo'), onclick: () => this.undo() })
    const tray = e('footer', 'tray', e('div', 'status', moves, status, undo), e('div', 'shelf', ...this.cards, side))
    const info = e('div', 'info'), bubble = h('div', { class: 'bubble', onclick: () => this.hideTip(true) }), banner = e('div', 'banner'), hand = h('div', { class: 'hand', html: ICON.hand })
    this.el = e('div', 'game', hud, this.reader.el, info, bubble, banner, tray, hand)
    this.ui = { hour, dots, bronze, score, bar, target, calc, sum, mult, charms, omen, moves, board, status, undo, side, info, bubble, banner, hand, hud, tray }
    status.setAttribute('aria-live', 'polite')
    this.el.addEventListener('pointerdown', (ev) => this.down(ev))
    this.el.addEventListener('pointermove', (ev) => this.moveTo(ev))
    this.el.addEventListener('click', (ev) => { if (this.stolen) { ev.stopPropagation(); this.stolen = false } }, true)
    for (const n of ['pointerup', 'pointercancel'] as const) this.el.addEventListener(n, (ev) => this.up(ev, n === 'pointercancel'))
  }

  // ───────────── apertura e misure ─────────────

  open(run: Run): void {
    this.run = run
    this.sel = null
    this.history = []
    this.busy = this.wantPause = false
    this.forget()
    this.el.classList.remove('calculating', 'dragging')
    const s = this.app.stage
    // Il dito normale attraversa questi pulsanti: chi li preme usa la tastiera o un lettore dello schermo.
    this.reader.build(run, (i) => this.tapHook(i, true), (i) => { if (!this.busy) { this.chooseRope(i); this.pull(i) } })
    s.showTower = true
    s.rope = 1
    s.plan = null
    s.picked = -1
    this.refresh(true)
    this.measure()
    this.app.sound.prepare([...run.slots, ...run.offer].flatMap((b) => (b ? [b.kind] : [])))
    if (run.phase === 'charm') this.offerCharm()
    else if (run.phase !== 'play') this.app.end(run)
    else { this.beginHour(run.pulled.length > 0 || run.score > 0); this.lastResort() }
  }

  measure(): void {
    const box = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }
    const hud = box(this.ui.hud), tray = box(this.ui.tray)
    if (!hud.w) return
    this.app.stage.layout({ ...this.app.screen(), hud: hud.y + hud.h, tray: tray.y + 4, cards: this.cards.map(box) })
    this.reader.place(this.app.stage)
    this.placeInfo()
  }
  private noFinger(): boolean { return performance.now() - this.lastDown > 700 }

  tick(dt: number): void { this.show.tick(dt) }

  // ───────────── aggiornare ciò che si vede ─────────────

  /** Riscrive la barra e il vassoio dallo stato della partita. */
  refresh(quiet = false): void {
    const { run, ui } = this, s = this.app.stage
    s.sync(run)
    s.moodTo = Math.min(0.93, ((Math.min(run.hour, HOURS) - 1) / (HOURS - 1)) * 0.93)
    this.app.sound.setMood(run.endless ? 0.98 : (run.hour - 1) / (HOURS - 1))
    ui.hour.textContent = run.endless ? t('beyond', { h: run.hour }) : t('hourOf', { h: run.hour })
    const omens = rulesFor(run.level).omens
    ui.dots.replaceChildren(...Array.from({ length: HOURS }, (_, i) => h('i', { class: `${i + 1 < run.hour ? 'past' : i + 1 === run.hour ? 'now' : ''}${omens.includes(i + 1) ? ' risk' : ''}` })))
    if (ui.bronze.textContent !== String(run.bronze) && !quiet) pop(ui.bronze)
    ui.bronze.textContent = String(run.bronze)
    this.setScore(run.score)
    ui.target.textContent = `${t('target')} ${num(run.target)}`
    // Talismani
    if (ui.charms.dataset.key !== run.charms.join()) {
      ui.charms.dataset.key = run.charms.join()
      ui.charms.replaceChildren(...Array.from({ length: MAX_CHARMS }, (_, i) => {
        const c = run.charms[i]
        return c ? h('button', { class: 'charm', html: CHARM_ART[c], 'data-id': c, 'aria-label': say(CHARM_TEXT[c][0]), onclick: () => this.explain(say(CHARM_TEXT[c][0]), say(CHARM_TEXT[c][1])) }) : h('i', { class: 'charm none' })
      }))
    }
    // Imprevisto di adesso, oppure il prossimo in arrivo
    const next = run.omen ? run.hour : [...Object.keys(run.omens)].map(Number).find((x) => x > run.hour && !run.endless)
    const id = run.omen ?? (next ? run.omens[next] : null)
    ui.omen.replaceChildren(...(id && next ? [h('button', {
      class: `chip ${run.omen ? 'on' : ''}`, onclick: () => this.explain(say(OMEN_TEXT[id][0]), say(OMEN_TEXT[id][1], { n: run.omen ? run.frozen : '?' })),
    }, h('span', { class: 'art', html: OMEN_ART[id] }), h('span', { class: 'what' }, h('b', null, say(OMEN_TEXT[id][0])), run.omen ? null : h('small', null, next - run.hour === 1 ? t('omenNext') : t('omenSoon', { n: next - run.hour }))))] : []))
    const cost = moveCost(run)
    ui.moves.setAttribute('aria-label', `${t('movesTitle')}: ${cost === Infinity ? t('movesStuck') : run.moves}`)
    ui.bronze.parentElement!.setAttribute('aria-label', `${t('bronze')}: ${run.bronze}`)
    ui.moves.replaceChildren(h('span', { class: 'ico', html: ICON.swap }), ...(cost === Infinity ? [t('movesStuck')] : run.moves > 0 ? [String(run.moves)] : [`${COST.move}`, h('span', { class: 'coin', html: COIN })]))
    ui.moves.classList.toggle('spent', run.moves === 0)
    this.refreshTray()
    this.replan()
    this.reader.describe(run)
  }

  private refreshTray(): void {
    const { run, ui } = this, cost = offerCost(run), can = canSpend(run, cost)
    this.cards.forEach((c, i) => {
      const b = run.offer[i]
      const isNew = b && !this.app.profile.seen.includes(b.kind)
      c.className = `card${b ? '' : ' empty'}${b && !can ? ' dear' : ''}${this.sel?.type === 'offer' && this.sel.i === i ? ' on' : ''}`
      c.setAttribute('aria-label', b ? `${say(BELL_TEXT[b.kind][0])}, ${t('number', { n: b.note })}` : t('empty'))
      c.replaceChildren(...(b ? [
        h('span', { class: 'tag' }, isNew && !cost ? h('span', { class: 'new' }, t('fresh')) : null, cost ? h('span', { class: 'price num' }, String(cost), h('span', { class: 'coin', html: COIN })) : null, h('span', { class: 'name' }, say(BELL_TEXT[b.kind][0]))),
      ] : []))
    })
    const button = (cls: string, icon: string, label: string, price: string, on: boolean, act: () => void) =>
      h('button', { class: `tool ${cls}${on ? '' : ' off'}`, onclick: act }, h('span', { class: 'ico', html: icon }), h('span', { class: 'lab' }, label), h('span', { class: 'price num' }, price, h('span', { class: 'coin', html: COIN })))
    ui.side.replaceChildren(
      button('dice', ICON.dice, t('reroll'), `${COST.reroll}`, canSpend(run, COST.reroll), () => this.reroll()),
      stranded(run) ? h('button', { class: 'tool finish', onclick: () => this.finish() }, h('span', { class: 'ico', html: ICON.moon }), h('span', { class: 'lab' }, t('endHere')))
        : button('skip', ICON.skip, t('skip'), '+1', run.free > 0, () => this.skip()),
    )
    ui.undo.classList.toggle('hidden', !this.history.length)
  }

  private setScore(n: number): void {
    this.ui.score.textContent = num(n)
    this.fill(n / this.run.target)
  }
  /** La barra e la città si accendono insieme, già mentre la melodia suona. */
  private fill(part: number): void {
    this.ui.bar.style.transform = `scaleX(${Math.min(1, part)})`
    this.ui.board.classList.toggle('done', part >= 1)
    this.app.stage.litTo = Math.min(1, part)
  }

  /** Percorso della corda scelta: con la campana trascinata già al suo posto. */
  private replan(run = this.run): void {
    const s = this.app.stage
    s.rope = this.pickRope(s.rope, run)
    s.plan = run.phase === 'play' ? pull(scene(run), s.rope) : null
    this.say(undefined, false, run)
  }
  /** Resta sulla corda scelta finché si può tirare; se no, la prima libera che tocca almeno una campana. */
  private pickRope(keep: number, run = this.run): number {
    const cost = Array.from({ length: ROPES }, (_, r) => price(run, r)), all = [...cost.keys()]
    if (cost[keep]! <= run.bronze) return keep
    const free = all.filter((r) => !cost[r]), whole = all.filter((r) => cost[r]! < Infinity)
    const list = free.length ? free : whole.includes(keep) ? [keep] : whole
    return list.find((r) => pull(scene(run), r).rings.length) ?? list[0]!
  }

  /** La riga sopra il vassoio. */
  private say(text?: string, bad = false, run = this.run): void {
    const { status } = this.ui, s = this.app.stage, p = s.plan
    let line = text
    const need = stranded(run)
    if (!line && need) line = hopes(run) ? t('meltMore', { n: need }) : this.wayOut()
    if (!line && p) {
      const cost = price(run, s.rope), free = Array.from({ length: ROPES }, (_, r) => price(run, r)).filter((c) => c === 0).length
      line = planText(p, run.omen === 'upside') + (cost > 0 && cost < Infinity ? `\u00a0· ${t('pullCost', { n: cost })}` : '')
      // Chi non ha ancora visto un'alba sa subito se l'ultima corda non basta.
      if (!this.app.profile.dawns && run.phase === 'play' && run.free < 1 && free === 1 && !cost && run.score + p.score < run.target) {
        line = t('short', { a: num(run.score + p.score), b: num(run.target) }) + (run.moves > 0 && run.omen !== 'stiff' ? `. ${t('shortMoves', { n: run.moves })}` : '')
      }
    }
    status.textContent = line ?? ''
    status.classList.toggle('bad', bad)
    if (bad) { pop(status, 'shake'); this.app.sound.play('deny'); touch('bad'); clearTimeout(this.bubbleTimer); this.bubbleTimer = window.setTimeout(() => this.say(), 2400) }
  }

  // ───────────── dita ─────────────

  private down(e: PointerEvent): void {
    this.lastDown = performance.now()
    if (this.press) return
    this.stolen = false
    this.app.sound.unlock()
    if (this.busy) { this.show.hurry(); return }
    const x = e.clientX, y = e.clientY, spot = this.app.stage.spotAt(x, y), near = (e.target as Element).closest('button, .info, .bubble')
    if (near) {
      // Il telefono sposta il tocco sul pulsante più vicino: se il dito è su una corda o una campana, vince quella.
      const r = near.getBoundingClientRect()
      if (!spot || (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) return
    }
    this.stolen = !!near
    this.press = { id: e.pointerId, x, y, at: e.timeStamp, spot, moved: false, lift: e.pointerType === 'mouse' ? 0 : 46 }
    try { this.el.setPointerCapture(e.pointerId) } catch { /* dito già alzato */ }
    // Le spiegazioni si chiudono al primo tocco; i consigli restano finché si fa la mossa o li si tocca.
    if (!this.tipOn) this.ui.bubble.classList.remove('show')
    if (spot?.type === 'rope') this.chooseRope(spot.i)
  }

  private moveTo(e: PointerEvent): void {
    const p = this.press, s = this.app.stage
    if (!p || p.id !== e.pointerId || this.busy) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    if (!p.moved) {
      if (Math.hypot(dx, dy) < 7) return
      p.moved = true
      this.grab(p)
    }
    if (s.drag) {
      const x = e.clientX, y = e.clientY - p.lift, hook = y < s.f.tray ? s.hookNear(x, y, 0.95) : -1
      s.drag.x = x; s.drag.y = y
      if (hook !== s.drag.hook) { s.drag.hook = hook; if (hook >= 0) touch('tick'); this.tryAt(hook) }
      return
    }
    if (p.spot?.type === 'rope' && s.ropes[p.spot.i]!.held) {
      const r = s.ropes[p.spot.i]!, was = r.y
      r.y = Math.max(0, dy < PULL ? dy : PULL + (dy - PULL) * 0.35)
      r.v = 0
      if (was < PULL && r.y >= PULL) { touch('medium'); this.app.sound.play('rope', { power: 1 }) }
    }
  }

  private up(e: PointerEvent, cancelled: boolean): void {
    const p = this.press, s = this.app.stage
    if (!p || p.id !== e.pointerId) return
    // Un telefono in affanno può saltare i passaggi intermedi: conta anche il punto in cui il dito si alza.
    if (!cancelled) this.moveTo(e)
    this.press = null
    this.lastDown = performance.now()
    this.el.classList.remove('dragging')
    if (s.drag) {
      const { hook } = s.drag
      s.drag = null
      if (!cancelled && hook >= 0 && p.spot) this.drop(p.spot, hook)
      else { this.app.sound.play('back'); this.replan(); this.fillInfo(); if (this.tipOn === 'hang') this.pointHang() }
      return
    }
    const before = this.tapped
    this.tapped = { rope: -1, at: 0 }
    if (p.spot?.type === 'rope') {
      const i = p.spot.i, r = s.ropes[i]!, far = r.y >= PULL * 0.92
      r.held = false
      if (cancelled) return
      if (p.moved) { if (far) this.pull(i); return }
      // Si conta da quando il dito si è alzato a quando ritocca, con l'ora dei tocchi: vale anche per chi preme a lungo o ha un telefono lento.
      if (before.rope !== i || p.at - before.at > TWICE) { this.tapped = { rope: i, at: e.timeStamp }; return }
      // Una corda che costa si tira solo trascinandola: un tocco di troppo non deve spendere bronzo.
      const cost = ropeCost(this.run, i)
      if (cost > 0 && cost <= this.run.bronze) this.say(t('againDrag'))
      else this.pull(i)
      return
    }
    if (p.moved || cancelled) return
    // Con una campana del vassoio scelta si appende solo toccando un gancio libero o il suo cerchio: gli altri tocchi a vuoto chiudono.
    const hanging = this.sel?.type === 'offer', aim = hanging && p.spot?.type !== 'offer' ? s.hookAt(p.x, p.y) : -1
    if (aim >= 0 && !this.run.slots[aim]) this.tapHook(aim)
    else if (p.spot?.type === 'offer') this.tapOffer(p.spot.i)
    else if (p.spot?.type === 'hook' && !(hanging && !this.run.slots[p.spot.i])) this.tapHook(p.spot.i)
    else this.select(null)
  }

  private grab(p: Press): void {
    const { run } = this, s = this.app.stage, spot = p.spot
    if (!spot) return
    if (spot.type === 'offer') {
      const b = run.offer[spot.i]
      if (!b) return
      if (!canHang(run, spot.i, 0)) { this.broke(offerCost(run)); return }
      this.select({ type: 'offer', i: spot.i })
      this.lift(b, p)
    } else if (spot.type === 'hook') {
      const b = run.slots[spot.i]
      if (!b) return
      const cost = moveCost(run)
      if (cost === Infinity) { this.say(say(OMEN_TEXT.stiff[1]), true); return }
      if (!canSpend(run, cost)) { this.broke(cost, t('moves0')); return }
      this.select(null)
      this.lift(b, p)
    } else {
      if (ropeCost(run, spot.i) > run.bronze) { this.refuse(spot.i); return }
      s.ropes[spot.i]!.held = true
      this.el.classList.add('dragging')
      this.app.sound.play('rope', { power: 0.5 })
    }
  }

  /** Perché questa corda adesso non si può tirare. */
  private refuse(i: number): void {
    const { run } = this
    if (run.omen === 'brokenrope' && i === 1) this.say(t('noRope'), true)
    else if (run.free > 0) { this.say(t('chooseFirst'), true); this.cards.forEach((el) => pop(el, 'nudge')) }
    else if (stranded(run)) { this.say(undefined, true); pop(this.ui.bronze, 'shake') }
    else { this.say(t('againNo'), true); pop(this.ui.bronze, 'shake') }
  }

  private lift(b: Bell, p: Press): void {
    this.ui.info.classList.remove('show')
    this.el.classList.add('dragging')
    this.app.stage.drag = { id: b.id, x: p.x, y: p.y - p.lift, hook: -1, reach: Stage.reachOf(b, this.run.charms.includes('wind')), melts: p.spot?.type === 'offer' }
    this.app.sound.play('grab')
    touch('light')
    this.hideHand()
  }

  private broke(cost: number, why?: string): void {
    const keep = this.run.bronze >= cost
    this.say(keep ? t('keepRope') : why ? `${why}. ${t('noBronze')}` : t('noBronze'), true)
    pop(this.ui.bronze, 'shake')
  }

  /** Mostra come cambierebbe il suono lasciando la campana qui. */
  private tryAt(hook: number): void {
    const p = this.press?.spot
    if (hook < 0 || !p) { this.replan(); this.fillInfo(); return }
    const ghost = structuredClone(this.run)
    if (p.type === 'offer') hang(ghost, p.i, hook)
    else if (p.type === 'hook' && p.i !== hook) move(ghost, p.i, hook)
    this.replan(ghost)
    if (p.type === 'offer') this.fillInfo(ghost, hook)
    if (this.run.slots[hook] && (p.type === 'offer' || (p.type === 'hook' && p.i !== hook))) this.say(t(p.type === 'offer' ? 'replaces' : 'swaps'))
  }

  private drop(from: Spot, hook: number): void {
    const { run } = this
    if (from.type === 'offer') { this.hangAt(from.i, hook); return }
    if (from.type !== 'hook' || !canMove(run, from.i, hook)) { this.replan(); return }
    const swap = !!run.slots[hook]
    this.remember()
    move(run, from.i, hook)
    this.app.sound.play(swap ? 'swap' : 'drop')
    touch('medium')
    this.changed()
  }

  private hangAt(i: number, hook: number): void {
    const { run } = this, b = run.offer[i], s = this.app.stage
    if (!b || !canHang(run, i, hook)) { this.replan(); this.broke(offerCost(run)); return }
    const old = !!run.slots[hook]
    this.remember()
    hang(run, i, hook)
    this.app.sound.play('drop')
    this.app.sound.bell(b.kind, b.kind === 'fork' ? 6 : b.note, { at: 0.03, power: 0.45, lift: 1 })
    if (old) { this.app.sound.play('melt', { at: 0.05 }); s.coinBurst(...s.center(hook)) }
    touch('medium')
    this.app.see(b.kind)
    this.select(null)
    this.changed()
  }

  /** Dopo ogni gesto: salva, ridisegna, e via il consiglio in corso. */
  private changed(): void {
    this.forget()
    this.app.saveRun(this.run)
    this.refresh()
    this.lastResort()
    this.teachPull()
  }
  /** Chiude consigli e gesti rimasti a metà. */
  private forget(): void {
    clearTimeout(this.tipTimer)
    this.tapped = { rope: -1, at: 0 }
    this.hideTip()
  }

  private remember(): void {
    this.history.push(JSON.stringify(this.run))
    if (this.history.length > 30) this.history.shift()
  }

  private undo(): void {
    const old = this.history.pop()
    if (!old || this.busy) return
    this.run = JSON.parse(old) as Run
    this.app.sound.play('back')
    touch('light')
    this.select(null)
    this.changed()
  }

  // ───────────── tocchi ─────────────

  private tapOffer(i: number): void {
    if (this.busy) return
    const b = this.run.offer[i]
    if (!b) return
    if (this.sel?.type === 'offer' && this.sel.i === i) { this.select(null); return }
    this.app.sound.bell(b.kind, b.kind === 'fork' ? 6 : b.note, { power: 0.5, lift: 1 })
    this.app.stage.nudge(b.id)
    touch('light')
    this.select({ type: 'offer', i })
  }

  /** Senza dito non si trascina: con una campana già scelta, un posto vuoto la sposta lì. */
  private tapHook(i: number, spoken = false): void {
    if (this.busy) return
    const b = this.run.slots[i], sel = this.sel
    if (sel?.type === 'offer' && !b) { this.hangAt(sel.i, i); return }
    if (spoken && sel?.type === 'hook' && !b) { this.select(null); this.drop(sel, i); return }
    if (!b || (sel?.type === 'hook' && sel.i === i)) { this.select(null); return }
    this.app.sound.bell(b.kind, b.kind === 'fork' ? 6 : b.note, { power: 0.5, lift: 1 })
    this.app.stage.nudge(b.id)
    touch('light')
    if (this.tipOn === 'tap') this.hideTip()
    this.select({ type: 'hook', i })
    if (spoken) this.reader.speak(t('moveTo'))
  }

  private select(s: Sel): void {
    this.sel = s
    this.app.stage.picked = s?.type === 'offer' ? s.i : -1
    this.refreshTray()
    this.fillInfo()
  }

  private fillInfo(run = this.run, at = -1): void {
    const { info } = this.ui, sel = this.sel
    const hook = at >= 0 ? at : sel?.type === 'hook' ? sel.i : -1
    const b = sel && (at >= 0 ? run.slots[at] : sel.type === 'offer' ? run.offer[sel.i] : run.slots[sel.i])
    // Finché la campana trascinata è in viaggio il riquadro la nasconderebbe.
    const on = !!b && (at >= 0 || !this.app.stage.drag)
    info.classList.toggle('show', on)
    if (!b || !on) return
    const [name, text] = BELL_TEXT[b.kind], sc = scene(run), reach = bellReach(b) + (run.charms.includes('wind') && b.kind !== 'gong' ? 1 : 0)
    const facts: (Node | string)[] = []
    if (hook >= 0) facts.push(h('span', { class: 'fact strong' }, t('now', { n: num(worth(b, hook, sc)) })))
    if (b.kind !== 'gong') facts.push(h('span', { class: 'fact' }, t('steps', { n: reach })))
    if (b.kind === 'cracked') facts.push(h('span', { class: 'fact' }, t('left', { n: Math.max(0, BELLS.cracked.k - b.rings) })))
    const act = (icon: string, label: string, price: string, on: boolean, go: () => void) =>
      h('button', { class: `act${on ? '' : ' off'}`, onclick: go }, h('span', { class: 'ico', html: icon }), label, h('span', { class: 'price num' }, price, h('span', { class: 'coin', html: COIN })))
    const acts = sel?.type === 'hook' ? h('div', { class: 'acts' },
      act(ICON.down, t('tuneDown'), `${COST.tune}`, canTune(run, sel.i, -1), () => this.tune(sel.i, -1)),
      act(ICON.up, t('tuneUp'), `${COST.tune}`, canTune(run, sel.i, 1), () => this.tune(sel.i, 1)),
      act(ICON.melt, t('melt'), '+1', true, () => this.melt(sel.i))) : null
    info.replaceChildren(h('div', { class: 'head' }, h('i', { class: `dot n${b.kind === 'fork' ? 6 : b.note}` }, b.kind === 'fork' ? '★' : String(b.note)), h('b', null, say(name)), ...facts), h('p', null, say(text)), ...(acts ? [acts] : []))
    this.placeInfo(hook)
  }

  /** Sta sopra il vassoio; se lì coprirebbe la campana di cui parla, sale in alto. */
  private placeInfo(hook = -1): void {
    const { info } = this.ui, s = this.app.stage, low = hook >= 0 && s.center(hook)[1] + s.S * 0.5 > s.f.tray - info.offsetHeight
    info.classList.toggle('high', low)
    info.style.top = low ? `${s.f.hud - 38}px` : 'auto'
    info.style.bottom = low ? 'auto' : `${this.app.screen().h - s.f.tray + 5}px`
  }

  private tune(i: number, by: 1 | -1): void {
    if (this.busy) return
    if (!canTune(this.run, i, by)) { const b = this.run.slots[i]; if (b && b.note + by >= 1 && b.note + by <= 5) this.broke(COST.tune); else this.app.sound.play('deny'); return }
    this.remember()
    tune(this.run, i, by)
    const b = this.run.slots[i]!
    this.app.sound.play('tune', { step: b.note })
    this.app.sound.bell(b.kind, b.note, { at: 0.06, power: 0.7, lift: 1 })
    this.app.stage.nudge(b.id, 1.2)
    touch('light')
    this.changed()
    this.fillInfo()
  }

  private melt(i: number): void {
    if (this.busy) return
    const s = this.app.stage
    this.remember()
    melt(this.run, i)
    this.app.sound.play('melt')
    s.coinBurst(...s.center(i))
    touch('medium')
    this.select(null)
    this.changed()
  }

  private reroll(): void {
    // Un doppio tocco per sbaglio cambierebbe due volte: il secondo non conta.
    if (this.busy || performance.now() - this.rolled < 400) return
    if (!canSpend(this.run, COST.reroll)) { this.broke(COST.reroll); return }
    this.rolled = performance.now()
    this.history = []
    reroll(this.run)
    this.app.sound.play('reroll')
    touch('light')
    this.select(null)
    this.app.sound.prepare(this.run.offer.flatMap((b) => (b ? [b.kind] : [])))
    this.changed()
  }

  private skip(): void {
    if (this.busy) return
    if (this.run.free < 1) { this.say(t('skipNone'), true); return }
    this.remember()
    skip(this.run)
    this.app.sound.play('coin')
    touch('light')
    this.select(null)
    this.changed()
  }

  /** Un tocco mostra dove porta la corda. Non tira e non sgrida: quello succede solo a chi prova a tirarla. */
  private chooseRope(i: number): void {
    const { run } = this, s = this.app.stage
    this.select(null)
    this.app.sound.play('tap')
    if (run.omen === 'brokenrope' && i === 1) { this.say(t('noRope')); return }
    s.rope = i
    s.ropes[i]!.v += 60
    s.plan = pull(scene(run), i)
    this.say()
  }

  /** Corde finite e bronzo che non basta: si può ancora fondere qualche campana, o fermarsi. Se si fonde quella sbagliata lo dice. */
  private lastResort(): void {
    const { run } = this, need = stranded(run), way = rescue(run)
    // La promessa vale per una corda precisa: la strada illuminata è la sua, così si capisce quali campane servono poco.
    if (way) { this.app.stage.rope = way.rope; this.replan() }
    if (need) this.tip('', way ? t(way.moves.length ? 'strandedMove' : 'stranded', { n: num(run.target - run.score), k: need }) : `${t('outOfReach')} ${this.wayOut()}.`)
  }
  /** Che cosa resta da fare quando non basta più: tornare indietro, se si può, o fermarsi. */
  private wayOut(): string { return t(this.history.length ? 'undoOrEnd' : 'justEnd') }
  private finish(): void {
    if (this.busy || !surrender(this.run)) return
    this.forget()
    this.app.saveRun(this.run)
    this.app.end(this.run)
  }

  // ───────────── la corda ─────────────

  private async pull(i: number): Promise<void> {
    const { run, app, ui } = this, s = app.stage, cost = ropeCost(run, i)
    if (this.busy) return
    if (cost > run.bronze) { this.refuse(i); return }
    if (cost > 0 && !this.seen('paid')) app.profile.tips.push('paid')
    const kinds = run.slots.map((b) => b?.kind ?? 'plain'), before = { score: run.score, target: run.target, hour: run.hour, pay: 0, broken: run.omen === 'brokenrope' }
    const ghost = structuredClone(run)
    this.hideTip(true)
    this.forget()
    this.select(null)
    const p = ring(run, i)
    if (!p) return
    this.busy = true
    this.history = []
    if (p.cleared) { ghost.pulled.push(i); before.pay = hourPay(ghost) }
    // Tutto si decide e si salva adesso: se il telefono chiude il gioco durante la melodia, non si perde niente.
    const prizes = award(app.profile, run, p)
    if (run.phase === 'won') { dawn(app.profile, run); prizes.push(...award(app.profile, run, p)) }
    app.saveRun(run)
    app.saveProfile()
    s.plan = null
    s.ropes[i]!.v = -260
    s.ropes[i]!.cost = COST.rope
    ui.bronze.textContent = String(ghost.bronze - cost)
    ui.undo.classList.add('hidden')
    this.say(' ')
    ui.sum.textContent = '0'
    ui.mult.textContent = String(p.rings[0] ? p.rings[0].mult - p.rings[0].plus : 1)
    this.el.classList.add('calculating')
    let crossed = before.score >= before.target
    const wind = run.charms.includes('wind') ? 1 : 0
    await this.show.start(p, (k) => kinds[k]!, (k) => (kinds[k] === 'gong' ? 0 : bellReach({ kind: kinds[k]! } as Bell) + wind), app.settings.fast ? 1.8 : 1, {
      ring: (r) => {
        ui.sum.textContent = num(r.sum)
        pop(ui.sum)
        if (ui.mult.textContent !== num(r.mult)) { ui.mult.textContent = num(r.mult); pop(ui.mult, r.times > 1 ? 'boom' : 'pop') }
        for (const c of r.charms) this.flashCharm(c)
        const now = before.score + r.sum * r.mult
        this.fill(now / before.target)
        if (!crossed && now >= before.target) { crossed = true; s.fireworks(2); touch('good'); app.sound.play('unlock', { power: 0.7 }) }
        if (r.times > 1) s.quake(4)
      },
      charm: (c, sum, mult) => { ui.sum.textContent = num(sum); ui.mult.textContent = num(mult); pop(ui.sum); pop(ui.mult, 'boom'); this.flashCharm(c); s.quake(4); this.fill((before.score + sum * mult) / before.target) },
      slam: (q) => {
        app.sound.play('slam', { power: Math.min(1, 0.35 + q.score / before.target) })
        touch('heavy')
        s.quake(3 + Math.min(9, (q.score / before.target) * 6))
        this.fill((before.score + q.score) / before.target)
      },
    })
    if (this.closed || this.run !== run) return
    this.reader.speak(t('heard', { n: p.rings.length, m: num(p.mult), s: num(p.score) }) + (p.cleared ? ` ${t('cleared')}` : ''))
    pop(ui.calc, 'fuse')
    await wait(app.settings.fast ? 160 : 260)
    this.el.classList.remove('calculating')
    await this.countUp(before.score, before.score + p.score, before.target)
    if (p.broken.length) app.sound.play('melt', { power: 0.6 })
    if (p.cleared) await this.cleared(before, ghost.pulled.length)
    else {
      s.sync(run, 'break')
      if (run.phase === 'lost') await wait(700)
      else { s.rope = this.pickRope(-1); this.busy = false; this.refresh(); this.afterPull() }
    }
    if (this.closed || this.run !== run) return
    this.busy = false
    if (run.phase === 'won' || run.phase === 'lost') { app.end(run); return }
    if (prizes.length) app.prizes(prizes)
    if (this.wantPause) this.pause()
  }

  private async countUp(from: number, to: number, target: number): Promise<void> {
    const steps = to > from ? 16 : 1
    for (let k = 1; k <= steps; k++) {
      const v = from + (to - from) * (1 - (1 - k / steps) ** 2)
      this.ui.score.textContent = num(v)
      if (k % 3 === 0) this.app.sound.play('count', { step: k, power: 0.4 })
      await wait(this.app.settings.fast ? 16 : 26)
    }
    pop(this.ui.score, to >= target ? 'boom' : 'pop')
  }

  private async cleared(before: { hour: number; pay: number; broken: boolean }, ropes: number): Promise<void> {
    const { run, app } = this, s = app.stage
    app.sound.play('hour')
    touch('good')
    s.fireworks(before.hour % 4 === 0 ? 6 : 4)
    const left = Array.from({ length: ROPES }, (_, r) => r).filter((r) => !(before.broken && r === 1)).length - ropes
    this.banner(ropes === 1 ? t('oneRope') : t('cleared'), before.pay ? t('pay', { n: before.pay }) + (left > 0 ? ` · ${t('spare', { n: left })}` : '') : '')
    for (let k = 0; k < before.pay; k++) app.sound.play('coin', { at: 0.5 + k * 0.12, step: k })
    await wait(1500)
    if (this.closed || this.run !== run || run.phase === 'won') return
    this.busy = false
    if (run.phase === 'charm') { this.refreshBronze(); this.offerCharm() } else { this.refresh(); this.beginHour() }
  }

  private refreshBronze(): void { this.ui.bronze.textContent = String(this.run.bronze); pop(this.ui.bronze) }

  private flashCharm(id: string): void {
    const el = this.ui.charms.querySelector<HTMLElement>(`[data-id="${id}"]`)
    if (el) pop(el, 'spark')
  }

  private offerCharm(): void {
    const { run, app } = this
    app.push(charmScreen(app, run.charmOffer, (i) => {
      app.pop()
      app.see(run.charmOffer[i]!)
      takeCharm(run, i)
      app.sound.play('charm')
      touch('good')
      const prizes = award(app.profile, run, null)
      if (prizes.length) { app.saveProfile(); app.prizes(prizes) }
      app.saveRun(run)
      this.refresh()
      const el = this.ui.charms.children[run.charms.length - 1] as HTMLElement | undefined
      if (el) pop(el, 'spark')
      this.beginHour()
    }), false, () => app.openPause())
  }

  /** Nuova ora: imprevisto da leggere, oppure solo il traguardo. */
  private beginHour(resumed = false): void {
    const { run, app } = this
    app.sound.prepare(run.offer.flatMap((b) => (b ? [b.kind] : [])))
    if (run.omen && !resumed) {
      const id = run.omen
      app.sound.play('omen')
      touch('bad')
      const ok = () => { app.pop(); this.tips() }
      app.push(omenScreen(app, id, run.frozen, ok), false, ok)
      return
    }
    const fanfare = !resumed && run.hour > 1
    if (fanfare) this.banner(run.endless ? t('beyond', { h: run.hour }) : t('hour', { h: run.hour }), `${t('target')} ${num(run.target)}`, 1300)
    clearTimeout(this.tipTimer)
    if (fanfare) this.tipTimer = window.setTimeout(() => this.tips(), 1350)
    else this.tips()
  }

  private banner(title: string, sub: string, ms = 1500): void {
    const b = this.ui.banner
    b.replaceChildren(h('b', null, title), ...(sub ? [h('span', null, sub)] : []))
    b.style.setProperty('--ms', `${ms}ms`)
    pop(b, 'show')
  }

  private explain(title: string, text: string): void {
    const b = this.ui.bubble
    if (this.ui.info.classList.contains('high')) this.select(null)
    this.app.sound.play('tap')
    this.hideTip()
    b.style.top = `${this.app.stage.f.hud + 4}px`
    b.replaceChildren(h('b', null, title), h('p', null, text))
    pop(b, 'show')
  }

  // ───────────── consigli della prima notte ─────────────

  private seen(k: string): boolean { return this.app.profile.tips.includes(k) }

  private tips(): void {
    const { run } = this
    if (this.busy || run.phase !== 'play') return
    if (run.hour === 1) { if (run.free > 0 && !this.seen('hang')) { this.tip('hang', t('tipHang')); this.pointHang() } }
    else if (!this.seen('climb')) this.tip('climb', t('tipClimb'))
    else if (run.hour >= 3 && !this.seen('move') && run.moves > 0 && run.omen !== 'stiff') this.tip('move', t('tipMove'))
    else if (run.hour >= 4 && !this.seen('tap')) this.tip('tap', t('tipTap'))
    else if (run.hour >= 5 && !this.seen('bronze')) this.tip('bronze', t('tipBronze'))
  }
  /** Resta finché non si tira la prima corda: chi annulla o sposta una campana prima di tirare lo rivede. */
  private teachPull(): void {
    const { run } = this, s = this.app.stage
    if (run.hour !== 1 || run.free > 0 || this.seen('pull')) return
    this.tip('pull', t('tipPull'))
    const x = s.ropeX(s.rope), y = s.ropeTop() + 14
    this.hand([x, y], [x, Math.max(y + 16, Math.min(y + 60, s.f.tray - 12))])
  }
  /** Una corda che non basta è il momento giusto per spiegare che cosa resta da fare. */
  private afterPull(): void {
    const { run } = this
    if (stranded(run)) this.lastResort()
    // Finite le corde gratis il gioco sembrerebbe fermo: finché non si è mai tirato pagando, dice come si fa.
    else if (!this.seen('paid') && Array.from({ length: ROPES }, (_, r) => ropeCost(run, r)).every((c) => c > 0)) this.tip('', t('tipPaid', { n: num(run.target - run.score) }))
    else if (!this.seen('ropes')) this.tip('ropes', t('tipRopes'))
    else if (!this.seen('move') && run.moves > 0 && run.omen !== 'stiff') this.tip('move', t('tipMove'))
  }

  /** Alla prima ora la mano indica la mossa migliore, trovata provandole tutte. */
  private pointHang(): void {
    const { run } = this, s = this.app.stage
    let best = { v: -1, i: 0, hook: 0, rope: 1 }
    for (let i = 0; i < 3; i++) for (let k = 0; k < run.slots.length; k++) {
      if (run.slots[k]) continue
      const g = structuredClone(run)
      hang(g, i, k)
      for (let r = 0; r < ROPES; r++) { const v = pull(scene(g), r).score; if (v > best.v) best = { v, i, hook: k, rope: r } }
    }
    s.rope = best.rope
    this.replan()
    this.hideHand()
    const c = s.f.cards[best.i]!
    this.hand([c.x + c.w / 2, c.y + c.h * 0.5], s.center(best.hook))
  }

  private tip(key: string, text: string): void {
    this.tipOn = key
    const b = this.ui.bubble
    b.style.top = `${this.app.stage.f.hud + 4}px`
    b.replaceChildren(h('p', null, text))
    b.classList.add('tip')
    pop(b, 'show')
  }
  private hideTip(learned = this.tipOn !== 'pull'): void {
    this.ui.bubble.classList.remove('show', 'tip')
    this.hideHand()
    if (!this.tipOn) return
    if (learned && !this.seen(this.tipOn)) this.app.profile.tips.push(this.tipOn)
    this.tipOn = ''
    this.app.saveProfile()
  }
  private hand(a: [number, number], b: [number, number]): void {
    const el = this.ui.hand
    for (const [k, v] of Object.entries({ '--ax': a[0], '--ay': a[1], '--bx': b[0], '--by': b[1] })) el.style.setProperty(k, `${v}px`)
    el.classList.add('show')
  }
  private hideHand(): void { this.ui.hand.classList.remove('show') }

  // ───────────── uscire ─────────────

  pause(): void {
    // Durante la melodia si aspetta che finisca, ma la richiesta non si perde.
    this.wantPause = this.busy
    if (this.busy) { this.show.hurry(); return }
    // Col menù aperto il dito non tiene più niente: una corda già tesa non deve partire lì sotto.
    if (this.press) this.up({ pointerId: this.press.id } as PointerEvent, true)
    this.app.openPause()
  }

  close(): void {
    this.closed = true
    clearTimeout(this.tipTimer)
    clearTimeout(this.bubbleTimer)
    this.show.stop()
    this.app.stage.drag = null
    this.app.stage.plan = null
    this.press = null
    this.hideHand()
  }

  /** Tasto indietro: prima chiude ciò che è aperto. */
  back(): void {
    if (this.sel) this.select(null)
    else this.pause()
  }
}
