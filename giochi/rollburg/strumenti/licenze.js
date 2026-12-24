// Mette insieme i testi delle licenze di ciò che il gioco contiene: src/licenze.txt, mostrato dentro il gioco.
import { readFileSync, writeFileSync } from 'node:fs';
const L = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r/g, '').trim(), v = (p) => JSON.parse(L(`node_modules/${p}/package.json`)).version;
const riga = '\n\n————————\n\n', corpoOFL = (t) => t.slice(t.indexOf('This Font Software is licensed')), prima = (t) => t.split('\n')[0].replace(/ [A-Za-z]+-Italic\[.*$/, '');
const F = L('src/font/Fraunces-OFL.txt'), G = L('src/font/Figtree-OFL.txt'), apache = L('node_modules/xcode/LICENSE');
if (!apache.includes('Apache License')) throw new Error('testo Apache non trovato');
const parti = [
  `three.js ${v('three')} — MIT\n\n${L('node_modules/three/LICENSE')}`,
  `Fraunces — SIL Open Font License 1.1\n${prima(F)}\n\nFigtree — SIL Open Font License 1.1\n${prima(G)}\n\n${corpoOFL(F)}`,
  `Capacitor ${v('@capacitor/core')} (core, android, ios) — MIT\n\n${L('node_modules/@capacitor/core/LICENSE')}`,
  `Capacitor App, Haptics, Preferences, Share — MIT\n\n${L('node_modules/@capacitor/app/LICENSE')}`,
  `AndroidX, Kotlin (Android app only) — Apache License 2.0\nCopyright The Android Open Source Project; Copyright JetBrains s.r.o. and Kotlin contributors\n\n${apache}`,
  `@capgo/native-purchases ${v('@capgo/native-purchases')} — Mozilla Public License 2.0\nSource code: https://github.com/Cap-go/capacitor-native-purchases\n\n${L('node_modules/@capgo/native-purchases/LICENSE')}`,
];
writeFileSync(new URL('../src/licenze.txt', import.meta.url), parti.join(riga) + '\n'); console.log('licenze:', parti.length, 'voci');
