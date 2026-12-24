// Il rivale seduto in cima al tavolo: la sua testa solida (teste.js) dietro il vassoio, con le mani appoggiate sul bordo.
// Sta dentro la scena, non sopra: i dadi e il vassoio gli passano davanti, prende la stessa luce e fa ombra come il resto.
import * as T from 'three';
import { testa, manina } from './teste.js';

const SU = new T.Vector3(), V = new T.Vector3(), ALZA = 0.3, VOLTA = -0.2; // la testa si alza verso chi guarda e si volta appena di lato
const pasta = (roughness, metalness = 0) => new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness });

export class Ospite {
  constructor(scena) {
    this.scena = scena; this.livello = 0; this.umoreOra = 'normale'; this.px = 96; this.spinta = [0, 0, 0]; this.gruppo = new T.Group(); this.gruppo.visible = false; scena.sc.add(this.gruppo);
    this.materia = { pelle: pasta(0.5), opaco: pasta(0.75), lucido: pasta(0.38, 0.12), occhi: pasta(0.35) };
    const g = manina(); this.mani = [-1, 1].map((x) => { const o = new T.Mesh(g, this.materia.pelle); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.x = x; this.gruppo.add(o); return o; });
  }
  get visibile() { return this.gruppo.visible; }
  // chi siede (0 = nessuno) e quanto è grande sullo schermo
  siede(livello, px) {
    clearTimeout(this.occhi); this.px = px; this.coperto = false; const nuovo = livello !== this.livello; this.livello = livello; if (!livello) { this.gruppo.visible = false; return; }
    if (nuovo) { if (this.testa) { this.gruppo.remove(this.testa.gruppo); this.testa.butta(); } this.testa = testa(livello, this.materia); this.gruppo.add(this.testa.gruppo); }
    this.gruppo.visible = true; this.#veste(this.umoreOra); this.posiziona(); this.#batteOcchi();
  }
  // si alza un momento, quando un foglio lo taglierebbe a metà
  copri(si) { this.coperto = si; this.gruppo.visible = !si && !!this.livello; this.scena.disegna(); }
  #veste(u) { this.testa.umore(u); this.scena.disegna(); }
  #batteOcchi() { clearTimeout(this.occhi); if (this.scena.riduci) return; this.occhi = setTimeout(() => { if (!this.visibile) return; if (this.umoreOra === 'normale' && !this.scena.spenta) { this.#veste('chiusi'); setTimeout(() => this.visibile && this.umoreOra === 'normale' && this.#veste('normale'), 130); } this.#batteOcchi(); }, 2600 + Math.random() * 3800); }
  umore(u) {
    const prima = this.umoreOra; this.umoreOra = u; if (!this.visibile || prima === u) return; this.#veste(u);
    if (u === 'felice') this.scena.moto(620, (_, t) => { this.spinta = [0, 0.13 * Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t * 0.4), 0]; this.posiziona(); });
    else if (u === 'ahi') this.scena.moto(420, (_, t) => { this.spinta = [0.07 * Math.sin(t * 30) * (1 - t), 0, 0]; this.posiziona(); });
    else if (u === 'pensa' || prima === 'pensa') { const a = this.spinta[2], b = u === 'pensa' ? -0.07 : 0; this.scena.moto(260, (x) => { this.spinta = [0, 0, a + (b - a) * x]; this.posiziona(); }); }
  }
  // segue con gli occhi la casella dove succede qualcosa
  guarda(c) { if (!this.visibile) return; const p = this.scena.proietta(c, 0.4), q = this.riquadro(), x = p.x - (q.sx + q.dx) / 2, y = p.y - (q.su + q.giu) / 2, l = Math.hypot(x, y) || 1, k = 2.6; this.testa.guarda((x / l) * k, (y / l) * k * 0.85); this.scena.disegna(); }
  posiziona() {
    const s = this.scena; if (!s.t || !this.visibile) return; const { H } = s.t, l = this.px / s.passoSchermo(), a = l * 0.75, g = this.testa.gruppo, [dx, dy, giro] = this.spinta;
    SU.set(0, 1, 0).applyQuaternion(s.cam.quaternion); g.scale.setScalar(a); g.quaternion.copy(s.cam.quaternion); if (giro) g.rotateZ(giro); g.rotateX(ALZA); g.rotateY(VOLTA);
    g.position.set(dx * l, -0.17 - 0.1 * a, -H / 2 - 0.24 - 0.42 * a).addScaledVector(SU, (0.413 + dy) * l - 0.38 * a);
    for (const m of this.mani) { m.scale.setScalar(l * 0.95); m.position.set(m.userData.x * l * 0.56, 0.02, -H / 2 - 0.16); }
  }
  // dov'è sullo schermo, per mettergli accanto la battuta e per sapere se lo si tocca
  riquadro() { const s = this.scena, p = s.punto(0, -0.1, -s.t.H / 2 - 0.21), l = this.px; return { sx: p.x - l / 2, dx: p.x + l / 2, su: p.y - l, giu: p.y }; }
}
