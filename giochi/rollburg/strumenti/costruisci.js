// Costruisce il gioco. dist/pagina: un solo file da aprire nel browser. dist/app: i file per Android e iPhone.
import { build, context } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url))), D = (...a) => path.join(R, ...a);
const base = { bundle: true, minify: !process.argv.includes('--chiaro'), format: 'iife', target: ['es2021', 'safari16', 'chrome105'], legalComments: 'none', loader: { '.json': 'json', '.txt': 'text' }, write: false, logLevel: 'warning', define: { __VERSIONE__: JSON.stringify(JSON.parse(readFileSync(D('package.json'))).version), __DATA__: JSON.stringify(new Date().toISOString().slice(0, 10)) } };
export async function costruisci() {
  const [js, jsApp, dentro, fuori] = await Promise.all([build({ ...base, entryPoints: [D('src/main.js')] }), build({ ...base, entryPoints: [D('src/main-app.js')] }), build({ ...base, entryPoints: [D('src/stile.css')], loader: { '.woff2': 'dataurl', '.webp': 'dataurl' } }), build({ ...base, entryPoints: [D('src/stile.css')], external: ['*.woff2', '*.webp'] })]);
  const codice = js.outputFiles[0].text, html = readFileSync(D('src/index.html'), 'utf8'), sicuro = codice.replace(/<\/script/g, '<\\/script');
  rmSync(D('dist/pagina'), { recursive: true, force: true }); rmSync(D('dist/app'), { recursive: true, force: true }); mkdirSync(D('dist/pagina'), { recursive: true }); mkdirSync(D('dist/app'), { recursive: true });
  writeFileSync(D('dist/pagina/index.html'), html.replace('<!--STILE-->', () => `<style>${dentro.outputFiles[0].text}</style>`).replace('<!--CODICE-->', () => `<script>${sicuro}</script>`));
  writeFileSync(D('dist/app/index.html'), html.replace(/<meta name="claude:search"[^>]*>\n/, '').replace('<!--STILE-->', '<link rel="stylesheet" href="stile.css">').replace('<!--CODICE-->', '<script src="gioco.js"></script>')); writeFileSync(D('dist/app/gioco.js'), jsApp.outputFiles[0].text); writeFileSync(D('dist/app/stile.css'), fuori.outputFiles[0].text); cpSync(D('src/vecchio.html'), D('dist/app/vecchio.html')); cpSync(D('src/volti.webp'), D('dist/app/volti.webp')); cpSync(D('src/font'), D('dist/app/font'), { recursive: true, filter: (f) => !f.endsWith('.txt') });
  return { js: codice.length };
}
const r = await costruisci(); console.log(`costruito: codice ${(r.js / 1024).toFixed(0)} KB`);
void context;
