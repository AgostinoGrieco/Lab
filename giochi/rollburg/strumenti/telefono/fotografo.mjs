// Fotografa l'iPhone simulato quando è la prova dentro l'app a chiederlo, e le risponde solo a scatto fatto: intanto la prova aspetta ferma.
// Prima si scattava di continuo e si sperava che uno scatto cadesse nella posa giusta: su un Mac a noleggio uno scatto dura da 2 a 20 secondi, e ne mancava sempre qualcuno.
// Uso (su un Mac, lo accende prova-ios.sh): node strumenti/telefono/fotografo.mjs <simulatore> <cartella> [numero dello schermo]
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { leggiPng, dadiInVista } from './occhi.mjs';

const [simulatore, cartella, schermo] = process.argv.slice(2);
// Un comando del simulatore ogni tanto si blocca e non dà retta nemmeno a chi gli chiede di fermarsi: passati i secondi concessi si chiude di forza e si risponde subito «non fatta», così la prova riprova
const SECONDI = +process.env.SCATTO || 240, comando = (args) => new Promise((ok) => {
  const p = spawn('xcrun', args, { stdio: ['ignore', 'ignore', 'pipe'] }); let detto = ''; p.stderr.on('data', (b) => { detto += b; });
  const limite = setTimeout(() => { p.kill('SIGKILL'); ok(`fermo da ${SECONDI} secondi, chiuso di forza`); }, SECONDI * 1000), fine = (x) => { clearTimeout(limite); ok(x); };
  p.on('error', (e) => fine(e.message)); p.on('exit', (c, s) => setTimeout(() => fine(c === 0 ? '' : (detto.trim().split('\n')[0] || `uscito con ${c ?? s}`)), 50));
});
const scatta = async (q, r) => {
  const u = new URL(q.url, 'http://localhost'), nome = u.pathname.slice(1), dadi = JSON.parse(u.searchParams.get('dadi') || '[]'), file = `${cartella}/${nome}.png`, t0 = Date.now(); if (!/^[a-z0-9-]+$/.test(nome)) return r.writeHead(404).end();
  // il primo scatto, su un Mac appena acceso, può durare più di un minuto: si risponde subito e si manda uno spazio ogni tanto, se no l'iPhone chiude la linea
  r.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }); r.write(' '); const vivo = setInterval(() => r.write(' '), 5000);
  const guaio = await comando(['simctl', 'io', simulatore, 'screenshot', ...(schermo ? ['--display=' + schermo] : []), file]); clearInterval(vivo);
  let visti = null; try { if (!guaio && dadi.length) visti = dadiInVista(leggiPng(readFileSync(file)), dadi).visti; } catch (x) { console.log(nome, 'foto illeggibile:', x.message); }
  console.log(`${nome}: ${guaio ? 'NO, ' + guaio : 'fatta'} in ${((Date.now() - t0) / 1000).toFixed(1)} s${dadi.length ? `, ${visti} dadi su ${dadi.length}` : ''}`); r.end(JSON.stringify({ fatta: !guaio, visti }));
};
for (const casa of ['127.0.0.1', '::1']) createServer(scatta).on('error', (e) => console.log(casa, e.message)).listen(8123, casa);
