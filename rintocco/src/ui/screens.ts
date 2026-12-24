// Le schermate attorno al gioco: ognuna è una funzione che costruisce il suo pezzo di pagina.
import { BELLS, BELL_KINDS } from '../core/bells.ts'
import { CHARMS, CHARM_IDS } from '../core/charms.ts'
import { FEATS, isTower, melodyDots, ownsBell, ownsCharm, ownsTower, type Prize } from '../core/meta.ts'
import { HOURS, LEVELS, type Run } from '../core/run.ts'
import { TOWER_IDS, TOWERS, type TowerId } from '../core/tower.ts'
import type { BellKind, CharmId, OmenId } from '../core/types.ts'
import { share, touch, type Buzz } from '../native.ts'
import publisher from '../../publisher.json' with { type: 'json' }
import type { App, Settings } from './app.ts'
import { CHARM_ART, ICON, OMEN_ART } from './art.ts'
import { h, pop } from './dom.ts'
import { POLICY, UPDATED } from './privacy.ts'
import { BELL_TEXT, CHARM_TEXT, GOAL_TEXT, language, LEVEL_TEXT, num, OMEN_TEXT, say, t, TOWER_TEXT, type Key, type Lang } from './i18n.ts'

export const isBell = (p: Prize): p is BellKind => p in BELLS
/** Numero con cui si mostra ogni tipo di campana nelle schede: sempre lo stesso, così si riconosce. */
export const showNote = (k: BellKind) => (BELL_KINDS.indexOf(k) % 5) + 1

export function prizeName(p: Prize): string { return say((isTower(p) ? TOWER_TEXT[p] : isBell(p) ? BELL_TEXT[p] : CHARM_TEXT[p])[0]) }
export function prizeArt(app: App, p: Prize, px = 56): HTMLElement {
  if (isTower(p)) return h('span', { class: 'art tower-art', html: towerMap(p) })
  if (isBell(p)) return h('span', { class: 'art' }, app.portrait(p, showNote(p), px))
  return h('span', { class: 'art', html: CHARM_ART[p] })
}

/** Schema dei ganci di una torre. */
export function towerMap(id: TowerId): string {
  const { hooks, ropes, width, rows } = TOWERS[id], X = (x: number) => 10 + (x / width) * 60, Y = (y: number) => 8 + y * 10
  const wires = Array.from({ length: rows }, (_, r) => `<path d="M2 ${Y(r * 0.866)}H78" stroke="currentColor" stroke-opacity=".3"/>`).join('')
  const dots = hooks.map((k, i) => `<circle cx="${X(k.x).toFixed(1)}" cy="${Y(k.y).toFixed(1)}" r="3.6" fill="${['#e5482d', '#f29a1f', '#2fa66a', '#2c7be0', '#8a4fd3'][(i * 2 + k.row) % 5]}"/>`).join('')
  const lines = ropes.map((r) => `<path d="M${X(r.x).toFixed(1)} ${Y(r.y - 0.3).toFixed(1)}v9" stroke="#ffe1a0" stroke-width="2.4" stroke-linecap="round"/>`).join('')
  return `<svg viewBox="0 0 80 ${(Y(rows * 0.866) + 12).toFixed(0)}" fill="none" aria-hidden="true">${wires}${dots}${lines}</svg>`
}

const button = (label: string, cls: string, onclick: () => void, icon?: string) =>
  h('button', { class: `btn ${cls}`, onclick }, icon && h('span', { class: 'ico', html: icon }), label)

function sheet(app: App, title: string, cls: string, ...body: (Node | string | null)[]): HTMLElement {
  return h('div', { class: `sheet ${cls}`, role: 'dialog', 'aria-label': title },
    h('div', { class: 'sheet-head' }, h('button', { class: 'round small', html: ICON.back, 'aria-label': t('back'), onclick: () => app.back() }), h('h2', null, title), h('i', { class: 'gap' })),
    h('div', { class: 'sheet-body' }, ...body))
}

// ───────────── inizio ─────────────

