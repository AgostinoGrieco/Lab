// Una scimmia al posto di una persona: gesti a caso e in fretta. Non importa come gioca: importa che il gioco resti intero.
//   sul tavolo   a ogni pausa i dadi disegnati, la partita e il salvataggio dicono la stessa cosa, e annullando si torna all'inizio del turno
//   in fretta    la scimmia sa che cosa vuole: sceglie le mosse e le chiede più svelta di quanto i dadi rotolino. Le mosse fatte devono essere quelle chieste, nello stesso ordine
//   nei menu     come nell'app installata: tasto indietro, telefono girato, app in secondo piano, gioco chiuso e riaperto. Mai uno schermo senza uscita o fuori posto, mai progressi persi
// Se trova qualcosa scrive gli ultimi gesti. Più a lungo, o con altri gesti: SEME=12 SECONDI=80 node prove/scimmia.mjs
import { apri, caso, ok, fine, guasti, STATI, LENTO } from './base.mjs';
const SEME = Number(process.env.SEME) || 1, SECONDI = Number(process.env.SECONDI) || 0;

const sulTavolo = async ({ modo, seme, secondi, fretta, lento }) => {
  const { S: G, M, app, scena } = __gioco, can = scena.canvas, dormi = (ms) => new Promise((ok) => setTimeout(ok, ms)), guai = [], storia = [], conto = { gesti: 0, soste: 0 };
  let r = seme * 7919 + 11; const sorte = () => (r = (r * 16807) % 2147483647) / 2147483647, n = (k) => (sorte() * k) | 0, T = () => __gioco.tavolo;
  const guaio = (s) => guai.push(`${s} || ultimi gesti: ${storia.slice(-9).join(' · ')}`), ev = (tipo, q, id = 1) => can.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: q.x, clientY: q.y }));
  scena.r.render = () => {}; scena.fretta = fretta;
  const comincia = async () => {
    if (modo === 'enigma') { G.rompicapo(); await dormi(500); const L = [...document.querySelectorAll('.pagina .casella')].filter((e) => !e.querySelector('svg')); L[n(Math.min(L.length, 60))].click(); }
    else { M.partita = null; M.ultimoLivello = 1 + n(3); G[modo === 'due' ? 'due' : 'libera'](); await dormi(500); document.querySelector('.foglio .primo').click(); }
    await dormi(600); M.auto = sorte() < 0.3; scena.riduci = sorte() < 0.3;
  };
  const fermo = (t) => !t.occupato && !t.inStrada && ['mia', 'conferma', 'finita'].includes(t.fase) && !scena.inMoto;
  const rifai = (t, quante) => { const R = new t.p.constructor(t.terra); for (const m of t.mosse.slice(0, quante)) { R.gioca(m); if (modo === 'enigma') R.metti(t.terra.T + 1, 250); R.n = 0; } return R.s.join(); }; // le prime mosse, rigiocate da capo
  const guarda = async () => {
    const t = T(), t0 = performance.now(); while (!(fermo(t) && !scena.moti.size) && performance.now() - t0 < 9000 * lento) await dormi(8); conto.soste++; if (t.radice.hidden) return; // «fermo» vuol dire anche che nessun dado sta ancora scendendo
    if (!fermo(t)) return void guaio(`il tavolo è fermo: fase ${t.fase}, occupato ${t.occupato}, coda ${t.coda}, poi ${t.poi}`); const P = t.p; if (t.fase === 'finita' || app.foglio) return; if (scena.moti.size) return void guaio('qualcosa si muove senza fermarsi mai');
    if (t.dito) guaio('un dito rimasto giù'); if (t.coda.length) guaio('un gesto rimasto in coda'); if (t.poi) guaio('un tasto rimasto in attesa');
    scena.pose.forEach((q, k) => { const c = P.casella(k); if (q.c !== c || Math.abs(q.x - scena.X(c)) > 0.01 || Math.abs(q.z - scena.Z(c)) > 0.01) guaio(`il dado ${k} è disegnato nella casella ${q.c} e sta nella ${c}`); if (q.o !== P.verso(k)) guaio(`il dado ${k} mostra una faccia che non è la sua`); if (k !== t.sel && q.alto > 0.02) guaio(`il dado ${k} è sospeso a mezz’aria`); });
    for (const g of __sfasati()) guaio(g + ' è disegnata diversa da com’è nella partita');
    if (rifai(t, t.mosse.length) !== P.s.join()) guaio('le mosse segnate non portano a questo tavolo');
    if (modo !== 'enigma' && (JSON.stringify(M.partita?.mosse) !== JSON.stringify(t.mosse) || M.partita.aperte !== t.segni.length)) guaio('la partita salvata non è questa');
    if (t.fase === 'mia' && !t.occhio && !t.novita.length) { const B = new Uint8Array(64), q = P.legali(B), mosse = B.subarray(0, q).filter((m) => m >> 2 === t.sel).length, accesi = t.numeri.querySelectorAll('.num:not(.meta):not(.vietato)').length; if (accesi !== (t.sel < 0 ? 0 : mosse)) guaio(`il dado scelto (${t.sel}) può fare ${mosse} mosse e i numeri accesi sono ${accesi}`); }
    if (t.bAnnulla.disabled !== !t.segni.length) guaio('«Annulla» acceso o spento a sproposito');
    if (t.segni.length && sorte() < 0.25) { const prima = rifai(t, t.mosse.length - t.segni.length); for (let i = 0; i < 99 && t.segni.length; i++) { t.annulla(); await dormi(30); } await dormi(60); if (t.p.s.join() !== prima) guaio('annullando tutto non si torna all’inizio del turno'); }
  };
  const striscia = async (L, resta) => { // il dito passa da tutti i punti; una volta su venticinque il telefono glielo toglie a metà
    let rotto = false; ev('pointerdown', L[0]); for (let i = 1; i < L.length && !rotto; i++) { const m = 1 + n(6); for (let j = 1; j <= m; j++) { ev('pointermove', { x: L[i - 1].x + ((L[i].x - L[i - 1].x) * j) / m, y: L[i - 1].y + ((L[i].y - L[i - 1].y) * j) / m }); if (sorte() < 0.3) await dormi(n(24)); } rotto = sorte() < 0.04; } if (resta) await dormi(n(200)); ev(rotto ? 'pointercancel' : 'pointerup', L.at(-1));
  };
  const gesto = async (t) => {
    const u = sorte(), P = t.p, miei = [...Array(t.terra.D).keys()].filter((k) => P.di(k) === t.io), k = miei[n(miei.length)], c = P.casella(k), a = scena.proietta(c, 0.5), fine = t.bFine || t.bDaCapo;
    if (u < 0.36) { let q = c, z = n(4); const via = [a]; for (let i = 0; i < 1 + n(3); i++) { const j = t.terra.vicini[q * 4 + z]; if (!(j >= 0 && j < t.terra.N)) { const b = scena.proietta(q, 0.3), passo = scena.passoSchermo(); via.push({ x: b.x + [0, 1, 0, -1][z] * passo, y: b.y + [-1, 0, 1, 0][z] * passo }); break; } q = j; const b = scena.proietta(q, 0.3); via.push({ x: b.x + n(13) - 6, y: b.y + n(13) - 6 }); if (sorte() < 0.35) z = n(4); } storia.push(`trascina ${k} di ${via.length - 1}`); await striscia(via, sorte() < 0.2); }
    else if (u < 0.56) { storia.push('tocca il dado ' + k); ev('pointerdown', a); if (sorte() < 0.5) await dormi(n(12)); ev('pointerup', a); }
    else if (u < 0.74) { const j = n(t.terra.N), b = scena.proietta(j, 0.2); storia.push('tocca la casella ' + j); ev('pointerdown', b); if (sorte() < 0.5) await dormi(n(12)); ev('pointerup', b); }
    else if (u < 0.78) { storia.push('striscia'); await striscia([scena.proietta(n(t.terra.N), 0.2), scena.proietta(n(t.terra.N), 0.2)]); }
    else if (u < 0.87) { storia.push('Annulla'); t.bAnnulla.click(); }
    else if (u < 0.95) { storia.push(t.bFine ? 'Fine turno' : 'Da capo'); fine.click(); if (sorte() < 0.6) { await dormi(n(60)); fine.click(); } }
    else if (u < 0.98) { const b = scena.proietta(n(t.terra.N), 0.2), a1 = { x: a.x + 60, y: a.y }, b1 = { x: b.x + 40, y: b.y }; storia.push('due dita'); ev('pointerdown', a); ev('pointerdown', b, 2); ev('pointermove', b1, 2); ev('pointermove', a1); ev('pointerup', a1); ev('pointerup', b1, 2); }
    else { storia.push('occhio'); t.bOcchio?.click(); }
  };
  conto.mosse = 0; for (const t of [app.tavolo, app.enigma]) { const f = t.fai; t.fai = function (...a) { const prima = t.mosse.length, r = f.apply(t, a); if (t.mosse.length > prima) conto.mosse++; return r; }; } // un tavolo che non risponde al dito non fa errori: si conta che le mosse riescano
  await comincia(); const fine = performance.now() + secondi * 1000;
  while (performance.now() < fine && guai.length < 4) {
    const t = T(); if (t.radice.hidden || t.fase === 'finita' || app.foglio) { await dormi(900); await comincia(); continue; }
    for (let g = 3 + n(22); g > 0 && !t.radice.hidden && t.fase !== 'finita'; g--) { conto.gesti++; await gesto(t); const v = sorte(); if (v > 0.45) await dormi(v < 0.8 ? n(30) : n(165)); } await guarda();
  }
  return { guai, conto };
};
for (const [i, modo, nome] of [[0, 'libera', 'contro il rivale'], [1, 'due', 'in due'], [2, 'enigma', 'in un rompicapo']]) await caso(`la scimmia sul tavolo, ${nome}`, async () => {
  const x = await apri({ dati: { sbloccato: true, saMete: 2, saSotto: 2 } }), { guai, conto } = await x.gioco(sulTavolo, { modo, seme: SEME * 3 + i, secondi: SECONDI || 14, fretta: 4, lento: LENTO }); ok(conto.gesti > 40 && conto.soste > 3 && conto.mosse > conto.gesti / 20, `${conto.gesti} gesti, ${conto.mosse} mosse riuscite, ${conto.soste} controlli`); for (const g of guai) ok(false, g); await x.chiudi();
});

