// Il computer avversario. Usa le stesse regole del giocatore, non vede niente di nascosto (non c'è niente di nascosto)
// e non riceve mai aiuti: i livelli cambiano solo quanto lontano guarda e quanto spesso si distrae.
import { Partita, SOPRA, GIRA, PASSA, FACCE, LIBERI, batte, difesa, caso } from './regole.js';

// accordati con strumenti/accorda.js: 120 giri da 100 partite; contro quelli messi a mano vincono 73 volte su 100 (±4)
export const PESI = { casa: 10, solido: [0, 1.07, 1.45, 2.23, 3.5, 5.75, 6.04], vicino: 3.32, vicino2: 1.18, vuota: 0.56, presa: 2.97, faccia: 0.45, calo: 0.74, resta: 0.66 };

// Modi di giocare: a quasi parità ognuno sceglie il piano che gli somiglia di più, e per questo è un po' meno forte di quanto potrebbe.
// Il numero dice quanto è disposto a perdere, in punti di giudizio (un paese vale 10). Chi gioca lo legge nella descrizione dell'avversario.
export const MODI = {
  largo: (q) => q.fonda * 8 + q.bordo * 7,    // terre vuote e bordi
  macina: (q) => (q.dadi === 1 ? 20 : 0),     // fa girare un dado solo
  prende: (q) => q.prese * 16 - q.fonda * 10, // paesi già fatti: i tuoi
  caccia: (q) => q.battuti * 32,              // i tuoi dadi
  centro: (q) => q.centro * 6,                // le caselle in mezzo
  alto: (q) => q.alti * 13,                   // paesi da 5 e da 6, duri da prendere
};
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
  // quanto un piano somiglia a un modo di giocare
  gusto(a, modo) {
    if (!modo) return 0; const { t } = this, segno = this.n, conto = this.conto, q = { fonda: 0, bordo: 0, prese: 0, battuti: 0, centro: 0, alti: 0, dadi: 0 }; let visti = 0; const ev = [];
    for (const m of a) { if (m !== PASSA) visti |= 1 << (m >> 2); this.gioca(m, ev); }
    for (const e of ev) {
      if (e.t === 'batte') q.battuti++; else if (e.t === 'conquista') q.prese++; else if (e.t === 'fonda') q.fonda++;
      if (e.t === 'fonda' || e.t === 'conquista' || e.t === 'cresce') { if (e.n > 4) q.alti++; }
      if (e.t === 'rotola') { const x = e.a % t.W, y = (e.a / t.W) | 0; if (!x || !y || x === t.W - 1 || y === t.H - 1) q.bordo++; if (Math.abs(x - (t.W - 1) / 2) <= 1 && Math.abs(y - (t.H - 1) / 2) <= 1) q.centro++; }
    }
    for (let k = visti; k; k &= k - 1) q.dadi++;
    this.annulla(segno); this.conto = conto; return MODI[modo](q);
  }
  // generatore: si ferma ogni tanto, così lo schermo non si blocca mentre pensa
  *pensa(s, o, r) {
    this.pronto(s);
    const p = this.turno, elenco = this.finali(p, o.largo || 1e9), perde = (x, y) => y.v - x.v;
    for (const e of elenco) { e.g = (o.modo ? this.gusto(e.a, o.modo) : 0) + (r && o.varia ? r() * o.varia : 0); e.v += e.g; } elenco.sort(perde);
    if (elenco.length === 1 || elenco[0].v > 5e4 || !o.mosse) return elenco[0];
    // primo sguardo: per ogni mia fine di turno, la risposta migliore del rivale
    const scelte = elenco.slice(0, o.mosse), segno = this.n, conto = this.conto;
    for (const e of scelte) {
      for (const a of e.a) this.gioca(a);
      if (this.finita) e.x = this.giudizio(p);
      else { const R = this.finali(3 - p, o.risposte || 1e9); if (o.seguito) { R.sort(perde); R.length = Math.min(R.length, o.seguito); e.R = R; e.x = -R[0].v; } else { let v = -1e18; for (const r of R) if (r.v > v) v = r.v; e.x = -v; } }
      e.x += e.v * 0.02 + e.g; this.annulla(segno); this.conto = conto; yield;
    }
    scelte.sort((x, y) => y.x - x.x); if (!o.seguito) return scelte[0];
    // secondo sguardo: dopo le risposte più dure, che cosa posso ancora fare io. Appena una mossa è già peggio della migliore, si passa oltre
    let migliore = -1e18, vince = scelte[0];
    for (const e of scelte) {
      let x = e.x;
      if (e.R) {
        let peggio = 1e18; for (const a of e.a) this.gioca(a); const s1 = this.n, c1 = this.conto;
        for (const r of e.R) {
          for (const a of r.a) this.gioca(a);
          let v = this.giudizio(p); if (!this.finita) v = 0.4 * v + 0.6 * this.seguito(p, o);
          this.annulla(s1); this.conto = c1; if (v < peggio) peggio = v; x = peggio + e.v * 0.02 + e.g; if (x <= migliore) break; if (o.piano) yield;
        }
        this.annulla(segno); this.conto = conto;
      }
      if (x > migliore) { migliore = x; vince = e; } yield;
    }
    return vince;
  }
  // quanto vale il mio turno dopo; con «ancora» guarda anche la risposta del rivale a quello
  seguito(p, o) {
    const F = this.finali(p, o.seguitoLargo || 14); let q = -1e18; for (const y of F) if (y.v > q) q = y.v;
    if (!o.ancora || q > 5e4) return q;
    F.sort((x, y) => y.v - x.v); const s0 = this.n, c0 = this.conto; let meglio = -1e18;
    for (const y of F.slice(0, o.ancora)) { for (const a of y.a) this.gioca(a); let v = this.giudizio(p); if (!this.finita) { let w = -1e18; for (const z of this.finali(3 - p, o.ancoraLargo || 14)) if (z.v > w) w = z.v; v = -w; } this.annulla(s0); this.conto = c0; if (v > meglio) meglio = v; }
    return 0.5 * q + 0.5 * meglio;
  }
  subito(s, o) { const g = this.pensa(s, o); let r; do r = g.next(); while (!r.done); return r.value; }
}

