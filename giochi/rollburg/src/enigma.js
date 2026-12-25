// Il tavolo dei rompicapo e delle lezioni: gioca una persona sola, l'obiettivo è arrivarci con pochi rotolamenti.
import { Tavolo, AVORIO } from './tavolo.js';
import { risolvi, risolto, bersagli } from './rompicapo.js';
import { h, icona, bottone, mano, indica } from './ui.js';
import { t } from './testi.js';
import { M, salva } from './memoria.js';
import { suona } from './suoni.js';
import { vibra } from './telefono.js';

export const stelle = (passi, minimo) => (passi <= minimo ? 3 : passi <= minimo + 2 ? 2 : 1);

const META = '#263E88'; // «vai qui» è del colore dei tuoi dadi e dei tasti: il rosso vuol dire solo pericolo
export class Enigma extends Tavolo {
  guida = false;
  faiAlto() {
    return h('header.alto', {}, this.bPausa = bottone('tondo', icona('pausa'), () => this.apriPausa(), { 'aria-label': t('pausa') }), h('div.punteggio.enigma', {}, this.titoloT = h('b'), this.sottoT = h('span')),
      this.bAiuto = bottone('tondo', icona('lampada'), () => this.aiuta(), { 'aria-label': t('aiuto') }));
  }
  faiBasso() {
    return h('footer.basso', {}, this.dritta = h('div.dritta', { role: 'status' }), this.facce = h('div.facce', { hidden: true }), h('div.riga.enigma', {}, this.bAnnulla = bottone('lato', [icona('annulla'), h('span', {}, t('annulla'))], () => this.annulla(), { 'aria-label': t('annulla') }), this.mosseT = h('div.passi', {}, this.passiT = h('b', {}, '0'), this.minimoT = h('span')), this.bDaCapo = bottone('lato', [icona('dacapo'), h('span', {}, t('daCapo'))], () => this.daCapo(), { 'aria-label': t('daCapo') })));
  }
  preparato() {
    for (const e of this.radice.querySelectorAll('.salto, .mano')) e.remove(); // ciò che resta di una lezione lasciata a metà
    const c = this.cfg; this.celle = bersagli(c.def); this.segnoMeta = c.meta?.tipo === 'arriva' ? c.meta.c : -1; this.aiutato = this.guidato = false; this.tentati = 0; this.consiglio = null; this.titoloT.textContent = c.titolo; this.sottoT.textContent = c.lezione !== undefined ? '' : t('prendiTutti'); this.sottoT.hidden = c.lezione !== undefined; this.bAiuto.hidden = c.lezione !== undefined; this.radice.classList.toggle('lezione', c.lezione !== undefined); this.mosseT.hidden = c.lezione !== undefined; this.minimoT.textContent = t('minimo', c.minimo); if (c.testo) this.dici(c.testo); else if (c.def.dadi.some((d) => d.p === 2)) this.dici(t('dadoResta'), 5200);
  }
  salva() {}
  solita() { return this.cfg.testo || ''; }
  prossimo() { this.segni = []; this.fase = 'mia'; this.io = 1; this.aggiorna(); if (this.terra.dA === 1) { this.seleziona(0); } this.cfg.pronto?.(this); }
  // il consiglio della lampadina vale finché i dadi stanno così: girando il telefono, o scegliendo un altro dado e poi di nuovo quello, resta segnato.
  // Spesso la casella da raggiungere ha già il bordo blu, perché lì si prende un paese: perciò la mano fa vedere il gesto, e di bordi blu ne resta uno solo
  mostraNumeri() { super.mostraNumeri(); if (this.guidato && this.fase === 'mia' && this.consiglio?.dadi !== String(this.p.s)) this.passo(14); const z = this.consiglio, vale = this.segnoMeta < 0 && z && z.k === this.sel && z.dadi === String(this.p.s), c = vale ? z.c : this.segnoMeta; if (c < 0 || this.fase !== 'mia') return; this.scena.segna([...(this.scena.segnati || []).filter((x) => x.c !== c).map((x) => (vale ? { ...x, colore: AVORIO } : x)), { c, colore: META }]); if (vale) this.numeri.append(indica(mano(), this.scena, this.p.casella(z.k), c)); }
  aggiorna() { this.radice.dataset.turno = 1; this.radice.classList.toggle('finita', this.fase === 'finita' && this.cfg.lezione === undefined); this.passiT.textContent = this.mosse.length; this.passiT.classList.toggle('oltre', this.mosse.length > this.cfg.minimo); this.bAnnulla.disabled = !this.segni.length; this.bDaCapo.disabled = !this.segni.length; this.stringi(); }
  mostraPericoli() {}
  fineTurno() {}
  finitoBene(ev, p = this.p) { const m = this.cfg.meta; return m?.tipo === 'arriva' ? p.casella(0) === m.c : m?.tipo === 'batti' ? ev.some((e) => e.t === 'batte') : risolto(p, this.celle); }
  dopoMossa(ev) {
    this.p.metti(this.terra.T + 1, 250); // il turno non finisce mai
    if (!this.finitoBene(ev)) { this.cfg.mossa?.(this, ev); this.accompagna(); this.spiega(ev); return false; }
    this.fase = 'finita'; this.togliNumeri(); this.scena.segna([]); this.dici(''); this.aggiorna(); if (this.sel >= 0) { this.scena.solleva(this.sel, false); this.sel = -1; } this.mostraFacce(-1); this.bello(); return true;
  }
  // nelle lezioni non c'è la lampadina, e chi non trovava la strada girava a vuoto davanti alla stessa frase. Fatti il doppio dei rotolamenti che servono e altri due,
  // contando anche quelli rifatti «Da capo», il bordo blu mostra dove andare, un passo alla volta, fino in fondo
  accompagna() { if (this.cfg.lezione === undefined || this.segnoMeta >= 0 || ++this.tentati !== this.cfg.minimo * 2 + 2) return; this.guidato = true; this.cfg.testo = t('lezAiuto'); this.dici(this.cfg.testo); }
  // se il dado si ferma su un paese rivale senza prenderlo si dice che numero serviva: sempre nelle lezioni, le prime volte nei rompicapo
  spiega(ev) {
    const lez = this.cfg.lezione !== undefined; if ((!lez && (M.saServe || 0) >= 6) || ev.some((e) => e.t === 'conquista')) return; const p = this.p, c = p.casella(this.mosse.at(-1) >> 2), n = p.numero(c); if (p.padrone(c) !== 2) return;
    if (!lez) { M.saServe = (M.saServe || 0) + 1; salva(); } this.dici(n === 6 ? t('serveSei') : t('serve', n), 3400);
  }
  async bello() { const vita = this.vita, e = { enigma: true, passi: this.mosse.length, minimo: this.cfg.minimo, aiutato: this.aiutato, cfg: this.cfg }; this.registra?.(e); suona('vittoria'); vibra('esito'); await this.scena.festa(1); if (vita === this.vita) this.finita(this.esito = e); }
  daCapo(inFila) { if (this.occupato) return this.accoda('daCapo'); if (!this.segni.length || this.fase !== 'mia') return; this.p.annulla(0); this.sgancia(inFila); this.mosse = []; this.segni = []; suona('tasto'); this.scena.abbassa(); this.scena.segna([]); this.scena.allinea(this.p); this.sel = -1; this.dici(this.solita()); this.mostraCifre(); this.aggiorna(); if (this.terra.dA === 1) this.seleziona(0); else this.mostraNumeri(); }
  // il prossimo passo migliore da qui: lo calcola lo stesso risolutore che ha controllato i rompicapo
  passo(massimo) { const s = risolvi(this.cfg.def, { massimo, parte: this.p.s, tetto: 260000, finito: this.cfg.meta && ((p, ev) => this.finitoBene(ev, p)) }); if (s) { const m = s.via[0], k = m >> 2; this.consiglio = { k, c: this.terra.vicini[this.p.casella(k) * 4 + (m & 3)], dadi: String(this.p.s) }; } return s; }
  aiuta() {
    if (this.occupato || this.fase !== 'mia') return; const s = this.passo(this.cfg.minimo + 6); if (!s) { suona('no'); this.dici(t('nessunaVia'), 3200); return; }
    this.aiutato = true; const { k } = this.consiglio; if (this.sel !== k) this.seleziona(k); else this.mostraNumeri(); this.dici(s.minimo === 1 ? t('ancoraUno') : t('ancoraN', s.minimo), 3800);
  }
}