// ---------- in fretta o con calma, gli stessi gesti fanno le stesse mosse
const inFretta = async ({ modo, seme, secondi, fretta, lento }) => {
  const { S: G, M, app, scena } = __gioco, can = scena.canvas, dormi = (ms) => new Promise((ok) => setTimeout(ok, ms)), guai = [], conto = { giri: 0, passi: 0, insieme: 0, strade: 0 }, V = 'neso', T = () => (modo === 'enigma' ? app.enigma : app.tavolo);
  let r = seme * 6151 + 17; const sorte = () => (r = (r * 16807) % 2147483647) / 2147483647, n = (k) => (sorte() * k) | 0, nome = (m) => (m === 255 ? 'passa' : (m >> 2) + V[m & 3]), nomi = (L) => L.map(nome).join(' ') || 'niente', gioco = (ms) => dormi(ms / fretta);
  const ev = (tipo, q) => can.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: q.x, clientY: q.y }));
  const comincia = async () => {
    if (modo === 'enigma') { G.rompicapo(); await dormi(500); const L = [...document.querySelectorAll('.pagina .casella')].filter((e) => !e.querySelector('svg')); L[n(Math.min(L.length, 60))].click(); } else { M.partita = null; G.due(); await dormi(500); document.querySelector('.foglio .primo').click(); }
    await dormi(500); scena.r.render = () => {}; scena.fretta = fretta;
  };
  const fermo = async (t) => { const t0 = performance.now(), si = () => !t.occupato && !t.inStrada && ['mia', 'conferma', 'finita'].includes(t.fase) && !scena.inMoto && !scena.moti.size; for (let q = 0; q < 3; q = si() ? q + 1 : 0) { if (performance.now() - t0 > 9000 * lento) return false; await dormi(8); } return true; };
  // una persona tocca ciò che vede, o ciò che sa che sta per arrivare: se lì sta passando un altro dado aspetta che se ne vada
  const libera = async (q, atteso) => { for (let i = 0; i < 400; i++) { const d = scena.tocca(q.x, q.y).dado; if (d < 0 || d === atteso) return; await dormi(4); } };
  const punto = (c, alto) => { const q = scena.proietta(c, alto); return { x: q.x + n(9) - 4, y: q.y + n(9) - 4 }; }, tocco = async (q, chi) => { await libera(q, chi); ev('pointerdown', q); if (sorte() < 0.6) await gioco(20 + n(60)); ev('pointerup', q); };
  const tira = async (a, b, chi) => { await libera(a, chi); ev('pointerdown', a); const k = 3 + n(4), ms = 40 + n(200); for (let i = 1; i <= k; i++) { if (sorte() < 0.7) await gioco(ms / k); ev('pointermove', { x: a.x + ((b.x - a.x) * i) / k, y: a.y + ((b.y - a.y) * i) / k }); } ev('pointerup', b); };
  const scegli = (R, B) => { const q = R.legali(B); return q ? B[n(q)] : -1; };
  await comincia(); const fine = performance.now() + secondi * 1000;
  while (performance.now() < fine && guai.length < 4) {
    const t = T(); if (!(await fermo(t))) { guai.push(`il tavolo non si ferma: fase ${t.fase}, in fila ${JSON.stringify(t.coda)}, tasto ${t.poi}`); break; } if (t.radice.hidden || t.fase === 'finita' || app.foglio) { await comincia(); continue; }
    if (t.fase === 'conferma' || !t.p.legali(t.buf)) { if (t.fineTurno && modo === 'due') { t.sicuro = true; t.fineTurno(); } else await comincia(); continue; }
    const B = new Uint8Array(64), R = new t.p.constructor(t.terra), n0 = t.mosse.length, io = t.io, chieste = [], storia = [], ancora = () => R.turno === io && !R.finita; R.carica(t.p.s); let scelto = t.sel, prova;
    // a volte si comincia da un bersaglio lontano: il dado fa la strada da solo
    let via = null; if (modo === 'due' && sorte() < 0.3) { const miei = [...Array(t.terra.D).keys()].filter((k) => R.di(k) === io), k = miei[n(miei.length)]; if (t.sel !== k) { await tocco(punto(R.casella(k), 0.5), k); await fermo(t); } const L = [...(t.mete || [])].filter(([, m]) => m.via.length > 1); if (t.sel === k && L.length) { const [c, m] = L[n(L.length)]; via = m.via.map((d) => k * 4 + d); storia.push(`strada ${nomi(via)}`); await tocco(punto(c, 0.1), R.occ[c]); conto.strade++; } scelto = t.sel; }
    const ritmo = [50, 130, 260, 450][n(4)], quanti = via ? n(2) : 1 + n(modo === 'enigma' ? 5 : 4), dopo = via ? n(900) : 0; if (via) await gioco(dopo);
    for (let i = 0; i < quanti && (via || ancora()); i++) {
      const m = scegli(R, B); if (m < 0) break; const k = m >> 2; if (via && via.some((v) => v >> 2 === k)) break; const c = R.casella(k), j = t.terra.vicini[c * 4 + (m & 3)], q = R.occ[j], bersaglio = punto(j, q >= 0 ? 0.5 : 0.1); if (via && q >= 0) break;
      if (sorte() < 0.5) { storia.push(`tira ${nome(m)}`); await tira(punto(c, 0.45), punto(j, 0.2), k); } else { storia.push(`${scelto === k ? '' : `tocca ${k}, `}tocca ${nome(m)}`); if (scelto !== k) { await tocco(punto(c, 0.5), k); await gioco(30 + n(ritmo)); } await tocco(bersaglio, q); }
      if (t.occupato && t.coda?.length > 1) conto.insieme++; scelto = k; chieste.push(m); R.gioca(m); if (modo === 'enigma') R.metti(t.terra.T + 1, 250); const g = n(ritmo); storia.push(`${g} ms`); await gioco(g);
    }
    const u = sorte(), quante = u < 0.25 ? 1 : u < 0.35 ? 2 : 0, chiude = !quante && u < 0.55; for (let i = 0; i < quante; i++) { storia.push('Annulla'); t.bAnnulla.click(); await gioco(60 + n(200)); } if (chiude && modo === 'due') { storia.push('Fine turno'); t.bFine.click(); }
    if (!(await fermo(t))) continue; if (modo === 'enigma' && t.fase === 'finita') { await comincia(); continue; } const fatte = t.mosse.slice(n0).filter((m) => m !== 255), passato = modo === 'due' && (t.io !== io || t.fase === 'finita'); conto.giri++; conto.passi += fatte.length;
    if (!via) { const attese = chieste.slice(0, Math.max(0, chieste.length - quante)); prova = nomi(fatte) === nomi(attese) ? '' : `chieste ${nomi(attese)}, fatte ${nomi(fatte)}`; if (!prova && modo === 'due' && passato !== (chiude && !ancora())) prova = passato ? 'il turno è passato da solo' : 'il turno non si è chiuso'; }
    else { // quanti passi della strada si fanno prima del gesto dopo dipende da quando arriva; quali, e che cosa viene dopo, no
      const L = Array.from({ length: via.length + 1 }, (_, i) => via.slice(0, i)), si = chieste.length ? [...L.slice(1).map((p) => [...p, ...chieste]), via] : [quante || chiude ? null : via, chiude && via].filter(Boolean), possibili = quante ? (chieste.length ? [...L.slice(1), ...L] : L.slice(0, -1)) : si; prova = possibili.some((p) => nomi(p) === nomi(fatte)) ? '' : `strada ${nomi(via)}, poi ${nomi(chieste)}, fatte ${nomi(fatte)}`; }
    if (!prova && (t.coda?.length || t.poi || t.dito)) prova = `resta qualcosa in attesa: ${JSON.stringify([t.coda, t.poi, !!t.dito])}`; if (prova) guai.push(`${prova} || ${storia.join(' · ')}`);
  }
  return { guai, conto };
};
for (const [i, modo, nome] of [[0, 'due', 'in partita'], [1, 'enigma', 'in un rompicapo']]) await caso(`in fretta o con calma, gli stessi gesti fanno le stesse mosse: ${nome}`, async () => {
  const x = await apri({ dati: { sbloccato: true, saMete: 2, saSotto: 2 } }), { guai, conto } = await x.gioco(inFretta, { modo, seme: SEME * 5 + i, secondi: SECONDI || 16, fretta: 3, lento: LENTO }); ok(conto.giri > 5 && conto.passi > 8, `${conto.giri} giri, ${conto.passi} passi, ${conto.insieme} volte con più passi in fila, ${conto.strade} strade`); for (const g of guai) ok(false, g); await x.chiudi();
});

