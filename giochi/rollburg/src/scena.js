// Il tavolo in tre dimensioni. Disegna solo quando qualcosa cambia, così il telefono non scalda.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LATO, PUNTI, GIRI, geoTessera, geoCasa, geoTorre, geoCampanile, geoNatura, geoDado, geoPunti, geoCornice, geoPiastra, GIRO_FACCIA, geoMura, geoBorchia, geoRiva, tinta } from './forme.js';
import { scegliOmbre } from './ombre.js';
import { Ospite } from './ospite.js';
import { GIRA, SOPRA, caso } from './regole.js';

// tetti scuri su caselle chiare: un paese si riconosce a colpo d'occhio, anche in bianco e nero. I dadi restano più pieni di tutto
export const SQUADRE = {
  0: { tetto: '#9AA29B', tessera: '#E3E0D2' },
  1: { dado: '#1F378F', punti: '#FFF9EC', tetto: '#4A69C2', tessera: '#C6D2F3', ui: '#263E88' },
  2: { dado: '#E4590F', punti: '#FFF9EC', tetto: '#C45A0F', tessera: '#FBD49A', ui: '#A8430A' },
  3: { tetto: '#8C8A84', tessera: '#CFCBBF' },
};
export const AMBIENTI = {
  prato: { panno: '#B9D3C6', fondo: '#CFE2D8', bordo: '#8DB7B0', cornice: '#A9744C', filo: '#EBC97F', libera: ['#CFDCAB', '#C6D5A0'], acqua: '#5FA9B4', natura: ['chioma', 'pino', 'chioma'], sassi: 0.14 },
  duna: { panno: '#E0C7A2', fondo: '#EBD9BE', bordo: '#C99F78', cornice: '#8F5B41', filo: '#F0CC86', libera: ['#EADFC8', '#E2D5BA'], acqua: '#58A8A6', natura: ['cactus', 'cactus', 'sasso'], sassi: 0.3 },
  neve: { panno: '#C6D7E3', fondo: '#DCE7EE', bordo: '#9DB6C8', cornice: '#5E7389', filo: '#D9E6EE', libera: ['#F4F7F7', '#E9EFF1'], acqua: '#8CC3D8', natura: ['neve', 'neve', 'pino'], sassi: 0.12 },
  laguna: { panno: '#8FCBC7', fondo: '#A9DAD6', bordo: '#4F9FA6', cornice: '#C49A6C', filo: '#F4E3B0', libera: ['#F0EAD8', '#E8E0CB'], acqua: '#3E9FB0', natura: ['palma', 'palma', 'sasso'], sassi: 0.15 },
  sera: { panno: '#767EA8', fondo: '#8C93B8', bordo: '#4C5480', cornice: '#3B3454', filo: '#E8B96A', libera: ['#D3CFD9', '#C8C4D1'], acqua: '#4B6FA6', natura: ['pino', 'chioma', 'pino'], sassi: 0.15 },
};
const ACQUA = -0.082;
const alza = (n) => (n ? 0.02 + n * 0.03 : 0);
const salto = (dx, dz, alla) => (1.1 + Math.hypot(dx, dz) * 0.16) * (alla ? 1.45 : 1); // quanto sale un dado battuto che vola a casa
const curva = { lineare: (t) => t, esce: (t) => 1 - (1 - t) ** 3, entraEsce: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), cade: (t) => t * t * (1.9 - 0.9 * t), rimbalza: (t) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; } };
const ASSI = [new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1)], SEGNO = [-1, -1, 1, 1];
const M = new T.Matrix4(), V = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), K = new T.Color(), K2 = new T.Color(), ZERO = new T.Matrix4().makeScale(0, 0, 0), RITTO = new T.Quaternion();

function materiale(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, ...o });
  // il colore della squadra tinge solo le parti segnate (tetti, bandiere, corpo del dado)
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSq;').replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, aSq);\n#endif'); };
  m.customProgramCacheKey = () => 'squadra'; return m;
}

