// Quanto vale ogni faccia forgiata: uno dei due ha il simbolo su tutti e tre i dadi, l'altro ha dadi lisci. 50% = non cambia niente.
import { gara, pc, chiudi } from './gara.js';
import { FACCE } from '../src/regole.js';
const n = Number(process.argv[2]) || 200, bot = process.argv[3] || 'L4', solo = process.argv[4]?.split(',') || Object.keys(FACCE).slice(1);
for (const nome of solo) { const riga = []; for (let f = 1; f < 7; f++) { const facce1 = Array(3).fill({ [f]: FACCE[nome] }), r = await Promise.all([1, 2].map((c) => gara(n / 2, { facce1, comincia: c, spareggio: c, laghi: 2 }, bot, bot, c * 1000))); riga.push(pc((r[0].primo + r[1].primo) / 2)); } console.log(nome.padEnd(9), riga.map((x, i) => `${i + 1}:${x}`).join('  ')); }
chiudi();
