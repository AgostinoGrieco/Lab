// node strumenti/icona/crea.cjs <cartella>: disegna la figura dell'icona (sfondo trasparente) in alta risoluzione: un avversario, cioè un dado con la faccia, col paese in testa.
// Con un secondo argomento, un elenco di varianti in JSON, le disegna tutte: serve per scegliere a occhio.
const { chromium } = require('playwright'), { buildSync } = require('esbuild'), fs = require('fs'), path = require('path');
const fuori = process.argv[2], V = JSON.parse(process.argv[3] || '{}'), base = { lato: 1536, corpo: '#E4590F', punti: '#FFF6E4', tetto: '#3355C4', viso: true, occhi: 0.128, occhio: 0.1, su: 0.055, guarda: [0.016, -0.014], bocca: 0.2, larga: 0.105, sorriso: 0.1, davanti: 1, destra: 3, case: 4, grande: 1.4, tetti: 0.92, girata: 0.3, passo: 0.16, giro: -0.4, alto: 0.4, piega: 0.07, lontano: 4.6, mira: 0.12, sole: 2.9, cielo: 1.25 };
(async () => {
  const js = buildSync({ entryPoints: [path.join(__dirname, 'scena.js')], bundle: true, format: 'iife', write: false, minify: true }).outputFiles[0].text, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.setContent('<body></body>'); await p.addScriptTag({ content: js });
  for (const [n, o] of Object.entries(Object.keys(V).length ? V : { dado: {} })) { const u = await p.evaluate((x) => disegna(x), { ...base, ...o }); fs.writeFileSync(path.join(fuori, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); } await b.close();
})();