export function titleScreen(app: App): HTMLElement {
  const saved = app.saved, day = app.today(), d = app.profile.daily[day]
  const fresh = app.profile.fresh.length
  const dailySub = !d?.tries ? t('dailySub') : d.dawn ? t('dailyDawn', { s: num(d.score) }) : d.score ? t('dailyDone', { h: d.hour, s: num(d.score) }) : t('dailySub')
  const main = saved
    ? [button(`${t('resume')} · ${t('hour', { h: saved.hour })}`, 'gold big', () => app.resume(), ICON.play), button(t('newNight'), 'plum', () => app.setup())]
    : [button(t('play'), 'gold big', () => app.setup(), ICON.play)]
  return h('div', { class: 'title' },
    h('div', { class: 'logo' }, h('h1', null, 'Rintocc', h('span', { class: 'o' }, 'o')), h('p', null, t('tagline'))),
    h('div', { class: 'menu' },
      ...main,
      app.profile.nights > 0 || app.profile.tips.length > 1 ? h('button', { class: 'btn plum two', onclick: () => app.daily() }, h('span', { class: 'ico', html: ICON.calendar }), h('span', null, t('daily'), h('small', null, dailySub))) : null,
      h('div', { class: 'icons' },
        iconButton(ICON.book, t('collection'), () => app.push(collectionScreen(app)), fresh),
        iconButton(ICON.question, t('howto'), () => app.push(howScreen(app))),
        iconButton(ICON.gear, t('settings'), () => app.push(settingsScreen(app))))))
}

function iconButton(icon: string, label: string, onclick: () => void, badge = 0): HTMLElement {
  return h('button', { class: 'icon-btn', onclick }, h('span', { class: 'ico', html: icon }), h('span', null, label), badge ? h('i', { class: 'badge num' }, String(badge)) : null)
}

export function setupScreen(app: App): HTMLElement {
  const { profile } = app
  let tower: TowerId = ownsTower(profile, profile.last.tower) ? profile.last.tower : 'campanile'
  let level = Math.min(profile.last.level, profile.level)
  const list = h('div', { class: 'towers' }), rules = h('ol', { class: 'rules' }), label = h('b', { class: 'num' })
  const less = h('button', { class: 'round small', html: ICON.left, 'aria-label': '−', onclick: () => step(-1) }), more = h('button', { class: 'round small', html: ICON.right, 'aria-label': '+', onclick: () => step(1) })
  const step = (by: number) => {
    const to = level + by
    if (to < 1 || to > Math.min(LEVELS, profile.level)) { app.sound.play('deny'); return }
    level = to
    app.sound.play('tap')
    draw()
  }
  const draw = () => {
    list.replaceChildren(...TOWER_IDS.map((id) => {
      const own = ownsTower(profile, id), feat = FEATS.find((f) => f.prize === id), won = profile.won[id]
      return h('button', { class: `tower${id === tower ? ' on' : ''}${own ? '' : ' locked'}`, onclick: () => { if (!own) { app.sound.play('deny'); return } tower = id; app.sound.play('tap'); draw() } },
        h('span', { class: 'map', html: towerMap(id) }), h('b', null, say(TOWER_TEXT[id][0])),
        h('small', null, own ? (won ? t('wonAt', { n: won }) : say(TOWER_TEXT[id][1])) : say(GOAL_TEXT[feat!.goal.type], { n: feat!.goal.n })), own ? null : h('span', { class: 'lock', html: ICON.lock }))
    }))
    label.textContent = t('level', { n: level })
    less.classList.toggle('off', level <= 1)
    more.classList.toggle('off', level >= profile.level)
    rules.replaceChildren(...LEVEL_TEXT.slice(level === 1 ? 0 : 1, level).map((x) => h('li', null, say(x))))
  }
  draw()
  return sheet(app, t('newNight'), 'setup', h('h3', null, t('chooseTower')), list, h('div', { class: 'level' }, less, label, more), rules, h('p', { class: 'hint' }, t('levelHint')),
    button(t('begin'), 'gold big', () => app.startNew(tower, level), ICON.play))
}

