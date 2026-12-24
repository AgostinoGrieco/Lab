// Una partita sullo schermo: tocchi, numeri in anteprima, annulla, turno del computer, fine.
import { Terra, Partita, PASSA, LIBERI, REGOLE, caso } from './regole.js';
import { Cervello, turnoComputer } from './cervello.js';
import { anteprima, pericoli } from './aiuti.js';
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
  constructor(scena, radice, { finita, pausa }) {
    this.scena = scena; this.finita = finita; this.apriPausa = pausa; this.buf = new Uint8Array(64); this.segni = []; this.vita = 0; this.fase = 'ferma'; this.sel = -1; this.occhio = false;
    this.radice = h('section.tavolo', {}, this.alto = this.faiAlto(), this.cifre = h('div.cifre'), this.numeri = h('div.numeri'), this.basso = this.faiBasso()); radice.append(this.radice); this.radice.hidden = true;
    this.ascolti = { pointerdown: (e) => this.giu(e), pointermove: (e) => this.muove(e), pointerup: (e) => this.su(e, false), pointercancel: (e) => this.su(e, true) }; for (const n in this.ascolti) scena.canvas.addEventListener(n, this.ascolti[n]);
  }
  butta() { this.esci(); for (const n in this.ascolti) this.scena.canvas.removeEventListener(n, this.ascolti[n]); this.radice.remove(); }
  faiAlto() {
    const g = (q) => h('i.gettone.g' + q), n = (q) => (this['n' + q] = h('b', {}, '0'));
    return h('header.alto', {}, bottone('tondo', icona('pausa'), () => this.apriPausa(), { 'aria-label': t('pausa') }),
      h('div.punteggio', {}, h('div.conto', {}, h('span.lato1', {}, g(1), n(1), this.stella1 = h('em', {}, '★')), this.giroT = h('span.giro'), h('span.lato2', {}, this.stella2 = h('em', {}, '★'), n(2), g(2))), h('div.striscia', {}, this.st1 = h('i.s1'), this.st2 = h('i.s2'))),
      this.bOcchio = bottone('tondo', icona('occhio'), () => this.mostraPericoli(!this.occhio), { 'aria-label': t('pericolo'), 'aria-pressed': 'false' }));
  }
  faiBasso() {
    return h('footer.basso', {}, this.dritta = h('div.dritta', { role: 'status' }), this.facce = h('div.facce', { hidden: true }),
      h('div.riga', {}, this.bAnnulla = bottone('lato', [icona('annulla'), h('span', {}, t('annulla'))], () => this.annulla()), this.mosseT = h('div.mosse'), this.bFine = bottone('primo', t('fineTurno'), () => this.fineTurno())));
  }
  // ---------- inizio e fine
  async inizia(cfg, mosse = []) {
    const vita = ++this.vita; this.cfg = cfg; this.occupato = false; this.dito = this.coda = null; this.scena.finisciSubito(); this.terra = new Terra(cfg.def); this.p = new Partita(this.terra); this.mosse = []; this.segni = []; this.sel = -1; this.fase = 'ferma'; this.novita = []; this.occhio = false; this.scelto = false;
    for (const m of mosse) { this.p.gioca(m); this.p.n = 0; this.mosse.push(m); }
    this.r = caso((cfg.seme || 1) * 31 + this.mosse.length); this.cervello = cfg.livello ? new Cervello(this.terra) : null;
    this.io = cfg.livello ? cfg.io || 1 : this.p.turno; this.radice.hidden = false; this.radice.dataset.tipo = cfg.tipo; this.scena.dopoInquadra = () => { this.mostraNumeri(); this.mostraCifre(); }; this.scena.simbolo = (c, z) => this.scoppio(c, z);
    this.scena.mostra(this.terra, cfg.ambiente, cfg.seme); this.preparato?.(); this.misura(); this.scena.allinea(this.p);
    this.aggiorna(); this.mostraCifre(); await this.scena.pausa(260); if (vita === this.vita) this.prossimo();
  }
  esci() { if (this.radice.hidden) return; this.vita++; this.occupato = false; this.dito = null; this.fase = 'ferma'; this.scena.finisciSubito(); this.scena.velocita = 1; this.togliNumeri(); this.scena.segna([]); this.radice.hidden = true; }
  misura() { const a = this.alto.getBoundingClientRect(), b = this.basso.getBoundingClientRect(), { hh: H, w: W } = this.scena; this.scena.inquadra(coricato() ? { su: 6, giu: 8, sx: a.right + 8, dx: W - b.left + 8 } : { su: a.bottom + 4, giu: H - b.top + 2, lato: 8 }); }
  salva() { if (this.cfg.salva === false) return; M.partita = this.p.finita ? null : { regole: REGOLE, cfg: this.cfg, mosse: [...this.mosse] }; salva(); }
  prossimo() {
    this.p.n = 0; this.segni = []; this.salva();
    if (this.p.finita) return this.finale();
    if (this.cfg.livello && this.p.turno !== this.io) return this.turnoRivale();
    this.io = this.p.turno; this.fase = 'mia'; this.scelto = false; this.aggiorna(); this.mostraNovita(); if (this.occhio) this.mostraPericoli(true);
  }
  preparato() { this.stella1.hidden = this.terra.spareggio !== 1; this.stella2.hidden = this.terra.spareggio !== 2; }
  // ---------- quadro dei punti
  aggiorna() {
    const p = this.p, [a, b] = p.punti(), tot = this.terra.valore.reduce((x, v, i) => x + (this.terra.acqua[i] ? 0 : v), 0), mio = this.fase === 'mia' || this.fase === 'conferma';
    this.n1.textContent = a; this.n2.textContent = b; this.st1.style.width = (100 * a) / tot + '%'; this.st2.style.width = (100 * b) / tot + '%';
    const giro = Math.min(this.terra.giri, p.giro + (this.fase === 'conferma' && p.turno === this.terra.comincia ? 0 : 1)); this.giroT.textContent = giro === this.terra.giri ? t('ultimoGiro') : t('giro', giro, this.terra.giri); this.giroT.classList.toggle('ultimo', giro === this.terra.giri);
    const chi = mio ? this.io : p.turno; this.radice.dataset.turno = chi; this.radice.classList.toggle('attesa', !mio);
    const restano = this.fase === 'mia' ? p.azioni : 0, di = Math.max(this.terra.azioni, this.mosseDi || 0, restano); if (this.fase === 'mia' && !this.segni.length) this.mosseDi = restano; this.mosseT.replaceChildren(...Array.from({ length: Math.max(this.mosseDi || this.terra.azioni, 0) }, (_, i) => h('i' + (i < restano ? '.piena' : ''))));
    void di; this.bAnnulla.disabled = !mio || !this.segni.length; this.bFine.disabled = !mio || (this.fase === 'mia' && !this.segni.length); this.bFine.classList.toggle('pronto', this.fase === 'conferma'); this.bFine.textContent = this.sicuro ? t('chiudoComunque') : t('fineTurno');
  }
  dici(x, ms = 0) { clearTimeout(this.timerD); this.dritta.textContent = x || ''; this.dritta.classList.toggle('c', !!x); if (ms) this.timerD = setTimeout(() => this.dici(this.solita?.() || ''), ms); }
  // ---------- scelta e mossa
  seleziona(k) {
    if (this.sel === k && k >= 0) return; if (this.sel >= 0) this.scena.solleva(this.sel, false); this.sel = k; this.novita = [];
    if (k >= 0) { this.scena.solleva(k, true); suona('scelta'); vibra('lieve'); this.scelto = true; } this.mostraFacce(k); this.mostraNumeri();
  }
  // le facce forgiate del dado toccato, anche di quello rivale
  mostraFacce(k) {
    const z = k < 0 ? [] : [1, 2, 3, 4, 5, 6].map((n) => [n, this.terra.simboli[k * 8 + n]]).filter((x) => x[1]); const era = this.facce.hidden; this.facce.hidden = !z.length;
    if (z.length) { this.facce.dataset.sq = this.p.di(k); this.facce.replaceChildren(...z.map(([n, f]) => bottone('faccia', [h('b', {}, String(n)), icona('f' + f, 22), h('span', {}, t('f' + f))], () => this.dici(t('f' + f + 'd', n), 4500)))); } if (era !== this.facce.hidden) this.misura();
  }
  scoppio(c, z) { const a = this.scena.proietta(c, LATO + 0.35), e = h('div.scoppio', { style: { left: a.x + 'px', top: a.y + 'px' } }, icona('f' + z, 26)); this.radice.append(e); setTimeout(() => e.remove(), 1000); }
  legale(k, d) { const n = this.p.legali(this.buf); return this.buf.subarray(0, n).includes(k * 4 + d); }
  async fai(k, d) {
    if (this.occupato || this.fase !== 'mia') { if (this.occupato && this.fase === 'mia') this.coda = [k, d]; return false; }
    if (!this.legale(k, d)) { this.perche(k, d); return false; }
    const vita = this.vita, ev = [], p = this.p; this.occupato = true; this.sicuro = false; this.segni.push(p.n); p.gioca(k * 4 + d, ev); this.mosse.push(k * 4 + d); this.togliNumeri(); this.scena.segna([]); this.dici('');
    const chiuso = p.turno !== this.io || p.finita; if (chiuso) this.fase = 'conferma'; this.aggiorna();
    await this.scena.racconta(ev, p); if (vita !== this.vita) return true; vibra(ev.some((e) => e.t === 'batte') ? 'forte' : ev.some((e) => e.t === 'conquista') ? 'medio' : 'lieve');
    this.occupato = false; this.mostraCifre(); if (this.dopoMossa?.(ev)) { this.coda = null; return true; }
    if (chiuso) { this.coda = null; if (this.sel >= 0) { this.scena.solleva(this.sel, false); this.sel = -1; } if (M.auto && !p.finita && this.cfg.livello) { await this.scena.pausa(320); if (vita === this.vita && this.fase === 'conferma') this.fineTurno(); } else if (this.occhio) this.mostraPericoli(true); return true; }
    if (this.sel === k) { const q = this.scena.pose[k]; q.alto = 0; this.scena.solleva(k, true); }
    this.mostraNumeri(); if (this.coda) { const c = this.coda; this.coda = null; this.fai(...c); } else if (this.dito) this.trascina(); return true;
  }
  perche(k, d) { // spiega in tre parole perché non si può
    const a = anteprima(this.p, k, d); suona('no'); vibra('lieve'); const c = this.p.casella(k), W = this.terra.W, x = (c % W) + [0, 1, 0, -1][d], y = ((c / W) | 0) + [-1, 0, 1, 0][d];
    this.dici(!a ? (x >= 0 && y >= 0 && x < W && y < this.terra.H ? t('acqua') : '') : a.tipo === 'mio' ? t('tuoDado') : a.contro === 6 ? t('serveSei') : t('serve', a.contro), 2200);
  }
  annulla() {
    if (this.occupato || !this.segni.length || (this.fase !== 'mia' && this.fase !== 'conferma')) return; const k = this.mosse.pop() >> 2; this.p.annulla(this.segni.pop()); this.fase = 'mia'; this.sicuro = false; suona('tasto'); this.scena.segna([]);
    for (const q of this.scena.pose) q.alto = 0; this.scena.allinea(this.p); this.sel = -1; this.mostraCifre(); this.aggiorna(); this.seleziona(k); this.dopoAnnulla?.();
  }
  fineTurno() {
    if (this.occupato) return; if (this.fase === 'mia') { if (!this.sicuro) { this.sicuro = true; this.dici(this.p.azioni === 1 ? t('restaUno') : t('restano', this.p.azioni), 3500); this.aggiorna(); setTimeout(() => { if (this.sicuro) { this.sicuro = false; this.aggiorna(); } }, 3500); return; } this.p.gioca(PASSA); this.mosse.push(PASSA); } else if (this.fase !== 'conferma') return;
    this.sicuro = false; suona('tasto'); this.seleziona(-1); this.togliNumeri(); this.scena.segna([]); this.dici(''); this.fase = 'ferma'; this.prossimo();
  }
  // ---------- numeri in anteprima
  togliNumeri() { this.numeri.replaceChildren(); this.nn = null; }
  mostraNumeri() {
    if (this.fase !== 'mia' || this.sel < 0 || this.occupato) { this.togliNumeri(); if (this.fase === 'mia' && !this.occhio && !this.novita.length) this.scena.segna([]); return; }
    const col = SQUADRE[this.io].ui, segni = [{ c: this.p.casella(this.sel), colore: AVORIO }], el = [], u = Math.max(26, Math.min(46, this.scena.passoSchermo() * 0.62));
    for (let d = 0; d < 4; d++) { const a = anteprima(this.p, this.sel, d); if (!a || a.tipo === 'mio') continue;
      const nemico = this.p.occ[a.c] >= 0, pt = this.scena.proietta(a.c, nemico ? LATO + 0.12 : 0.16), forte = a.tipo === 'conquista' || a.tipo === 'batte'; if (a.tipo !== 'niente' && a.tipo !== 'chiuso') segni.push({ c: a.c, colore: forte ? col : AVORIO, forza: 0.95 });
      el.push(h('span.num.' + a.tipo + (a.z ? '.forgiata' : ''), { style: { left: pt.x + 'px', top: pt.y + 'px', width: u + 'px', height: u + 'px', fontSize: u * 0.6 + 'px' } }, a.z ? [String(a.n), icona('f' + a.z, u * 0.42)] : String(a.n))); }
    this.numeri.dataset.sq = this.io; this.numeri.replaceChildren(...el); this.scena.segna(segni);
  }
  // il numero del paese quando un dado lo nasconde (o sempre, se lo si chiede)
  mostraCifre() {
    if (!this.p || this.radice.hidden) return; const el = [];
    for (let c = 0; c < this.terra.N; c++) { const w = this.p.padrone(c); if (!w) continue; const q = this.p.occ[c], coperto = q >= 0 && this.p.numero(c) !== this.p.sopra(q); if (!coperto && !(M.cifre && q < 0)) continue; const a = this.scena.proietta(c, 0.05), u = this.scena.passoSchermo(); el.push(h('span.cif.s' + w, { style: { left: a.x + u * 0.36 + 'px', top: a.y + u * 0.3 + 'px' } }, String(this.p.numero(c)))); }
    this.cifre.replaceChildren(...el);
  }
  mostraNovita() { if (this.novita.length) this.scena.segna(this.novita.slice(0, 12).map((c) => ({ c, colore: SQUADRE[3 - this.io].ui, forza: 0.8 }))); else this.scena.segna([]); }
  mostraPericoli(si) {
    this.occhio = si; this.bOcchio.setAttribute('aria-pressed', String(si)); if (this.fase !== 'mia' && this.fase !== 'conferma') return; if (!si) { this.dici(''); this.mostraNumeri(); return; }
    if (this.sel >= 0) this.seleziona(-1); const m = pericoli(this.p, this.io); this.scena.segna([...m.keys()].map((c) => ({ c, colore: ROSSO }))); this.dici(m.size ? t('pericoloT') : t('nessunPericolo'), 4200);
  }
  // ---------- dito
  giu(e) {
    sveglia(); if (this.radice.hidden) return; if (this.fase === 'rivale') { this.scena.velocita = 5; return; } if (this.fase !== 'mia') return;
    const r = this.scena.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, q = this.scena.tocca(x, y), mio = q.dado >= 0 && this.p.di(q.dado) === this.io; if (this.occhio) { this.occhio = false; this.bOcchio.setAttribute('aria-pressed', 'false'); this.scena.segna([]); this.dici(''); }
    const terra = this.scena.terraSotto(x, y); this.dito = { id: e.pointerId, x, y, ...q, k: mio ? q.dado : -1, era: mio && this.sel === q.dado, mosso: false, terra };
    if (mio) { const d = this.scena.pose[q.dado]; this.dito.sx = terra.x - d.x; this.dito.sz = terra.z - d.z; if (!this.occupato) this.seleziona(q.dado); } try { this.scena.canvas.setPointerCapture(e.pointerId); } catch { /* evento finto nelle prove */ }
  }
  muove(e) { const D = this.dito; if (!D || D.id !== e.pointerId || D.k < 0) return; const r = this.scena.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!D.mosso && Math.hypot(x - D.x, y - D.y) < 14) return; D.mosso = true; D.terra = this.scena.terraSotto(x, y); this.trascina(); }
  trascina() { // il dado segue il dito, una casella alla volta
    const D = this.dito; if (!D || !D.mosso || D.k < 0 || this.occupato || this.fase !== 'mia') return; const c = this.p.casella(D.k), dx = D.terra.x - D.sx - this.scena.X(c), dz = D.terra.z - D.sz - this.scena.Z(c); if (Math.max(Math.abs(dx), Math.abs(dz)) < 0.52) { D.fermo = -1; return; }
    const d = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0; if (D.fermo === d) return; if (!this.legale(D.k, d)) { D.fermo = d; this.perche(D.k, d); return; } if (this.sel !== D.k) this.seleziona(D.k); this.fai(D.k, d);
  }
  su(e, annullato) {
    const D = this.dito; if (!D || D.id !== e.pointerId) return; this.dito = null; if (annullato || D.mosso || this.fase !== 'mia') return;
    if (D.k >= 0) { if (D.era) this.seleziona(-1); return; } if (this.sel < 0) { if (D.dado >= 0 && this.terra.simboli.subarray(D.dado * 8, D.dado * 8 + 8).some(Boolean)) { this.mostraFacce(D.dado); return; } if (!this.occupato) { if (this.terra.mura[D.casella]) this.dici(t('tipo_duna'), 4000); else this.dici(t('toccaDado'), 1800); } return; }
    const c = this.p.casella(this.sel), W = this.terra.W, verso = (j) => { for (let d = 0; d < 4; d++) { const x = (c % W) + [0, 1, 0, -1][d], y = ((c / W) | 0) + [-1, 0, 1, 0][d]; if (x >= 0 && y >= 0 && x < W && y < this.terra.H && y * W + x === j) return d; } return -1; };
    let d = D.dado >= 0 ? verso(this.p.casella(D.dado)) : -1; if (d < 0 && D.casella >= 0) d = verso(D.casella); if (d >= 0) this.fai(this.sel, d); else if (D.casella === c) this.seleziona(-1); else if (this.terra.mura[D.casella]) this.dici(t('tipo_duna'), 4000); else this.dici(t('lontano'), 1800);
  }
  // ---------- turno del computer
  async turnoRivale() {
    const vita = this.vita; this.fase = 'rivale'; this.novita = []; this.aggiorna(); this.dici(t('pensa')); const t0 = performance.now(), g = turnoComputer(this.cervello, this.p.s, this.cfg.livello, this.r); let x;
    do { const q = performance.now(); do x = g.next(); while (!x.done && performance.now() - q < 9); if (!x.done) await fotogramma(); if (vita !== this.vita) return; } while (!x.done);
    this.pensato = performance.now() - t0; const resto = 380 - this.pensato; if (resto > 0) await this.scena.pausa(resto); if (vita !== this.vita) return; this.dici(this.mosse.length < 20 ? t('accelera') : t('muove'));
    for (const m of x.value) { const ev = []; this.p.gioca(m, ev); this.mosse.push(m); this.aggiorna(); await this.scena.racconta(ev, this.p, 285); if (vita !== this.vita) return; this.mostraCifre(); for (const e of ev) if (e.t === 'conquista' && !this.novita.includes(e.c)) this.novita.push(e.c); if (ev.some((e) => e.t === 'batte')) vibra('medio'); await this.scena.pausa(130); if (vita !== this.vita) return; }
    this.scena.velocita = 1; this.dici(''); this.prossimo();
  }
  async finale() {
    const vita = this.vita, v = this.p.vincitore(); this.fase = 'finita'; this.aggiorna(); this.dici(''); this.scena.segna([]); const mio = !this.cfg.livello || v === this.io; suona(mio ? 'vittoria' : 'sconfitta'); if (mio) vibra('esito'); await this.scena.festa(v); if (vita !== this.vita) return; this.finita({ vince: v, mio, punti: this.p.punti(), p: this.p, cfg: this.cfg, mosse: this.mosse });
  }
}
export { LIBERI };
