// Prove nel browser vero: il gioco si apre come su un telefono e si usa col dito, con tocchi sullo schermo.
// Le scorciatoie servono solo per arrivare in fretta a una situazione (una partita a metà, un salvataggio rovinato).
// Uso: npm run build && npm run prove            tutte, tre alla volta
//      node prove/viaggio.mjs                    una sola; le foto finiscono in prove/foto/
//      LENTO=4 npm run prove                    su una macchina lenta: aspetta quattro volte tanto prima di dire che è rotto. Se una prova passa solo così, prima si guarda se il difetto è nel gioco
//      FRENO=8 node prove/acquisto.mjs          rallenta apposta il processore della pagina di otto volte
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const require = createRequire(import.meta.url), chiedi = (n) => { try { return require(n); } catch { return null; } };
const intero = chiedi('playwright'), { chromium } = intero || chiedi('playwright-core') || {};
if (!chromium) { console.log('FALLITO manca il browser delle prove. Con Chrome già installato basta: npm install --no-save playwright-core'); process.exit(2); }
const PAGINA = new URL('../dist/pagina/index.html', import.meta.url); if (!existsSync(PAGINA)) { console.log('FALLITO manca il gioco costruito: npm run build'); process.exit(2); }
export const FOTO = fileURLToPath(new URL('./foto/', import.meta.url)); mkdirSync(FOTO, { recursive: true });
export const sorgente = (f) => import(new URL('../src/' + f, import.meta.url));

// la pagina arriva da un piccolo server locale, come nell'app: aperta come file il browser ne perde la memoria quando si ricarica
const html = readFileSync(PAGINA), server = createServer((q, r) => { if (q.url === '/') r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html); else r.writeHead(204).end(); }), casa = new Promise((ok) => server.listen(0, '127.0.0.1', () => { server.unref(); ok(`http://localhost:${server.address().port}/`); }));

