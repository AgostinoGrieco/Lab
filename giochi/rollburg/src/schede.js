// Schermate di lezioni, rompicapo e sfida del giorno.
import { app, S, clic, seme, apriFoglio, chiudiFoglio, mostraPagina, apriTavolo } from './app.js';
import { h, icona, bottone, stellina, inVista } from './ui.js';
import { t } from './testi.js';
import { M, salva } from './memoria.js';
import { espandi } from './rompicapo.js';
import { stelle } from './enigma.js';
import { LEZIONI, PRIMA } from './lezioni.js';
import { terraDaSeme } from './terre.js';
import { oggi, quale, scrivi, meseDi, DAL } from './giorni.js';
import { condividi } from './telefono.js';
import { EDITORE } from './editore.js';
import LIBRI from './dati/rompicapo.json' with { type: 'json' };
import GIORNI from './dati/giorni.json' with { type: 'json' };

const AMB = ['prato', 'duna', 'neve', 'laguna', 'sera'];
export const NOMI_LIBRI = Object.keys(LIBRI);
export const libero = (l) => l === 0 || M.sbloccato;
export const fatto = (id) => M.rompicapo[id];
export const stelleLibro = (l) => LIBRI[NOMI_LIBRI[l]].reduce((a, r, i) => a + (fatto(l + '-' + i) ? stelle(fatto(l + '-' + i).p, r[6]) : 0), 0);
const segnaStelle = (n, misura = 14) => h('span.stelle', { role: 'img', 'aria-label': n + '/3' }, [0, 1, 2].map((i) => stellina(misura, i < n ? 'si' : '')));

// ---------- lezioni: partono da sole la prima volta
S.lezione = (i = 0) => {
  const L = LEZIONI[i], mano = h('div.mano', { html: '<svg viewBox="0 0 48 48" width="56" height="56"><path d="M19 5.500c2.200 0 3.600 1.600 3.600 3.800v12l8.900 1.700c3.700.7 5.800 2.900 5.500 6.600l-.7 7.600c-.4 3.800-3 6.300-6.900 6.300h-6.300c-2.600 0-4.600-1-6.200-3l-7.700-9.700c-1.200-1.600-1-3.400.4-4.500 1.500-1.200 3.300-1 4.700.4l1.100 1.100V9.300c0-2.200 1.400-3.800 3.600-3.800z" fill="#fff" stroke="#1f2a30" stroke-width="2.600" stroke-linejoin="round"/></svg>' });
  apriTavolo(app.enigma, {
    tipo: 'lezione', lezione: i, titolo: t('lezT', i + 1, LEZIONI.length), testo: t(L.testo), def: L.def, meta: L.meta, minimo: L.minimo, seme: 3 + i, ambiente: 'prato', salva: false,
    pronto: (e) => { if (L.dito) { e.radice.append(mano); e.cfg.misurato(); } },
    misurato: () => { if (!mano.isConnected) return; const a = app.scena.proietta(L.dito[0], 0.4), b = app.scena.proietta(L.dito[1], 0.3); Object.assign(mano.style, { left: a.x + 'px', top: a.y + 'px' }); mano.style.setProperty('--dx', b.x - a.x + 'px'); mano.style.setProperty('--dy', b.y - a.y + 'px'); }, // anche quando il telefono gira o si apre
    mossa: (e) => { mano.remove(); if (L.poi) { e.cfg.testo = t(e.p.casella(0) === L.strada ? L.poi : 'lez0c'); e.dici(e.cfg.testo); } },
  });
  const salto = bottone('salto', t('saltaLez'), clic(() => { M.lezioni = 9; S.inizio(); })); app.enigma.radice.querySelector('.salto')?.remove(); app.enigma.radice.append(salto); app.enigma.misura(); app.enigma.cfg?.misurato?.();
};
S.dopoLezione = (i) => { M.lezioni = Math.max(M.lezioni, i + 1); app.enigma.radice.querySelector('.salto')?.remove(); app.enigma.radice.querySelector('.mano')?.remove(); if (i + 1 < LEZIONI.length) return S.lezione(i + 1); if (M.lezioni === 9) return S.inizio(); S.primaPartita(); }; // 9: la prima partita l'ha già fatta, era un ripasso
S.primaPartita = () => apriFoglio([h('h2', {}, t('primaPartita')), h('p', {}, t('primaPartitaT', PRIMA.giri)), bottone('primo.pieno', t('comincio'), clic(() => { const s = seme(); apriTavolo(app.tavolo, { tipo: 'prima', livello: 1, seme: s, ambiente: 'prato', def: terraDaSeme(s, PRIMA) }); }))], { velo: false, chiudibile: false });