// ───────────── durante la notte ─────────────

export function charmScreen(app: App, offer: CharmId[], take: (i: number) => void): HTMLElement {
  let on = -1
  const go = button(t('pickCharm'), 'gold big off', () => { if (on >= 0) take(on) })
  const cards = offer.map((c, i) => h('button', { class: `pick r${CHARMS[c].rarity}`, onclick: () => {
    if (on === i) return
    on = i
    app.sound.play('tap')
    touch('light')
    cards.forEach((el, k) => el.classList.toggle('on', k === i))
    pop(cards[i]!, 'nudge')
    go.classList.remove('off')
    go.replaceChildren(h('span', { class: 'ico', html: ICON.check }), `${t('takeIt')} ${say(CHARM_TEXT[c][0])}`)
  } }, h('span', { class: 'art', html: CHARM_ART[c] }), h('span', { class: 'txt' }, h('b', null, say(CHARM_TEXT[c][0])), h('span', null, say(CHARM_TEXT[c][1])))))
  // Prima di scegliere si deve poter guardare la torre: il foglio si abbassa e torna su.
  const look = h('button', { class: 'btn ghost peek', onclick: () => {
    const down = sheet.parentElement!.classList.toggle('peeking')
    look.textContent = t(down ? 'unpeek' : 'peek')
    app.sound.play('tap')
  } }, t('peek'))
  const sheet = h('div', { class: 'low-sheet', role: 'dialog', 'aria-label': t('pickCharm') }, h('h2', null, t('pickCharm')), h('p', { class: 'hint' }, t('pickSub')), ...cards, go, look)
  return sheet
}

export function omenScreen(_app: App, id: OmenId, frozen: number, ok: () => void): HTMLElement {
  return h('div', { class: 'modal omen-card', role: 'dialog', 'aria-label': t('omenNow') }, h('span', { class: 'art huge', html: OMEN_ART[id] }), h('small', null, t('omenNow')), h('h2', null, say(OMEN_TEXT[id][0])),
    h('p', null, say(OMEN_TEXT[id][1], { n: frozen })), h('p', { class: 'hint' }, t('omenEase')), button(t('ok'), 'gold', ok))
}

export function confirmScreen(app: App, text: string, yes: string, act: () => void): HTMLElement {
  return h('div', { class: 'modal', role: 'alertdialog', 'aria-label': text }, h('p', { class: 'ask' }, text), button(yes, 'red', () => { app.pop(); act() }), button(t('cancel'), 'plum', () => app.back()))
}

export function pauseScreen(app: App): HTMLElement {
  return h('div', { class: 'modal', role: 'dialog', 'aria-label': t('pause') }, h('h2', null, t('pause')),
    button(t('resume'), 'gold big', () => app.back(), ICON.play),
    button(t('howto'), 'plum', () => app.push(howScreen(app)), ICON.question),
    button(t('collection'), 'plum', () => app.push(collectionScreen(app)), ICON.book),
    button(t('settings'), 'plum', () => app.push(settingsScreen(app)), ICON.gear),
    button(t('leave'), 'plum', () => app.home(), ICON.moon),
    button(t('giveUp'), 'ghost', () => app.push(confirmScreen(app, t('giveUpSure'), t('giveUp'), () => app.giveUp()))))
}

/** Una riga sola su che cosa provare la prossima volta: per chi non ha ancora visto un'alba. */
function lesson(app: App, run: Run): string | null {
  if (app.profile.dawns) return null
  const { bestRings } = run.stats, ups = bestRings.filter((r, i) => i > 0 && r.note > bestRings[i - 1]!.note).length
  if (run.moves > 0 && run.omen !== 'stiff') return t('lessonMoves')
  return t(ups * 2 < bestRings.length ? 'lessonClimb' : 'lessonMix')
}

