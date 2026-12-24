// Una partita sullo schermo: tocchi, numeri in anteprima, annulla, turno del computer, fine.
import { volto } from './volti.js';
import { Terra, Partita, PASSA, LIBERI, REGOLE, caso } from './regole.js';
import { Cervello, turnoComputer } from './cervello.js';
import { anteprima, pericoli, arrivi, risposta, cade } from './aiuti.js';
import { SQUADRE } from './scena.js';
import { LATO } from './forme.js';
import { h, icona, bottone } from './ui.js';
import { t } from './testi.js';
import { M, salva } from './memoria.js';
import { suona, sveglia } from './suoni.js';
import { vibra } from './telefono.js';
import { coricato } from './app.js';

const fotogramma = () => new Promise((ok) => requestAnimationFrame(ok));
const ROSSO = '#C8321F', AVORIO = '#FFFDF6';

export class Tavolo {
  guida = true; // bersagli lontani, rischio e spiegazioni: solo nelle partite, nei rompicapo toglierebbero il gusto
  constructor(scena, radice, { finita, registra, pausa }) {
    this.scena = scena; this.finita = finita; this.registra = registra; this.apriPausa = pausa; this.buf = new Uint8Array(64); this.segni = []; this.vita = 0; this.fase = 'ferma'; this.sel = -1; this.occhio = false;
    this.radice = h('section.tavolo', {}, this.alto = this.faiAlto(), this.cifre = h('div.cifre'), this.numeri = h('div.numeri'), this.basso = this.faiBasso()); radice.append(this.radice); this.radice.hidden = true;
    this.ascolti = { pointerdown: (e) => this.giu(e), pointermove: (e) => this.muove(e), pointerup: (e) => this.su(e, false), pointercancel: (e) => this.su(e, true) }; for (const n in this.ascolti) scena.canvas.addEventListener(n, this.ascolti[n]);
  }
  butta() { this.esci(); for (const n in this.ascolti) this.scena.canvas.removeEventListener(n, this.ascolti[n]); this.radice.remove(); }
  faiAlto() {
    const g = (q) => h('i.gettone.g' + q), n = (q) => (this['n' + q] = h('b', {}, '0'));
    return h('header.alto', {}, bottone('tondo', icona('pausa'), () => this.apriPausa(), { 'aria-label': t('pausa') }),
      h('div.punteggio', {}, h('div.conto', {}, h('span.lato1', {}, g(1), n(1), this.stella1 = h('em', {}, '★')), this.giroT = h('span.giro'), h('span.lato2', {}, this.stella2 = h('em', {}, '★'), n(2), this.posto2 = h('span.posto2', {}, g(2)))), h('div.striscia', {}, this.st1 = h('i.s1'), this.st2 = h('i.s2'))),
      this.bOcchio = bottone('tondo', icona('occhio'), () => this.mostraPericoli(!this.occhio), { 'aria-label': t('pericolo'), 'aria-pressed': 'false' }));
  }
  faiBasso() {
    return h('footer.basso', {}, this.dritta = h('div.dritta', { role: 'status' }), this.facce = h('div.facce', { hidden: true }),
      h('div.riga', {}, this.bAnnulla = bottone('lato', [icona('annulla'), h('span', {}, t('annulla'))], () => this.annulla()), this.mosseT = h('div.mosse'), this.bFine = bottone('primo', t('fineTurno'), () => this.fineTurno())));
  }
  // ---------- inizio e fine
  async inizia(cfg, mosse = []) {
    const vita = ++this.vita; this.cfg = cfg; this.occupato = false; this.dito = this.coda = null; this.scena.finisciSubito(); this.terra = new Terra(cfg.def); this.p = new Partita(this.terra); this.mosse = []; this.segni = []; this.sel = -1; this.fase = 'ferma'; this.novita = []; this.occhio = false; this.bOcchio?.setAttribute('aria-pressed', 'false'); this.scelto = false; this.dici('');
    for (const m of mosse) { this.p.gioca(m); this.p.n = 0; this.mosse.push(m); }
    this.r = caso((cfg.seme || 1) * 31 + this.mosse.length); this.cervello = cfg.livello ? new Cervello(this.terra) : null;
    this.io = cfg.livello ? cfg.io || 1 : this.p.turno; this.radice.hidden = false; this.radice.dataset.tipo = cfg.tipo; this.scena.dopoInquadra = () => { this.mostraNumeri(); this.mostraCifre(); this.cfg.misurato?.(); }; this.scena.simbolo = (c, z) => this.scoppio(c, z);
    this.nuvola?.remove(); clearTimeout(this.timerU); this.capo = 0; this.detteMete = false; this.umoreOra = 'normale'; this.volto = cfg.livello ? volto(cfg.livello, 'normale', 34) : null; this.posto2?.replaceChildren(this.volto || h('i.gettone.g2'));
    this.scena.mostra(this.terra, cfg.ambiente, cfg.seme); this.facce.hidden = !this.terra.simboli.some(Boolean); this.mostraFacce(-1); this.preparato?.(); this.misura(); this.scena.allinea(this.p);
    this.aggiorna(); this.reagisce([]); this.mostraCifre(); await this.scena.pausa(260); if (vita !== this.vita) return; if (this.volto && !mosse.length) this.parla(t('b' + cfg.livello + 'i')); this.prossimo();
  }
  esci() { if (this.radice.hidden) return; this.vita++; this.occupato = false; this.dito = null; this.fase = 'ferma'; this.scena.finisciSubito(); this.scena.velocita = 1; this.togliNumeri(); this.scena.segna([]); this.radice.hidden = true; }
  misura() { const a = this.alto.getBoundingClientRect(), b = this.basso.getBoundingClientRect(), { hh: H, w: W } = this.scena; this.scena.inquadra(coricato() ? { su: 6, giu: 8, sx: a.right + 8, dx: W - b.left + 8 } : { su: a.bottom + 4, giu: H - b.top + 2, lato: 8 }); }
  salva() { if (this.cfg.salva === false) return; M.partita = this.p.finita ? null : { regole: REGOLE, cfg: this.cfg, mosse: [...this.mosse] }; salva(); }
  prossimo() {
    this.p.n = 0; this.segni = []; this.salva();
    if (this.p.finita) return this.finale();
    if (this.cfg.livello && this.p.turno !== this.io) return this.turnoRivale();
    this.io = this.p.turno; this.fase = 'mia'; this.scelto = false; this.aggiorna(); this.mostraNovita(); if (this.guida && this.p.giro === this.terra.giri - 1) this.dici(t(this.io === this.terra.comincia ? 'ultimaSua' : 'ultimaTua'), 4500); if (this.occhio) this.mostraPericoli(true); this.seFermo();
  }
  // tutti i dadi chiusi in un angolo: capita di rado, ma il turno si deve poter chiudere
  seFermo() { if (this.guida && this.fase === 'mia' && !this.p.legali(this.buf)) this.dici(t('nessunaMossa')); }
  preparato() { this.stella1.hidden = this.terra.spareggio !== 1; this.stella2.hidden = this.terra.spareggio !== 2; }
  // ---------- quadro dei punti
  aggiorna() {
    const p = this.p, [a, b] = p.punti(), tot = this.terra.valore.reduce((x, v, i) => x + (this.terra.acqua[i] ? 0 : v), 0), mio = this.fase === 'mia' || this.fase === 'conferma';
    this.n1.textContent = a; this.n2.textContent = b; this.st1.style.width = (100 * a) / tot + '%'; this.st2.style.width = (100 * b) / tot + '%';
    const giro = Math.min(this.terra.giri, p.giro + (this.fase === 'conferma' && p.turno === this.terra.comincia ? 0 : 1)); this.giroT.textContent = giro === this.terra.giri ? t('ultimoGiro') : t('giro', giro, this.terra.giri); this.giroT.classList.toggle('ultimo', giro === this.terra.giri);
    const chi = mio ? this.io : p.turno; this.radice.dataset.turno = chi; this.radice.classList.toggle('attesa', !mio);
    const restano = this.fase === 'mia' ? p.azioni : 0, di = Math.max(this.terra.azioni, this.mosseDi || 0, restano); if (this.fase === 'mia' && !this.segni.length) this.mosseDi = restano; this.mosseT.replaceChildren(...Array.from({ length: Math.max(this.mosseDi || this.terra.azioni, 0) }, (_, i) => h('i' + (i < restano ? '.piena' : ''))));
    void di; this.bAnnulla.disabled = !mio || !this.segni.length; this.bFine.disabled = !mio; this.bFine.classList.toggle('pronto', this.fase === 'conferma'); this.bFine.textContent = this.sicuro ? t('chiudoComunque') : t('fineTurno');
  }
  dici(x, ms = 0) { clearTimeout(this.timerD); this.dritta.textContent = x || ''; this.dritta.classList.toggle('c', !!x); if (ms) this.timerD = setTimeout(() => this.dici(this.solita?.() || ''), ms); }
  // ---------- l'avversario: faccia, umore, battute
  umore(u = 'normale', ms = 0) { if (!this.volto) return; clearTimeout(this.timerU); if (this.umoreOra !== u) { const v = volto(this.cfg.livello, u, 34); this.volto.replaceWith(v); this.volto = v; this.umoreOra = u; } if (ms) this.timerU = setTimeout(() => this.umore(this.fase === 'rivale' ? 'pensa' : 'normale'), ms); }
  reagisce(ev) { // un dado battuto, o il vantaggio che passa di mano
    if (!this.volto) return; const b = ev.find((e) => e.t === 'batte'), [a, z] = this.p.punti(), capo = Math.sign(a - z) * (this.io === 1 ? 1 : -1), cambio = capo && this.capo && capo !== this.capo; if (capo) this.capo = capo;
    if (b) this.umore(this.p.di(b.q) === this.io ? 'felice' : 'ahi', 1700); else if (cambio) this.umore(capo > 0 ? 'triste' : 'felice', 1700);
  }
  parla(x, ms = 2600) { this.nuvola?.remove(); const f = this.posto2.getBoundingClientRect(), q = this.posto2.closest('.punteggio').getBoundingClientRect(), n = this.nuvola = h('div.fumetto', { style: { top: q.bottom + 11 + 'px', right: Math.max(8, innerWidth - f.right - 12) + 'px' } }, x); this.radice.append(n); setTimeout(() => n.classList.add('via'), ms); setTimeout(() => n.remove(), ms + 260); }
  // ---------- scelta e mossa
  seleziona(k) {
    if (this.sel === k && k >= 0) return; if (this.sel >= 0) this.scena.solleva(this.sel, false); this.sel = k; this.novita = [];
    if (k >= 0) { this.scena.solleva(k, true); suona('scelta'); vibra('lieve'); this.scelto = true; } this.mostraFacce(k); this.mostraNumeri();
  }
  // le facce forgiate del dado toccato, anche di quello rivale. Dove ci sono dadi forgiati la riga ha sempre il suo posto: se comparisse solo al tocco, il tavolo si sposterebbe sotto il dito
  mostraFacce(k) {
    if (this.facce.hidden) return; const z = k < 0 ? [] : [1, 2, 3, 4, 5, 6].map((n) => [n, this.terra.simboli[k * 8 + n]]).filter((x) => x[1]); this.facce.dataset.n = z.length; if (k >= 0) this.facce.dataset.sq = this.p.di(k);
    this.facce.replaceChildren(...(z.length ? z.map(([n, f]) => bottone('faccia', [h('b', {}, String(n)), icona('f' + f, 22), h('span', {}, t('f' + f))], () => this.dici(t('f' + f + 'd', n), 4500), { 'aria-label': `${n}: ${t('f' + f)}` })) : [h('p', {}, t(k < 0 ? 'facceTocca' : 'facceNessuna'))]));
  }
  scoppio(c, z) { const a = this.scena.proietta(c, LATO + 0.35), grande = z === 'unoSei', fs = Math.max(21, Math.min(38, this.scena.passoSchermo() * 0.36)); if (grande) a.x = Math.max(fs * 3.5, Math.min(this.scena.w - fs * 3.5, a.x)); const e = h(grande ? 'div.scoppio.grande' : 'div.scoppio', { style: { left: a.x + 'px', top: a.y + 'px', ...(grande && { fontSize: fs + 'px' }) } }, grande ? t('unoSei') : icona('f' + z, 26)); this.radice.append(e); setTimeout(() => e.remove(), grande ? 1500 : 1000); }
  legale(k, d) { const n = this.p.legali(this.buf); return this.buf.subarray(0, n).includes(k * 4 + d); }
  async fai(k, d) {
    if (this.occupato || this.fase !== 'mia') { if (this.occupato && this.fase === 'mia') this.coda = [k, d]; return false; }
    if (!this.legale(k, d)) { this.perche(k, d); return false; }
    const vita = this.vita, ev = [], p = this.p; this.occupato = true; this.sicuro = false; this.segni.push(p.n); p.gioca(k * 4 + d, ev); this.mosse.push(k * 4 + d); this.togliNumeri(); this.scena.segna([]); this.dici('');
    const chiuso = p.turno !== this.io || p.finita; if (chiuso) this.fase = 'conferma'; this.aggiorna();
    const visto = this.scena.racconta(ev, p); this.reagisce(ev); await visto; if (vita !== this.vita) return true; vibra(ev.some((e) => e.t === 'batte') ? 'forte' : ev.some((e) => e.t === 'conquista') ? 'medio' : 'lieve');
    this.occupato = false; this.mostraCifre(); if (this.dopoMossa?.(ev)) { this.coda = null; return true; }
    if (chiuso) { this.coda = null; if (this.sel >= 0) { this.scena.solleva(this.sel, false); this.sel = -1; } if (M.auto && !p.finita && this.cfg.livello) { await this.scena.pausa(320); if (vita === this.vita && this.fase === 'conferma') this.fineTurno(); } else { if (this.occhio) this.mostraPericoli(true); this.avvisa(); } return true; }
    if (this.sel === k) { const q = this.scena.pose[k]; q.alto = 0; this.scena.solleva(k, true); }
    this.mostraNumeri(); if (this.coda) { const c = this.coda; this.coda = null; this.fai(...c); } else if (this.dito) this.trascina(); this.seFermo(); return true;
  }
  // un tocco su un bersaglio lontano: la strada è già calcolata, un passo dopo l'altro (ognuno si può annullare)
  async segui(k, via) { const vita = this.vita; this.inStrada = true; for (let i = 0; i < via.length; i++) { this.inStrada = i < via.length - 1; if (!(await this.fai(k, via[i])) || vita !== this.vita) break; } this.inStrada = false; }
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
    const vita = this.vita, S = this.scena, { c, o } = S.pose[k]; this.occupato = true; this.sicuro = false; this.mosse.pop(); this.p.annulla(this.segni.pop()); this.fase = 'mia'; this.togliNumeri(); S.segna([]); this.dici('');
    for (const q of S.pose) q.alto = 0; S.allinea(this.p); S.riporta(k, c, o); suona('rotola'); await S.rotola(k, this.p.casella(k), d, this.p.verso(k), 150); if (vita !== this.vita) return;
    this.occupato = false; S.allinea(this.p); this.dopoRitorno(k); if (this.dito) this.trascina();
  }
  dopoRitorno(k) { this.sel = -1; this.mostraCifre(); this.aggiorna(); this.capo = 0; this.umore(); this.reagisce([]); this.seleziona(k); this.dopoAnnulla?.(); }
  annulla() {
    if (this.occupato || !this.segni.length || (this.fase !== 'mia' && this.fase !== 'conferma')) return; const k = this.mosse.pop() >> 2; this.p.annulla(this.segni.pop()); this.fase = 'mia'; this.sicuro = false; suona('tasto'); this.scena.segna([]); this.dici('');
    for (const q of this.scena.pose) q.alto = 0; this.scena.allinea(this.p); this.dopoRitorno(k);
  }
  fineTurno() {
    if (this.occupato) return; if (this.fase === 'mia') { if (!this.sicuro && this.p.legali(this.buf)) { this.sicuro = true; this.dici(this.p.azioni === 1 ? t('restaUno') : t('restano', this.p.azioni), 3500); this.aggiorna(); setTimeout(() => { if (this.sicuro) { this.sicuro = false; this.aggiorna(); } }, 3500); return; } this.p.gioca(PASSA); this.mosse.push(PASSA); } else if (this.fase !== 'conferma') return;
    this.sicuro = false; suona('tasto'); this.seleziona(-1); this.togliNumeri(); this.scena.segna([]); this.dici(''); this.fase = 'ferma'; this.prossimo();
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
  togliNumeri() { this.numeri.replaceChildren(); this.nn = null; }
  mostraNumeri() {
    if (this.fase !== 'mia' || this.sel < 0 || this.occupato || this.inStrada) { this.togliNumeri(); if (this.fase === 'mia' && !this.occhio && !this.novita.length) this.scena.segna([]); return; }
    const col = SQUADRE[this.io].ui, segni = [{ c: this.p.casella(this.sel), colore: AVORIO }], el = [], passo = this.scena.passoSchermo(), u = Math.max(26, Math.min(passo * 0.62, 30 + passo * 0.26));
    for (let d = 0; d < 4; d++) { const a = anteprima(this.p, this.sel, d); if (!a || a.tipo === 'mio') continue;
      const nemico = this.p.occ[a.c] >= 0, pt = this.scena.proietta(a.c, nemico ? LATO + 0.12 : 0.16), forte = a.tipo === 'conquista' || a.tipo === 'batte'; if (a.tipo !== 'niente' && a.tipo !== 'chiuso') segni.push({ c: a.c, colore: forte ? col : AVORIO, forza: 0.95 });
      el.push(h('span.num.' + a.tipo + (a.z ? '.forgiata' : ''), { style: { left: pt.x + 'px', top: pt.y + 'px', width: u + 'px', height: u + 'px', fontSize: u * 0.6 + 'px' } }, a.z ? [String(a.n), icona('f' + a.z, u * 0.42)] : String(a.n))); }
    const qui = this.p.casella(this.sel), vicine = [0, 1, 2, 3].map((d) => this.terra.vicini[qui * 4 + d]); this.mete = this.guida ? new Map([...arrivi(this.p, this.sel)].filter(([c, m]) => m.presa && c !== qui && !vicine.includes(c))) : null;
    if (this.mete) for (const [c, m] of this.mete) { const pt = this.scena.proietta(c, this.p.occ[c] >= 0 ? LATO + 0.12 : 0.16); segni.push({ c, colore: col }); el.push(h('span.num.conquista.meta', { style: { left: pt.x + 'px', top: pt.y + 'px', width: u + 'px', height: u + 'px', fontSize: u * 0.6 + 'px' } }, String(m.n))); }
    this.numeri.dataset.sq = this.io; this.numeri.replaceChildren(...el); this.scena.segna(segni);
    if (this.mete?.size && !this.detteMete && (M.saMete || 0) < 2) { this.detteMete = true; M.saMete = (M.saMete || 0) + 1; salva(); this.dici(t('saMete'), 6500); } // le prime due partite lo si dice
  }
  // il numero del paese quando un dado lo nasconde (o sempre, se lo si chiede)
  mostraCifre() {
    if (!this.p || this.radice.hidden) return; const el = [];
    for (let c = 0; c < this.terra.N; c++) { const w = this.p.padrone(c); if (!w) continue; const q = this.p.occ[c], coperto = q >= 0 && this.p.numero(c) !== this.p.sopra(q); if (!coperto && !(M.cifre && q < 0)) continue; const a = this.scena.proietta(c, 0.05), u = this.scena.passoSchermo(); el.push(h('span.cif.s' + w, { style: { left: a.x + u * 0.36 + 'px', top: a.y + u * 0.3 + 'px', fontSize: Math.max(13, Math.min(24, u * 0.2)) + 'px' } }, String(this.p.numero(c)))); }
    this.cifre.replaceChildren(...el);
  }
  mostraNovita() { if (this.novita.length) this.scena.segna(this.novita.slice(0, 12).map((c) => ({ c, colore: SQUADRE[3 - this.io].ui, forza: 0.8 }))); else this.scena.segna([]); }
  mostraPericoli(si) {
    this.occhio = si; this.bOcchio.setAttribute('aria-pressed', String(si)); if (this.fase !== 'mia' && this.fase !== 'conferma') return; if (!si) { this.dici(''); this.mostraNumeri(); return; }
    if (this.sel >= 0) this.seleziona(-1); const m = pericoli(this.p, this.io); this.scena.segna([...m.keys()].map((c) => ({ c, colore: ROSSO }))); this.dici(m.size ? t('pericoloT') : t('nessunPericolo'), 4200);
  }
  // ---------- dito
  giu(e) {
    sveglia(); this.nuvola?.remove(); if (this.radice.hidden) return; if (this.fase === 'rivale') { this.scena.velocita = 5; return; } if (this.fase !== 'mia') return;
    const r = this.scena.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, q = this.scena.tocca(x, y), mio = q.dado >= 0 && this.p.di(q.dado) === this.io; if (this.occhio) { this.occhio = false; this.bOcchio.setAttribute('aria-pressed', 'false'); this.scena.segna([]); this.dici(''); }
    const terra = this.scena.terraSotto(x, y); this.dito = { id: e.pointerId, x, y, ...q, k: mio ? q.dado : -1, era: mio && this.sel === q.dado, mosso: false, terra };
    if (mio) { const d = this.scena.pose[q.dado]; this.dito.sx = terra.x - d.x; this.dito.sz = terra.z - d.z; if (!this.occupato) this.seleziona(q.dado); } try { this.scena.canvas.setPointerCapture(e.pointerId); } catch { /* evento finto nelle prove */ }
  }
  muove(e) { const D = this.dito; if (!D || D.id !== e.pointerId || D.k < 0) return; const r = this.scena.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!D.mosso && Math.hypot(x - D.x, y - D.y) < 14) return; D.mosso = true; D.terra = this.scena.terraSotto(x, y); this.trascina(); }
  trascina() { // il dado segue il dito, una casella alla volta; se il dito torna indietro, il passo si disfa
    const D = this.dito; if (!D || !D.mosso || D.k < 0 || this.occupato || (this.fase !== 'mia' && !(this.fase === 'conferma' && D.passi?.length))) return; const c = this.p.casella(D.k), dx = D.terra.x - D.sx - this.scena.X(c), dz = D.terra.z - D.sz - this.scena.Z(c); if (Math.max(Math.abs(dx), Math.abs(dz)) < 0.52) { D.fermo = -1; return; }
    const d = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0; if (D.passi?.length && d === (D.passi.at(-1) ^ 2)) { D.passi.pop(); this.torna(D.k, d); return; } if (this.fase !== 'mia' || D.fermo === d) return; if (!this.legale(D.k, d)) { D.fermo = d; this.perche(D.k, d); return; } if (this.sel !== D.k) this.seleziona(D.k); (D.passi ||= []).push(d); this.fai(D.k, d);
  }
  su(e, annullato) {
    const D = this.dito; if (!D || D.id !== e.pointerId) return; this.dito = null; if (annullato || D.mosso || this.fase !== 'mia') return;
    if (D.k >= 0) { if (D.era) this.seleziona(-1); return; } if (this.sel < 0) { if (D.dado >= 0 && this.terra.simboli.subarray(D.dado * 8, D.dado * 8 + 8).some(Boolean)) { this.mostraFacce(D.dado); return; } if (!this.occupato) this.dici(this.descrivi(D.casella) || t('toccaDado'), 2600); return; }
    const c = this.p.casella(this.sel), W = this.terra.W, verso = (j) => { for (let d = 0; d < 4; d++) { const x = (c % W) + [0, 1, 0, -1][d], y = ((c / W) | 0) + [-1, 0, 1, 0][d]; if (x >= 0 && y >= 0 && x < W && y < this.terra.H && y * W + x === j) return d; } return -1; };
    let d = D.dado >= 0 ? verso(this.p.casella(D.dado)) : -1; if (d < 0 && D.casella >= 0) d = verso(D.casella); const meta = this.mete?.get(D.dado >= 0 ? this.p.casella(D.dado) : D.casella); if (d >= 0) this.fai(this.sel, d); else if (meta) this.segui(this.sel, meta.via); else if (D.casella === c) this.seleziona(-1); else this.dici(this.descrivi(D.casella) || t(this.mete?.size ? 'lontanoMete' : 'lontano'), 2600);
  }
  // ---------- turno del computer
  async turnoRivale() {
    const vita = this.vita; this.fase = 'rivale'; this.novita = []; this.aggiorna(); if (this.umoreOra === 'normale') this.umore('pensa'); this.dici(t('pensa')); const t0 = performance.now(), g = turnoComputer(this.cervello, this.p.s, this.cfg.livello, this.r); let x;
    do { const q = performance.now(); do x = g.next(); while (!x.done && performance.now() - q < 9); if (!x.done) await fotogramma(); if (vita !== this.vita) return; } while (!x.done);
    this.pensato = performance.now() - t0; const resto = 380 - this.pensato; if (resto > 0) await this.scena.pausa(resto); if (vita !== this.vita) return; this.dici(this.mosse.length < 20 ? t('accelera') : t('muove'));
    for (const m of x.value) { const ev = []; this.p.gioca(m, ev); this.mosse.push(m); this.aggiorna(); const visto = this.scena.racconta(ev, this.p, 285); this.reagisce(ev); await visto; if (vita !== this.vita) return; this.mostraCifre(); for (const e of ev) if (e.t === 'conquista' && !this.novita.includes(e.c)) this.novita.push(e.c); if (ev.some((e) => e.t === 'batte')) vibra('medio'); await this.scena.pausa(130); if (vita !== this.vita) return; }
    this.scena.velocita = 1; this.dici(''); if (this.umoreOra === 'pensa') this.umore(); this.prossimo();
  }
  async finale() { // prima si segna il risultato, poi si festeggia: chi chiude il gioco durante la festa non perde la vittoria
    const vita = this.vita, v = this.p.vincitore(), e = { vince: v, mio: !this.cfg.livello || v === this.io, punti: this.p.punti(), p: this.p, cfg: this.cfg, mosse: this.mosse }; this.registra?.(e); this.fase = 'finita'; this.aggiorna(); this.dici(''); this.scena.segna([]); suona(e.mio ? 'vittoria' : 'sconfitta'); if (e.mio) vibra('esito'); this.umore(e.mio ? 'triste' : 'felice'); await this.scena.festa(v); if (vita === this.vita) this.finita(e);
  }
}
export { LIBERI };
