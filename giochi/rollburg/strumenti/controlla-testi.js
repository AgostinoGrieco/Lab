// Controlla i testi per gli store: lunghezze massime e parole che Apple e Google non vogliono.
import { readFileSync } from 'node:fs';
const MAX = { nome: 30, sottotitolo: 30, breve: 80, parole: 100, promo: 170, novita: 500, lunga: 4000 }; let male = 0; const dici = (s) => { male++; console.log('✗ ' + s); };
for (const l of ['it', 'en']) {
  const d = JSON.parse(readFileSync(new URL(`../store/testi/${l}.json`, import.meta.url))), T = { ...d, lunga: d.lunga.join('\n') };
  for (const k in MAX) { const n = [...T[k]].length; console.log(`${l} ${k}: ${n}/${MAX[k]}`); if (n > MAX[k]) dici(`${l} ${k}: troppo lungo`); }
  for (const k of ['nome', 'sottotitolo', 'breve', 'promo']) if (/\b(gratis|gratuit[oaie]|free|sconto|sale|migliore|best|n\. ?1|#1|top ?\d+|nuovo gioco)\b/i.test(T[k])) dici(`${l} ${k}: parola vietata o rischiosa`);
  if (/[€$£]|\b\d+[.,]\d\d\b/.test(JSON.stringify(T))) dici(`${l}: c'è un prezzo`);
  if (/, | ,/.test(T.parole)) dici(`${l} parole: togliere gli spazi`); const visti = (T.nome + ' ' + T.sottotitolo).toLowerCase().split(/[^\p{L}]+/u); for (const p of T.parole.split(',')) if (visti.includes(p)) dici(`${l} parole: «${p}» è già nel nome o nel sottotitolo`);
}
console.log(male ? `${male} problemi` : 'testi a posto'); process.exitCode = male ? 1 : 0;