// ---------- livelli
// Otto avversari a gradini regolari, misurati facendoli giocare fra loro (docs/misure.md). Nessuno riceve aiuti: cambia solo quanto guardano.
// caso: sceglie un rotolamento alla volta, a occhio, e ogni tanto a caso. svista: probabilità, a ogni turno, di vedere solo pochi piani (viste).
// varia: fra piani quasi uguali sceglie a sorte (in punti di giudizio: 3 = tre decimi di paese), così una partita vinta non si rifà a memoria.
// modo: che cosa preferisce fare (MODI). mosse, risposte: quanti piani suoi pesa e quante risposte del rivale. seguito, ancora: quanti turni dopo guarda ancora.
export const LIVELLI = [
  { id: 1, caso: 0.3, numero: 0 },
  { id: 2, svista: 0.95, viste: 8, modo: 'largo' },
  { id: 3, svista: 0.62, viste: 12, modo: 'macina' },
  { id: 4, svista: 0.36, viste: 20, modo: 'prende', varia: 3 },
  { id: 5, svista: 0.22, viste: 28, mosse: 8, risposte: 10, modo: 'caccia', varia: 3 },
  { id: 6, mosse: 12, risposte: 16, modo: 'centro', varia: 3 },
  { id: 7, mosse: 20, risposte: 30, seguito: 3, seguitoLargo: 12, modo: 'alto', varia: 3 },
  { id: 8, mosse: 40, seguito: 6, seguitoLargo: 30, ancora: 3, ancoraLargo: 14, piano: true, varia: 3 },
];
// Gioca a occhio, come chi comincia: un rotolamento alla volta, prende quello che vede subito e ogni tanto muove a caso.
function aOcchio(c, s, L, r) {
  c.pronto(s); const { t } = c, chi = c.turno, segno = c.n, buf = c.buf[11], fatte = [];
  while (!c.finita && c.turno === chi) {
    const n = c.legali(buf); let m = PASSA, best = -1;
    if (n && r() < L.caso) m = buf[(r() * n) | 0];
    else for (let i = 0; i < n; i++) {
      const k = buf[i] >> 2, d = buf[i] & 3, j = t.vicini[c.casella(k) * 4 + d], di = c.padrone(j);
      const v = (di === chi ? 0 : di === 3 - chi ? 2 : 1) * t.valore[j] + (c.occ[j] >= 0 ? 1 : 0) + L.numero * SOPRA[GIRA[c.verso(k) * 4 + d]] + r() * 0.5; if (v > best) { best = v; m = buf[i]; }
    }
    fatte.push(m); c.gioca(m);
  }
  c.annulla(segno); return fatte;
}
export function* turnoComputer(cervello, s, livello, r) {
  const L = typeof livello === 'object' ? livello : LIVELLI[livello - 1];
  if (L.caso !== undefined) { const m = aOcchio(cervello, s, L, r); yield; return m; }
  if (L.svista && r() < L.svista) {
    cervello.pronto(s);
    const tutte = cervello.finali(cervello.turno), viste = [];
    for (let i = 0; i < L.viste; i++) viste.push(tutte[(r() * tutte.length) | 0]);
    if (L.modo) for (const e of new Set(viste)) e.v += cervello.gusto(e.a, L.modo); viste.sort((a, b) => b.v - a.v); yield; return viste[0].a;
  }
  return (yield* cervello.pensa(s, L, r)).a;
}
export const casoPartita = caso;
export { LIBERI };
