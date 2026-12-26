// La prova che guarda se il tavolo 3D si vede va provata anche lei: deve dire sì a una foto giusta e no a una vuota. Una volta diceva no a un telefono coricato che andava bene.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { dadiInVista, leggiGrezzo, leggiPng, rigaDelTimbro } from '../strumenti/telefono/occhi.mjs';
const W = 300, H = 200, DADI = [['b', 60, 60], ['b', 120, 90], ['a', 200, 60], ['a', 240, 130]].map(([c, x, y]) => [c, x - 6, y - 6, x + 6, y - 6, x - 6, y + 6, x + 6, y + 6]);
// una foto finta: panno verde, e i dadi spostati di quanto li sposta la barra dell'ora (giù) o la fotocamera (di lato)
function foto(conDadi, lato = 0, giu = 0) { const v = Buffer.alloc(W * H * 4, 255); const metti = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) c.forEach((n, i) => { v[(y * W + x) * 4 + i] = n; }); }; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) metti(x, y, [185, 211, 198]); if (conDadi) for (const [c, x, y] of DADI) for (let j = -2; j < 16; j++) for (let i = -2; i < 16; i++) metti(x + i + lato, y + j + giu, c === 'b' ? [38, 62, 136] : [228, 89, 15]); return v; }
const grezzo = (v) => { const t = Buffer.alloc(16); t.writeUInt32LE(W, 0); t.writeUInt32LE(H, 4); return leggiGrezzo(Buffer.concat([t, v])); };
const png = (v) => { const righe = Buffer.concat(Array.from({ length: H }, (_, y) => Buffer.concat([Buffer.from([0]), v.subarray(y * W * 4, (y + 1) * W * 4)]))), pezzo = (t, d) => { const n = Buffer.alloc(4); n.writeUInt32BE(d.length); return Buffer.concat([n, Buffer.from(t, 'latin1'), d, Buffer.alloc(4)]); }, i = Buffer.alloc(13); i.writeUInt32BE(W, 0); i.writeUInt32BE(H, 4); i[8] = 8; i[9] = 6; return leggiPng(Buffer.concat([Buffer.alloc(8), pezzo('IHDR', i), pezzo('IDAT', deflateSync(righe)), pezzo('IEND', Buffer.alloc(0))])); };
for (const [nome, leggi] of [['foto grezza di Android', grezzo], ['PNG', png]]) test(`il tavolo si vede? ${nome}`, () => {
  assert.equal(dadiInVista(leggi(foto(true)), DADI).visti, 4, 'foto giusta: si vedono tutti'); assert.equal(dadiInVista(leggi(foto(false)), DADI, 40, 40).visti, 0, 'tavolo invisibile: non se ne vede nessuno, nemmeno cercando intorno');
  const su = dadiInVista(leggi(foto(true, 0, 24)), DADI, 40); assert.ok(su.visti === 4 && Math.abs(su.giu - 24) < 4, 'la barra dell’ora sposta tutto in giù'); const di = dadiInVista(leggi(foto(true, 30, 0)), DADI, 40, 40); assert.ok(di.visti === 4 && Math.abs(di.lato - 30) < 4, 'coricato, la fotocamera sposta tutto di lato');
});
// il quadratino che dice se lo schermo è aggiornato: si vede quando c'è, anche se la pagina non arriva al bordo, e non si confonde coi dadi né col panno. La sua riga dice anche se la pagina è finita sotto l'ora
test('il timbro si vede quando è acceso, e solo allora', () => {
  const con = (x0) => { const v = foto(true); for (let y = 101; y < 113; y++) for (let x = x0; x < x0 + 12; x++) [255, 0, 255].forEach((n, i) => { v[(y * W + x) * 4 + i] = n; }); return v; };
  assert.equal(rigaDelTimbro(grezzo(foto(true))), -1, 'spento: solo dadi e panno'); assert.equal(rigaDelTimbro(grezzo(con(W - 12))), 101, 'acceso, sul bordo dello schermo: la riga è quella giusta, non una vicina'); assert.equal(rigaDelTimbro(grezzo(con(W - 60))), 101, 'acceso, con la pagina più stretta dello schermo');
});
