// Scrive docs/privacy/index.html partendo dallo stesso testo che si legge nel gioco (src/ui/privacy.ts) e da publisher.json.
// Uso: node tools/privacy.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { POLICY, UPDATED } from '../src/ui/privacy.ts'

const PAGE = new URL('../docs/privacy/index.html', import.meta.url)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const day = (lang) => new Date(`${UPDATED}T12:00Z`).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })

export function page({ name, email }) {
  const todo = (what) => `<mark>${what}</mark>`
  const who = name ? esc(name) : todo('NOME E COGNOME: scrivilo in publisher.json')
  const mail = email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : todo('EMAIL: scrivila in publisher.json')
  const section = (lang, id) => {
    const p = POLICY[lang]
    return `<section id="${id}" lang="${lang}">
  <h2>${esc(p.title)}</h2>
  <p class="short">${esc(p.short)}</p>
${p.parts.map(([h, t]) => `\n  <h3>${esc(h)}</h3>\n  <p>${esc(t)}</p>`).join('\n')}
</section>`
  }
  return readFileSync(new URL('privacy.html', import.meta.url), 'utf8')
    .replace('%IT%', section('it', 'italiano')).replace('%EN%', section('en', 'english'))
    .replace('%WHO%', who).replace('%MAIL%', mail).replace('%DAY_IT%', day('it-IT')).replace('%DAY_EN%', day('en-GB'))
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(PAGE, page(JSON.parse(readFileSync(new URL('../publisher.json', import.meta.url), 'utf8'))))
  console.log('scritta docs/privacy/index.html')
}
