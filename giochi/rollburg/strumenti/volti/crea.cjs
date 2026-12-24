// node strumenti/volti/crea.cjs <cartella vuota>: ritrae le otto teste solide del tavolo (teste.js) con le loro sei espressioni, nella stessa luce.
// Ogni testa si disegna su nero e su bianco: dalla differenza monta.py ricava lo sfondo trasparente. Poi: python3 strumenti/volti/monta.py <cartella>
const { chromium } = require('playwright'), { buildSync } = require('esbuild'), fs = require('fs'), path = require('path');
const fuori = process.argv[2], R = path.join(__dirname, '../..'), L = 192, A = 216, K = 3; // una casella del foglio, e quante volte più grande si disegna
(async () => {
  const js = buildSync({ stdin: { contents: `import { Scena } from './src/scena.js'; import { Terra, Partita } from './src/regole.js'; import { testa, NOMI_UMORI } from './src/teste.js'; import * as T from 'three'; Object.assign(globalThis, { Scena, Terra, Partita, testa, NOMI_UMORI, T });`, resolveDir: R }, bundle: true, write: false, format: 'iife', loader: { '.json': 'json' } }).outputFiles[0].text;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: L * K, height: A * K }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => { console.log(e.stack); process.exitCode = 1; });
  await p.setContent('<body style="margin:0"><canvas id="c" style="display:block"></canvas></body>'); await p.addScriptTag({ content: js });
  const umori = await p.evaluate(({ L, A }) => {
    const S = (globalThis.S = new Scena(document.getElementById('c'))); S.misura(innerWidth, innerHeight); const t = new Terra({ W: 6, H: 7, giri: 12, dadi: [{ c: 0, p: 1, o: 0 }, { c: 41, p: 2, o: 0 }] }); S.mostra(t, 'prato', 1); S.allinea(new Partita(t)); S.giro = () => {};
    for (const o of S.sc.children) if (!o.isLight && o !== S.sole.target) o.visible = false; // solo la luce del tavolo
    const cam = S.cam, e = (67 * Math.PI) / 180, alto = 1.7, d = alto / 2 / Math.tan((5 * Math.PI) / 180), su = 0.098; cam.clearViewOffset(); cam.fov = 10; cam.aspect = L / A; cam.position.set(0, Math.sin(e) * d, Math.cos(e) * d); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.translateY(su); cam.near = 1; cam.far = d * 2; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const q = S.sole.shadow.camera; q.left = q.bottom = -1.5; q.right = q.top = 1.5; q.near = 1; q.far = 40; q.updateProjectionMatrix();
    const pasta = (roughness, metalness = 0) => new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness }); globalThis.M = { pelle: pasta(0.5), opaco: pasta(0.75), lucido: pasta(0.38, 0.12), occhi: pasta(0.35) }; return NOMI_UMORI;
  }, { L, A });
  for (let l = 1; l <= 8; l++) for (const u of umori) for (const sfondo of ['#000000', '#ffffff']) {
    const url = await p.evaluate(({ l, u, sfondo }) => { if (globalThis.ora !== l) { globalThis.tt && (S.sc.remove(tt.gruppo), tt.butta()); globalThis.tt = testa(l, M); S.sc.add(tt.gruppo); globalThis.ora = l; } tt.umore(u); const g = tt.gruppo; g.quaternion.copy(S.cam.quaternion); g.rotateX(0.3); g.rotateY(-0.2); S.sc.background = new T.Color(sfondo); S.r.shadowMap.needsUpdate = true; S.r.render(S.sc, S.cam); return document.getElementById('c').toDataURL('image/png'); }, { l, u, sfondo });
    fs.writeFileSync(path.join(fuori, `${l}-${u}-${sfondo === '#000000' ? 'n' : 'b'}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  fs.writeFileSync(path.join(fuori, 'umori.json'), JSON.stringify(umori)); await b.close(); console.log('ritratti:', 8 * umori.length);
})();