export function endScreen(app: App, run: Run, won: boolean, fresh: string[]): HTMLElement {
  const st = run.stats, dawned = won || run.endless, prizes = app.profile.tonight, newLevel = won && !!run.levelUp, tip = won || run.endless ? null : lesson(app, run)
  const stat = (k: Key, v: string, key: string) => h('div', { class: `stat${fresh.includes(key) ? ' best' : ''}` }, h('b', { class: 'num' }, v), h('span', null, t(k)), fresh.includes(key) ? h('i', null, t('record')) : null)
  const line = dawned ? t('shareDawn', { s: num(st.total) }) : t('shareNight', { h: `${run.hour}/${HOURS}`, s: num(st.total) })
  const day = run.daily ? new Date(`${run.daily}T12:00`).toLocaleDateString(language() === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long' }) : ''
  const text = [line, day && t('shareDaily', { d: day }), melodyDots(st.bestRings), `×${num(st.topMult)}`].filter(Boolean).join('\n')
  const shareBtn = button(t('share'), 'plum', async () => { const r = await share(text); if (r === 'copied') app.toast(t('copied'), ICON.check) }, ICON.share)
  const dots = h('div', { class: 'melody' }, ...st.bestRings.slice(0, 40).map((r) => h('i', { class: `dot n${r.note}` }, r.note === 6 ? '★' : String(r.note))))
  return h('div', { class: `sheet end ${won ? 'won' : 'lost'}`, role: 'dialog', 'aria-label': t(won ? 'won' : 'lost') }, h('div', { class: 'sheet-body' },
    h('h1', null, won ? t('won') : t('lost')),
    h('p', { class: 'hint' }, won ? t('wonSub') : t('lostSub', { h: run.hour, n: num(Math.max(1, run.target - run.score)) })),
    tip && h('p', { class: 'lesson' }, tip),
    h('div', { class: 'stats' }, stat('total', num(st.total), 'score'), stat('bestPull', num(st.best), 'pull'), stat('longest', String(st.longest), 'chain'), stat('topMult', `×${num(st.topMult)}`, 'mult')),
    prizes.length || newLevel ? h('div', { class: 'won-list' }, h('h3', null, t('unlocked')), h('div', { class: 'won-grid' },
      newLevel ? h('div', { class: 'won-row wide' }, h('span', { class: 'art', html: ICON.trophy }), h('b', null, t('newLevel', { n: app.profile.level })), h('small', null, say(LEVEL_TEXT[app.profile.level - 1]!))) : null,
      ...prizes.map((p) => h('div', { class: 'won-row' }, prizeArt(app, p, 44), h('b', null, prizeName(p)), h('small', null, t(isTower(p) ? 'tower' : isBell(p) ? 'bell' : 'charm')))))) : null,
    st.bestRings.length ? h('div', { class: 'tune' }, h('h3', null, t('melody')), dots, button(t('listen'), 'plum', () => app.replay(st.bestRings, [...dots.children] as HTMLElement[]), ICON.replay)) : null),
    h('div', { class: 'end-buttons' },
      won ? button(t('onward'), 'gold big', () => app.onward(), ICON.sun) : run.daily ? null : button(t('retry'), 'gold big', () => app.again(run), ICON.moon),
      won && !run.daily ? button(newLevel ? t('tryLevel', { n: app.profile.level }) : t('retry'), 'plum', () => app.again(run, newLevel ? app.profile.level : run.level), ICON.moon) : null,
      h('div', { class: 'pair' }, shareBtn, button(t('home'), 'plum', () => app.home(true), ICON.tower))))
}

// ───────────── collezione, impostazioni, spiegazioni ─────────────

export function collectionScreen(app: App): HTMLElement {
  const { profile } = app
  type Tab = 'bells' | 'charms' | 'towers' | 'omens'
  let tab: Tab = 'bells', on = ''
  const grid = h('div', { class: 'grid' }), detail = h('div', { class: 'detail' }), tabs = h('div', { class: 'tabs' })
  const goalOf = (p: string) => { const f = FEATS.find((x) => x.prize === p); return f ? say(GOAL_TEXT[f.goal.type], { n: num(f.goal.n) }) : '' }
  const items = (): { id: string; own: boolean; name: string; text: string; art: () => HTMLElement }[] => {
    if (tab === 'bells') return BELL_KINDS.map((k) => { const own = ownsBell(profile, k); return { id: k, own, name: say(BELL_TEXT[k][0]), text: say(BELL_TEXT[k][1]), art: () => h('span', { class: 'art' }, app.portrait(k, showNote(k), 64, !own)) } })
    if (tab === 'charms') return CHARM_IDS.map((c) => ({ id: c, own: ownsCharm(profile, c), name: say(CHARM_TEXT[c][0]), text: say(CHARM_TEXT[c][1]), art: () => h('span', { class: 'art', html: CHARM_ART[c] }) }))
    if (tab === 'towers') return TOWER_IDS.map((k) => ({ id: k, own: ownsTower(profile, k), name: say(TOWER_TEXT[k][0]), text: say(TOWER_TEXT[k][1]), art: () => h('span', { class: 'art', html: towerMap(k) }) }))
    return (Object.keys(OMEN_ART) as OmenId[]).map((o) => ({ id: o, own: true, name: say(OMEN_TEXT[o][0]), text: say(OMEN_TEXT[o][1], { n: '…' }), art: () => h('span', { class: 'art', html: OMEN_ART[o] }) }))
  }
  const draw = () => {
    const list = items()
    tabs.replaceChildren(...(['bells', 'charms', 'towers', 'omens'] as const).map((k) => h('button', { class: tab === k ? 'on' : '', onclick: () => { tab = k; on = ''; app.sound.play('tap'); draw() } }, t(k))))
    grid.className = `grid ${tab}`
    grid.replaceChildren(...list.map((x) => h('button', { class: `cell${x.own ? '' : ' locked'}${on === x.id ? ' on' : ''}${profile.fresh.includes(x.id as Prize) ? ' fresh' : ''}`, 'aria-label': x.own ? x.name : `${t('locked')}: ${goalOf(x.id)}`, onclick: () => {
      on = x.id
      profile.fresh = profile.fresh.filter((f) => f !== x.id)
      app.saveProfile()
      if (tab === 'bells' && x.own) app.sound.bell(x.id as BellKind, x.id === 'fork' ? 6 : showNote(x.id as BellKind), { lift: 4 })
      else app.sound.play('tap')
      draw()
    } }, x.art(), x.own ? null : h('span', { class: 'lock', html: ICON.lock }))))
    const x = list.find((i) => i.id === on), own = list.filter((i) => i.own).length
    detail.replaceChildren(...(x
      ? [h('b', null, x.own ? x.name : t('locked')), h('p', null, x.own ? x.text : goalOf(x.id))]
      : [h('p', { class: 'hint' }, t('found', { n: own, m: list.length }))]))
  }
  draw()
  const el = sheet(app, t('collection'), 'collection', tabs, grid)
  el.append(detail)
  return el
}

export function settingsScreen(app: App): HTMLElement {
  const s: Settings = app.settings
  const slider = (k: 'sfx' | 'music', icon: string) => {
    const input = h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(s[k] * 100), 'aria-label': t(k) })
    input.addEventListener('input', () => app.choose(k, +input.value / 100))
    input.addEventListener('change', () => { if (k === 'sfx') app.sound.bell('plain', 3) })
    return h('label', { class: 'set' }, h('span', { class: 'ico', html: icon }), h('span', null, t(k)), input)
  }
  const toggle = (k: 'fast' | 'calm', label: Key, icon: string) => {
    const b = h('button', { class: `set${s[k] ? ' on' : ''}`, role: 'switch', 'aria-checked': s[k], onclick: () => {
      const on = !app.settings[k]
      app.choose(k, on)
      b.classList.toggle('on', on)
      b.setAttribute('aria-checked', String(on))
      app.sound.play('tap')
      touch('light')
    } }, h('span', { class: 'ico', html: icon }), h('span', null, t(label)), h('i', { class: 'switch' }))
    return b
  }
  /** Scelta fra poche voci, una sola accesa. */
  const choice = <T>(label: Key, icon: string, now: T, list: [T, string][], pick: (v: T) => void) => {
    const seg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': t(label) }, ...list.map(([v, name]) => h('button', { class: v === now ? 'on' : '', role: 'radio', 'aria-checked': v === now, onclick: (e) => {
      for (const b of seg.children) { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)) }
      pick(v)
    } }, name)))
    return h('div', { class: 'set' }, h('span', { class: 'ico', html: icon }), h('span', null, t(label)), seg)
  }
  const buzz = choice<Buzz>('haptics', ICON.vibrate, s.haptics, [[0, t('buzz0')], [1, t('buzz1')], [2, t('buzz2')]], (v) => { app.choose('haptics', v); app.sound.play('tap'); touch('medium') })
  const langs = choice<Lang>('lang', ICON.globe, s.lang, [['it', 'Italiano'], ['en', 'English']], (l) => app.switchLang(l))
  const note = (k: Key, text: Key, icon: string) => h('details', { class: 'note' }, h('summary', null, h('span', { class: 'ico', html: icon }), t(k)), h('p', null, t(text)))
  const policy = h('button', { class: 'set', onclick: () => { app.sound.play('tap'); app.push(privacyScreen(app)) } }, h('span', { class: 'ico', html: ICON.shield }), h('span', null, t('privacy')), h('span', { class: 'ico go', html: ICON.right }))
  return sheet(app, t('settings'), 'settings', slider('sfx', ICON.sound), slider('music', ICON.music), buzz, toggle('fast', 'speed', ICON.speed), toggle('calm', 'calm', ICON.calm), langs,
    policy, note('credits', 'creditsText', ICON.heart),
    button(t('erase'), 'ghost', () => app.push(confirmScreen(app, t('eraseSure'), t('eraseYes'), () => app.erase()))),
    h('p', { class: 'hint num' }, `Rintocco ${__VERSION__}`))
}