let browser, falliti = 0, fatti = 0;
export const LENTO = Number(process.env.LENTO) || 1;
export const ok = (si, che) => { fatti++; if (!si) falliti++; console.log((si ? 'ok      ' : 'FALLITO ') + che); return !!si; };
// un caso che si rompe non ferma gli altri. SOLO=parola ne fa girare uno
export async function caso(nome, fn) {
  if (process.env.SOLO && !nome.includes(process.env.SOLO)) return; const t0 = Date.now(); console.log('--- ' + nome); let t;
  try { await Promise.race([fn(), new Promise((_, no) => { t = setTimeout(() => no(new Error(`più di ${100 * LENTO} secondi`)), 100000 * LENTO); })]); } catch (e) { ok(false, `${nome}: ${String(e.message).split('\n').slice(0, 4).join(' ')}`); } clearTimeout(t); console.log(`    ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
export async function fine() { await browser?.close(); console.log(`${fatti} controlli, ${falliti} falliti`); process.exit(falliti ? 1 : 0); }

export async function apri({ w = 412, h = 880, d = 1, lingua = 'it', dati = {}, prima, arg, orologio, pronto = '1', tieni = false } = {}) {
  browser ||= await chromium.launch({ channel: intero ? undefined : 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, hasTouch: true, isMobile: true, locale: lingua === 'it' ? 'it-IT' : 'en-GB' }), p = await c.newPage(), errori = []; if (process.env.FRENO) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.FRENO) }); if (LENTO > 1) { const f = p.waitForFunction.bind(p), s = p.waitForSelector.bind(p), tempo = (o) => ({ ...o, timeout: (o?.timeout ?? 30000) * LENTO }); p.waitForFunction = (g, a, o) => f(g, a, tempo(o)); p.waitForSelector = (q, o) => s(q, tempo(o)); } p.on('pageerror', (e) => errori.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  // dentro la pagina si aspetta che una cosa succeda, mai un tempo fisso: su una macchina lenta mezzo secondo non basta (un test lo controlla)
  await p.addInitScript((giri) => { globalThis.__finche = (f, che) => new Promise((ok, no) => { const t0 = performance.now(), v = () => { let q; try { q = f(); } catch { q = null; } if (q) ok(q); else if (performance.now() - t0 > 20000 * giri) no(new Error('non è mai successo: ' + (che || f))); else setTimeout(v, 30); }; v(); }); }, LENTO);
  // ciò che è disegnato sul tavolo è ciò che dice la partita? Paesi, numeri, mura e dadi, uno per uno. Si chiede quando non si muove più niente
  await p.addInitScript(() => { globalThis.__sfasati = (V = __gioco.tavolo.p, S = __gioco.scena) => { const L = []; for (let c = 0; c < S.t.N; c++) { const v = S.vis[c]; if (v.p !== V.padrone(c) || v.n !== V.numero(c) || v.f !== V.segni(c) || (v.casa > 0.5) !== V.occ[c] < 0) L.push(`la casella ${c} (${[v.p, v.n, v.f, v.casa > 0.5 ? 'case' : 'niente']} invece di ${[V.padrone(c), V.numero(c), V.segni(c), V.occ[c] < 0 ? 'case' : 'niente']})`); } for (let k = 0; k < S.t.D; k++) { const d = S.pose[k], c = V.casella(k); if (d.c !== c || d.o !== V.verso(k) || Math.hypot(d.x - S.X(c), d.z - S.Z(c)) > 0.02) L.push('il dado ' + k); } return L; }; });
  // __cornici: le cornici che arrivano davvero alla scheda grafica (casella e colore), lette dai pezzi e non dall'elenco di chi le ha chieste
  await p.addInitScript(() => { globalThis.__cornici = (S = __gioco.scena) => { const m = S.segni, a = m.instanceMatrix.array, k = m.instanceColor?.array, L = [], e = (v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'); for (let i = 0; m.visible && i < m.count; i++) { if (Math.abs(a[i * 16]) < 0.5) continue; let c = 0; while (c < S.t.N && Math.hypot(S.X(c) - a[i * 16 + 12], S.Z(c) - a[i * 16 + 14]) > 0.1) c++; L.push({ c, colore: ('#' + e(k[i * 3]) + e(k[i * 3 + 1]) + e(k[i * 3 + 2])).toUpperCase() }); } return L; }; });
  await p.addInitScript(([k, x, tieni]) => { if (!tieni || !localStorage.getItem(k)) localStorage.setItem(k, x); }, ['rollburg-1', JSON.stringify({ v: 1, lezioni: 9, suoni: false, ...dati }), tieni]); if (prima) await p.addInitScript(prima, arg); if (orologio) await c.clock.install({ time: orologio });
  // una persona non tocca ciò che è comparso da meno di mezzo secondo, e il gioco lo ignora (vedi app.js): i tocchi delle prove aspettano. Chi vuole provare proprio quello usa x.subito
  const subito = p.touchscreen.tap.bind(p.touchscreen), attendi = () => p.evaluate(() => new Promise((ok) => setTimeout(ok, Math.max(0, 430 - performance.now() + (globalThis.__gioco?.app.nuovo.t ?? 0))))); p.touchscreen.tap = async (a, b) => { await attendi(); return subito(a, b); };
  // Aspettare «350 ms» è una scommessa sulla velocità della macchina: su GitHub la risposta dello store arrivava dopo un secondo, e la prova era rossa senza colpa del gioco. Si conta il tempo vissuto dalla pagina: ogni suo giro vale al massimo 50 ms, così se un disegno la ferma mezzo secondo si aspetta di più. Con l'orologio finto si usa quello vero
  const vita = (ms) => (orologio ? p.waitForTimeout(ms) : p.evaluate((ms) => new Promise((ok) => { let v = 0, t = performance.now(); const giro = () => { const o = performance.now(); v += Math.min(50, o - t); t = o; if (v < ms) setTimeout(giro, 8); else ok(); }; setTimeout(giro, 8); }), ms).catch(() => p.waitForTimeout(ms)));
  const x = { p, c, errori, subito,
    pronta: () => p.waitForFunction((s) => (document.documentElement.dataset.pronto ?? null) === s, pronto, { timeout: 40000 }), // con `pronto: null` non aspetta: si guarda la pagina mentre si apre
    // ferma: aspetta che fogli e pagine abbiano finito di entrare
    dorme: (ms) => vita(ms * Math.min(2, LENTO)), ferma: () => p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0)))),
    gioco: (f, a) => p.evaluate(f, a),
    // gira o apre il telefono, e aspetta che il gioco se ne sia accorto: su una macchina lenta ci mette più di un secondo
    async schermo(width, height, ms = 500) { await p.setViewportSize({ width, height }); await p.waitForFunction(([w, h]) => { const S = __gioco.scena; return S.w === w && S.hh === h && !S.inMoto; }, [width, height]); await x.dorme(ms); },
    foto: (n) => p.screenshot({ path: `${FOTO}${n}.png` }),
    foglio: () => p.evaluate(() => [...document.querySelectorAll('.foglio')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n+/g, ' | ')).at(-1) || ''),
    // leggo: aspetta che il foglio dica una cosa, e risponde sì o no. Per ciò che deve comparire; per ciò che NON deve comparire si usa dorme
    leggo: (re) => p.waitForFunction(([s, f]) => new RegExp(s, f).test([...document.querySelectorAll('.foglio')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n+/g, ' | ')).at(-1) || ''), [re.source, re.flags], { timeout: 8000 }).then(() => true, () => false),
    dritta: () => p.evaluate(() => __gioco.tavolo.dritta.textContent),
    libero: (ms = 40000) => p.waitForFunction(() => { const T = __gioco.tavolo; return T.fase === 'mia' && !T.occupato && !T.inStrada; }, null, { timeout: ms }),
    // tocco vero al centro di un elemento; se sopra c'è altro, una persona non riuscirebbe a premerlo: la prova fallisce
    async tocca(sel, n = 0) { await x.ferma(); await attendi(); const q = await p.evaluate(([sel, n]) => { const L = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent), e = L.at(n); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); let r = e.getBoundingClientRect(), a = r.x + r.width / 2, b = r.y + r.height / 2, s = document.elementFromPoint(a, b); if (!s || !(e.contains(s) || s.contains(e))) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); a = r.x + r.width / 2; b = r.y + r.height / 2; s = document.elementFromPoint(a, b); } return { a, b, libero: !!s && (e.contains(s) || s.contains(e)), sopra: s?.className?.baseVal ?? s?.className }; }, [sel, n]); if (!q) throw new Error('non trovo ' + sel); if (!q.libero) throw new Error(`${sel} è coperto da «${q.sopra}»`); await p.touchscreen.tap(q.a, q.b); },
    async premi(scritta) { const n = await p.evaluate((s) => { document.querySelectorAll('[data-prova]').forEach((e) => delete e.dataset.prova); const L = [...document.querySelectorAll('button, a')].filter((b) => b.offsetParent && b.innerText.trim().toLowerCase().startsWith(s.toLowerCase())), b = L.at(-1); if (b) b.dataset.prova = '1'; return L.length; }, scritta); if (!n) throw new Error(`non trovo il tasto «${scritta}» in: ${(await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim().split('\n')[0]).filter(Boolean).join(', '))).slice(0, 200)}`); await x.tocca('[data-prova]'); await vita(260); },
    // un rotolamento col dito: tocco il dado, poi la casella vicina
    async rotola(k, d) { const q = await p.evaluate(([k, d]) => { const T = __gioco.tavolo, S = T.scena, c = T.p.casella(k), j = T.terra.vicini[c * 4 + d]; return { a: S.proietta(c, 0.74), b: S.proietta(j, T.p.occ[j] >= 0 ? 0.6 : 0.16), sel: T.sel === k, n: T.mosse.length }; }, [k, d]); if (!q.sel) await p.touchscreen.tap(q.a.x, q.a.y); await p.touchscreen.tap(q.b.x, q.b.y); await p.waitForFunction((n) => { const T = __gioco.tavolo; return !T.occupato && (T.mosse.length > n || T.fase !== 'mia'); }, q.n, { timeout: 12000 }); return p.evaluate(() => __gioco.tavolo.mosse.at(-1)).then((m) => m === k * 4 + d); },
    // la partita corre: niente disegno (in questo browser lo fa il processore) e tempi accorciati
    corri: () => p.evaluate(() => { const S = __gioco.scena; S.fretta = 40; S.vero ||= S.r.render; S.r.render = () => {}; }), piano: () => p.evaluate(() => { const S = __gioco.scena; S.fretta = 1; if (S.vero) { S.r.render = S.vero; S.vero = null; } S.disegna(); }),
    // gioca io fino alla fine con le mosse di un cervello forte (o con le prime che capitano, se si vuole perdere)
    async finoInFondo(vinci = true) { await p.evaluate(async (vinci) => { const T = __gioco.tavolo, B = new Uint8Array(64), dormi = (ms) => new Promise((ok) => setTimeout(ok, ms)); let r = 7; const sorte = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let g = 0; g < 9000 && T.fase !== 'finita'; g++) { if (T.fase === 'mia' && !T.occupato) { if (vinci) { const piano = T.cervello.subito(T.p.s, { mosse: 20, risposte: 30 }).a; for (const m of piano) { if (m === 255 || T.fase !== 'mia') break; await T.fai(m >> 2, m & 3); } } else { const n = T.p.legali(B); if (n) await T.fai(...((m) => [m >> 2, m & 3])(B[(sorte() * n) | 0])); } if (T.fase === 'mia' && (vinci || !T.p.legali(B))) { T.sicuro = true; T.fineTurno(); } } if (T.fase === 'conferma' && !T.occupato) T.fineTurno(); await dormi(3); } }, vinci); },
    async chiudi(che = 'nessun errore nella pagina') { ok(!errori.length, che + (errori.length ? ': ' + errori.join(' | ').slice(0, 300) : '')); await c.close(); } };
  await p.goto(await casa); await x.pronta(); return x;
}

// che cosa non va in ciò che si vede adesso: roba fuori dallo schermo, scritte tagliate, tasti troppo piccoli o coperti, scritte poco leggibili
export const guasti = (p) => p.evaluate(() => {
  const W = innerWidth, H = innerHeight, r = new Set(), nome = (e) => (String(e.innerText || '').trim().split('\n')[0].slice(0, 26) || e.getAttribute('aria-label') || e.className?.baseVal || e.className || e.tagName), dentro = document.querySelector('.foglio') ? '.foglio' : '.pagina, .tavolo:not([hidden])';
  const cifre = (s) => (s.match(/[\d.]+/g) || []).map(Number), luce = ([a, b, c]) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(a) + 0.7152 * f(b) + 0.0722 * f(c); };
  for (const q of document.querySelectorAll(dentro)) for (const e of [q, ...q.querySelectorAll('*')]) {
    if (e.closest('[hidden], svg svg, .cifre, .numeri, .scoppio, .mano, .fumetto') || !e.offsetParent && e !== q) continue; const b = e.getBoundingClientRect(), s = getComputedStyle(e); if (!b.width || !b.height || s.visibility === 'hidden' || s.opacity === '0') continue;
    if (b.right > W + 1 || b.left < -1) r.add('fuori ai lati: ' + nome(e));
    // un tasto o una scritta che tocca il bordo dello schermo sembra un errore anche se si legge tutto: ci vogliono almeno 6 punti, salvo ciò che va da bordo a bordo apposta
    if (b.width < W - 12 && (b.left < 6 || b.right > W - 6) && (e.matches('button, a') || [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()))) r.add(`attaccato al bordo (${Math.round(b.left)}, ${Math.round(W - b.right)}): ` + nome(e)); if (e.clientWidth && e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'visible') r.add('tagliato: ' + nome(e));
    const scorre = e.closest('.corpo, .scorre, .lunga'); if (!scorre && b.bottom > H + 1) r.add('fuori in basso: ' + nome(e)); if (!scorre && b.top < -1) r.add('fuori in alto: ' + nome(e));
    if (e.matches('button, a') && (b.width < (W < 340 ? 44 : 47.5) || b.height < 47.5)) r.add(`piccolo ${Math.round(b.width)}x${Math.round(b.height)}: ` + nome(e));
    if (e.matches('button') && b.top >= 0 && b.bottom <= H && !scorre) { const z = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); if (z && !e.contains(z) && !z.contains(e)) r.add('coperto: ' + nome(e)); }
    // una parola tagliata a metà fra due righe («Apprendis / ta») si legge male; il testo delle licenze non conta
    if (s.hyphens !== 'auto' && !e.closest('pre')) for (const c of e.childNodes) if (c.nodeType === 3 && c.textContent.trim()) for (const m of c.textContent.matchAll(/[\p{L}\d]{3,}/gu)) { const g = document.createRange(); g.setStart(c, m.index); g.setEnd(c, m.index + m[0].length); if (new Set([...g.getClientRects()].filter((q) => q.width).map((q) => Math.round(q.top / 6))).size > 1) r.add('parola spezzata: ' + m[0]); }
    // contrasto: il colore delle parole contro il primo sfondo pieno che c'è sotto. I tasti spenti e le scritte sopra il disegno 3D non si contano
    if ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && !e.closest(':disabled, .attesa, [aria-hidden]')) { let f = e, sfondo = null; while (f && f !== document.documentElement) { const g = getComputedStyle(f), k = cifre(g.backgroundColor); if (g.backgroundImage !== 'none') { sfondo = null; break; } if (k.length === 3 || k[3] === 1) { sfondo = k; break; } if (k[3] > 0) { sfondo = null; break; } f = f.parentElement; } const k = cifre(s.color); if (sfondo && (k[3] ?? 1) === 1) { const A = luce(k), B = luce(sfondo), c = (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05), px = parseFloat(s.fontSize), grande = px >= 24 || (px >= 18.6 && +s.fontWeight >= 700); if (c < (grande ? 3 : 4.5)) r.add(`contrasto ${c.toFixed(1)}: ` + nome(e)); if (px < 12.9) r.add(`scritta di ${px} px: ` + nome(e)); } }
  }
  for (const f of document.querySelectorAll('.foglio')) { const b = f.getBoundingClientRect(); if (b.top < -1 || b.bottom > H + 1) r.add('foglio fuori dallo schermo'); } return [...r];
});

// le scritte grandi del telefono: moltiplica ogni carattere, anche quelli che il gioco scrive dopo
export const ingrandisci = (F) => {
  const rel = (x) => /^[\d.]+(em|%)$/.test(x) || /^(inherit|initial|unset|smaller|larger|revert)/.test(x), giro = (L) => { for (const r of L) { if (r.cssRules) giro(r.cssRules); if (r.style?.fontSize && !rel(r.style.fontSize)) r.style.setProperty('font-size', `calc((${r.style.fontSize}) * ${F})`, r.style.getPropertyPriority('font-size')); } };
  for (const s of document.styleSheets) giro(s.cssRules); const st = document.createElement('style'); st.textContent = `html{font-size:${16 * F}px}`; document.head.prepend(st);
  const uno = (e) => { if (!(e instanceof HTMLElement)) return; const v = e.style.fontSize; if (v && /^[\d.]+px$/.test(v) && e.__z !== v) { e.style.fontSize = e.__z = parseFloat(v) * F + 'px'; e.__z = e.style.fontSize; } }, tutti = (e) => { uno(e); e.querySelectorAll?.('[style]').forEach(uno); }; tutti(document.body);
  new MutationObserver((L) => { for (const m of L) { if (m.type === 'attributes') uno(m.target); for (const a of m.addedNodes) if (a.nodeType === 1) tutti(a); } }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
};

// salvataggi d'esempio: chi comincia, chi è a metà strada, chi ha comprato e quasi finito
const V = (o) => Object.fromEntries(Object.entries(o).map(([k, [passo, facce]]) => [k, { passo, facce, margini: {}, giro: 0, perse: 0 }])), F = [[0, 3, 1], [1, 2, 3], [2, 5, 6], [0, 4, 3], [1, 6, 6], [2, 4, 1], [0, 2, 3]], R = {}, G = {}; for (let i = 0; i < 30; i++) R['0-' + i] = { p: 3 + (i % 3), a: false }; for (let i = 0; i < 11; i++) R['1-' + i] = { p: 4 + (i % 4), a: false }; for (const g of [0, -1, -2, -4, -5, -9, -20]) G[g] = { p: 4 - (g % 3), a: false };
export const STATI = {
  nuovo: {}, avanti: { regione: 1, viaggio: V({ prato: [8, F], duna: [5, F.slice(0, 5)] }), rompicapo: R, giorni: G, giocate: { 3: 6, 4: 12, 5: 9 }, vinte: { 3: 6, 4: 7, 5: 2 }, forzaDati: { 3: [6, 6], 4: [7, 12], 5: [2, 9] } },
  tutto: { sbloccato: true, forgiati: true, regione: 4, viaggio: V({ prato: [8, F], duna: [8, F], neve: [6, F.slice(0, 6)], laguna: [2, F.slice(0, 2)], sera: [7, F] }), rompicapo: R, giorni: G, giocate: { 5: 20, 6: 14, 7: 6, 8: 2 }, vinte: { 5: 15, 6: 7, 7: 2, 8: 0 }, forzaDati: { 5: [15, 20], 6: [7, 14], 7: [2, 6] } },
};
// una partita vera, giocata da due computer fino all'inizio del mio turno nel giro voluto: serve per cominciare da metà
export async function aMeta({ giro, livello = 3, seme = 40, tipo = 'prato', io = 2, cfg = {} }) {
  const { Partita, Terra, caso, REGOLE } = await sorgente('regole.js'), { Cervello, turnoComputer } = await sorgente('cervello.js'), { terraDaSeme, TIPI } = await sorgente('terre.js');
  const def = terraDaSeme(seme, { ...TIPI[tipo], comincia: 1, spareggio: 1 }), t = new Terra(def), p = new Partita(t), c = new Cervello(t), r = caso(5), mosse = []; while (!p.finita && !(p.turno === 1 && p.giro === giro)) { const g = turnoComputer(c, p.s, p.turno === 1 ? io : livello, r); let x; do x = g.next(); while (!x.done); for (const m of x.value) { mosse.push(m); p.gioca(m); p.n = 0; } }
  return { regole: REGOLE, cfg: { tipo: 'libera', livello, seme, ambiente: tipo, def, caso: 77, ...cfg }, mosse };
}
// le schermate da guardare una per una, a scritte grandi e col telefono coricato
export const VISTE = { menu: (S) => S.inizio(), impostazioni: (S) => { S.inizio(); S.impostazioni(); }, negozio: (S) => { S.inizio(); S.negozio(); }, libera: (S) => { S.inizio(); S.libera(); }, viaggio: (S) => S.viaggio(), terra: (S) => { S.viaggio(); S.terra(0, 4); }, rompicapo: (S) => S.rompicapo(), archivio: (S) => S.archivio(), statistiche: (S) => S.statistiche(), info: (S) => S.info(), regole: (S) => S.regole(), partita: (S) => S.giocaTerra(0, 5), ultimo: (S) => { const T = __gioco.tavolo; T.n1.textContent = '21'; T.n2.textContent = '20'; T.giroT.textContent = document.documentElement.lang === 'en' ? 'Last round' : 'Ultimo giro'; }, pausa: (S) => S.pausa() };
