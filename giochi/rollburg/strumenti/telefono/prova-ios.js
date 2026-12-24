// Prova dentro l'iPhone simulato: gioca da sola e scrive nel registro. Si aggiunge solo alla copia di prova, mai all'app da pubblicare.
(() => {
  const dici = (...a) => console.log('PROVA ' + a.join(' ')), dormi = (ms) => new Promise((ok) => setTimeout(ok, ms)), errori = [];
  const problema = (s) => { errori.push(s); dici('PROBLEMA', s); }, controlla = (ok, che) => (ok ? dici('sì', che) : problema(che));
  addEventListener('error', (e) => problema('errore nella pagina: ' + e.message + ' ' + (e.filename || '') + ':' + e.lineno)); addEventListener('unhandledrejection', (e) => problema('promessa caduta: ' + (e.reason?.stack || e.reason)));
  // la scatta fotografo.mjs, e finché non risponde qui si sta fermi. Dove il tavolo si deve vedere gli si dice dove stanno i dadi (come in occhi.mjs), e lui li cerca nella foto
  const dadi = () => { const S = __gioco.scena, d = globalThis.__punti || devicePixelRatio; return S.pose.map((p, k) => [k < S.t.dA ? 'b' : 'a', ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => { const q = S.punto(p.x + a * 0.11, 2 * p.y - S.altezza(p.c), p.z + b * 0.11); return [Math.round(q.x * d), Math.round(q.y * d)]; })]); };
  // Intanto il gioco non disegna: su un Mac a noleggio il tavolo 3D lo disegna il processore, e disegnare e scattare insieme era troppo. Uno scatto sull'iPad è rimasto appeso 17 minuti
  let fermo = false; const inAttesa = [], raf = window.requestAnimationFrame.bind(window), riparti = () => { fermo = false; for (const f of inAttesa.splice(0)) raf(f); }; window.requestAnimationFrame = (f) => (fermo ? inAttesa.push(f) : raf(f));
  const foto = async (n, tavolo) => { await new Promise((ok) => raf(() => raf(ok))); fermo = true; try { await scatta(n, tavolo); } finally { riparti(); } };
  const scatta = async (n, tavolo) => { for (let g = 0; g < 3; g++) { try { const D = tavolo ? dadi() : [], r = await fetch(`http://localhost:8123/${n}?dadi=${encodeURIComponent(JSON.stringify(D))}`), e = r.ok ? await r.json() : {}; if (e.fatta) { dici('FOTO', n); if (tavolo) controlla(e.visti === D.length, `il tavolo 3D si vede (${n})`); return; } } catch { /* si riprova */ } await dormi(1500); } problema('manca la foto ' + n); };
  const aspetta = async (f, che, s = 60) => { for (let i = 0; i < s * 4; i++) { try { if (f()) return true; } catch { /* non ancora */ } await dormi(250); } problema('aspettavo: ' + che); return false; };
  const premi = (sel, testo) => { const e = [...document.querySelectorAll(sel)].find((x) => x.offsetParent !== null && (!testo || x.textContent.includes(testo))); if (!e) return problema('tasto non trovato: ' + (testo || sel)); e.click(); };
  const dito = (tipo, x, y) => document.getElementById('campo').dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: tipo === 'pointerup' ? 0 : 1 }));
  const tocca = async (p) => { dito('pointerdown', p.x, p.y); await dormi(50); dito('pointerup', p.x, p.y); await dormi(200); };
  async function turno() {
    const T = __gioco.tavolo; await aspetta(() => (T.fase === 'mia' && !T.occupato) || T.fase === 'finita', 'tocca a me'); if (T.fase === 'finita') return;
    for (const m of T.cervello.subito(T.p.s, { mosse: 8, risposte: 10 }).a) { if (m === 255) break; const S = T.scena, k = m >> 2, c = T.p.casella(k), j = T.terra.vicini[c * 4 + (m & 3)]; if (T.sel !== k) await tocca(S.proietta(c, 0.74)); await tocca(S.proietta(j, T.p.occ[j] >= 0 ? 0.6 : 0.16)); await aspetta(() => !T.occupato, 'il dado si ferma'); }
    for (let i = 0; i < 2 && ['mia', 'conferma'].includes(T.fase); i++) { premi('.riga .primo'); await dormi(200); }
  }
  (async () => {
    if (!(await aspetta(() => document.documentElement.dataset.pronto === '1', 'il gioco è pronto'))) return dici('fine: 1 problema');
    const { S, M } = __gioco, C = globalThis.Capacitor, gl = __gioco.scena.r.getContext(), bordo = (l) => { const e = document.createElement('i'); e.style.cssText = `position:fixed;height:env(safe-area-inset-${l})`; document.body.append(e); const h = e.getBoundingClientRect().height; e.remove(); return h; };
    dici('telefono', C?.getPlatform?.(), innerWidth + 'x' + innerHeight, 'punti', globalThis.__punti ? __punti + ' (tavolo 3D disegnato a ' + devicePixelRatio + ')' : devicePixelRatio, 'bordi', ['top', 'right', 'bottom', 'left'].map(bordo).join(' '), document.documentElement.hasAttribute('data-foro') ? 'ora e segnale nascosti' : '', 'grafica', gl ? 'webgl2' : 'NO', 'tavolo rifatto', __gioco.scena.riparate, 'volte', 'parti', Object.keys(C?.Plugins || {}).join(','));
    if (M.partita && M.volteProva) { // seconda apertura: la partita di prima è ancora qui?
      controlla(M.partita.mosse.length === M.volteProva, `chiudendo e riaprendo la partita è ancora lì (${M.partita.mosse.length} mosse)`); premi('.piede .primo'); await aspetta(() => __gioco.tavolo.fase === 'mia', 'la partita riprende'); await dormi(1500); await foto('08-ripresa', true);
      __gioco.scena.fretta = 25; for (let g = 0; g < 14 && __gioco.tavolo.fase !== 'finita'; g++) await turno(); await aspetta(() => document.querySelector('.foglio .tabellone'), 'la partita finisce'); await dormi(3000); await foto('09-fine'); M.volteProva = 0;
      return dici(`fine: ${errori.length} problemi`);
    }
    await dormi(2500); await foto('01-menu'); premi('.piede .primo'); await aspetta(() => __gioco.app.enigma.p, 'la prima lezione'); await dormi(2000); await foto('02-lezione');
    for (let g = 0; g < 2; g++) { const E = __gioco.app.enigma; await aspetta(() => E.fase === 'mia' && !E.occupato, 'nella lezione tocca a me'); const c = E.p.casella(0), a = E.scena.proietta(c, 0.4), b = E.scena.proietta(E.terra.vicini[c * 4], 0.3); dito('pointerdown', a.x, a.y); for (let i = 1; i <= 6; i++) { dito('pointermove', a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6); await dormi(30); } dito('pointerup', b.x, b.y); await dormi(300); } // si aspetta il dado, non l'orologio: su un computer lento un rotolamento può durare secondi
    if (await aspetta(() => M.lezioni >= 1 || !!__gioco.app.foglio, 'la prima lezione si finisce trascinando il dado')) dici('sì', 'la prima lezione si finisce trascinando il dado');
    M.lezioni = 9; S.inizio(); await dormi(500); S.libera(); await dormi(900); await foto('03-scelta'); premi('.foglio .primo'); await aspetta(() => __gioco.tavolo.fase === 'mia', 'la partita comincia'); await turno(); await turno(); await aspetta(() => __gioco.tavolo.fase === 'mia' && !__gioco.tavolo.occupato, 'il rivale ha risposto'); await foto('04-partita', true);
    S.pausa(); await dormi(700); await foto('05-pausa'); premi('.foglio .primo'); const n = M.partita.mosse.length; M.volteProva = n;
    const P = C?.Plugins?.Preferences; if (P) { await dormi(600); const v = (await P.get({ key: 'rollburg-1' })).value; controlla(v && JSON.parse(v).partita?.mosse.length === n, 'il salvataggio sta nella memoria del telefono'); } else problema('manca la memoria del telefono');
    S.negozio(); await dormi(1200); await foto('06-negozio'); S.info(); await dormi(900); await foto('07-privacy');
    dici(`prima parte finita: ${errori.length} problemi`);
  })().catch((e) => { problema(e.stack || e); dici('fine: ' + errori.length + ' problemi'); });
})();