// ---------- rompicapo
const nomeLibro = (l) => t('libro' + l);
export function giocaRompicapo(l, i) {
  const { def, minimo } = espandi(LIBRI[NOMI_LIBRI[l]][i]); apriTavolo(app.enigma, { tipo: 'enigma', id: l + '-' + i, l, i, def, minimo, titolo: `${nomeLibro(l)} ${i + 1}`, seme: l * 100 + i, ambiente: AMB[l], salva: false });
}
S.rompicapo = () => {
  app.tavolo.esci(); app.enigma.esci(); const g = oggi(), f = M.giorni[g], corpo = h('div.corpo.mappa', {}, h('div.oggi', {}, bottone('voce', [icona('calendario'), h('span', {}, t('giorno'), h('small', {}, scrivi(g))), f ? segnaStelle(stelle(f.p, giocoDi(g)[6])) : icona('freccia', 20)], clic(() => S.giorno())), bottone('testuale', t('giorniPassati'), clic(() => S.archivio()))));
  NOMI_LIBRI.forEach((n, l) => { const L = LIBRI[n], si = libero(l), presi = stelleLibro(l), qui = L.findIndex((_, i) => !fatto(l + '-' + i));
    corpo.append(h('section.regione.' + AMB[l], {}, h('div.testa', {}, h('h3', {}, nomeLibro(l)), h('span.conta', {}, si ? [stellina(15), `${presi}/${L.length * 3}`] : icona('lucchetto', 18))),
      si ? h('div.griglia.vassoio', {}, L.map((_, i) => { const f = fatto(l + '-' + i); return bottone('casella' + (f ? '.fatta' : i === qui ? '.qui' : ''), [h('b', {}, String(i + 1)), f ? segnaStelle(stelle(f.p, L[i][6])) : null], clic(() => giocaRompicapo(l, i))); })) : bottone('chiuso', [h('span', {}, t('chiusoLibro', L.length)), icona('freccia', 20)], clic(() => S.negozio())))); });
  mostraPagina(h('section.pagina.elenco', {}, h('header.barra', {}, bottone('tondo', icona('indietro'), clic(() => S.inizio()), { 'aria-label': t('indietro') }), h('h2', {}, t('rompicapo'))), corpo), S.rompicapo);
};

