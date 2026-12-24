// Il computer avversario. Usa le stesse regole del giocatore, non vede niente di nascosto (non c'è niente di nascosto)
// e non riceve mai aiuti: i livelli cambiano solo quanto lontano guarda e quanto spesso si distrae.
import { Partita, SOPRA, GIRA, PASSA, FACCE, LIBERI, batte, difesa, caso } from './regole.js';

export const PESI = { casa: 10, solido: [0, 0.6, 1.2, 2, 3.2, 4.8, 6], vicino: 2.2, vicino2: 0.7, vuota: 1, presa: 1.7, faccia: 0.45, calo: 0.85, resta: 0.35 };

const B = new Uint8Array(64);
for (let a = 1; a < 7; a++) for (let b = 0; b < 7; b++) B[a * 8 + b] = batte(a, b) ? 1 : 0;

export class Cervello extends Partita {
  constructor(terra, pesi = PESI) {
    super(terra);
    this.w = pesi; this.conto = 0; this.tardi = -1;
    this.tav = new Float64Array(terra.N * 4 * 32);
    this.buf = Array.from({ length: 12 }, () => new Uint8Array(64));
    this.nodi = 0;
  }
  // quanto vale ogni casella per il primo giocatore; verso la fine conta meno la solidità e più il numero di paesi
  tabella(tardi) {
    if (this.tardi === tardi) return; this.tardi = tardi;
    const { t, w, tav } = this;
    for (let i = 0; i < t.N; i++) for (let f = 0; f < 4; f++) {
      const val = t.valore[i] + (f >> 1);
      for (let o = 1; o < 3; o++) for (let n = 0; n < 8; n++) {
        const x = w.casa * val + (w.solido[difesa(n, f)] || 0) * val * tardi;
        tav[(i * 4 + f) * 32 + o * 8 + n] = o === 1 ? x : -x;
      }
    }
  }
  pronto(s) {
    this.carica(s); this.nodi = 0;
    this.tabella(1 - this.w.calo * (this.giro / this.t.giri));
    let v = 0; const { t, tav } = this; for (let i = 0; i < t.N; i++) v += tav[(i * 4 + this.s[t.N + i]) * 32 + this.s[i]];
    this.conto = v;
  }
  cella(c, v, f) {
    const { s, tav } = this, N = this.t.N;
    this.conto += tav[(c * 4 + f) * 32 + v] - tav[(c * 4 + s[N + c]) * 32 + s[c]];
    this.metti(c, v); this.metti(N + c, f);
  }
  // che cosa può raggiungere un dado con uno e con due rotolamenti
  portata(k) {
    const { t, s, w } = this, { N, P, vicini, valore, simboli } = t;
    const c = s[P + k * 2], o = s[P + k * 2 + 1], q = k < t.dA ? 1 : 2;
    let u = 0;
    for (let d = 0; d < 4; d++) {
      const j = vicini[c * 4 + d]; if (j < 0) continue;
      const o2 = GIRA[o * 4 + d], su = SOPRA[o2], z = s[j], zo = z >> 3, f = s[N + j], sp = simboli[k * 8 + su];
      let g = (zo === 0 ? w.vuota : zo === q ? 0 : (B[su * 8 + difesa(z & 7, f)] || sp === FACCE.SPIA) ? w.presa : 0) * (valore[j] + (f >> 1));
      if (sp) g += w.faccia;
      u += g * w.vicino;
      for (let e = 0; e < 4; e++) {
        const j2 = vicini[j * 4 + e]; if (j2 < 0 || j2 === c) continue;
        const z2 = s[j2], y = z2 >> 3; if (y === q) continue;
        const su2 = SOPRA[GIRA[o2 * 4 + e]];
        u += w.vicino2 * (y === 0 ? w.vuota : B[su2 * 8 + difesa(z2 & 7, s[N + j2])] ? w.presa : 0) * valore[j2];
      }
    }
    return u;
  }
  giudizio(p) {
    const { t } = this; this.nodi++;
    if (this.finita) { const [a, b] = this.punti(), v = this.vincitore(), d = p === 1 ? a - b : b - a; return d * 10 + (v === p ? 1e5 : v === 0 ? 0 : -1e5); }
    let x = 0; for (let k = 0; k < t.dA; k++) x += this.portata(k); for (let k = t.dA; k < t.D; k++) x -= this.portata(k);
    const v = this.conto + x * (this.w.resta + (1 - this.w.resta) * this.tardi);
    return p === 1 ? v : -v;
  }
  // tutte le fini di turno diverse fra loro, ognuna con le mosse per arrivarci
  finali(p, largo = 1e9) {
    const segno0 = this.n, conto0 = this.conto, fatti = []; let ora = [{ a: [], v: 0 }];
    for (let liv = 0; liv < 10 && ora.length; liv++) {
      const poi = [], visti = new Set(), buf = this.buf[liv];
      for (const x of ora) {
        for (const a of x.a) this.gioca(a);
        const segno1 = this.n, conto1 = this.conto, c = this.legali(buf);
        for (let i = 0; i <= c; i++) { // ci si può anche fermare prima: vale per tutti, computer e persone
          const a = i < c ? buf[i] : PASSA;
          this.gioca(a);
          if (!visti.has(this.impronta)) {
            visti.add(this.impronta);
            const fine = this.turno !== p || this.finita;
            (fine ? fatti : poi).push({ a: x.a.concat(a), v: fine || largo < 1e9 ? this.giudizio(p) : 0 });
          }
          this.annulla(segno1); this.conto = conto1;
        }
        this.annulla(segno0); this.conto = conto0;
      }
      if (poi.length > largo) { poi.sort((x, y) => y.v - x.v); poi.length = largo; }
      ora = poi;
    }
    return fatti;
  }
  // generatore: si ferma ogni tanto, così lo schermo non si blocca mentre pensa
  *pensa(s, o) {
    this.pronto(s);
    const p = this.turno, elenco = this.finali(p, o.largo || 1e9);
    elenco.sort((x, y) => y.v - x.v);
    if (elenco.length === 1 || elenco[0].v > 5e4) return elenco[0];
    if (!o.mosse) return elenco[0];
    const scelte = elenco.slice(0, o.mosse), segno = this.n, conto = this.conto;
    for (const e of scelte) {
      for (const a of e.a) this.gioca(a);
      if (this.finita) e.x = this.giudizio(p);
      else {
        const R = this.finali(3 - p, o.risposte || 1e9);
        if (!o.seguito) { let r = R[0]; for (const q of R) if (q.v > r.v) r = q; for (const a of r.a) this.gioca(a); e.x = this.giudizio(p); }
        else {
          R.sort((x, y) => y.v - x.v); let peggio = 1e18; const s1 = this.n, c1 = this.conto;
          for (const r of R.slice(0, o.seguito)) {
            for (const a of r.a) this.gioca(a);
            let v = this.giudizio(p);
            if (!this.finita) { let q = -1e18; for (const y of this.finali(p, o.seguitoLargo || 14)) if (y.v > q) q = y.v; v = 0.4 * v + 0.6 * q; }
            if (v < peggio) peggio = v;
            this.annulla(s1); this.conto = c1;
            if (o.piano) yield;
          }
          e.x = peggio;
        }
      }
      e.x += e.v * 0.02;
      this.annulla(segno); this.conto = conto;
      yield;
    }
    scelte.sort((x, y) => y.x - x.x);
    return scelte[0];
  }
  subito(s, o) { const g = this.pensa(s, o); let r; do r = g.next(); while (!r.done); return r.value; }
}

// ---------- livelli
// svista = probabilità, a ogni turno, di giocare la mossa migliore solo fra poche viste a caso
export const LIVELLI = [
  { id: 1, svista: 0.85, viste: 6 },
  { id: 2, svista: 0.5, viste: 12 },
  { id: 3, svista: 0.15, viste: 40 },
  { id: 4, mosse: 8, risposte: 10 },
  { id: 5, mosse: 40 },
  { id: 6, mosse: 24, risposte: 40, seguito: 3, seguitoLargo: 14 },
];
export function* turnoComputer(cervello, s, livello, r) {
  const L = livello.viste || livello.mosse ? livello : LIVELLI[livello - 1];
  if (L.svista && r() < L.svista) {
    cervello.pronto(s);
    const tutte = cervello.finali(cervello.turno), viste = [];
    for (let i = 0; i < L.viste; i++) viste.push(tutte[(r() * tutte.length) | 0]);
    viste.sort((a, b) => b.v - a.v); yield; return viste[0].a;
  }
  return (yield* cervello.pensa(s, L)).a;
}
export const casoPartita = caso;
export { LIBERI };