/** L'informativa completa si legge dentro l'app, anche senza internet: gli store la chiedono in tutti e due i posti. */
export function privacyScreen(app: App): HTMLElement {
  const p = POLICY[language()], { name, email, privacyUrl } = publisher
  const day = new Date(`${UPDATED}T12:00`).toLocaleDateString(language() === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return sheet(app, t('privacy'), 'policy', h('p', { class: 'brief' }, p.short),
    ...p.parts.flatMap(([title, text]) => [h('h3', null, title), h('p', null, text)]),
    ...(name || email ? [h('h3', null, t('contact')), h('p', null, [name, email].filter(Boolean).join(' · '))] : []),
    privacyUrl ? h('a', { class: 'btn plum', href: privacyUrl, target: '_blank', rel: 'noopener' }, t('privacyWeb')) : null,
    h('p', { class: 'hint' }, t('updated', { d: day })))
}

export function howScreen(app: App): HTMLElement {
  const dot = (n: number) => h('i', { class: `dot n${n}` }, String(n)), arrow = (up: boolean) => h('span', { class: `ico ${up ? 'up' : 'flat'}`, html: up ? ICON.climb : ICON.right })
  const chain = h('div', { class: 'chain' }, dot(1), arrow(true), dot(2), arrow(true), dot(4), arrow(false), dot(1), arrow(true), dot(3))
  const mult = h('div', { class: 'chain num small' }, ...['×1', '×2', '×3', '×3', '×4'].map((x) => h('span', null, x)))
  const step = (n: number, k: Key, ...extra: Node[]) => h('li', null, h('b', { class: 'num' }, String(n)), h('div', null, h('p', null, t(k)), ...extra))
  return sheet(app, t('howto'), 'how', h('ol', null, step(1, 'how1'), step(2, 'how2'), step(3, 'how3', chain, mult), step(4, 'how4'), step(5, 'how5')),
    h('h3', null, t('tricks')), h('ul', { class: 'tricks' }, ...(['trick1', 'trick2', 'trick3', 'trick4', 'trick5'] as const).map((k) => h('li', null, t(k)))))
}
