// Tutti i fogli che si possono chiudere e come ci si arriva: [nome, punto del codice, salvataggio, strada]. prove/pagina.mjs li apre e li chiude uno per uno; test/contenuti.test.js cerca
// nel codice i punti dove si apre un foglio, e diventa rosso se qui ne manca uno. Il punto è il file più la voce del titolo.
const V = (passo, facce = []) => ({ prato: { passo, facce, margini: {}, giro: 0, perse: 0 } }), FACCE = [[0, 3, 1], [1, 2, 3], [2, 5, 6], [0, 4, 3], [1, 6, 6], [2, 4, 1], [0, 2, 3]];
export const fogli = (partita) => [
  ['prima volta', 'main.js primaT', { lezioni: 0 }, () => [...document.querySelectorAll('.voce')].find((b) => /Partita libera/.test(b.innerText)).click()],
  ['partita libera', 'main.js titolo', {}, (S) => S.libera()],
  ['in due qui', 'main.js titolo', {}, (S) => S.due()],
  ['una terra del Viaggio', 'mappa.js R.id', { viaggio: V(0) }, (S) => { S.viaggio(); S.terra(0, 0); }],
  ['partita a metà', 'app.js aMeta', { partita }, (S) => { S.libera(); document.querySelector('.foglio .primo').click(); }],
  ['pausa', 'main.js pausa', { partita }, (S) => { S.riprendi(); S.pausa(); }],
  ['ricominciare la partita', 'main.js daCapoT', { partita }, (S) => { S.riprendi(); S.pausa(); [...document.querySelectorAll('.foglio button')].find((b) => b.innerText.trim() === 'Ricomincia').click(); }],
  ['ricominciare una regione', 'mappa.js rifaiT', { viaggio: V(8, FACCE) }, (S) => { S.viaggio(); document.querySelector('.ricomincia').click(); }],
  ['impostazioni', 'main.js impostazioni', {}, (S) => S.impostazioni()],
  ['gioco completo', 'negozio.js giocoCompleto', {}, (S) => S.negozio()],
  ['gioco completo, già comprato', 'negozio.js completo', { sbloccato: true }, (S) => S.negozio()],
  ['le regole', 'regolamento.js regole', {}, (S) => S.regole()],
];
