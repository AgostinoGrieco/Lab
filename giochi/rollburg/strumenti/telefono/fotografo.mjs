// Fotografa l'iPhone simulato quando è la prova dentro l'app a chiederlo, e le risponde solo a scatto fatto: intanto la prova aspetta ferma.
// Prima si scattava di continuo e si sperava che uno scatto cadesse nella posa giusta: su un Mac a noleggio uno scatto dura da 2 a 20 secondi, e ne mancava sempre qualcuno.
// Uso (su un Mac, lo accende prova-ios.sh): node strumenti/telefono/fotografo.mjs <simulatore> <cartella> [numero dello schermo]
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';

const [simulatore, cartella, schermo] = process.argv.slice(2);
const scatta = (q, r) => {
  const nome = q.url.slice(1), t0 = Date.now(); if (!/^[a-z0-9-]+$/.test(nome)) return r.writeHead(404).end();
  execFile('xcrun', ['simctl', 'io', simulatore, 'screenshot', ...(schermo ? ['--display=' + schermo] : []), `${cartella}/${nome}.png`], { timeout: 50000 }, (e) => { console.log(`${nome}: ${e ? 'NO, ' + String(e.message).split('\n')[0] : 'fatta'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`); r.writeHead(e ? 500 : 200, { 'access-control-allow-origin': '*' }).end(); });
};
for (const casa of ['127.0.0.1', '::1']) createServer(scatta).on('error', (e) => console.log(casa, e.message)).listen(8123, casa);
