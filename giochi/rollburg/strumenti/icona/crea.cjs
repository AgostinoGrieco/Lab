// node strumenti/icona/crea.cjs <cartella>: disegna le figure dell'icona (sfondo trasparente) in alta risoluzione.
const { chromium } = require('playwright'), { buildSync } = require('esbuild'), fs = require('fs'), path = require('path');
const fuori = process.argv[2], V = JSON.parse(process.argv[3] || '{}'), base = { lato: 1536, corpo: '#2F4DB2', punti: '#FFF6E4', tetto: '#F29A25', davanti: 1, destra: 2, case: 4, grande: 1.4, tetti: 0.92, girata: 0.62, passo: 0.176, giro: -0.62, alto: 0.6, lontano: 4.6, mira: 0.12 };
(async () => {
  const js = buildSync({ entryPoints: [path.join(__dirname, 'scena.js')], bundle: true, format: 'iife', write: false, minify: true }).outputFiles[0].text, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.setContent('<body></body>'); await p.addScriptTag({ content: js });
  for (const [n, o] of Object.entries(Object.keys(V).length ? V : { dado: {} })) { const u = await p.evaluate((x) => disegna(x), { ...base, ...o }); fs.writeFileSync(path.join(fuori, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); } await b.close();
})();