export class Scena {
  constructor(canvas, { riduci = false } = {}) {
    this.canvas = canvas; this.riduci = riduci; this.velocita = 1; this.fretta = 1;
    this.moti = new Set(); this.sporco = true; this.spenta = false; this.dpr = Math.min(2, window.devicePixelRatio || 1); this.lenti = 0; this.suona = () => {}; this.tolto = this.vuote = this.viste = this.riparate = 0; this.guardata = -1e4;
    // la misura vera prima di accendere la grafica: così la memoria del disegno si prende una volta sola
    canvas.width = Math.max(1, Math.floor(innerWidth * this.dpr)); canvas.height = Math.max(1, Math.floor(innerHeight * this.dpr));
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping; this.ombre = scegliOmbre(r);
    this.sc = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 1, 1, 90);
    this.incl = 67; this.margine = { su: 0, giu: 0, sx: 10, dx: 10 }; this.raggio = new T.Raycaster();
    this.#luci(); this.#terra(); this.#fisse(); this.ospite = new Ospite(this);
    // Un dito che lascia il tavolo in velocità sembra uno scorrimento: il telefono si tiene il tocco dopo per «fermarlo», e un «Annulla» premuto subito si perdeva. Sul tavolo non c'è niente da far scorrere
    canvas.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.spenta = true; this.persa?.(); });
    canvas.addEventListener('webglcontextrestored', () => { this.spenta = false; this.vuote = this.viste = 0; this.#ambiente(); this.r.shadowMap.needsUpdate = true; this.disegna(); });
    this.giro = this.giro.bind(this);
  }
  #luci() {
    const sole = this.sole = new T.DirectionalLight('#FFF0DA', 2.2); sole.position.set(-8, 14, 6.4); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048);
    sole.shadow.bias = -0.0005; sole.shadow.normalBias = 0.02; sole.shadow.radius = 3; this.sc.add(sole, sole.target);
    this.cielo = new T.HemisphereLight('#D9E9F3', '#B99F82', 0.72); this.sc.add(this.cielo); this.#ambiente();
  }
  #ambiente() { // luce diffusa e riflessi morbidi sui dadi, calcolati una volta
    const s = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), p = g.attributes.position, c = [], a = new T.Color('#C9DCE4'), b = new T.Color('#FBF6EA'), d = new T.Color('#96836C');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; K.copy(a).lerp(y > 0 ? b : d, Math.abs(y)); c.push(K.r, K.g, K.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const lampada = (x, y, z, w, h, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * 0.96, k * 0.9), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    lampada(-5, 7, 3, 5, 3, 8); lampada(6, 5, -5, 2, 5, 2.6); lampada(1, 8, -4, 4, 2, 4);
    const pm = new T.PMREMGenerator(this.r); this.sc.environment?.dispose?.(); this.sc.environment = pm.fromScene(s, 0.02, 0.1, 50).texture; this.sc.environmentIntensity = 0.36; pm.dispose();
  }
  #terra() {
    const g = new T.CircleGeometry(1, 48, 0, Math.PI * 2); g.rotateX(-Math.PI / 2); this.geoFondo = new T.RingGeometry(0, 1, 48, 14); this.geoFondo.rotateX(-Math.PI / 2);
    this.geoFondo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(this.geoFondo.attributes.position.count * 3), 3));
    this.fondo = new T.Mesh(this.geoFondo, new T.MeshBasicMaterial({ vertexColors: true })); this.fondo.position.y = -0.62; this.fondo.scale.setScalar(26);
    this.ombra = new T.Mesh(new T.PlaneGeometry(18, 18).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: '#1E3242', opacity: 0.24 })); this.ombra.position.y = -0.6; this.ombra.receiveShadow = true;
    this.sc.add(this.fondo, this.ombra);
  }
  #fisse() { // forme che non cambiano da una terra all'altra
    this.G = { tessera: geoTessera(), casa: geoCasa(), torre: geoTorre(), campanile: geoCampanile(), dado: geoDado(), punti: geoPunti(), cornice: geoCornice(), mura: geoMura(), borchia: geoBorchia(), riva: geoRiva(), sbuffo: tinta(new T.IcosahedronGeometry(0.06, 1), '#ffffff', 1) };
    this.mat = { tessera: materiale({ roughness: 0.5 }), casa: materiale({ roughness: 0.62, side: T.FrontSide }), dado: materiale({ roughness: 0.24 }), punti: materiale({ roughness: 0.35 }), natura: materiale({ roughness: 0.8, flatShading: false }), sbuffo: new T.MeshBasicMaterial({ color: '#FFF8EA', transparent: true, opacity: 0.85 }), oro: new T.MeshStandardMaterial({ color: '#E3B758', metalness: 0.45, roughness: 0.32 }), argento: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.3 }), riva: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false }), panno: new T.MeshBasicMaterial({ vertexColors: true, depthWrite: false }) }; /* il panno non copre mai la fascia ricamata che gli sta sopra: sono quasi alla stessa altezza, e su certi schermi larghi vinceva lui */
    this.sbuffi = new T.InstancedMesh(this.G.sbuffo, this.mat.sbuffo, 48); this.sbuffi.frustumCulled = false; for (let i = 0; i < 48; i++) this.sbuffi.setMatrixAt(i, ZERO); this.primoSbuffo = 0; this.sc.add(this.sbuffi);
    this.segni = new T.InstancedMesh(this.G.cornice, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 64); this.segni.frustumCulled = false; this.segni.renderOrder = 3; this.segni.count = 0; this.sc.add(this.segni); // caselle evidenziate
  }

  // ---------- costruzione di una terra
  mostra(terra, ambiente = 'prato', seme = 1) {
    const { W, H, N } = terra, A = AMBIENTI[ambiente] || AMBIENTI.prato; this.t = terra; this.A = A; this.epoca = (this.epoca || 0) + 1; // chi stava ancora animando la terra di prima si ferma
    this.moti.clear();
    if (this.campo) { this.sc.remove(this.campo); this.campo.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.mia) o.geometry.dispose(); }); }
    const g = this.campo = new T.Group(); this.sc.add(g);
    // oltre le fasce lo sfondo sfuma verso gli angoli. Dove le strisce ai bordi le dipinge il telefono (telefono.js: colStrisce) resta di un colore solo, come loro: sugli schermi larghi si vedeva lo stacco
    const { fondo, bordo } = this.liscia ? { fondo: A.panno, bordo: A.panno } : A; this.sc.background = new T.Color(bordo);
    { const p = this.geoFondo.attributes.position, c = this.geoFondo.attributes.color, a = new T.Color(fondo), b = new T.Color(bordo); for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); K.copy(a).lerp(b, T.MathUtils.smoothstep(d, 0.14, 0.62)); c.setXYZ(i, K.r, K.g, K.b); } c.needsUpdate = true; }
    const X = (c) => (c % W) - (W - 1) / 2, Z = (c) => ((c / W) | 0) - (H - 1) / 2; this.X = X; this.Z = Z;
    this.#panno(g, A);
    // vassoio
    const vass = new RoundedBoxGeometry(W + 0.42, 0.5, H + 0.42, 5, 0.2), base = new T.Mesh(vass, new T.MeshStandardMaterial({ color: A.cornice, roughness: 0.6 })); base.position.y = -0.35; base.castShadow = base.receiveShadow = true; base.userData.mia = 1; g.add(base);
    // un vassoio invisibile un po' più largo, solo dalla parte dell'ombra, copre le punte dei comignoli, che sembravano sporco
    { const o = new T.Mesh(new RoundedBoxGeometry(W + 0.62, 0.5, H + 0.58, 5, 0.24), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); o.position.set(0.1, -0.35, -0.08); o.castShadow = true; o.userData.mia = 1; g.add(o); }
    { const f = (o, w, h, r) => { o.moveTo(-w + r, -h); o.lineTo(w - r, -h); o.quadraticCurveTo(w, -h, w, -h + r); o.lineTo(w, h - r); o.quadraticCurveTo(w, h, w - r, h); o.lineTo(-w + r, h); o.quadraticCurveTo(-w, h, -w, h - r); o.lineTo(-w, -h + r); o.quadraticCurveTo(-w, -h, -w + r, -h); return o; }, s = f(new T.Shape(), W / 2 + 0.115, H / 2 + 0.115, 0.12); s.holes.push(f(new T.Path(), W / 2 + 0.085, H / 2 + 0.085, 0.1)); const filo = new T.Mesh(new T.ShapeGeometry(s, 6).rotateX(-Math.PI / 2), this.mat.oro.clone()); filo.material.color.set(A.filo); filo.position.y = -0.096; filo.receiveShadow = true; filo.userData.mia = 1; g.add(filo); }
    const inst = (geo, mat, n, ombre = true) => { const m = new T.InstancedMesh(geo, mat, Math.max(1, n)); m.castShadow = ombre; m.receiveShadow = true; m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3).fill(1), 3); for (let i = 0; i < Math.max(1, n); i++) m.setMatrixAt(i, ZERO); g.add(m); return m; };
    this.tess = inst(this.G.tessera, this.mat.tessera, N); this.cas = inst(this.G.casa, this.mat.casa, N * 6); this.tor = inst(this.G.torre, this.mat.casa, N); this.campa = inst(this.G.campanile, this.mat.casa, N);
    this.dadi = inst(this.G.dado, this.mat.dado, terra.D); this.punti = inst(this.G.punti, this.mat.punti, terra.D, false);
    this.forge = []; for (let k = 0; k < terra.D; k++) for (let n = 1; n < 7; n++) if (terra.simboli[k * 8 + n]) this.forge.push({ k, n, giro: new T.Matrix4().makeRotationFromQuaternion(GIRO_FACCIA[n]) });
    for (let n = 1; n < 7; n++) { const F = this.forge.filter((x) => x.n === n); if (!F.length) continue; const m = new T.InstancedMesh(this.G['pia' + n] ||= geoPiastra(n), this.mat.argento, F.length); m.frustumCulled = false; m.receiveShadow = true; g.add(m); F.forEach((x, i) => { x.m = m; x.i = i; }); }
    this.mur = inst(this.G.mura, this.mat.casa, N); this.bor = new T.InstancedMesh(this.G.borchia, this.mat.oro, N * 4); this.bor.frustumCulled = false; this.bor.receiveShadow = true; for (let i = 0; i < N * 4; i++) this.bor.setMatrixAt(i, ZERO); g.add(this.bor);
    { const L = []; for (let i = 0; i < N; i++) if (terra.acqua[i]) L.push(i); if (L.length) { const m = new T.InstancedMesh(this.G.riva, this.mat.riva, L.length); m.frustumCulled = false; m.renderOrder = 1; L.forEach((c, i) => m.setMatrixAt(i, M.compose(V.set(X(c), ACQUA + 0.006, Z(c)), Q.setFromAxisAngle(S.set(0, 1, 0), (i * 7 % 4) * Math.PI / 2), S.set(1, 1, 1)))); g.add(m); } }
    const citta = []; for (let i = 0; i < N; i++) if (terra.valore[i] > 1) citta.push(i);
    this.cit = null; this.nCitta = new Map(citta.map((c, i) => [c, i])); if (citta.length) { this.cit = new T.InstancedMesh(this.G.cornice, this.mat.oro, citta.length); this.cit.receiveShadow = true; this.cit.frustumCulled = false; g.add(this.cit); }
    // natura
    const r = caso(seme * 7 + 3), tipi = [...new Set([...A.natura, 'sasso'])], posti = Object.fromEntries(tipi.map((t) => [t, []])); this.nat = {}; this.natDi = Array.from({ length: N }, () => []);
    for (let c = 0; c < N; c++) { if (terra.acqua[c]) continue; const quanti = r() < 0.24 ? 0 : 1 + ((r() * 2.6) | 0), giro = r() * 6.28; for (let i = 0; i < quanti; i++) { const tipo = r() < A.sassi ? 'sasso' : A.natura[(r() * A.natura.length) | 0], a = giro + (i / quanti) * 6.28 + r() * 0.7, d = quanti === 1 ? r() * 0.16 : 0.21 + r() * 0.07; this.natDi[c].push([tipo, posti[tipo].length]); posti[tipo].push([X(c) + Math.cos(a) * d, Z(c) + Math.sin(a) * d, 1.15 + r() * 0.5, r() * 6.28]); } }
    for (const t of tipi) if (posti[t].length) { this.nat[t] = inst(this.G['n_' + t] ||= geoNatura(t), this.mat.natura, posti[t].length); this.nat[t].userData.posti = posti[t]; }
    this.vis = Array.from({ length: N }, () => ({ p: 0, n: 0, f: 0, h: 0, k: new T.Color(), nat: 1, casa: 1 }));
    this.pose = Array.from({ length: terra.D }, () => ({ c: 0, x: 0, y: 0, z: 0, q: new T.Quaternion(), sy: 1, o: 0 }));
    for (let k = 0; k < terra.D; k++) { const s = SQUADRE[k < terra.dA ? 1 : 2]; this.dadi.setColorAt(k, K.set(s.dado)); this.punti.setColorAt(k, K.set(s.punti)); }
    const l = Math.hypot(W, H) / 2 + 1.2; Object.assign(this.sole.shadow.camera, { left: -l, right: l, top: l, bottom: -l, near: 4, far: 34 }); this.sole.shadow.camera.updateProjectionMatrix();
    this.segna([]); this.inquadra(); this.r.shadowMap.needsUpdate = true;
  }
  // Un piccolo plastico fatto coi pezzi del tavolo, copiato su un foglio trasparente: è la mappa del Viaggio.
  // Si disegna in un angolo della tela di sempre, senza cambiarle misura. `pezzo` risponde come una partita (padrone, numero, segni, occ, casella, verso).
  // Restituisce, per ogni casella, dove cade il suo centro (da 0 a 1) e quanto è larga e alta.
  ritratto(tela, terra, pezzo, { ambiente, seme, largo, segni = [], incl = 58 }) {
    if (this.spenta) return null; const r = this.r, prima = { cam: this.cam, dopo: this.dopoInquadra, posto: this.posto }; this.dopoInquadra = null; this.posto = 0; this.ospite.siede(0);
    this.mostra(terra, ambiente, seme); this.allinea(pezzo); this.segna(segni);
    const { W, H } = terra, e = incl * Math.PI / 180, cam = new T.PerspectiveCamera(20, 1, 1, 90), angoli = []; for (const x of [-W / 2 - 0.23, W / 2 + 0.23]) for (const z of [-H / 2 - 0.23, H / 2 + 0.23]) for (const y of z < 0 ? [-0.2, 0.66] : [-0.6, 0.3]) angoli.push(new T.Vector3(x, y, z)); angoli.push(new T.Vector3(W / 2 + 0.66, -0.6, -H / 2), new T.Vector3(W / 2 + 0.6, -0.6, H / 2 - 0.2)); // dove finisce l'ombra
    let dist = 20, a, b, sx, dx; const guarda = () => { cam.position.set(0, Math.sin(e) * dist, Math.cos(e) * dist); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); a = sx = 9; b = dx = -9; for (const p of angoli) { V.copy(p).project(cam); sx = Math.min(sx, V.x); dx = Math.max(dx, V.x); a = Math.min(a, V.y); b = Math.max(b, V.y); } };
    for (let g = 0; g < 12; g++) { guarda(); const m = (dx - sx) / 1.98; if (Math.abs(m - 1) < 0.002) break; dist *= m; } guarda();
    const alto = Math.ceil(largo * (b - a) / 2), k = Math.min(this.dpr, (this.w * this.dpr) / largo, (this.hh * this.dpr) / alto), w = Math.floor(largo * k), h = Math.floor(alto * k), q = this.dpr; cam.setViewOffset(largo, largo, (sx + dx) / 4 * largo, (1 - b) / 2 * largo, largo, alto); cam.aspect = 1; cam.updateProjectionMatrix();
    const sfondo = this.sc.background, nascosti = [this.fondo, this.tela, ...this.fasce]; this.sc.background = null; for (const m of nascosti) m.visible = false; r.setClearColor(0, 0); r.setViewport(0, 0, w / q, h / q); r.setScissor(0, 0, w / q, h / q); r.setScissorTest(true); r.shadowMap.needsUpdate = true; r.render(this.sc, cam);
    tela.width = w; tela.height = h; const c = tela.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(this.canvas, 0, this.canvas.height - h, w, h, 0, 0, w, h);
    const punti = Array.from({ length: terra.N }, (_, i) => { const P = (x, z) => { V.set(this.X(i) + x, this.vis[i].h, this.Z(i) + z).project(cam); return [(V.x + 1) / 2, (1 - V.y) / 2]; }, o = P(0, 0), s = P(-0.5, 0), d = P(0.5, 0), n = P(0, -0.5), g = P(0, 0.5); return { x: o[0], y: (n[1] + g[1]) / 2, w: d[0] - s[0], h: g[1] - n[1] }; });
    r.setScissorTest(false); r.setViewport(0, 0, this.w, this.hh); r.setClearColor(0, 1); this.sc.background = sfondo; for (const m of nascosti) m.visible = true; this.segna([]); this.cam = prima.cam; this.dopoInquadra = prima.dopo; this.posto = prima.posto; return { alto, punti };
  }
  // il panno sotto il vassoio. Due fasce ricamate: arancio dalla parte del rivale, blu da quella di chi gioca. È molto più grande di quanto serve in partita:
  // quando un foglio copre mezzo schermo il tavolo si rimpicciolisce, e dove il panno finiva si vedeva una striscia più scura
  #panno(g, A) {
    const L = 100, base = new T.Color(A.panno), chiaro = base.clone().lerp(K.set('#FFFFFF'), 0.42), piano = (w, h, z) => new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2).translate(0, 0, z), n = 230, d = L / n;
    const tela = new T.Mesh(tinta(piano(L, 1, 0), base), this.mat.panno); tela.position.y = -0.612; tela.userData.mia = 1; tela.renderOrder = 0.4; g.add(tela);
    this.fasce = [2, 1].map((p) => {
      const c = new T.Color(SQUADRE[p].tetto).lerp(base, 0.28), P = [tinta(piano(L, 0.05, -0.29), chiaro), tinta(piano(L, 0.05, 0.29), chiaro)]; for (let i = 0; i < n; i++) { const q = new T.Shape(), a = d * 0.36, b = 0.19, x = -L / 2 + d * (i + 0.5); q.moveTo(x - a, 0); q.lineTo(x, -b); q.lineTo(x + a, 0); q.lineTo(x, b); P.push(tinta(new T.ShapeGeometry(q).rotateX(-Math.PI / 2), c)); }
      const m = new T.Mesh(mergeGeometries(P), this.mat.panno); m.position.y = -0.606; m.userData.mia = 1; m.renderOrder = 0.5; m.frustumCulled = false; g.add(m); return m;
    }); this.tela = tela;
  }
  // ogni fascia sta a metà fra il vassoio e i comandi; dove non c'è posto non si mette, e il panno copre tutto
  #stendi() {
    const { H } = this.t, [su, giu] = this.fasce, fine = [], terra = (y) => { this.raggio.setFromCamera(new T.Vector2(0, 1 - (y / this.hh) * 2), this.cam); const R = this.raggio.ray; return R.origin.z + R.direction.z * ((-0.606 - R.origin.y) / R.direction.y); };
    for (const [m, bordo, limite, v] of [[su, this.punto(0, -0.1, -H / 2 - 0.21).y, this.margine.su - (this.posto || 0), -1], [giu, this.punto(0, -0.55, H / 2 + 0.21).y, this.hh - this.margine.giu, 1]]) { const largo = Math.abs(bordo - limite), z = terra(bordo + v * Math.min(largo / 2, this.passoSchermo() * 1.3)); m.visible = largo > this.passoSchermo() * 0.62 + 16; m.position.z = z; fine.push(m.visible ? z + v * 0.72 : v * 70); }
    this.tela.scale.z = fine[1] - fine[0]; this.tela.position.z = (fine[0] + fine[1]) / 2;
  }
  // rimette un dado dov'era un attimo fa: serve a farlo tornare indietro rotolando
  abbassa(chi = this.pose) { for (const p of chi) { p.alto = 0; p.alzate = (p.alzate || 0) + 1; } } // giù subito, senza animazione
  riporta(k, c, o) { const d = this.pose[k]; Object.assign(d, { c, o, x: this.X(c), y: this.vis[c].h + LATO / 2, z: this.Z(c) }); d.q.copy(GIRI[o]); this.#dado(k); }
  coloreCella(c, p) { const a = this.A.libera, W = this.t.W; return this.t.acqua[c] ? this.A.acqua : p ? SQUADRE[p].tessera : a[((c % W) + ((c / W) | 0)) % 2]; }
  altezza(c) { return this.vis[c].h; }
  // mette tutto com'è nella partita, senza animazioni
  allinea(p) {
    this.abbassa();
    for (let c = 0; c < this.t.N; c++) { const v = this.vis[c]; v.p = p.padrone(c); v.n = p.numero(c); v.f = p.segni(c); v.h = this.t.acqua[c] ? ACQUA : alza(v.n); v.k.set(this.coloreCella(c, v.p)); v.nat = v.p ? 0 : 1; v.casa = p.occ[c] >= 0 ? 0 : 1; this.#cella(c); }
    for (let k = 0; k < this.t.D; k++) { const c = p.casella(k), o = p.verso(k), d = this.pose[k]; Object.assign(d, { c, o, x: this.X(c), y: this.vis[c].h + LATO / 2, z: this.Z(c), sy: 1 }); d.q.copy(GIRI[o]); this.#dado(k); }
    this.disegna();
  }
  #cella(c) {
    const v = this.vis[c], x = this.X(c), z = this.Z(c);
    this.tess.setMatrixAt(c, M.makeTranslation(x, v.h, z)); this.tess.setColorAt(c, v.k); this.tess.instanceMatrix.needsUpdate = this.tess.instanceColor.needsUpdate = true;
    const i = this.nCitta.get(c); if (i !== undefined) { this.cit.setMatrixAt(i, M.makeTranslation(x, v.h + 0.004, z)); this.cit.instanceMatrix.needsUpdate = true; }
    const vale = this.t.valore[c] + (v.f >> 1), nb = vale > 1 && !this.t.acqua[c] ? Math.min(4, vale) : 0; for (let j = 0; j < 4; j++) this.bor.setMatrixAt(c * 4 + j, j < nb ? M.makeTranslation(x + (j - (nb - 1) / 2) * 0.125, v.h + 0.004, z + 0.437) : ZERO); this.bor.instanceMatrix.needsUpdate = true;
    if (v.f & 1) { this.mur.setMatrixAt(c, M.makeTranslation(x, v.h - 0.004, z)); this.mur.setColorAt(c, K.set(SQUADRE[v.p].tetto)); this.mur.instanceColor.needsUpdate = true; } else this.mur.setMatrixAt(c, ZERO); this.mur.instanceMatrix.needsUpdate = true; this.mur.visible = this.vis.some((x) => x.f & 1);
    this.#case(c); if (this.natDi[c].length) this.#natura(c);
  }
  #case(c) {
    const v = this.vis[c], x = this.X(c), z = this.Z(c), P = v.p && v.n > 1 ? PUNTI[v.n] : [], gr = [0, 1, 1.42, 1.22, 1.2, 1.04, 0.98][v.n];
    for (let i = 0; i < 6; i++) {
      const e = P[i]; if (!e || v.casa <= 0) { this.cas.setMatrixAt(c * 6 + i, ZERO); continue; }
      const u = Math.max(0, Math.min(1, v.casa * (1 + 0.12 * P.length) - i * 0.12)), k = gr * (v.casa >= 1 ? 1 : curva.rimbalza(u)), o = v.n === 6 ? 0.29 : 0.265;
      this.cas.setMatrixAt(c * 6 + i, M.compose(V.set(x + e[0] * (v.n === 6 ? 0.265 : 0.255), v.h - 0.004, z + e[1] * o + 0.012), RITTO, S.set(k, k, k))); this.cas.setColorAt(c * 6 + i, K.set(SQUADRE[v.p].tetto));
    }
    if (v.p && v.n === 1 && v.casa > 0) { const k = 1.22 * (v.casa >= 1 ? 1 : curva.rimbalza(v.casa)); this.tor.setMatrixAt(c, M.compose(V.set(x, v.h - 0.004, z + 0.02), RITTO, S.set(k, k, k))); this.tor.setColorAt(c, K.set(SQUADRE[v.p].tetto)); } else this.tor.setMatrixAt(c, ZERO);
    if (v.p && v.n === 6 && v.casa > 0) { const k = v.casa >= 1 ? 1 : curva.rimbalza(v.casa); this.campa.setMatrixAt(c, M.compose(V.set(x, v.h - 0.004, z + 0.13), RITTO, S.set(k, k, k))); this.campa.setColorAt(c, K.set(SQUADRE[v.p].dado || SQUADRE[v.p].tetto).lerp(K2.set(SQUADRE[v.p].tetto), 0.25)); } else this.campa.setMatrixAt(c, ZERO);
    this.cas.instanceMatrix.needsUpdate = this.cas.instanceColor.needsUpdate = this.tor.instanceMatrix.needsUpdate = this.tor.instanceColor.needsUpdate = this.campa.instanceMatrix.needsUpdate = this.campa.instanceColor.needsUpdate = true;
  }
  #natura(c) { const v = this.vis[c]; for (const [t, i] of this.natDi[c]) { const m = this.nat[t], [x, z, k, a] = m.userData.posti[i], s = k * v.nat; m.setMatrixAt(i, s <= 0.001 ? ZERO : M.compose(V.set(x, v.h - 0.004, z), Q.setFromAxisAngle(S.set(0, 1, 0), a), S.set(s, s, s))); m.instanceMatrix.needsUpdate = true; } }
  #dado(k) { const d = this.pose[k]; M.compose(V.set(d.x, d.y - (1 - d.sy) * LATO / 2, d.z), RITTO, S.set(1 + (1 - d.sy) * 0.4, d.sy, 1 + (1 - d.sy) * 0.4)); const R = new T.Matrix4().makeRotationFromQuaternion(d.q); M.multiply(R); this.dadi.setMatrixAt(k, M); this.punti.setMatrixAt(k, M); this.dadi.instanceMatrix.needsUpdate = this.punti.instanceMatrix.needsUpdate = true; for (const x of this.forge) if (x.k === k) { x.m.setMatrixAt(x.i, R.multiplyMatrices(M, x.giro)); x.m.instanceMatrix.needsUpdate = true; } }

  // ---------- movimento
  moto(ms, fn, c = curva.lineare, ritardo = 0) {
    return this.riduci ? this.#conta(Math.min(ms, 90), fn, c, ritardo * 0.4) : this.#conta(ms, fn, c, ritardo);
  }
  pausa(ms) { return this.#conta(ms, () => {}, curva.lineare, 0); } // «Riduci movimento» accorcia i movimenti, mai le attese: la mossa del rivale si deve poter seguire
  #conta(ms, fn, c, ritardo) { return new Promise((ok) => { this.moti.add({ t0: -1, ms: Math.max(1, ms), ritardo, fn, c, ok }); this.disegna(); }); }
  // chi interrompe sta per mettere in scena altro: un racconto rimasto a metà non deve continuarci sopra (tornando al risultato durante la ripetizione restavano case e dadi della mossa mostrata)
  finisciSubito() { this.epoca = (this.epoca || 0) + 1; for (let g = 0; g < 60 && this.moti.size; g++) for (const m of [...this.moti]) { m.fn(m.c(1), 1); this.moti.delete(m); m.ok(); } this.disegna(); }
  disegna() { this.sporco = true; if (!this.inCoda) { this.inCoda = true; requestAnimationFrame(this.giro); } }
  giro(ora) {
    this.inCoda = false; const dt = Math.min(64, ora - (this.prima || ora)); this.prima = ora;
    if (this.moti.size) {
      for (const m of [...this.moti]) { if (m.t0 < 0) { m.t0 = 0; m.e = -m.ritardo; } else m.e += dt * this.velocita * this.fretta; if (m.e < 0) continue; const u = Math.min(1, m.e / m.ms); m.fn(m.c(u), u); if (u >= 1) { this.moti.delete(m); m.ok(); } }
      this.sporco = true;
      if (dt > 24 && dt < 64) { if (++this.lenti > 40 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.5); this.lenti = 0; this.misura(this.w, this.hh); } } else if (this.lenti > 0) this.lenti -= 0.25;
    } else this.prima = 0;
    if (this.sporco && !this.spenta && this.w) { this.sporco = false; this.r.shadowMap.needsUpdate = true; this.r.render(this.sc, this.cam); if (this.viste < 8 && (this.vuote || ora - this.guardata > 400)) this.#guarda(ora); this.dopo?.(); }
    if (this.moti.size) this.disegna();
  }
  // Su certi telefoni la grafica pulisce la tela ma non ci disegna niente: restano numeri e tasti su un fondo vuoto, e nessuno segnala un errore (visto su
  // Android 13 e 14 simulati). Allora si guarda davvero: una riga di punti in mezzo al tavolo. Se sono tutti uguali il tavolo non c'è, e si rifà la memoria
  // della tela con un punto in meno, poi di nuovo giusta, finché compare. Visto otto volte di fila, non si guarda più fino alla prossima misura.
  #guarda(ora) {
    this.guardata = ora; const g = this.r.getContext(), { width: W, height: H } = this.canvas, y = Math.round((1 - this.punto(0, 0, 0).y / this.hh) * H), b = new Uint8Array(W * 4); if (!this.t || !(y > 0 && y < H)) return;
    g.readPixels(0, y, W, 1, g.RGBA, g.UNSIGNED_BYTE, b); let d = 0; for (let i = 4; i < b.length; i += 4) d = Math.max(d, Math.abs(b[i] - b[0]), Math.abs(b[i + 1] - b[1]), Math.abs(b[i + 2] - b[2]));
    if (d > 12) { this.vuote = 0; this.viste++; return; } if (++this.vuote > 12) { this.viste = 8; return; } this.riparate++; this.viste = 0; this.tolto = 1 - this.tolto;
    this.r.setDrawingBufferSize(this.w, this.hh - this.tolto, this.dpr); setTimeout(() => this.disegna(), 30 * this.vuote);
  }
  sbuffo(c, colore, quanti = 7) {
    if (this.riduci) return; const x = this.X(c), z = this.Z(c), y = this.vis[c].h;
    for (let i = 0; i < quanti; i++) { const j = this.primoSbuffo = (this.primoSbuffo + 1) % 48, a = (i / quanti) * 6.28 + 0.3, r = 0.42, k = 0.7 + (i % 3) * 0.25; this.sbuffi.setColorAt(j, K.set(colore)); this.moto(360, (u) => { const e = 1 - u; this.sbuffi.setMatrixAt(j, u >= 1 ? ZERO : M.compose(V.set(x + Math.cos(a) * (r + u * 0.22), y + 0.05 + u * 0.1, z + Math.sin(a) * (r + u * 0.22)), RITTO, S.setScalar(k * e))); this.sbuffi.instanceMatrix.needsUpdate = true; if (this.sbuffi.instanceColor) this.sbuffi.instanceColor.needsUpdate = true; }, curva.esce); }
  }
  // un dado rotola di una casella
  async rotola(k, a, d, o, ms = 235) {
    const epoca = this.epoca, p = this.pose[k], da = p.c, x0 = this.X(da), z0 = this.Z(da), x1 = this.X(a), z1 = this.Z(a), y0 = this.vis[da].h, q0 = GIRI[p.o].clone(), asse = ASSI[d], L = LATO; p.c = a;
    if (this.vis[da].p) this.costruisci(da); else this.vis[da].casa = 1;
    await this.moto(ms, (u) => { const th = u * Math.PI / 2, c = Math.cos(th), s = Math.sin(th), av = (1 - c + s) / 2, y1 = this.vis[a].h; p.x = x0 + (x1 - x0) * av; p.z = z0 + (z1 - z0) * av; p.y = y0 + (y1 - y0) * u + (L / 2) * (c + s) + 0.05 * Math.sin(Math.PI * u); p.q.setFromAxisAngle(asse, SEGNO[d] * th).multiply(q0); p.sy = 1; this.#dado(k); }, curva.cade); if (epoca !== this.epoca) return;
    p.o = o; p.q.copy(GIRI[o]); this.#dado(k);
  }
  posa(k) { const p = this.pose[k]; return this.moto(170, (u, t) => { p.sy = 1 - 0.1 * Math.sin(Math.PI * Math.min(1, t * 1.25)) * (1 - t * 0.5); p.y = this.vis[p.c].h + LATO / 2; this.#dado(k); }); }
  costruisci(c, ms = 340) { const v = this.vis[c]; v.casa = 0.001; return this.moto(ms, (u, t) => { if (this.pose.some((p) => p.c === c)) return; /* intanto ci è arrivato un dado: battuto, può tornare proprio dove l'altro era un attimo fa */ v.casa = t; this.#case(c); }); }
  tingi(c, p, n, f, ms = 220) { // la casella cambia padrone o numero
    const v = this.vis[c], k0 = v.k.clone(), k1 = new T.Color(this.coloreCella(c, p)), h0 = v.h, h1 = this.t.acqua[c] ? ACQUA : alza(n), n0 = v.nat, n1 = p ? 0 : 1; v.p = p; v.n = n; v.f = f;
    return this.moto(ms, (u, t) => { v.k.copy(k0).lerp(k1, Math.min(1, u * 1.4)); v.h = h0 + (h1 - h0) * u - 0.045 * Math.sin(Math.PI * t); v.nat = n0 + (n1 - n0) * Math.min(1, u * 1.6); this.#cella(c); this.#appoggia(c); }, curva.esce);
  }
  #appoggia(c) { for (let k = 0; k < this.pose.length; k++) { const p = this.pose[k]; if (p.c === c && !p.vola) { p.y = p.alto ? this.vis[c].h + LATO / 2 + p.alto : this.vis[c].h + LATO / 2; this.#dado(k); } } }
  trema(forza = 0.08) { if (!this.riduci) this.moto(340, (u, t) => { this.cam.position.x = t >= 1 ? 0 : Math.sin(t * 36) * forza * (1 - t); }); }
  vola(q, a, alla) { // un dado battuto torna a casa con un salto; se è un 6 battuto da un 1, con un volo da gigante
    const epoca = this.epoca, p = this.pose[q], x0 = p.x, y0 = p.y, z0 = p.z, x1 = this.X(a), z1 = this.Z(a), y1 = this.vis[a].h + LATO / 2, alto = salto(x1 - x0, z1 - z0, alla), giri = alla ? 3 : 1, q0 = p.q.clone(), asse = new T.Vector3(z1 - z0, 0.0001, x0 - x1).normalize(); p.c = a; p.vola = 1; this.vis[a].casa = 0; this.#case(a);
    return this.moto(alla ? 860 : 430, (u) => { p.x = x0 + (x1 - x0) * u; p.z = z0 + (z1 - z0) * u; p.y = y0 + (y1 - y0) * u + alto * 4 * u * (1 - u); p.q.setFromAxisAngle(asse, -u * giri * Math.PI * 2).multiply(q0); if (u >= 1) { p.q.copy(q0); p.vola = 0; } this.#dado(q); }, curva.entraEsce).then(() => { if (epoca !== this.epoca) return; if (alla) { this.suona('posa'); this.sbuffo(a, '#FFF8EA', 11); } return this.posa(q); });
  }
  // dove si vede passare sullo schermo un dado che vola da una casella a casa sua: lì i cartellini si tolgono, se no gli stanno davanti
  passaggio(da, a, alla) { const x0 = this.X(da), z0 = this.Z(da), dx = this.X(a) - x0, dz = this.Z(a) - z0, alto = salto(dx, dz, alla); return Array.from({ length: 13 }, (_, i) => { const u = i / 12; return this.punto(x0 + dx * u, LATO + alto * 4 * u * (1 - u), z0 + dz * u); }); }
  // vale solo l'ultima richiesta: chi sceglie un dado e lo lascia nello stesso istante non deve trovarselo sospeso a mezz'aria
  solleva(k, si) { const p = this.pose[k]; if (!p) return; const a0 = p.alto || 0, a1 = si ? 0.13 : 0, mia = (p.alzate = (p.alzate || 0) + 1); if (a0 === a1) return; return this.moto(120, (u) => { if (p.alzate !== mia) return; p.alto = a0 + (a1 - a0) * u; p.y = this.vis[p.c].h + LATO / 2 + p.alto; this.#dado(k); }, curva.esce); }
  // racconta una mossa, evento per evento
  async racconta(ev, partita, ms = 235) {
    const coda = [], epoca = this.epoca, viva = () => epoca === this.epoca; if (this.riduci) ms = 90;
    for (const e of ev) {
      if (e.t === 'rotola') {
        const b = ev.find((x) => x.t === 'batte'), gigante = b && e.n === 1, f = ev.find((x) => (x.t === 'fonda' || x.t === 'conquista' || x.t === 'cresce') && x.c === e.a); this.abbassa([this.pose[e.k]]); this.ospite.guarda(e.a); this.suona('rotola');
        if (b) coda.push(this.pausa(ms * 0.55).then(() => { if (!viva()) return; this.suona(gigante ? 'gigante' : 'batte'); if (gigante) { this.simbolo?.(e.a, 'unoSei'); this.trema(); this.sbuffo(e.a, '#FFD24A', 14); } return this.vola(b.q, b.a, gigante); }));
        const r = this.rotola(e.k, e.a, e.d, e.o, ms); coda.push(this.pausa(ms * 0.62).then(() => { if (!viva()) return; this.vis[e.a].casa = 0; if (f) return this.tingi(e.a, f.p, f.n, f.f ?? this.vis[e.a].f, 200); /* chi nasce in una città ha subito le mura, chi conquista un paese con le mura le perde */ this.#case(e.a); }));
        await r; if (!viva()) return; { const z = this.t.simboli[e.k * 8 + e.n]; if (z) this.simbolo?.(e.a, z); } this.suona(f ? (f.t === 'conquista' ? 'conquista' : 'fonda') : 'posa', e.n); this.sbuffo(e.a, f ? SQUADRE[f.p].tessera : '#FFF8EA', f?.t === 'conquista' ? 11 : 7); coda.push(this.posa(e.k));
      } else if (e.t === 'crollaMura') { this.vis[e.c].f &= 2; this.#cella(e.c); this.sbuffo(e.c, '#CFC8B8', 9); this.suona('crolla'); }
      else if (e.t === 'cala' || e.t === 'sparisce') { this.sbuffo(e.c, '#8B857B', 9); this.suona('cannone'); coda.push(this.tingi(e.c, e.t === 'cala' ? this.vis[e.c].p : 0, e.t === 'cala' ? e.n : 0, this.vis[e.c].f)); }
      else if (e.t === 'mura') { this.vis[e.c].f |= 1; this.#cella(e.c); this.suona('mura'); }
      else if (e.t === 'oro') { this.vis[e.c].f |= 2; this.#cella(e.c); this.suona('oro'); }
      else if ((e.t === 'fonda' && e.coloni) || (e.t === 'cresce' && e.bandiera)) { coda.push(this.tingi(e.c, e.p, e.n, e.f ?? this.vis[e.c].f)); if (!this.pose.some((p) => p.c === e.c)) coda.push(this.costruisci(e.c)); this.suona('fonda', e.n); }
    }
    await Promise.all(coda);
  }
  // cornici colorate su alcune caselle: [{c, colore}]
  segna(lista) { this.segnati = lista; const m = this.segni; m.count = Math.min(64, lista.length); lista.slice(0, 64).forEach((e, i) => { m.setMatrixAt(i, M.makeTranslation(this.X(e.c), this.vis[e.c].h + 0.012, this.Z(e.c))); m.setColorAt(i, K.set(e.colore)); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; this.disegna(); }
  // chi ha vinto fa saltare i suoi paesi, a onda dal centro
  async festa(p) {
    const W = this.t.W, P = []; for (let c = 0; c < this.t.N; c++) { if (this.vis[c].p !== p) continue; const d = Math.hypot((c % W) - (W - 1) / 2, ((c / W) | 0) - (this.t.H - 1) / 2), h0 = this.vis[c].h; P.push(this.moto(420, (u, t) => { this.vis[c].h = h0 + (this.riduci ? 0 : 0.22 * Math.sin(Math.PI * t)); this.#cella(c); this.#appoggia(c); }, curva.lineare, 90 * d)); } P.push(this.pausa(700)); await Promise.all(P); /* il risultato non sale prima che si sia vista l'ultima mossa */
  }

  // ---------- inquadratura e tocco
  misura(w, h) { this.w = w; this.hh = h; this.tolto = this.vuote = this.viste = 0; this.guardata = -1e4; this.r.setDrawingBufferSize(w, h, this.dpr); if (this.t) this.inquadra(); this.disegna(); }
  inquadra(m) {
    if (m) { const { lato, ...r } = m; Object.assign(this.margine, lato === undefined ? r : { sx: lato, dx: lato, ...r }); } if (!this.w || !this.t) return; const { su, giu, sx, dx } = this.margine, { W, H } = this.t, cam = this.cam, e = this.incl * Math.PI / 180;
    const lw = Math.max(80, this.w - sx - dx), lh = Math.max(80, this.hh - su - giu); cam.aspect = this.w / this.hh; cam.clearViewOffset(); let dist = 24, cz = 0, yc = 0;
    const angoli = []; for (const x of [-W / 2 - 0.2, W / 2 + 0.2]) for (const z of [-H / 2 - 0.2, H / 2 + 0.2]) for (const y of z < 0 ? [-0.2, 0.75] : [-0.55]) angoli.push(new T.Vector3(x, y, z));
    for (let g = 0; g < 24; g++) { cam.position.set(0, Math.sin(e) * dist, Math.cos(e) * dist + cz); cam.lookAt(0, 0, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let mx = 0, a = 9, b = -9; for (const p of angoli) { V.copy(p).project(cam); mx = Math.max(mx, Math.abs(V.x)); a = Math.min(a, V.y); b = Math.max(b, V.y); } yc = (a + b) / 2; const f = Math.max((mx * this.w) / lw, ((b - a) / 2 * this.hh) / lh); if (Math.abs(f - 1) < 0.002) break; dist *= f; }
    const centro = su + lh / 2, ora = (1 - yc) / 2 * this.hh; cam.setViewOffset(this.w, this.hh, (dx - sx) / 2, ora - centro, this.w, this.hh); cam.far = dist + 40; cam.near = Math.max(1, dist - 14); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.#stendi(); this.ospite.posiziona(); this.disegna(); this.dopoInquadra?.();
  }
  // dove comincia e dove finisce il vassoio sullo schermo, dall'alto in basso
  get vassoio() { return { su: this.punto(0, -0.1, -this.t.H / 2 - 0.21).y, giu: this.punto(0, -0.55, this.t.H / 2 + 0.21).y }; }
  // come inquadra, ma col rivale seduto in cima al tavolo, se c'è posto. Dove l'altezza non avanza e le caselle sono grandi (pieghevole aperto, tablet) il tavolo si stringe un po' per lui,
  // e se non basta si rannicchia lui. Le caselle però non diventano mai più piccole che su un telefono chiuso: piuttosto la sua faccia resta nella barra
  inquadraCon(m, livello, comodo) { // `comodo`: nel menu non si gioca, e il tavolo può cedergli un po' di posto
    this.spostamento = (this.spostamento || 0) + 1; this.inMoto = false; this.posto = 0; this.inquadra(m); if (!livello) { this.ospite.siede(0); return false; } const { su, giu } = this.margine, v = this.vassoio, avanza = v.su - su + (this.hh - giu - v.giu);
    const siede = (p) => { this.ospite.siede(livello, p); this.posto = p - 12; this.inquadra({ ...m, su: su + p - 12 }); }, p = Math.round(Math.min(150, this.w * 0.4, avanza * 0.42)), q = Math.round(Math.min(118, this.passoSchermo() * 1.55));
    const intero = this.passoSchermo(), prova = (misure, minimo) => misure.some((px) => px <= intero * 2.1 && (siede(px), this.passoSchermo() >= minimo)); if (comodo && prova([116, 106, 96, 86, 76], intero * 0.86)) return true;
    if (p >= 76 && avanza > p + 40) { siede(p); return true; } for (const px of this.w >= 600 ? [q, 84] : [q]) if (px <= q && px >= (this.w >= 600 ? 84 : 90)) { siede(px); if (this.passoSchermo() >= (this.w >= 600 ? 50 : 54)) return true; }
    if (comodo && prova([86, 76], 40)) return true; /* sugli iPhone la fascia della fotocamera toglie altezza: il tavolo del menu cede un po' di più, pur di non restare senza il personaggio */ this.posto = 0; this.ospite.siede(0); this.inquadra(m); return false;
  }
  // il tavolo passa da un'inquadratura a un'altra senza scatti, col rivale che cambia misura insieme. L'ultimo spostamento chiesto ferma quelli di prima
  get inquadratura() { return { su: this.margine.su, giu: this.margine.giu, px: this.ospite.px, posto: this.posto || 0 }; }
  sposta({ su, giu, px, posto = 0 }, da = this.inquadratura, ms = 320) {
    const n = this.spostamento = (this.spostamento || 0) + 1, tra = (a, b, u) => a + (b - a) * u;
    return this.moto(ms, (u) => { if (n !== this.spostamento) return; if (px) this.ospite.px = tra(da.px, px, u); this.posto = tra(da.posto, posto, u); this.inMoto = u < 1; this.inquadra({ su: tra(da.su, su, u), giu: tra(da.giu, giu, u) }); }, curva.entraEsce).then(() => n === this.spostamento);
  }
  punto(x, y, z) { V.set(x, y, z).project(this.cam); return { x: (V.x + 1) / 2 * this.w, y: (1 - V.y) / 2 * this.hh }; }
  terraSotto(x, y) { this.raggio.setFromCamera(new T.Vector2((x / this.w) * 2 - 1, 1 - (y / this.hh) * 2), this.cam); const R = this.raggio.ray, t = (0.1 - R.origin.y) / R.direction.y; return { x: R.origin.x + R.direction.x * t, z: R.origin.z + R.direction.z * t }; }
  proietta(c, alto = 0) { V.set(this.X(c), this.vis[c].h + alto, this.Z(c)).project(this.cam); return { x: (V.x + 1) / 2 * this.w, y: (1 - V.y) / 2 * this.hh }; }
  passoSchermo() { const a = this.proietta(0), b = this.proietta(1); return Math.abs(b.x - a.x); }
  tocca(x, y) {
    this.raggio.setFromCamera(new T.Vector2((x / this.w) * 2 - 1, 1 - (y / this.hh) * 2), this.cam); const R = this.raggio.ray; let dado = -1, meglio = 1e9; const B = new T.Box3(), P = new T.Vector3();
    this.pose.forEach((p, k) => { B.min.set(p.x - LATO / 2, p.y - LATO / 2, p.z - LATO / 2); B.max.set(p.x + LATO / 2, p.y + LATO / 2, p.z + LATO / 2); if (R.intersectBox(B, P)) { const d = P.distanceTo(R.origin); if (d < meglio) { meglio = d; dado = k; } } });
    const t = (0.08 - R.origin.y) / R.direction.y, px = R.origin.x + R.direction.x * t, pz = R.origin.z + R.direction.z * t, cx = Math.floor(px + this.t.W / 2), cy = Math.floor(pz + this.t.H / 2);
    return { dado, casella: cx >= 0 && cy >= 0 && cx < this.t.W && cy < this.t.H ? cy * this.t.W + cx : -1 };
  }
  // in quale direzione va un gesto del dito, tenendo conto della prospettiva
  direzione(c, dx, dy) { const o = this.proietta(c); let m = -1, best = 0.5; for (let d = 0; d < 4; d++) { V.set(this.X(c) + [0, 1, 0, -1][d], this.vis[c].h, this.Z(c) + [-1, 0, 1, 0][d]).project(this.cam); const x = (V.x + 1) / 2 * this.w - o.x, y = (1 - V.y) / 2 * this.hh - o.y, k = (x * dx + y * dy) / (Math.hypot(x, y) * Math.hypot(dx, dy)); if (k > best) { best = k; m = d; } } return m; }
}
export { curva };
