// Le regole di Rollburg. Solo logica: niente grafica, niente caso durante la partita, nessuna dipendenza.
// Lo stesso file gira nel gioco, nel computer avversario, nei test e nelle partite simulate.


// ---------- numeri a caso ripetibili (servono solo a preparare terre e rompicapo, mai durante una partita)
export function caso(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- il dado: 24 posizioni possibili, scritte come [sopra, nord, est]; le facce opposte sommano 7
export const ORIENTA = [];
const indice = new Int8Array(777).fill(-1);
for (let s = 1; s <= 6; s++) for (let n = 1; n <= 6; n++) for (let e = 1; e <= 6; e++) {
  if (new Set([s, 7 - s, n, 7 - n, e, 7 - e]).size !== 6) continue;
  const asse = (x) => (x < 4 ? x : 7 - x), segno = (x) => (x < 4 ? 1 : -1);
  const p = [asse(s), asse(n), asse(e)];
  const giri = (p[0] > p[1]) + (p[0] > p[2]) + (p[1] > p[2]);
  if (segno(s) * segno(n) * segno(e) * (giri % 2 ? -1 : 1) !== 1) continue; // solo i dadi destri, come quelli veri
  indice[s * 100 + n * 10 + e] = ORIENTA.length;
  ORIENTA.push([s, n, e]);
}
export const orientamento = (s, n, e) => indice[s * 100 + n * 10 + e];
export const SOPRA = Uint8Array.from(ORIENTA, (o) => o[0]);
// GIRA[o*4+d] = come diventa il dado dopo un rotolamento verso d (0 nord, 1 est, 2 sud, 3 ovest)
export const GIRA = new Uint8Array(96);
ORIENTA.forEach(([s, n, e], i) => {
  GIRA[i * 4] = orientamento(7 - n, s, e);
  GIRA[i * 4 + 1] = orientamento(7 - e, n, s);
  GIRA[i * 4 + 2] = orientamento(n, 7 - s, e);
  GIRA[i * 4 + 3] = orientamento(e, n, 7 - s);
});
// lo stesso dado visto dal lato opposto del tavolo
export const SPECCHIO = Uint8Array.from(ORIENTA, ([s, n, e]) => orientamento(s, 7 - n, 7 - e));

// ---------- facce speciali: agiscono quando finiscono sopra
export const FACCE = { NIENTE: 0, MURA: 1, CANNONE: 2, COLONI: 3, VENTO: 4, ORO: 5, BANDIERA: 6, SPIA: 7, MARTELLO: 8 };
export const PASSA = 255;
export const LIBERI = 3; // padrone dei paesi liberi, quelli di nessuno

// cambia quando cambiano le regole: una partita salvata con regole vecchie non si può riprendere
export const REGOLE = 2;

// l'unica regola di forza del gioco
export const batte = (a, b) => a > b || (a === 1 && b === 6);
const BATTE = new Uint8Array(64);
for (let a = 1; a < 7; a++) for (let b = 0; b < 7; b++) BATTE[a * 8 + b] = batte(a, b) ? 1 : 0;

// testata dello stato, in coda alle caselle e ai dadi
const TURNO = 0, AZIONI = 1, GIRO = 2, FINE = 3, BATTUTI = 4, PRESI = 5, VENTI = 6, TESTATA = 8;

// ---------- la terra: tutto ciò che non cambia durante la partita
export class Terra {
  constructor(d) {
    const { W, H } = d, N = W * H;
    this.W = W; this.H = H; this.N = N;
    this.acqua = new Uint8Array(N);
    for (const i of d.acqua || []) this.acqua[i] = 1;
    this.valore = new Uint8Array(N).fill(1);
    this.mura = new Uint8Array(N); // caselle dove ogni paese nasce già con le mura: le città
    for (const [i, v] of d.citta || []) { this.valore[i] = v; this.mura[i] = 1; }
    this.dadi = d.dadi;                 // [{p, c, o, facce?}] prima quelli del giocatore 1, poi quelli del 2
    this.D = d.dadi.length;
    this.dA = d.dadi.filter((x) => x.p === 1).length;
    this.paesi = d.paesi || [];         // [casella, padrone, numero, segni?] già in piedi all'inizio
    this.azioni = d.azioni || 3;
    this.primeAzioni = d.primeAzioni || this.azioni;
    this.giri = d.giri || 12;
    this.ultime = d.ultime || [this.azioni, this.azioni]; // rotolamenti dell'ultimo giro: chi comincia, chi risponde
    this.comincia = d.comincia || 1;
    this.spareggio = d.spareggio ?? 1;  // a pari paesi vince questo giocatore (0 = pareggio)
    this.vicini = new Int8Array(N * 4).fill(-1);
    for (let i = 0; i < N; i++) {
      const x = i % W, y = (i / W) | 0;
      if (y > 0) this.vicini[i * 4] = i - W;
      if (x < W - 1) this.vicini[i * 4 + 1] = i + 1;
      if (y < H - 1) this.vicini[i * 4 + 2] = i + W;
      if (x > 0) this.vicini[i * 4 + 3] = i - 1;
      for (let v = 0; v < 4; v++) { const j = this.vicini[i * 4 + v]; if (j >= 0 && (this.acqua[j] || this.acqua[i])) this.vicini[i * 4 + v] = -1; }
    }
    this.simboli = new Uint8Array(this.D * 8);
    d.dadi.forEach((x, k) => { for (const f in x.facce || {}) this.simboli[k * 8 + Number(f)] = x.facce[f]; });
    this.P = 2 * N; this.T = this.P + this.D * 2; this.misura = this.T + TESTATA;
    this.definizione = d;
  }
}

const Z = new Int32Array(200 * 256);
{ const r = caso(20261224); for (let i = 0; i < Z.length; i++) Z[i] = (r() * 4294967296) | 0; }

// ---------- la partita: una posizione che si modifica e si rimette a posto senza copie
// le mura fanno difendere un paese come se avesse un numero in più: un 5 con le mura cade solo davanti all'1, come un 6
export const difesa = (n, segni) => ((segni & 1) && n < 6 ? n + 1 : n);

export class Partita {
  constructor(terra) {
    this.t = terra;
    this.s = new Uint8Array(terra.misura);  // caselle (padrone*8+numero), segni (1 mura, 2 oro), dadi (casella, orientamento), testata
    this.occ = new Int8Array(terra.N);      // quale dado sta su una casella, -1 nessuno
    this.pila = new Int32Array(8192); this.n = 0; this.impronta = 0;
    this.inizio();
  }
  inizio() {
    const { t, s } = this;
    s.fill(0);
    for (const [c, p, n, f] of t.paesi) { s[c] = p * 8 + n; s[t.N + c] = (f || 0) | t.mura[c]; }
    t.dadi.forEach((d, k) => {
      s[t.P + k * 2] = d.c; s[t.P + k * 2 + 1] = d.o;
      if (!s[d.c] || (s[d.c] >> 3) !== d.p || (s[d.c] & 7) < SOPRA[d.o]) s[d.c] = d.p * 8 + SOPRA[d.o];
    });
    s[t.T + TURNO] = t.comincia; s[t.T + AZIONI] = t.primeAzioni;
    this.carica(s);
  }
  carica(s) {
    const { t } = this;
    if (s !== this.s) this.s.set(s);
    this.n = 0; this.impronta = 0; this.occ.fill(-1);
    for (let i = 0; i < t.T + 7; i++) this.impronta ^= Z[i * 256 + this.s[i]];
    for (let k = 0; k < t.D; k++) this.occ[this.s[t.P + k * 2]] = k;
  }
  // diventa uguale a un'altra partita, compresa la strada per tornare indietro
  copia(p) { this.s.set(p.s); this.occ.set(p.occ); this.pila.set(p.pila.subarray(0, p.n)); this.n = p.n; this.impronta = p.impronta; return this; }
  // letture comode
  get turno() { return this.s[this.t.T + TURNO]; }
  get azioni() { return this.s[this.t.T + AZIONI]; }
  get giro() { return this.s[this.t.T + GIRO]; }
  get finita() { return this.s[this.t.T + FINE] === 1; }
  get battuti() { return this.s[this.t.T + BATTUTI]; }
  get presi() { return this.s[this.t.T + PRESI]; }
  padrone(c) { return this.s[c] >> 3; }
  numero(c) { return this.s[c] & 7; }
  segni(c) { return this.s[this.t.N + c]; }
  casella(k) { return this.s[this.t.P + k * 2]; }
  verso(k) { return this.s[this.t.P + k * 2 + 1]; }
  sopra(k) { return SOPRA[this.verso(k)]; }
  di(k) { return k < this.t.dA ? 1 : 2; }

  metti(i, v) {
    const o = this.s[i]; if (o === v) return;
    this.pila[this.n++] = (i << 8) | o;
    this.impronta ^= Z[i * 256 + o] ^ Z[i * 256 + v];
    this.s[i] = v;
  }
  // tutti i cambi di una casella passano da qui (il computer ci aggancia il suo conteggio)
  cella(c, v, f) { this.metti(c, v); this.metti(this.t.N + c, f); }

  annulla(fino) {
    const { s, pila, t, occ } = this;
    while (this.n > fino) {
      const e = pila[--this.n], i = e >> 8, o = e & 255, c = s[i];
      if (i >= t.P && i < t.T && ((i - t.P) & 1) === 0) { const k = (i - t.P) >> 1; if (occ[c] === k) occ[c] = -1; occ[o] = k; }
      this.impronta ^= Z[i * 256 + o] ^ Z[i * 256 + c];
      s[i] = o;
    }
  }

  // mosse possibili: mossa = dado*4 + direzione
  legali(out) {
    const { t, s, occ } = this, { P, vicini, simboli } = t;
    const p = s[t.T], a = p === 1 ? 0 : t.dA, b = p === 1 ? t.dA : t.D;
    let n = 0;
    if (s[t.T + FINE]) return 0;
    for (let k = a; k < b; k++) {
      const c = s[P + k * 2] * 4, o = s[P + k * 2 + 1] * 4;
      for (let d = 0; d < 4; d++) {
        const j = vicini[c + d]; if (j < 0) continue;
        const q = occ[j];
        if (q >= 0) {
          if (q >= a && q < b) continue;
          const su = SOPRA[GIRA[o + d]];
          if (!BATTE[su * 8 + SOPRA[s[P + q * 2 + 1]]] && simboli[k * 8 + su] !== FACCE.MARTELLO) continue;
        }
        out[n++] = k * 4 + d;
      }
    }
    return n;
  }

  // dove torna un dado battuto: la sua casa, poi le case degli altri suoi dadi, poi la prima casella libera dal suo lato
  tana(q, preso, lasciata) {
    const { t, occ } = this, primo = q < t.dA, a = primo ? 0 : t.dA, n = primo ? t.dA : t.D - t.dA;
    const libera = (c) => c !== preso && !t.acqua[c] && (occ[c] < 0 || c === lasciata);
    for (let z = 0; z < n; z++) { const c = t.dadi[a + ((q - a + z) % n)].c; if (libera(c)) return c; }
    for (let z = 0; z < t.N; z++) { const c = primo ? t.N - 1 - z : z; if (libera(c)) return c; }
    return lasciata;
  }

  // esegue una mossa; se riceve un elenco, ci scrive che cosa è successo (serve alle animazioni)
  gioca(mossa, ev) {
    const { t, s, occ } = this, { N, P, T, vicini, simboli } = t, p = s[T];
    let gratis = 0;
    if (mossa !== PASSA) {
      const k = mossa >> 2, d = mossa & 3, c = s[P + k * 2], j = vicini[c * 4 + d], o = GIRA[s[P + k * 2 + 1] * 4 + d];
      const n = SOPRA[o], z = simboli[k * 8 + n], q = occ[j];
      ev?.push({ t: 'rotola', k, da: c, a: j, d, o, n });
      if (q >= 0) {
        const h = this.tana(q, j, c);
        occ[c] = -1; occ[j] = k; this.metti(P + k * 2, j);
        occ[h] = q; this.metti(P + q * 2, h); this.metti(T + BATTUTI, s[T + BATTUTI] + 1);
        ev?.push({ t: 'batte', k, q, da: j, a: h });
      } else { occ[c] = -1; occ[j] = k; this.metti(P + k * 2, j); }
      this.metti(P + k * 2 + 1, o);
      const v = s[j], w = v >> 3, b = v & 7, f = s[N + j];
      if (w === 0) { this.cella(j, p * 8 + n, (f & 2) | t.mura[j]); ev?.push({ t: 'fonda', c: j, p, n, f: s[N + j] }); }
      else if (w === p) { if (n > b) { this.cella(j, p * 8 + n, f); ev?.push({ t: 'cresce', c: j, p, n }); } }
      else if (BATTE[n * 8 + difesa(b, f)] || z === FACCE.SPIA) { this.cella(j, p * 8 + n, (f & 2) | t.mura[j]); if (w !== LIBERI) this.metti(T + PRESI, (s[T + PRESI] + 1) & 255); ev?.push({ t: 'conquista', c: j, p, n, f: s[N + j], eraDi: w, era: b }); }
      else ev?.push({ t: 'passa', c: j });
      if (z) {
        if (z === FACCE.VENTO) { if (w === p && !s[T + VENTI]) { this.metti(T + VENTI, 1); gratis = 1; ev?.push({ t: 'vento', k, c: j }); } }
        else if (z === FACCE.MURA) { if ((s[j] >> 3) === p && !(s[N + j] & 1)) { this.cella(j, s[j], s[N + j] | 1); ev?.push({ t: 'mura', c: j }); } }
        else if (z === FACCE.ORO) { if ((s[j] >> 3) === p && !(s[N + j] & 2)) { this.cella(j, s[j], s[N + j] | 2); ev?.push({ t: 'oro', c: j }); } }
        else if (z !== FACCE.SPIA && z !== FACCE.MARTELLO) for (let e = 0; e < 4; e++) {
          const x = vicini[j * 4 + e]; if (x < 0) continue;
          const y = s[x], r = y >> 3, g = s[N + x];
          if (z === FACCE.CANNONE) {
            if (r !== 0 && r !== p) {
              if (g & 1) { this.cella(x, y, g & 2); ev?.push({ t: 'crollaMura', c: x, colpo: 1 }); }
              else if ((y & 7) > 1) { this.cella(x, y - 1, g); ev?.push({ t: 'cala', c: x, n: (y & 7) - 1 }); }
              else if (occ[x] < 0) { this.cella(x, 0, g); ev?.push({ t: 'sparisce', c: x }); }
            }
          } else if (z === FACCE.COLONI) { if (r === 0) { this.cella(x, p * 8 + 1, g | t.mura[x]); ev?.push({ t: 'fonda', c: x, p, n: 1, f: s[N + x], coloni: 1 }); } }
          else if (z === FACCE.BANDIERA) { if (r === p && (y & 7) < 6) { this.cella(x, y + 1, g); ev?.push({ t: 'cresce', c: x, p, n: (y & 7) + 1, bandiera: 1 }); } }
        }
      }
      if (!gratis) this.metti(T + AZIONI, s[T + AZIONI] - 1);
    } else this.metti(T + AZIONI, 0);
    if (s[T + AZIONI] === 0) {
      this.metti(T, 3 - p); this.metti(T + VENTI, 0);
      const primo = 3 - p === t.comincia;
      if (primo) {
        this.metti(T + GIRO, s[T + GIRO] + 1);
        if (s[T + GIRO] >= t.giri) { this.metti(T + AZIONI, t.azioni); this.metti(T + FINE, 1); ev?.push({ t: 'fine' }); return; }
      }
      this.metti(T + AZIONI, s[T + GIRO] === t.giri - 1 ? t.ultime[primo ? 0 : 1] : t.azioni);
      ev?.push({ t: 'turno', p: 3 - p });
    }
  }

  punti() {
    const { s, t } = this; let a = 0, b = 0;
    for (let i = 0; i < t.N; i++) { const w = s[i] >> 3; if (w === 0 || w === LIBERI) continue; const v = t.valore[i] + (s[t.N + i] >> 1); if (w === 1) a += v; else b += v; }
    return [a, b];
  }
  vincitore() { const [a, b] = this.punti(); return a > b ? 1 : b > a ? 2 : this.t.spareggio; }
}
