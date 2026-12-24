// Il rivale seduto in cima al tavolo: la faccia di volti.js, grande, dietro il vassoio, con le mani appoggiate sul bordo.
// Sta dentro la scena, non sopra: così i dadi e il vassoio gli passano davanti e non nasconde mai un numero.
import * as T from 'three';
import { volto } from './volti.js';
import { disegno } from './figure.js';

const TAGLIO = 65 / 72, ALTO = 72 / 64, V = new T.Vector3(), SU = new T.Vector3(); // sotto il taglio il disegno sta dietro il bordo
const UMORI = ['normale', 'chiusi', 'pensa', 'felice', 'triste', 'ahi'];
const MANO = '<rect x="2" y="6" width="44" height="32" rx="14" fill="#A23C06"/><rect x="2" y="2" width="44" height="32" rx="14" fill="#EE6A22"/><path d="M17 34v-9M31 34v-9" stroke="#A23C06" stroke-width="3" stroke-linecap="round"/>';
function tela(s) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); });
}

export class Ospite {
  constructor(scena) {
    this.scena = scena; this.livello = 0; this.umoreOra = 'normale'; this.tele = {}; this.px = 96; this.spinta = [0, 0, 0];
    const g = this.gruppo = new T.Group(); g.visible = false; scena.sc.add(g);
    this.viso = new T.Mesh(new T.PlaneGeometry(1, ALTO), new T.MeshBasicMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false })); this.viso.renderOrder = 1; this.viso.frustumCulled = false;
    const m = this.pelle = new T.MeshBasicMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false }), f = new T.PlaneGeometry(1, 40 / 48); this.mani = [-1, 1].map((x) => { const o = new T.Mesh(f, m); o.renderOrder = 2; o.userData.x = x; return o; }); g.add(this.viso, ...this.mani);
  }
  get visibile() { return this.gruppo.visible; }
  // chi siede (0 = nessuno) e quanto è grande sullo schermo
  siede(livello, px) {
    clearTimeout(this.occhi); this.px = px; this.coperto = false; const nuovo = livello !== this.livello; this.livello = livello; if (!livello) { this.gruppo.visible = false; return; }
    if (nuovo) { for (const t of Object.values(this.tele)) t.dispose(); this.tele = {}; this.viso.material.map = null; this.gruppo.visible = false; Promise.all([...UMORI.map((u) => tela(volto(livello, u, 256))), this.pelle.map || tela(disegno(MANO, 96, 80, '', '0 0 48 40'))]).then((L) => { this.pelle.map = L.pop(); this.pelle.needsUpdate = true; if (this.livello !== livello) return L.forEach((t) => t.dispose()); UMORI.forEach((u, i) => { this.tele[u] = L[i]; }); this.#mostra(); }).catch(() => {}); } else this.#mostra();
  }
  // si alza un momento, quando un foglio lo taglierebbe a metà
  copri(si) { this.coperto = si; this.gruppo.visible = !si && !!this.livello && !!this.tele.normale; this.scena.disegna(); }
  #mostra() { if (!this.tele.normale || this.coperto) return; this.gruppo.visible = true; this.#veste(this.umoreOra); this.posiziona(); this.#batteOcchi(); }
  #veste(u) { const m = this.viso.material, t = this.tele[u] || this.tele.normale; if (m.map !== t) { m.map = t; m.needsUpdate = true; } this.scena.disegna(); }
  #batteOcchi() { clearTimeout(this.occhi); if (this.scena.riduci) return; this.occhi = setTimeout(() => { if (!this.visibile) return; if (this.umoreOra === 'normale' && !this.scena.spenta) { this.#veste('chiusi'); setTimeout(() => this.visibile && this.umoreOra === 'normale' && this.#veste('normale'), 130); } this.#batteOcchi(); }, 2600 + Math.random() * 3800); }
  umore(u) {
    const prima = this.umoreOra; this.umoreOra = u; if (!this.visibile || prima === u) return; this.#veste(u);
    if (u === 'felice') this.scena.moto(620, (_, t) => { this.spinta = [0, 0.13 * Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t * 0.4), 0]; this.posiziona(); });
    else if (u === 'ahi') this.scena.moto(420, (_, t) => { this.spinta = [0.07 * Math.sin(t * 30) * (1 - t), 0, 0]; this.posiziona(); });
    else if (u === 'pensa' || prima === 'pensa') { const a = this.spinta[2], b = u === 'pensa' ? -0.07 : 0; this.scena.moto(260, (x) => { this.spinta = [0, 0, a + (b - a) * x]; this.posiziona(); }); }
  }
  posiziona() {
    const s = this.scena; if (!s.t || !this.visibile) return; const { H } = s.t, l = this.px / s.passoSchermo(), v = this.viso, [dx, dy, giro] = this.spinta;
    SU.set(0, 1, 0).applyQuaternion(s.cam.quaternion); v.quaternion.copy(s.cam.quaternion); if (giro) v.rotateZ(giro); v.scale.set(l, l, 1); v.position.set(dx * l, -0.17, -H / 2 - 0.24).addScaledVector(SU, (TAGLIO - 0.5) * ALTO * l + dy * l);
    for (const m of this.mani) { const k = l * 0.23; m.scale.set(k, k, 1); m.quaternion.copy(s.cam.quaternion); m.position.set(m.userData.x * l * 0.57, -0.08, -H / 2 - 0.02).addScaledVector(SU, k * 0.4); }
  }
  // dov'è sullo schermo, per mettergli accanto la battuta
  riquadro() { const s = this.scena, p = s.punto(0, -0.1, -s.t.H / 2 - 0.21), l = this.px; return { sx: p.x - l / 2, dx: p.x + l / 2, su: p.y - l, giu: p.y }; }
}
