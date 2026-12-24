// Il rivale più forte su un telefono lento (processore rallentato quattro volte). Gira da sola, dopo le altre: con la macchina occupata il conto non varrebbe.
import { apri, caso, ok, fine } from './base.mjs';
await caso('il rivale più forte risponde in fretta', async () => {
  const x = await apri({ dati: { ultimoLivello: 8 } }), { p } = x, c = await x.c.newCDPSession(p); await x.gioco(() => { __gioco.S.libera(); }); await x.premi('Gioca'); await x.corri(); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); let peggio = 0; for (let g = 0; g < 11; g++) { await x.libero(60000); peggio = Math.max(peggio, await p.evaluate(() => __gioco.tavolo.pensato || 0)); await p.evaluate(async () => { const T = __gioco.tavolo, B = new Uint8Array(64); while (T.fase === 'mia') { T.p.legali(B); await T.fai(B[0] >> 2, B[0] & 3); } T.fineTurno(); }); } ok(peggio > 0 && peggio < 1500, `la risposta più lenta: ${Math.round(peggio)} ms`); await x.chiudi();
});
await fine();
