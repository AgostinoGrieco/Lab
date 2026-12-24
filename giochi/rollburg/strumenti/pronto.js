// Che cosa manca prima di mandare il gioco agli store. Non pubblica e non cambia niente: guarda i file e fa l'elenco.
// Uso: npm run pronto        esce con errore finché manca qualcosa
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { EDITORE } from '../src/editore.js';
const R = new URL('../', import.meta.url), L = (f) => readFileSync(new URL(f, R), 'utf8'), C = (f) => existsSync(new URL(f, R)), voci = [];
const voce = (ok, che, rimedio) => voci.push([ok, che, rimedio]);
const misura = (f) => { const b = readFileSync(new URL(f, R)); if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20), b[25] === 6 ? 'alfa' : '']; for (let i = 2; i < b.length;) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5), '']; i += 2 + b.readUInt16BE(i + 2); } return [0, 0, '']; };

for (const [k, n] of [['nome', 'nome di chi pubblica'], ['email', 'email di assistenza']]) voce(!!EDITORE[k], n, 'src/editore.js');
for (const [k, n] of [['privacy', 'indirizzo web della privacy'], ['termini', 'indirizzo web delle condizioni']]) voce(/^https:\/\/\S+$/.test(EDITORE[k]), n, 'src/editore.js, dopo aver messo la pagina in rete');
voce(/^https:\/\/\S+$/.test(EDITORE.scarica), 'indirizzo da cui si scarica, per «Condividi»', 'src/editore.js, dopo aver creato la scheda negli store');
for (const f of ['store/privacy.md', 'store/termini.md']) { const n = (L(f).match(/\[(DATA|DATE|NOME[^\]]*|NAME|INDIRIZZO|ADDRESS|EMAIL)\]/g) || []).length; voce(!n, `${f}: dati veri`, `restano ${n} parti fra parentesi quadre`); }
for (const f of readdirSync(new URL('docs/', R)).filter((x) => x.endsWith('.md'))) { const n = L('docs/' + f).match(/@[A-Z_]{4,}@/g); if (n) voce(false, `docs/${f}: numeri da riempire`, n.join(' ')); }

const I = 'store/immagini/'; { const [w, h, a] = C(I + 'icona-512.png') ? misura(I + 'icona-512.png') : [0, 0, '']; voce(w === 512 && h === 512 && a === 'alfa', 'icona per Google Play (512×512, PNG a 32 bit)', I + 'icona-512.png'); }
for (const l of ['it', 'en']) {
  const g = `${I}grafica-${l}.jpg`, [w, h] = C(g) ? misura(g) : [0, 0]; voce(w === 1024 && h === 500, `grafica in evidenza ${l} (1024×500)`, 'node strumenti/vetrina/grafica.cjs store/immagini');
  const F = readdirSync(new URL(I, R)).filter((f) => f.startsWith(`telefono-${l}-`)), giuste = F.filter((f) => { const [w, h] = misura(I + f); return w === 1080 && h === 1920; }); voce(giuste.length >= 4 && giuste.length <= 8 && giuste.length === F.length, `schermate per Google Play ${l} (da 4 a 8, 1080×1920): ${giuste.length}`, `node strumenti/vetrina/schermate.cjs store/immagini telefono ${l}`);
}

const v = JSON.parse(L('package.json')).version, gradle = L('android/app/build.gradle'), xcode = L('ios/App/App.xcodeproj/project.pbxproj'), va = gradle.match(/versionName "([^"]+)"/)?.[1], vi = [...new Set([...xcode.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map((m) => m[1]))];
voce(va === v && vi.length === 1 && vi[0] === v, `versione uguale ovunque: ${v}`, `package.json ${v}, Android ${va}, iPhone ${vi.join(' e ')}`);
voce(C('android/firma.properties'), 'firma Android', 'android/firma.properties (vedi docs/pubblicare.md). Mai nella repository');
voce(/DEVELOPMENT_TEAM = \w+;/.test(xcode), 'firma iPhone', 'si sceglie il proprio account in Xcode, dopo aver aperto quello Apple');

for (const [ok, che, rimedio] of voci) console.log(ok ? `pronto  ${che}` : `MANCA   ${che} → ${rimedio}`);
const n = voci.filter((x) => !x[0]).length; console.log(n ? `\nmancano ${n} cose su ${voci.length}` : '\nè tutto pronto');
console.log(`numero interno da aumentare a ogni invio: Android versionCode ${gradle.match(/versionCode (\d+)/)?.[1]}, iPhone CURRENT_PROJECT_VERSION ${xcode.match(/CURRENT_PROJECT_VERSION = (\d+)/)?.[1]}`); process.exitCode = n ? 1 : 0;
