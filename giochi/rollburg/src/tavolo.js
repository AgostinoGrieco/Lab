// Una partita sullo schermo: tocchi, numeri in anteprima, annulla, turno del computer, fine.
import { volto } from './volti.js';
import { Terra, Partita, PASSA, LIBERI, REGOLE, caso } from './regole.js';
import { Cervello, turnoComputer } from './cervello.js';
import { anteprima, pericoli, arrivi, risposta, cade } from './aiuti.js';
import { SQUADRE } from './scena.js';
import { LATO } from './forme.js';
import { h, icona, bottone } from './ui.js';
import { t, cheFa } from './testi.js';
import { M, salva } from './memoria.js';
import { suona, sveglia } from './suoni.js';
import { vibra } from './telefono.js';
import { coricato, seme, compare } from './app.js';

const fotogramma = () => new Promise((ok) => requestAnimationFrame(ok));
// quello che il rivale dice all'inizio (i), se vince (v), se perde (p): tre versioni a testa, a turno
export const battuta = (cfg, che) => t('b' + cfg.livello + che + (cfg.voce ? cfg.voce + 1 : ''));
const ROSSO = '#C8321F'; export const AVORIO = '#FFFDF6';

export class Tavolo {
  guida = true; // bersagli lontani, rischio e spiegazioni: solo nelle partite, nei rompicapo toglierebbero il gusto
  constructor(scena, radice, { finita, registra, pausa }) {
    this.scena = scena; this.finita = finita; this.registra = registra; this.apriPausa = pausa; this.buf = new Uint8Array(64); this.segni = []; this.vita = 0; this.fase = 'ferma'; this.sel = -1; this.occhio = false; this.coda = [];
    this.radice = h('section.tavolo', {}, this.alto = this.faiAlto(), this.cifre = h('div.cifre'), this.numeri = h('div.numeri'), this.basso = this.faiBasso()); radice.append(this.radice); this.radice.hidden = true;
    this.ascolti = { pointerdown: (e) => this.giu(e), pointermove: (e) => this.muove(e), pointerup: (e) => this.su(e, false), pointercancel: (e) => this.su(e, true) }; for (const n in this.ascolti) scena.canvas.addEventListener(n, this.ascolti[n]);
  }
  butta() { this.esci(); for (const n in this.ascolti) this.scena.canvas.removeEventListener(n, this.ascolti[n]); this.radice.remove(); }
  faiAlto() {
    const g = (q) => h('i.gettone.g' + q), n = (q) => (this['n' + q] = h('b', {}, '0'));
    return h('header.alto', {}, bottone('tondo', icona('pausa'), () => this.apriPausa(), { 'aria-label': t('pausa') }),
      h('div.punteggio', {}, h('div.conto', {}, h('span.lato1', {}, g(1), n(1)), this.giroT = h('span.giro'), h('span.lato2', {}, n(2), this.posto2 = h('span.posto2', {}, g(2)))), h('div.striscia', {}, this.st1 = h('i.s1'), this.st2 = h('i.s2'))),
      this.bOcchio = bottone('tondo', icona('occhio'), () => this.mostraPericoli(!this.occhio), { 'aria-label': t('pericolo'), 'aria-pressed': 'false' }));
  }
  faiBasso() {
    return h('footer.basso', {}, this.dritta = h('div.dritta', { role: 'status' }), this.facce = h('div.facce', { hidden: true }),
      h('div.riga', {}, this.bAnnulla = bottone('lato', [icona('annulla'), h('span', {}, t('annulla'))], () => this.annulla(), { 'aria-label': t('annulla') }), this.mosseT = h('div.resto', {}, this.restoT = h('b'), this.restoP = h('span')), this.bFine = bottone('primo', t('fineTurno'), () => this.fineTurno())));
  }
  // ---------- inizio e fine
  // cfg.caso: il numero da cui escono le scelte del rivale, nuovo a ogni partita e salvato con lei
  async inizia(cfg, mosse = [], aperte = 0) {
    const vita = ++this.vita; this.cfg = cfg; if (cfg.caso === undefined) { cfg.caso = seme(); if (cfg.livello) cfg.voce = M.voce = ((M.voce ?? -1) + 1) % 3; } this.occupato = false; this.esito = null; this.dito = this.colpo = null; this.coda = []; this.scena.finisciSubito(); this.terra = new Terra(cfg.def); this.p = new Partita(this.terra); this.bozza = new Partita(this.terra); this.mosse = []; this.segni = []; this.sel = -1; this.fase = 'ferma'; this.novita = []; this.occhio = false; this.bOcchio?.setAttribute('aria-pressed', 'false'); this.scelto = false; this.dici('');
    const chiuse = mosse.length - Math.max(0, Math.min(mosse.length, aperte | 0)); let chi = 0; mosse.forEach((m, i) => { if (i < chiuse) { this.p.gioca(m); this.p.n = 0; } else { chi ||= this.p.turno; this.segni.push(this.p.n); this.p.gioca(m); } this.mosse.push(m); }); // `aperte`: i rotolamenti del turno lasciato a metà, che si possono ancora annullare
    this.cervello = cfg.livello ? new Cervello(this.terra) : null;
    this.io = cfg.livello ? cfg.io || 1 : chi || this.p.turno; this.radice.hidden = false; this.radice.dataset.tipo = cfg.tipo; this.scena.dopoInquadra = () => { this.mostraNumeri(); this.mostraCifre(); this.cfg.misurato?.(); }; this.scena.simbolo = (c, z) => this.scoppio(c, z);
    this.nuvola?.remove(); this.addio = null; this.alto.style.visibility = ''; clearTimeout(this.timerU); this.capo = 0; this.detteMete = this.ripete = false; this.umoreOra = 'normale'; this.volto = cfg.livello ? volto(cfg.livello, 'normale', 39) : null; this.scena.ospite.umore('normale');
    this.scena.mostra(this.terra, cfg.ambiente, cfg.seme); this.facce.hidden = !this.terra.simboli.some(Boolean); this.mostraFacce(-1); this.preparato?.(); this.misura(); this.scena.allinea(this.p);
    this.aggiorna(); this.reagisce([]); this.mostraCifre(); await this.scena.pausa(260); if (vita !== this.vita) return; if (this.volto && !mosse.length) this.parla(battuta(cfg, 'i')); if (this.segni.length) this.riprende(); else this.prossimo();
  }
  riprende() { this.fase = this.p.turno !== this.io || this.p.finita ? 'conferma' : 'mia'; this.scelto = false; this.aggiorna(); if (this.fase === 'conferma') this.avvisa(); else { if (this.guida && !this.cfg.livello) this.dici(t('tocca' + this.io), 2600); this.seFermo(); } }
  esci() { if (this.radice.hidden) return; this.vita++; this.occupato = false; this.dito = null; this.fase = 'ferma'; this.scena.finisciSubito(); this.scena.velocita = 1; this.togliNumeri(); this.scena.segna([]); this.scena.ospite.siede(0); this.radice.hidden = true; }
  // dove c'è posto il rivale si siede in cima al tavolo, altrimenti la sua faccia sta nella barra
  misura() {
    const a = this.alto.getBoundingClientRect(), b = this.basso.getBoundingClientRect(), { hh: H, w: W } = this.scena, largo = coricato(), m = largo ? { su: 6, giu: 8, sx: a.right + 8, dx: W - b.left + 8 } : { su: a.bottom + 4, giu: H - b.top + 2, lato: 8 }, s = !largo && this.radice.querySelector('.salto')?.getBoundingClientRect();
    this.seduto = this.scena.inquadraCon(m, this.guida && !largo ? this.cfg?.livello : 0); this.posto2?.replaceChildren((!this.seduto && this.volto) || h('i.gettone.g2')); if (this.addio?.foglio.isConnected) this.saluta();
    if (s) { const q = this.scena.punto(this.terra.W / 2 + 0.2, -0.1, -this.terra.H / 2 - 0.21), copre = s.bottom + 6 - q.y; if (copre > 0 && q.x > s.left) this.scena.inquadra({ ...m, su: m.su + copre }); } this.stringiFacce(); this.stringi(); // il vassoio non va sotto «So già giocare»
  }
  // a partita finita il foglio sale da sotto e il tavolo si stringe nel posto che resta, così si vede intero com'è finita. La barra va via: il punteggio è nel foglio.
  // Se ci sta, il rivale saluta dal suo posto; altrimenti si alza e parla dentro il foglio. Se il foglio prende quasi tutto lo schermo, il tavolo resta dov'è
  saluta(foglio = this.addio?.foglio, frase = this.addio?.frase) {
    const chiuso = () => !foglio?.isConnected || !!foglio.closest('[hidden]'); if (chiuso()) return; this.addio = { foglio, frase }; this.nuvola?.remove(); const S = this.scena, o = S.ospite, f = foglio.querySelector('.parla'), bordo = parseFloat(getComputedStyle(this.alto).paddingTop) || 8, vita = this.vita;
    if (f) f.hidden = true; let cima = foglio.offsetTop, px = Math.round(Math.min(130, S.w * 0.34, (cima - bordo) * 0.27)); const nuvola = S.w - px < 420 ? 60 : 8, lui = !!f && this.seduto && px >= 72 && cima - bordo - nuvola - px > 150; // la battuta sta sopra la testa sugli schermi stretti, di fianco sugli altri
    if (f && !lui) { f.hidden = false; cima = foglio.offsetTop; }
    o.copri(this.seduto && !lui); const alza = !coricato() && cima - bordo > 186; this.alto.style.visibility = alza || cima < this.alto.getBoundingClientRect().bottom + 4 ? 'hidden' : ''; if (!alza) return; if (!lui) px = 0;
    const posto = lui ? nuvola + px - 12 : 0; S.sposta({ su: bordo + posto, giu: S.hh - cima + 6, px, posto }).then((si) => { if (si && lui && vita === this.vita && !chiuso()) this.parla(frase, 1e8); });
  }
  scopri() { const S = this.scena, da = S.inquadratura; this.nuvola?.remove(); this.alto.style.visibility = ''; S.ospite.copri(false); this.misura(); if (!coricato()) S.sposta(S.inquadratura, da); }
  salva() { if (this.cfg.salva === false) return; const aperte = this.segni.length; M.partita = this.p.finita && !aperte ? null : { regole: REGOLE, cfg: this.cfg, mosse: [...this.mosse], aperte }; salva(); } // a ogni rotolamento: una telefonata non fa perdere niente
  prossimo() {
    this.p.n = 0; this.segni = []; this.coda = []; this.salva();
    if (this.p.finita) return this.finale();
    if (this.cfg.livello && this.p.turno !== this.io) return this.turnoRivale();
    this.io = this.p.turno; this.fase = 'mia'; this.scelto = false; this.aggiorna(); this.mostraNovita(); if (this.guida && !this.mosse.length) this.dici(this.cfg.livello ? t('cominciTu', this.p.azioni) : t('cominciaP', t(this.io === 1 ? 'blu' : 'arancio'), this.p.azioni), 5000); else if (this.guida && this.p.giro === this.terra.giri - 1) this.dici(this.cfg.livello ? t(this.io === this.terra.comincia ? 'ultimaSua' : 'ultimaTua') : `${t('tocca' + this.io)}. ${t('ultimaPari', t(this.terra.spareggio === 1 ? 'blu' : 'arancio'))}`, 5000); else if (this.guida && !this.cfg.livello) this.dici(this.solita()); if (this.occhio) this.mostraPericoli(true); this.seFermo();
  }
  solita() { return this.guida && this.cfg && !this.cfg.livello && this.fase === 'mia' && !this.segni.length ? t('tocca' + this.io) : ''; } // in due: a chi tocca resta scritto finché non muove
  // tutti i dadi chiusi in un angolo: capita di rado, ma il turno si deve poter chiudere
  seFermo() { if (this.guida && this.fase === 'mia' && !this.p.legali(this.buf)) this.dici(t('nessunaMossa')); }
  // ---------- quadro dei punti
  aggiorna() {
    const p = this.p, [a, b] = p.punti(), tot = this.terra.valore.reduce((x, v, i) => x + (this.terra.acqua[i] ? 0 : v), 0), mio = this.fase === 'mia' || this.fase === 'conferma';
    this.n1.textContent = a; this.n2.textContent = b; this.st1.style.width = (100 * a) / tot + '%'; this.st2.style.width = (100 * b) / tot + '%';
    const giro = Math.min(this.terra.giri, p.giro + (this.fase === 'conferma' && p.turno === this.terra.comincia ? 0 : 1)); this.giroT.textContent = giro === this.terra.giri ? t('ultimoGiro') : t('giro', giro, this.terra.giri); this.giroT.classList.toggle('ultimo', giro === this.terra.giri);
    const chi = mio ? this.io : p.turno; this.radice.dataset.turno = chi; this.radice.classList.toggle('attesa', !mio); this.radice.classList.toggle('finita', this.fase === 'finita');
    const restano = p.finita || this.fase === 'conferma' || (this.fase === 'rivale' && p.turno === this.io) ? 0 : p.azioni; this.restoT.textContent = restano; this.restoP.textContent = t(restano === 1 ? 'rotolamento' : 'rotolamenti'); // anche quelli del rivale, mentre muove
    this.bAnnulla.disabled = !mio || !this.segni.length; this.bFine.disabled = !mio; this.bFine.classList.toggle('pronto', this.fase === 'conferma'); this.bFine.textContent = this.sicuro ? t('chiudoComunque') : t('fineTurno'); this.stringi();
  }
  // l'avviso in basso; quando si toglie, le parole se ne vanno dopo che il fondo è sparito
  dici(x, ms = 0) { clearTimeout(this.timerD); clearTimeout(this.timerV); if (x) this.dritta.textContent = x; else this.timerV = setTimeout(() => { this.dritta.textContent = ''; this.stringi(); }, 200); this.dritta.classList.toggle('c', !!x); this.stringi(); if (ms) this.timerD = setTimeout(() => this.dici(this.solita?.() || ''), ms); }
  // ---------- l'avversario: faccia, umore, battute
  umore(u = 'normale', ms = 0) { if (!this.volto) return; clearTimeout(this.timerU); if (this.umoreOra !== u) { const v = volto(this.cfg.livello, u, 39); this.volto.replaceWith(v); this.volto = v; this.umoreOra = u; this.scena.ospite.umore(u); } if (ms) this.timerU = setTimeout(() => this.umore(this.fase === 'rivale' ? 'pensa' : 'normale'), ms); }
  reagisce(ev) { // un dado battuto, o il vantaggio che passa di mano
    if (!this.volto) return; const b = ev.find((e) => e.t === 'batte'), [a, z] = this.p.punti(), capo = Math.sign(a - z) * (this.io === 1 ? 1 : -1), cambio = capo && this.capo && capo !== this.capo; if (capo) this.capo = capo;
    if (b) this.umore(this.p.di(b.q) === this.io ? 'felice' : 'ahi', 1700); else if (cambio) this.umore(capo > 0 ? 'triste' : 'felice', 1700);
  }
  parla(x, ms = 2600) { // sopra la testa o accanto a lui se è seduto al tavolo, altrimenti dentro la barra: mai sopra i dadi. Dove fra testa e barra c'è poca aria (schermi larghi e corti) va di fianco anche se è un po' stretta: su una riga sopra la testa copriva il punteggio. Solo se di fianco non ci sta proprio resta sopra, e semmai copre un po' la barra
    this.nuvola?.remove(); const n = this.nuvola = h('div.fumetto', {}, x), W = this.scena.w, sotto = coricato(); this.radice.append(n);
    if (this.seduto) { const q = this.scena.ospite.riquadro(), cielo = this.alto.style.visibility ? 0 : this.alto.getBoundingClientRect().bottom, aria = q.su - cielo, sopra = W - q.dx < (aria < 56 ? 170 : 210), stringi = () => { const z = document.createRange(); z.selectNodeContents(n); const s = getComputedStyle(n); n.style.width = Math.ceil(z.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1)) + 1 + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + 'px'; }; n.classList.add(sopra ? 'sopra' : 'accanto'); if (sopra) { Object.assign(n.style, { left: '0px', maxWidth: Math.min(aria > 56 ? 260 : 420, W - 24) + 'px' }); stringi(); Object.assign(n.style, { left: (q.sx + q.dx - n.offsetWidth) / 2 + 'px', top: Math.max(aria > 56 ? cielo + 6 : 8, q.su - n.offsetHeight - 9) + 'px' }); } else Object.assign(n.style, { left: q.dx + 13 + 'px', maxWidth: Math.min(220, W - q.dx - 21) + 'px' }); if (!sopra) stringi(); if (!sopra) n.style.top = Math.max(q.su - 6, (q.su + q.giu) / 2 - n.offsetHeight / 2 + 4) + 'px'; }
    else { const f = this.posto2.getBoundingClientRect(), q = this.posto2.closest('.punteggio').getBoundingClientRect(); n.classList.add(sotto ? 'sotto2' : 'dentro'); Object.assign(n.style, sotto ? { left: q.left + 'px', top: q.bottom + 11 + 'px', width: q.width + 'px' } : { left: q.left + 5 + 'px', top: q.top + 4 + 'px', height: q.height - 8 + 'px', width: f.left - q.left - 12 + 'px' }); if (n.scrollHeight > n.clientHeight || n.scrollWidth > n.clientWidth) n.classList.add('fitta'); if (sotto) for (let z = 0.95; z > 0.6 && n.offsetTop + n.offsetHeight > this.scena.hh - 6; z -= 0.05) n.style.setProperty('--meno', z); }
    setTimeout(() => n.classList.add('svanisce'), ms); setTimeout(() => n.remove(), ms + 260); }
  // ---------- scelta e mossa
  seleziona(k) {
    if (this.sel === k && k >= 0) return; if (this.sel >= 0) this.scena.solleva(this.sel, false); this.sel = k; this.novita = []; this.daSolo = false;
    if (k >= 0) { this.scena.solleva(k, true); this.scena.ospite.guarda(this.p.casella(k)); suona('scelta'); vibra('lieve'); this.scelto = true; } this.mostraFacce(k); this.mostraNumeri();
  }
  // le facce forgiate del dado toccato, anche di quello rivale. Dove ci sono dadi forgiati la riga ha sempre il suo posto: se comparisse solo al tocco, il tavolo si sposterebbe sotto il dito
  mostraFacce(k) {
    if (this.facce.hidden) return; const z = k < 0 ? [] : [1, 2, 3, 4, 5, 6].map((n) => [n, this.terra.simboli[k * 8 + n]]).filter((x) => x[1]); this.facce.dataset.n = z.length; if (k >= 0) this.facce.dataset.sq = this.p.di(k);
    this.facce.replaceChildren(...(z.length ? z.map(([n, f]) => bottone('faccia', [h('b', {}, String(n)), icona('f' + f, 22), h('span', {}, t('f' + f))], () => this.dici(cheFa(f, n, this.p.di(k) !== this.io), 4500), { 'aria-label': `${n}: ${t('f' + f)}` })) : [h('p', {}, t(k < 0 ? 'facceTocca' : 'facceNessuna'))])); this.stringiFacce(); this.stringi();
  }
  // telefono coricato: la colonna dei comandi è alta poco più di trecento punti e deve starci tutta, anche con le scritte grandi. Prima dei tasti resta il disegno, poi dei rotolamenti resta il numero; una frase lunga si stringe un poco, se non basta si allarga verso il tavolo, e per ultimo prende il posto delle facce forgiate finché la si legge
  stringi() {
    const B = this.basso, D = this.dritta, detta = D.classList.contains('c'); if (!detta && D.textContent) return; /* la frase sta svanendo: resta com'era finché non se n'è andata, altrimenti prima di sparire si allunga e salta */
    const L = this.bAnnulla.parentElement, [a, b] = this.bDaCapo ? [this.bAnnulla, this.bDaCapo] : [this.mosseT, this.bAnnulla], sotto = () => b.offsetTop >= a.offsetTop + a.offsetHeight, sta = () => ![detta && D, this.facce].some((e) => e && e.offsetParent && e.offsetTop < 4);
    const prova = (z, larga, sola) => { D.classList.toggle('larga', !!larga); B.classList.toggle('sola', !!sola); B.style.setProperty('--meno', z); return sta(); }; L.classList.remove('corta', 'minima'); D.classList.remove('larga'); B.classList.remove('sola'); B.style.removeProperty('--meno'); if (!coricato() || !B.offsetParent) return;
    if (sotto()) L.classList.add('corta'); if (sotto()) L.classList.add('minima'); if (!sta()) [0.95, 0.9].some((z) => prova(z)) || [1, 0.95, 0.9, 0.85, 0.8, 0.75].some((z) => prova(z, detta)) || [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6].some((z) => prova(z, detta, detta));
  }
  stringiFacce() { const F = this.facce, a = F.firstElementChild; F.classList.remove('stretto'); if (a && a.getBoundingClientRect().left < F.getBoundingClientRect().left - 0.5) F.classList.add('stretto'); } // se i nomi non ci stanno restano numero e simbolo: con le scritte grandi, o su uno schermo stretto
  scoppio(c, z) { const a = this.scena.proietta(c, LATO + 0.35), grande = z === 'unoSei', fs = Math.max(21, Math.min(38, this.scena.passoSchermo() * 0.36)); if (grande) a.x = Math.max(fs * 3.5, Math.min(this.scena.w - fs * 3.5, a.x)); const e = h(grande ? 'div.scoppio.grande' : 'div.scoppio', { style: { left: a.x + 'px', top: a.y + 'px', ...(grande && { fontSize: fs + 'px' }) } }, grande ? t('unoSei') : icona('f' + z, 26)); this.radice.append(e); setTimeout(() => e.remove(), grande ? 1500 : 1000); }
  legale(k, d) { const n = this.p.legali(this.buf); return this.buf.subarray(0, n).includes(k * 4 + d); }
  async fai(k, d) {
    if (this.occupato) this.accoda([k, d]); if (this.occupato || this.fase !== 'mia') return false;
    if (!this.legale(k, d)) { this.perche(k, d); return false; }
    const vita = this.vita, ev = [], p = this.p; this.occupato = true; this.sicuro = false; this.segni.push(p.n); p.gioca(k * 4 + d, ev); this.mosse.push(k * 4 + d); this.salva(); this.togliNumeri(); this.togliCifre(ev); this.scena.segna([]); this.dici(this.solita?.());
    const chiuso = p.turno !== this.io || p.finita; if (chiuso) this.fase = 'conferma'; this.aggiorna();
    const visto = this.scena.racconta(ev, p); this.reagisce(ev); await visto; if (vita !== this.vita) return true; vibra(ev.some((e) => e.t === 'batte') ? 'forte' : ev.some((e) => e.t === 'conquista') ? 'medio' : 'lieve');
    this.occupato = false; this.mostraCifre(); if (!chiuso) this.spiegaSotto(k); if (this.dopoMossa?.(ev)) { this.coda = []; return true; }
    if (chiuso) { if (this.sel >= 0) { this.scena.solleva(this.sel, false); this.sel = -1; } if (this.sbriga()) return true; if (M.auto && !p.finita && this.cfg.livello) { await this.scena.pausa(320); if (vita === this.vita && this.fase === 'conferma') this.fineTurno(); } else { if (this.occhio) this.mostraPericoli(true); this.avvisa(); } return true; }
    if (this.sel === k) { this.scena.abbassa([this.scena.pose[k]]); this.scena.solleva(k, true); this.daSolo = true; }
    this.mostraNumeri(); if (!this.sbriga()) this.seFermo(); return true;
  }
  // ---------- in fretta o con calma, gli stessi gesti fanno le stesse cose
  // Ciò che si chiede mentre un dado rotola si mette in fila e si fa nello stesso ordine: [dado, direzione] (-1 se si chiedeva solo di scegliere il dado), o il nome di un tasto
  accoda(x) {
    const L = this.coda, via = (che) => { while (L.length && che(L.at(-1))) L.pop(); }, fine = (y) => y === 'fineTurno', scelta = (y) => y[1] === -1;
    if (fine(x)) { if (!fine(L.at(-1))) L.push(x); return; } // aspetta anche la strada cominciata
    if (typeof x !== 'string') { const { q } = this.previsto(); if (q.turno !== this.io || q.finita) return; via((y) => fine(y) || scelta(y)); } // chi tocca un dado dopo «Fine turno» ha cambiato idea
    else { // «Annulla» toglie l'ultimo passo chiesto: se è ancora in fila non parte nemmeno, se no torna indietro quello in corso. «Da capo» toglie tutto
      this.premuto = performance.now(); via((y) => x === 'daCapo' || fine(y) || scelta(y)); const y = L.at(-1); if (y && typeof y !== 'string') { L.pop(); x = [y[0], -1]; }
    }
    this.inStrada = false; L.push(x);
  }
  // il tavolo come sarà (q) e il dado che sarà scelto (K) quando la fila è finita: chi tocca in fretta pensa già a quello
  previsto() {
    let K = this.sel; if (!this.occupato) return { q: this.p, K }; const q = this.bozza.copia(this.p), S = [...this.segni], F = [...this.mosse];
    for (const x of this.coda) {
      if (x === 'annulla') { if (S.length) { q.annulla(S.pop()); K = F.pop() >> 2; } } else if (x === 'daCapo') { q.annulla(0); S.length = F.length = 0; K = this.terra.dA === 1 ? 0 : -1; }
      else if (x !== 'fineTurno') { K = x[0]; const m = K * 4 + x[1]; if (x[1] >= 0 && this.buf.subarray(0, q.legali(this.buf)).includes(m)) { S.push(q.n); F.push(m); q.gioca(m); } }
    } return { q, K };
  }
  // appena un dado si ferma si fa ciò che è in fila, finché qualcosa non rotola di nuovo. Vero se si è mosso qualcosa o è scattato un tasto
  sbriga() {
    let tasto = false; while (this.coda.length && !this.occupato && !(this.inStrada && this.coda[0] === 'fineTurno')) { const x = this.coda.shift(); if (typeof x === 'string') { tasto = true; this[x](true); } else { if (this.sel !== x[0]) this.seleziona(x[0]); if (x[1] >= 0) this.avanti(...x); } }
    if (!this.occupato && this.dito) this.trascina(); return tasto || this.occupato;
  }
  // un tasto che rimette i dadi a posto toglie il dado dal dito, a meno che il dito non si sia posato dopo il tasto: allora è già il gesto seguente
  sgancia(inFila) { const D = this.dito; if (!inFila || !(D?.t > this.premuto)) this.dito = null; else if (D.k >= 0) D.da = this.p.casella(D.k); }
  // una mossa chiesta prima: se intanto un dito si è posato su quel dado, il punto di presa lo segue. Senza, il dado crederebbe di dover tornare dal dito
  avanti(k, d) { const r = this.fai(k, d); if (this.dito?.k === k) this.dito.da = this.p.casella(k); return r; }
  // un tocco su un bersaglio lontano: la strada è già calcolata, un passo dopo l'altro (ognuno si può annullare)
  async segui(k, via) { const vita = this.vita; this.inStrada = true; for (let i = 0; i < via.length; i++) { this.inStrada = i < via.length - 1; if (!(await this.avanti(k, via[i])) || vita !== this.vita || (i < via.length - 1 && !this.inStrada)) break; } this.inStrada = false; }
  // che cosa c'è sulla casella toccata e che numero serve per prenderla
  descrivi(c) {
    if (c < 0 || !this.guida) return ''; const p = this.p, w = p.padrone(c), citta = this.terra.mura[c]; if (!w) return citta ? t('tipo_duna') : ''; const n = cade(p, c), o = t('oppure'); if (!n.length) { const v = p.sopra(p.occ[c]); return v === 6 ? t('cadeSei') : t('cadeDado', v); } const L = n.length > 1 ? n.slice(0, -1).join(', ') + o + n.at(-1) : String(n[0]);
    return t('cade', t(citta ? 'cittaN' : p.segni(c) & 1 ? 'paeseMura' : 'paeseN', p.numero(c)), L);
  }
  perche(k, d) { // spiega in tre parole perché non si può
    const a = anteprima(this.p, k, d); suona('no'); vibra('lieve'); const c = this.p.casella(k), W = this.terra.W, x = (c % W) + [0, 1, 0, -1][d], y = ((c / W) | 0) + [-1, 0, 1, 0][d];
    this.dici(!a ? (x >= 0 && y >= 0 && x < W && y < this.terra.H ? t('acqua') : '') : a.tipo === 'mio' ? t('tuoDado') : a.contro === 6 ? t('serveSei') : t('serve', a.contro), 2200);
  }
  async torna(k, d) {
    const vita = this.vita, S = this.scena, { c, o } = S.pose[k]; this.occupato = true; this.sicuro = false; this.mosse.pop(); this.p.annulla(this.segni.pop()); this.salva(); this.fase = 'mia'; this.togliNumeri(); S.segna([]); this.dici(this.solita?.());
    S.abbassa(); S.allinea(this.p); S.riporta(k, c, o); suona('rotola'); await S.rotola(k, this.p.casella(k), d, this.p.verso(k), 150); if (vita !== this.vita) return;
    this.occupato = false; S.allinea(this.p); this.dopoRitorno(k); this.sbriga();
  }
  dopoRitorno(k) { this.sel = -1; this.mostraCifre(); this.aggiorna(); this.capo = 0; this.umore(); this.reagisce([]); this.seleziona(k); this.daSolo = true; this.dopoAnnulla?.(); }
  annulla(inFila) {
    if (this.occupato) return this.accoda('annulla'); if (!this.segni.length || (this.fase !== 'mia' && this.fase !== 'conferma')) return; const k = this.mosse.pop() >> 2; this.p.annulla(this.segni.pop()); this.sgancia(inFila); this.salva(); this.fase = 'mia'; this.sicuro = false; suona('tasto'); this.scena.segna([]); this.dici(this.solita?.());
    this.scena.abbassa(); this.scena.allinea(this.p); this.dopoRitorno(k);
  }
  fineTurno() {
    if (this.occupato) return this.accoda('fineTurno'); if (this.fase === 'mia') { if (!this.sicuro && this.p.legali(this.buf)) { this.sicuro = true; this.dici(this.p.azioni === 1 ? t('restaUno') : t('restano', this.p.azioni), 3500); this.aggiorna(); compare(); clearTimeout(this.timerS); this.timerS = setTimeout(() => { if (this.sicuro) { this.sicuro = false; this.aggiorna(); } }, 3500); return; } this.p.gioca(PASSA); this.mosse.push(PASSA); } else if (this.fase !== 'conferma') return;
    this.sicuro = false; this.dito = null; suona('tasto'); this.seleziona(-1); this.togliNumeri(); this.scena.segna([]); this.dici(''); this.fase = 'ferma'; this.prossimo(); if (!this.cfg.livello) compare(); /* in due: il secondo colpo dello stesso dito non è già dell'altro */
  }
  // turno completo: quanto si lascia prendere; alla fine, se basta per vincere
  avvisa() {
    if (!this.guida) return; const p = this.p, [a, b] = p.punti(), mio = this.io === 1 ? [a, b] : [b, a];
    if (p.finita) return this.dici(t((mio[0] === mio[1] ? 'pari' : 'finisce') + (p.vincitore() === this.io ? 'Bene' : 'Male'), ...mio));
    const r = risposta(p), ultimo = p.giro === this.terra.giri - 1 && p.turno !== this.terra.comincia; // dopo questo turno la partita è finita
    if (ultimo) { const [suoi, miei] = r.meglio; return this.dici(suoi > miei || (suoi === miei && this.terra.spareggio !== this.io) ? t('puoArrivare', suoi, miei) : t('nonArriva')); }
    this.dici(r.toglie > 1 ? t('rischi', r.toglie) : t(r.toglie ? 'rischiUno' : 'nonRischi'));
  }
  // ---------- numeri in anteprima
  togliNumeri() { this.numeri.replaceChildren(); this.nn = this.mete = null; } // via anche i bersagli lontani: la strada valeva da dov'era il dado
  mostraNumeri() {
    if (this.fase !== 'mia' || this.sel < 0 || this.occupato || this.inStrada) { this.togliNumeri(); if (this.fase === 'mia' && !this.occhio && !this.novita.length) this.scena.segna([]); return; }
    const col = SQUADRE[this.io].ui, segni = [{ c: this.p.casella(this.sel), colore: AVORIO }], el = [], passo = this.scena.passoSchermo(), u = Math.max(26, Math.min(passo * 0.62, 30 + passo * 0.26));
    for (let d = 0; d < 4; d++) { const a = anteprima(this.p, this.sel, d); if (!a || a.tipo === 'mio' || (a.tipo === 'niente' && this.cfg.lezione === 0)) continue; /* nella prima lezione due numeri sulla stessa casella confondono */
      const nemico = this.p.occ[a.c] >= 0, pt = this.gettone(a.c), forte = a.tipo === 'conquista' || a.tipo === 'batte'; if (a.tipo !== 'niente' && a.tipo !== 'chiuso') segni.push({ c: a.c, colore: forte ? col : AVORIO, forza: 0.95 });
      el.push(h('span.num.' + (a.tipo === 'chiuso' ? 'vietato' : a.tipo) + (a.z ? '.forgiata' : ''), { style: { left: pt.x + 'px', top: pt.y + 'px', width: u + 'px', height: u + 'px', fontSize: u * 0.6 + 'px' } }, a.z ? [String(a.n), icona('f' + a.z, u * 0.42)] : String(a.n))); if (nemico || this.p.padrone(a.c)) el.push(this.cifra(a.c)); }
    const qui = this.p.casella(this.sel), vicine = [0, 1, 2, 3].map((d) => this.terra.vicini[qui * 4 + d]); this.mete = this.guida ? new Map([...arrivi(this.p, this.sel)].filter(([c, m]) => m.presa && c !== qui && !vicine.includes(c))) : null;
    if (this.mete) for (const [c, m] of this.mete) { const pt = this.gettone(c); el.push(this.cifra(c)); segni.push({ c, colore: col }); el.push(h('span.num.conquista.meta', { style: { left: pt.x + 'px', top: pt.y + 'px', width: u + 'px', height: u + 'px', fontSize: u * 0.6 + 'px' } }, String(m.n))); }
    this.numeri.dataset.sq = this.io; this.numeri.replaceChildren(...el); this.scena.segna(segni);
    if (this.mete?.size && !this.detteMete && (M.saMete || 0) < 2) { this.detteMete = true; M.saMete = (M.saMete || 0) + 1; salva(); this.dici(t('saMete'), 6500); } // le prime due partite lo si dice
  }
  // il numero che uscirebbe sta un po' in basso a sinistra: in alto a destra resta leggibile quello da battere. Se davanti c'è un dado sale, per non coprirne la faccia
  gettone(c) { const a = this.scena.proietta(c, this.p.occ[c] >= 0 ? LATO + 0.12 : 0.16), u = this.scena.passoSchermo(), dado = this.p.occ[this.terra.vicini[c * 4 + 2]] >= 0; return { x: a.x - u * 0.09, y: a.y + u * (dado ? -0.09 : 0.08) }; }
  // cartellino con il numero da battere: del dado, se ce n'è uno sopra, altrimenti del paese
  cifra(c) { const p = this.p, q = p.occ[c], u = this.scena.passoSchermo(), a = this.scena.proietta(c, q >= 0 ? LATO + 0.12 : 0.05); return this.cartellino(q >= 0 ? p.sopra(q) : p.numero(c), q >= 0 ? p.di(q) : p.padrone(c), a.x + u * 0.34, a.y - u * 0.29, c); }
  cartellino(n, w, x, y, c) { return h('span.cif.s' + w, { 'data-c': c, style: { left: x + 'px', top: y + 'px', fontSize: this.corpo() + 'px' } }, String(n)); }
  corpo() { return Math.max(13, Math.min(24, this.scena.passoSchermo() * 0.2)); }
  // su ogni paese il suo numero; sotto un dado, al piede, solo quando è diverso da quello del dado
  mostraCifre() {
    if (!this.p || this.radice.hidden) return; const el = [], p = this.p, u = this.scena.passoSchermo(); if (this.scena.inMoto || u < 34) { this.cifre.replaceChildren(); return; } // mentre il tavolo si sposta, o quando è rimpicciolito sopra il risultato, bastano i colori
    for (let c = 0; c < this.terra.N; c++) { const w = p.padrone(c), q = p.occ[c]; if (!w) continue; if (q < 0) { if (M.numeri) el.push(this.cifra(c)); } else if (p.numero(c) !== p.sopra(q) && !(this.addio?.foglio.isConnected && !this.addio.foglio.closest('[hidden]'))) { const a = this.scena.proietta(c, 0.05), y = this.piede(c, a.y + u * 0.3); el.push(this.cartellino(p.numero(c), w, this.accanto(c, a.x + u * 0.36, y), y, c)); } }
    this.cifre.replaceChildren(...el);
  }
  // Il cartellino al piede di un dado non deve finire sulla faccia del dado davanti (il 2 del paese si leggeva stampato sopra un 6), né addosso al numero del paese
  // davanti: se lì c'è qualcosa sale quanto basta, e resta sul dado suo. Il dado davanti si conta come se fosse sollevato, perché può essere quello scelto
  piede(c, y) {
    const S = this.scena, p = this.p, j = this.terra.vicini[c * 4 + 2], alto = this.corpo() * 0.7 + 1; if (j < 0) return y;
    if (p.occ[j] >= 0) return Math.min(y, S.punto(S.X(j), S.altezza(j) + LATO + 0.13, S.Z(j) - LATO / 2).y - alto);
    return p.padrone(j) ? Math.min(y, S.proietta(j, 0.05).y - S.passoSchermo() * 0.29 - 2 * alto) : y;
  }
  // salendo copriva il punto in basso a destra della faccia (un 3 si leggeva 2): se ci arriva, gli si mette accanto
  accanto(c, x, y) {
    const S = this.scena, m = this.corpo() * 0.7, su = S.altezza(c) + LATO, X = S.X(c), Z = S.Z(c); return y - m < S.punto(X + 0.2, su, Z + 0.28).y ? Math.max(x, S.punto(X + 0.28, su, Z + 0.2).x + m) : x;
  }
  togliCifre(ev) { // i numeri che stanno per cambiare, e quelli sulla strada di un dado che vola via
    const via = new Set(ev.flatMap((e) => [e.c, e.a])), b = ev.find((e) => e.t === 'batte'), u = this.scena.passoSchermo() * 0.72, L = b ? this.scena.passaggio(b.da, b.a, ev.some((e) => e.t === 'rotola' && e.n === 1)) : [];
    for (const e of [...this.cifre.children]) { const x = parseFloat(e.style.left), y = parseFloat(e.style.top); if (via.has(+e.dataset.c) || L.some((q) => Math.hypot(q.x - x, q.y - y) < u)) e.remove(); }
  }
  // le prime due volte che sotto un proprio dado resta un numero diverso, si dice che cos'è il cartellino
  spiegaSotto(k) { const c = this.p.casella(k), n = this.p.numero(c); if (!this.guida || (M.saSotto || 0) > 1 || !this.p.padrone(c) || n === this.p.sopra(k)) return; M.saSotto = (M.saSotto || 0) + 1; salva(); this.dici(t('sottoDado', n), 5000); }
  mostraNovita() { if (this.novita.length) this.scena.segna(this.novita.slice(0, 12).map((c) => ({ c, colore: SQUADRE[3 - this.io].ui, forza: 0.8 }))); else this.scena.segna([]); }
  mostraPericoli(si) {
    this.occhio = si; this.bOcchio.setAttribute('aria-pressed', String(si)); if (this.fase !== 'mia' && this.fase !== 'conferma') return; if (!si) { this.dici(''); this.mostraNumeri(); return; }
    if (this.sel >= 0) this.seleziona(-1); const m = pericoli(this.p, this.io); this.scena.segna([...m.keys()].map((c) => ({ c, colore: ROSSO }))); this.dici(m.size ? t('pericoloT') : t('nessunPericolo'), 4200);
  }
  // ---------- dito
  tocca() { return this.fase === 'mia' || (this.occupato && this.coda.includes('annulla')); } // tocca a me, o toccherà a me appena torna indietro l'ultimo rotolamento
  giu(e) {
    sveglia(); this.nuvola?.remove(); if (this.radice.hidden) return; if (this.fase === 'rivale' || this.ripete) { this.scena.velocita = 5; return; } if (!this.tocca()) return;
    const r = this.scena.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, q = this.scena.tocca(x, y); if (this.occupato && q.casella >= 0 && (q.dado < 0 || this.scena.pose[q.dado].vola)) q.dado = this.previsto().q.occ[q.casella]; /* il dado sta arrivando proprio lì */ const mio = q.dado >= 0 && this.p.di(q.dado) === this.io; if (this.occhio) { this.occhio = false; this.bOcchio.setAttribute('aria-pressed', 'false'); this.scena.segna([]); this.dici(''); }
    if (this.seduto && q.dado < 0 && q.casella < 0) { const f = this.scena.ospite.riquadro(); if (x > f.sx && x < f.dx && y > f.su && y < f.giu) { this.umore('ahi', 700); this.parla(t('l' + this.cfg.livello), 1500); return; } }
    const terra = this.scena.terraSotto(x, y); this.dito = { id: e.pointerId, t: e.timeStamp, x, y, ...q, k: mio ? q.dado : -1, era: mio && this.sel === q.dado && !this.daSolo && !this.occupato, nato: this.occupato, mosso: false, terra, giu: terra, da: mio ? this.p.casella(q.dado) : -1 }; // `da`: la casella dove il dado si fermerà, non dove si vede adesso
    if (mio && !this.occupato) this.seleziona(q.dado); try { this.scena.canvas.setPointerCapture(e.pointerId); } catch { /* evento finto nelle prove */ }
  }
  muove(e) { const D = this.dito; if (!D || D.id !== e.pointerId || D.k < 0) return; const r = this.scena.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!D.mosso && Math.hypot(x - D.x, y - D.y) < 14) return; D.mosso = true; D.terra = this.scena.terraSotto(x, y); this.trascina(); }
  trascina() { // il dado segue il dito, una casella alla volta; se il dito torna indietro, il passo si disfa
    const D = this.dito; if (!D || !D.mosso || D.k < 0 || this.occupato || (this.fase !== 'mia' && !(this.fase === 'conferma' && D.passi?.length))) return; const d = this.versoDito(D); if (d < 0) { D.fermo = -1; return; }
    if (D.passi?.length && d === (D.passi.at(-1) ^ 2)) { D.passi.pop(); this.torna(D.k, d); return; } if (this.fase !== 'mia' || D.fermo === d) return; if (!this.legale(D.k, d)) { D.fermo = d; this.perche(D.k, d); return; } if (this.sel !== D.k) this.seleziona(D.k); (D.passi ||= []).push(d); this.inStrada = false; this.fai(D.k, d);
  }
  // dove porta il dito, contando dalla casella del dado: -1 se non è andato abbastanza lontano
  versoDito(D) { const S = this.scena, c = this.p.casella(D.k), dx = D.terra.x - D.giu.x + S.X(D.da) - S.X(c), dz = D.terra.z - D.giu.z + S.Z(D.da) - S.Z(c); return Math.max(Math.abs(dx), Math.abs(dz)) < 0.52 ? -1 : Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0; }
  su(e, annullato) {
    const D = this.dito; if (!D || D.id !== e.pointerId) return; this.dito = null; if (annullato || !this.tocca()) return;
    if (D.mosso) { this.colpo = null; if (D.nato && this.occupato && !D.passi) { const d = this.versoDito(D); if (d >= 0) this.accoda([D.k, d]); } return; } // un trascinamento intero fatto mentre il dado di prima rotola ancora: si fa appena si ferma. Il resto di un trascinamento lungo invece no: ogni passo costa
    if (D.k < 0) { const r = this.scena.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, f = this.scena.tocca(x, y); if (Math.hypot(x - D.x, y - D.y) >= 14 && f.casella !== D.casella && (f.dado < 0 || f.dado !== D.dado)) return; } // il dito è scivolato altrove: non era un tocco
    const z = this.colpo; this.colpo = D; if (this.occupato && z && (D.t - z.t) * this.scena.fretta < 350 && Math.hypot(D.x - z.x, D.y - z.y) < 14) return; // lo stesso colpo dato due volte: il secondo cadrebbe su ciò che sta dietro al dado appena battuto
    const solo = !this.guida && this.terra.dA === 1, { q: P, K } = this.previsto(); if (D.k >= 0) { this.daSolo = false; if (D.nato && D.k !== K) { if (this.occupato) this.accoda([D.k, -1]); else this.seleziona(D.k); } else if (D.era && !solo) this.seleziona(-1); return; } if (K < 0) { if (D.dado >= 0 && this.guida && !this.cfg.livello) { this.mostraFacce(D.dado); this.dici(t('tocca' + this.io), 2600); return; } if (D.dado >= 0 && this.terra.simboli.subarray(D.dado * 8, D.dado * 8 + 8).some(Boolean)) { this.mostraFacce(D.dado); return; } if (!this.occupato) this.dici(this.descrivi(D.casella) || t('toccaDado'), 2600); return; }
    const c = P.casella(K), W = this.terra.W, verso = (j) => { for (let d = 0; d < 4; d++) { const x = (c % W) + [0, 1, 0, -1][d], y = ((c / W) | 0) + [-1, 0, 1, 0][d]; if (x >= 0 && y >= 0 && x < W && y < this.terra.H && y * W + x === j) return d; } return -1; };
    let d = D.dado >= 0 ? verso(P.casella(D.dado)) : -1; if (d < 0 && D.casella >= 0) d = verso(D.casella); const meta = this.mete?.get(D.dado >= 0 ? P.casella(D.dado) : D.casella); if (d >= 0) this.fai(K, d); else if (meta) this.segui(K, meta.via); else if (D.casella === c) solo || this.occupato || this.seleziona(-1); else this.dici(this.descrivi(D.casella) || t(this.mete?.size ? 'lontanoMete' : 'lontano'), 2600);
  }
  // ---------- turno del computer
  async turnoRivale() {
    const vita = this.vita; this.fase = 'rivale'; this.novita = []; this.aggiorna(); if (this.umoreOra === 'normale') this.umore('pensa'); const prima = !this.mosse.length; this.dici(prima ? t('cominciaLui', t('il' + this.cfg.livello)) : t('pensa')); this.r = caso(this.cfg.caso * 31 + this.mosse.length); const t0 = performance.now(), g = turnoComputer(this.cervello, this.p.s, this.cfg.livello, this.r); let x;
    do { const q = performance.now(); do x = g.next(); while (!x.done && performance.now() - q < 9); if (!x.done) await fotogramma(); if (vita !== this.vita) return; } while (!x.done);
    this.pensato = performance.now() - t0; const resto = 380 - this.pensato; if (resto > 0) await this.scena.pausa(resto); if (vita !== this.vita) return; if (!prima) this.dici(this.mosse.length < 20 ? t('accelera') : t('muove'));
    for (const m of x.value) { const ev = []; this.p.gioca(m, ev); this.mosse.push(m); this.togliCifre(ev); this.aggiorna(); const visto = this.scena.racconta(ev, this.p, 285); this.reagisce(ev); await visto; if (vita !== this.vita) return; this.mostraCifre(); for (const e of ev) if (e.t === 'conquista' && !this.novita.includes(e.c)) this.novita.push(e.c); if (ev.some((e) => e.t === 'batte')) vibra('medio'); await this.scena.pausa(this.scena.riduci ? 420 : 130); if (vita !== this.vita) return; }
    this.scena.velocita = 1; this.dici(''); if (this.umoreOra === 'pensa') this.umore(); this.prossimo();
  }
  async finale() { // prima si segna il risultato, poi si festeggia: chi chiude il gioco durante la festa non perde la vittoria
    const vita = this.vita, v = this.p.vincitore(), e = { vince: v, mio: !this.cfg.livello || v === this.io, punti: this.p.punti(), p: this.p, cfg: this.cfg, mosse: this.mosse }; this.registra?.(e); this.fase = 'finita'; this.aggiorna(); this.dici(''); this.scena.segna([]); suona(e.mio ? 'vittoria' : 'sconfitta'); if (e.mio) vibra('esito'); this.umore(e.mio ? 'triste' : 'felice'); await this.scena.festa(v); if (vita === this.vita) this.finita(this.esito = e);
  }
}
export { LIBERI };