// ---------- nei menu
const telefono = (quale) => { // l'app installata, con uno store che a volte dice di no
  const E = (m, code) => Object.assign(new Error(m), { code }), asc = (globalThis.__asc = {}), dopo = (ms) => new Promise((ok) => setTimeout(ok, ms)), ascolta = (n, f) => { (asc[n] ||= []).push(f); }, miei = () => (localStorage.getItem('finto-comprato') ? [{ productIdentifier: 'gioco_completo', purchaseState: '1' }] : []); let volte = 0;
  globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => quale, Plugins: { App: { addListener: ascolta, exitApp() {} }, Haptics: { impact() {}, notification() {} }, Share: { share: async () => dopo(30) }, SystemBars: { hide: async () => {}, show: async () => {} }, Preferences: { get: async ({ key }) => ({ value: localStorage.getItem(key) }), set: async ({ key, value }) => localStorage.setItem(key, value) },
    NativePurchases: { addListener: ascolta, getPurchases: async () => ({ purchases: miei() }), getProducts: async () => { await dopo(80); return { products: [{ identifier: 'gioco_completo', priceString: '4,99 €' }] }; }, restorePurchases: async () => {}, purchaseProduct: async () => { await dopo(60); const u = ++volte % 4; if (u === 1) throw E('Purchase is not purchased', 'USER_CANCELED'); if (u === 2) throw E('Purchase is pending', 'PURCHASE_PENDING'); if (u === 3) throw E('Billing service unavailable.', 'BILLING_SETUP_FAILED'); localStorage.setItem('finto-comprato', '1'); return miei()[0]; } } } };
};
const neiMenu = async ({ seme, passi }) => {
  const { app, scena } = __gioco, storia = [], dormi = (ms) => new Promise((ok) => setTimeout(ok, ms)), chiama = (n) => (__asc[n] || []).forEach((f) => f()); let r = seme; const sorte = () => (r = (r * 16807) % 2147483647) / 2147483647, n = (k) => (sorte() * k) | 0;
  for (let i = 0; i < passi; i++) {
    const u = sorte(), T = !app.tavolo.radice.hidden ? app.tavolo : !app.enigma.radice.hidden ? app.enigma : null;
    if (T && !app.foglio && u < 0.45) { if (T.fase === 'mia' && !T.occupato) { const B = new Uint8Array(64), q = T.p.legali(B), m = B[n(q)]; if (q) { storia.push('mossa'); T.fai(m >> 2, m & 3); } else { storia.push('Fine turno'); T.sicuro = true; T.fineTurno(); } } }
    else if (u < 0.86) { const L = [...document.querySelectorAll('button, .velo')].filter((b) => b.offsetParent && !b.disabled && (!app.foglio || app.foglio.contains(b))), b = L[n(L.length)]; if (b) { storia.push(`«${b.innerText?.trim().split('\n')[0].slice(0, 18) || b.getAttribute('aria-label') || b.className}»`); b.click(); if (sorte() < 0.12 && b.isConnected && !b.disabled) b.click(); } }
    else if (u < 0.95) { storia.push('indietro'); chiama('backButton'); } else { storia.push('in secondo piano'); chiama('pause'); await dormi(n(40)); chiama('resume'); }
    const v = sorte(); if (v > 0.3) await dormi(v < 0.7 ? n(50) : n(420));
  } return storia;
};
const comeSta = async (lento) => { // si aspetta che tutto si fermi, poi si guarda che cosa c'è
  const { app } = __gioco, dormi = (ms) => new Promise((ok) => setTimeout(ok, ms)), T = () => (!app.tavolo.radice.hidden ? app.tavolo : !app.enigma.radice.hidden ? app.enigma : null), fermo = () => { const t = T(); return !t || app.foglio || (['mia', 'conferma'].includes(t.fase) && !t.occupato && !t.inStrada) || document.querySelector('.riguarda, .rivedi'); }, t0 = performance.now(), male = []; while (!fermo() && performance.now() - t0 < 14000 * lento) await dormi(20);
  const t = T(), quanti = (s) => document.querySelectorAll(s).length, rotta = document.getElementById('radice').innerText.match(/.{0,30}(\bundefined\b|\bNaN\b|\[object|\bnull\b(?! and void)).{0,30}/); if (!fermo()) male.push(`il tavolo è fermo: fase ${t.fase}, occupato ${t.occupato}, partita ${t.cfg?.tipo}`);
  if (quanti('.foglio') > 1) male.push('due fogli aperti'); if (quanti('.pagina') > 1) male.push('due pagine aperte'); if (!t && !quanti('.pagina')) male.push('né un tavolo né una pagina'); if (t && quanti('.pagina')) male.push('una pagina sopra il tavolo'); if (!app.tavolo.radice.hidden && !app.enigma.radice.hidden) male.push('due tavoli insieme'); if (rotta) male.push('scritta rotta: ' + rotta[0]);
  if (![...document.querySelectorAll('button')].some((b) => b.offsetParent && !b.disabled && (!app.foglio || app.foglio.contains(b)))) male.push('nessun tasto da premere');
  if (t && !['rivale', 'ferma'].includes(t.fase)) { const S = app.scena, t1 = performance.now(); while (S.moti.size && performance.now() - t1 < 4000 * lento) await dormi(20); if (!S.moti.size && !t.occupato && !['rivale', 'ferma'].includes(t.fase)) for (const g of __sfasati()) male.push(`${g} è disegnata diversa da com’è nella partita (fase ${t.fase}, foglio ${!!app.foglio})`); }
  return { male, dove: (document.querySelector('.foglio h2') || document.querySelector('.pagina h2, .pagina h1'))?.innerText || 'tavolo', schermo: `${innerWidth}x${innerHeight}` };
};
const MISURE = [[412, 880], [360, 640], [344, 882], [673, 890], [829, 690], [820, 1180], [475, 700], [880, 412], [640, 360], [1024, 768], [751, 425], [416, 550], [475, 370]]; // si comincia da una delle prime sette, poi lo schermo cambia forma sotto le dita
for (const [i, stato, lingua, quale] of [[0, 'avanti', 'it', 'android'], [1, 'tutto', 'en', 'ios']]) await caso(`la scimmia nei menu: chi è a «${stato}», ${quale}`, async () => {
  let r = (SEME * 2 + i) * 48271 + 7; const sorte = () => (r = (r * 16807) % 2147483647) / 2147483647, n = (k) => (sorte() * k) | 0, storia = [], dove = new Set(); let gesti = 0, soste = 0, guai = 0;
  const [w, h] = MISURE[n(7)], x = await apri({ w, h, lingua, prima: telefono, arg: quale, tieni: true, dati: { ...STATI[stato], auto: sorte() < 0.4, riduci: sorte() < 0.4 } }), { p } = x, guaio = (s) => { guai++; ok(false, `${s} || ultimi gesti: ${storia.slice(-10).join(' · ')}`); }, svelto = () => x.gioco(() => { const S = __gioco.scena; S.fretta = 14; S.r.render = () => {}; });
  // chiudi: il telefono mette il gioco da parte e poi lo chiude. Da quell'istante non si scrive più niente: se il rivale muove ancora, quella mossa non c'è mai stata
  const progressi = (chiudi) => x.gioco((chiudi) => { const { M } = __gioco; if (chiudi) __asc.pause.forEach((f) => f()); const L = { lezioni: M.lezioni, viaggio: M.viaggio, rompicapo: M.rompicapo, giorni: M.giorni, sbloccato: M.sbloccato, giocate: M.giocate, vinte: M.vinte, mosse: M.partita?.mosse, lingua: M.lingua, fucina: M.fucina }; if (chiudi) Storage.prototype.setItem = () => {}; return Object.fromEntries(Object.entries(L).map(([k, v]) => [k, JSON.stringify(v) ?? 'niente'])); }, chiudi), fuori = async () => { await x.ferma(); return new Set(await guasti(p)); };
  await svelto(); const fine = Date.now() + (SECONDI || 30) * 1000;
  while (Date.now() < fine && guai < 4) {
    const L = await x.gioco(neiMenu, { seme: 1 + n(2e9), passi: 4 + n(16) }); storia.push(...L); gesti += L.length;
    if (sorte() < 0.22) { const [width, height] = MISURE[n(MISURE.length)]; storia.push(`schermo ${width}x${height}`); await p.setViewportSize({ width, height }); await p.waitForTimeout(n(900)); }
    if (sorte() < 0.1) { storia.push('chiuso e riaperto'); const a = await progressi(true); await p.reload(); await x.pronta(); const b = await progressi(false); await svelto(); for (const k in a) if (a[k] !== b[k]) guaio(`dopo la riapertura è cambiato «${k}»: ${a[k].slice(-160)} / ${b[k].slice(-160)}`); }
    const q = await x.gioco(comeSta, LENTO); soste++; dove.add(q.dove); for (const m of q.male) guaio(`${m} (${q.dove}, ${q.schermo})`); while (x.errori.length) guaio('errore nella pagina: ' + x.errori.shift().slice(0, 300));
    if (sorte() < 0.6) { const prima = await fuori(); if (prima.size) { await x.dorme(700); for (const g of await fuori()) if (prima.has(g)) guaio(`${g} (${q.dove}, ${q.schermo})`); } }
  }
  ok(gesti > 40 && soste > 3, `${gesti} gesti, ${soste} controlli, ${dove.size} schermate diverse`); await x.chiudi();
});
await fine();