// ---------- sfida del giorno
export const giocoDi = (g) => GIORNI[quale(g, GIORNI.length)];
S.giorno = (g = oggi()) => { const { def, minimo } = espandi(giocoDi(g)); apriTavolo(app.enigma, { tipo: 'enigma', giorno: g, def, minimo, titolo: t('sfidaDel', scrivi(g)), seme: 7000 + g, ambiente: AMB[quale(g, 5)], salva: false }); };
// tutti i giorni, dal primo in poi, un mese alla volta. Gli ultimi sette sono aperti a tutti: chi salta un giorno lo ritrova
S.archivio = () => {
  app.tavolo.esci(); app.enigma.esci(); const ora = oggi(), mesi = new Map(); for (let g = ora; g >= Math.min(DAL, ora - 6); g--) { const m = meseDi(g); mesi.set(m, [...(mesi.get(m) || []), g]); }
  const casella = (g) => { const f = M.giorni[g], si = g > ora - 7 || M.sbloccato || f; return bottone('casella.' + AMB[quale(g, 5)] + (f ? '.fatta' : g === ora ? '.qui' : ''), [h('b', {}, scrivi(g, true)), f ? segnaStelle(stelle(f.p, giocoDi(g)[6])) : si ? null : icona('lucchetto', 16)], clic(() => (si ? S.giorno(g) : S.negozio()))); };
  mostraPagina(h('section.pagina.elenco', {}, h('header.barra', {}, bottone('tondo', icona('indietro'), clic(() => S.rompicapo()), { 'aria-label': t('indietro') }), h('h2', {}, t('giorniPassati'))),
    h('div.corpo', {}, [...mesi].map(([m, L]) => h('section', {}, h('div.testa', {}, h('h3', {}, m)), h('div.griglia.vassoio.larga', {}, L.map(casella)))))), S.archivio);
};

// ---------- fine di un rompicapo o di una lezione
export function registraEnigma({ passi, aiutato, cfg }) {
  if (cfg.lezione !== undefined) return; const prima = cfg.giorno !== undefined ? M.giorni[cfg.giorno] : M.rompicapo[cfg.id], nuovo = { p: Math.min(passi, prima?.p ?? 99), a: prima ? prima.a && aiutato : aiutato }; if (cfg.giorno !== undefined) M.giorni[cfg.giorno] = nuovo; else M.rompicapo[cfg.id] = nuovo; salva(true);
}
export function esitoEnigma({ passi, minimo, aiutato, cfg }) {
  if (cfg.lezione !== undefined) return S.dopoLezione(cfg.lezione); const st = stelle(passi, minimo);
  const riga = passi <= minimo ? t('in1', passi) : t('in2', passi, minimo), testo = `Rollburg · ${cfg.titolo}\n${riga}${aiutato ? ` (${t('conAiuto')})` : ''} ${'★'.repeat(st)}${'☆'.repeat(3 - st)}${EDITORE.scarica ? '\n' + EDITORE.scarica : ''}`;
  const rifai = bottone('secondo', t('riprova'), clic(() => { chiudiFoglio(); apriTavolo(app.enigma, cfg); })), L = cfg.l !== undefined && LIBRI[NOMI_LIBRI[cfg.l]];
  const copia = bottone('secondo', [icona('condividi'), t('condividi')], async (e) => { const r = await condividi(testo), b = e.target.closest('button'); if (r === 'copiato') b.textContent = t('copiato'); else if (r === 'amano') { const x = h('textarea.testo', { readonly: true, rows: 2, 'aria-label': t('copiaTu') }, testo); b.replaceWith(h('div.amano', {}, h('p.spiega', {}, t('copiaTu')), x)); x.style.height = x.scrollHeight + 4 + 'px'; /* tutto il testo, senza scorrere */ x.focus({ preventScroll: true }); x.select(); inVista(x); } }); // il telefono non lascia copiare da soli: il testo è già selezionato
  apriFoglio([h('div.esito', {}, segnaStelle(st, 42), h('h2', {}, passi <= minimo && !aiutato ? t('perfetto') : t('risoltoT')), h('p', {}, riga + (aiutato ? ` · ${t('conAiuto')}` : '')), cfg.giorno !== undefined && cfg.giorno === oggi() && h('p', {}, t('domani'))),
    cfg.giorno !== undefined ? copia : null, h('div.bottoni', {}, passi > minimo ? rifai : L ? bottone('secondo', t('casa'), clic(() => S.rompicapo())) : null, L && cfg.i + 1 < L.length ? bottone('primo', t('avanti'), clic(() => giocaRompicapo(cfg.l, cfg.i + 1))) : bottone('primo', t('casa'), clic(() => (L ? S.rompicapo() : S.inizio()))))], { velo: false, chiudibile: false, classe: 'festoso' });
}
