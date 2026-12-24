// L'icona nasce dalle stesse forme del gioco: un dado con un paese sopra, dove i punti sono case.
import * as T from 'three';
import { geoCasa, geoDado, facceDado, PUNTI, LATO, tinta } from '../../src/forme.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const colora = (g, c) => { const k = new T.Color(c), a = g.attributes.color, s = g.attributes.aSq; for (let i = 0; i < a.count; i++) if (s.getX(i) > 0.5) a.setXYZ(i, a.getX(i) * k.r, a.getY(i) * k.g, a.getZ(i) * k.b); return g; };
// senza camini: a 48 punti sembrerebbero macchie
const senzaCamino = (g) => { const k = new T.Color('#E6D3B4'), c = g.attributes.color, q = g.attributes.position, s = g.attributes.aSq, P = [], C = [], S = []; for (let i = 0; i < c.count; i += 3) { if (Math.abs(c.getX(i) - k.r) + Math.abs(c.getY(i) - k.g) + Math.abs(c.getZ(i) - k.b) < 1e-4) continue; for (let j = i; j < i + 3; j++) { P.push(q.getX(j), q.getY(j), q.getZ(j)); C.push(c.getX(j), c.getY(j), c.getZ(j)); S.push(s.getX(j)); } } const n = new T.BufferGeometry(); n.setAttribute('position', new T.Float32BufferAttribute(P, 3)); n.setAttribute('color', new T.Float32BufferAttribute(C, 3)); n.setAttribute('aSq', new T.Float32BufferAttribute(S, 1)); n.computeVertexNormals(); return n; };
globalThis.disegna = (o) => {
  const c = document.createElement('canvas'); c.width = c.height = o.lato; const r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(o.lato, o.lato, false); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping;
  const sc = new T.Scene(), sole = new T.DirectionalLight('#FFF0DA', 2.5); sole.position.set(-5, 9, 6); sole.castShadow = true; sole.shadow.mapSize.set(4096, 4096); sole.shadow.radius = 5; const q = sole.shadow.camera; q.left = q.bottom = -1.4; q.right = q.top = 1.4; q.near = 1; q.far = 20; sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.012; sc.add(sole, sole.target, new T.HemisphereLight('#D9E9F3', '#B99F82', 0.9));
  const amb = new T.Scene(), sf = new T.SphereGeometry(10, 24, 16), p = sf.attributes.position, col = [], K = new T.Color(); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; K.set('#C9DCE4').lerp(new T.Color(y > 0 ? '#FBF6EA' : '#96836C'), Math.abs(y)); col.push(K.r, K.g, K.b); } sf.setAttribute('color', new T.Float32BufferAttribute(col, 3)); amb.add(new T.Mesh(sf, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const pm = new T.PMREMGenerator(r); sc.environment = pm.fromScene(amb, 0.02, 0.1, 50).texture; sc.environmentIntensity = 0.4;
  const g = new T.Group(); sc.add(g); const mat = (ru) => new T.MeshStandardMaterial({ vertexColors: true, roughness: ru, metalness: 0 }), ag = (geo, ru, ombra = true) => { const m = new T.Mesh(geo, mat(ru)); m.castShadow = ombra; m.receiveShadow = true; g.add(m); return m; };
  ag(colora(geoDado(), o.corpo), 0.62);
  // punti sulle due facce davanti
  const lati = [[new T.Vector3(0, 0, 1), o.davanti], [new T.Vector3(1, 0, 0), o.destra]], base = new T.SphereGeometry(0.078, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); base.scale(1, 0.2, 1); const P = [];
  for (const [n, k] of lati) { const u = n.x ? new T.Vector3(0, 0, -1) : new T.Vector3(1, 0, 0), v = new T.Vector3(0, 1, 0), qu = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n); for (const [a, b] of PUNTI[k]) { const d = base.clone(), f = k === 1 ? 1.5 : 1.08; d.scale(f, 1, f); d.applyQuaternion(qu); const x = n.clone().multiplyScalar(LATO / 2 - 0.002).addScaledVector(u, a * 0.2).addScaledVector(v, b * 0.2); d.translate(x.x, x.y, x.z); P.push(tinta(d, o.punti)); } }
  ag(mergeGeometries(P), 0.4, false);
  // sopra: il paese
  const C = []; for (const [a, b] of PUNTI[o.case]) { const h = colora(senzaCamino(geoCasa()), o.tetto); h.scale(o.grande, o.grande * o.tetti, o.grande); h.rotateY(o.girata); h.translate(a * o.passo, LATO / 2 - 0.002, b * o.passo); C.push(h); } const casa = ag(mergeGeometries(C), 0.6); casa.material.side = T.FrontSide;
  g.rotation.y = o.giro; const cam = new T.PerspectiveCamera(20, 1, 1, 30), d = new T.Vector3(0, Math.sin(o.alto), Math.cos(o.alto)).multiplyScalar(o.lontano); cam.position.copy(d).add(new T.Vector3(0, o.mira, 0)); cam.lookAt(0, o.mira, 0); r.render(sc, cam); const u = c.toDataURL('image/png'); r.dispose(); return u;
};
void facceDado;
