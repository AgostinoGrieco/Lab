// Tutte le parole del gioco, in italiano e in inglese. Una riga per testo: così si vede subito se manca una lingua.
const T = {
  titolo: ['Rollburg', 'Rollburg'],
  motto: ['Dadi senza fortuna', 'Dice without luck'],
  gioca: ['Gioca', 'Play'], continua: ['Continua', 'Continue'], riprendi: ['Riprendi la partita', 'Resume match'],
  giorno: ['Sfida del giorno', 'Daily challenge'], rompicapo: ['Rompicapo', 'Puzzles'], libera: ['Partita libera', 'Free match'], due: ['In due qui', 'Two players'], viaggio: ['Il Viaggio', 'The Journey'],
  impostazioni: ['Impostazioni', 'Settings'], statistiche: ['Statistiche', 'Statistics'], negozio: ['Gioco completo', 'Full game'], indietro: ['Indietro', 'Back'], chiudi: ['Chiudi', 'Close'], comeSi: ['Come si gioca', 'How to play'],
  giro: ['Giro {0} di {1}', 'Round {0} of {1}'], ultimoGiro: ['Ultimo giro', 'Last round'],
  annulla: ['Annulla', 'Undo'], fineTurno: ['Fine turno', 'End turn'], chiudoComunque: ['Chiudo lo stesso', 'End anyway'],
  restano: ['Ti restano {0} rotolamenti', '{0} rolls left'], restaUno: ['Ti resta un rotolamento', 'One roll left'], nessuno: ['Turno completo', 'Turn complete'],
  toccaDado: ['Tocca un tuo dado', 'Tap one of your dice'], toccaCasella: ['Tocca dove farlo rotolare', 'Tap where to roll it'],
  pensa: ['Il rivale pensa', 'Rival is thinking'], muove: ['Muove il rivale', 'Rival is moving'], accelera: ['Tocca per accelerare', 'Tap to speed up'],
  serve: ['Serve un numero più alto di {0}', 'You need more than {0}'], serveSei: ['Il 6 lo batte solo l’1', 'Only a 1 beats a 6'], tuoDado: ['C’è già un tuo dado', 'Your own die is there'], acqua: ['Sull’acqua non si rotola', 'You can’t roll on water'], lontano: ['Si va solo sulle caselle vicine', 'Only neighbouring tiles'], finiti: ['Hai finito i rotolamenti', 'No rolls left'],
  vinto: ['Hai vinto', 'You win'], perso: ['Ha vinto il rivale', 'Your rival wins'], vinceP: ['Vince {0}', '{0} wins'], cobalto: ['Cobalto', 'Cobalt'], ambra: ['Ambra', 'Amber'], tu: ['Tu', 'You'], rivale: ['Rivale', 'Rival'],
  aPari: ['A pari paesi vince chi ha cominciato', 'On equal villages, whoever started wins'], distacco: ['per {0} paesi', 'by {0} villages'], distaccoUno: ['per un paese', 'by one village'],
  ancora: ['Ancora', 'Play again'], avanti: ['Avanti', 'Next'], riprova: ['Riprova', 'Try again'], casa: ['Menu', 'Menu'], salta: ['Salta', 'Skip'],
  sfuggita: ['La mossa che ti è sfuggita', 'The move you missed'], sfuggitaT: ['Giro {0}: qui potevi stare meglio di circa {1} paesi.', 'Round {0}: you could have been about {1} villages better.'], sfuggitaUno: ['Giro {0}: qui potevi stare meglio di circa un paese.', 'Round {0}: you could have been about one village better.'], guarda: ['Guarda', 'Show me'], nessunErrore: ['Nessun errore grave in questa partita.', 'No serious mistake in this match.'], cerco: ['Rivedo la partita…', 'Reviewing the match…'],
  presi: ['Paesi strappati', 'Villages taken'], battuti: ['Dadi battuti', 'Dice beaten'],
  livello: ['Avversario', 'Opponent'], l1: ['Pastore', 'Shepherd'], l2: ['Mugnaio', 'Miller'], l3: ['Mercante', 'Merchant'], l4: ['Capitano', 'Captain'], l5: ['Stratega', 'Strategist'], l6: ['Architetto', 'Architect'], l7: ['Leggenda', 'Legend'],
  terra: ['Terra', 'Land'], prato: ['Prato', 'Meadow'], duna: ['Duna', 'Dunes'], neve: ['Neve', 'Snow'], laguna: ['Laguna', 'Lagoon'], sera: ['Sera', 'Dusk'],
  suoni: ['Suoni', 'Sounds'], vibrazione: ['Vibrazione', 'Vibration'], riduci: ['Riduci movimento', 'Reduce motion'], automatico: ['Fine turno automatica', 'End turn automatically'], cifre: ['Numeri sui paesi', 'Numbers on villages'], lingua: ['Lingua', 'Language'], pericolo: ['Mostra i pericoli', 'Show threats'], pericoloT: ['Bordo rosso: il rivale può prenderlo al prossimo turno', 'Red edge: your rival can take it next turn'], nessunPericolo: ['Nessun paese in pericolo', 'No village under threat'],
  abbandona: ['Lascia la partita', 'Leave match'], ricomincia: ['Ricomincia', 'Restart'], pausa: ['Pausa', 'Paused'], salvata: ['La partita resta salvata.', 'Your match is saved.'],
  si: ['Sì', 'Yes'], no: ['No', 'No'],
};
let i = 0;
export const LINGUE = ['it', 'en'];
export function usaLingua(l) { i = Math.max(0, LINGUE.indexOf(l)); document.documentElement.lang = LINGUE[i]; }
export const linguaOra = () => LINGUE[i];
export const linguaTelefono = () => ((navigator.languages?.[0] || navigator.language || 'en').toLowerCase().startsWith('it') ? 'it' : 'en');
export function t(k, ...a) { const r = T[k]; if (!r) return k; return r[i].replace(/\{(\d)\}/g, (_, n) => a[n]); }
export const aggiungi = (altri) => Object.assign(T, altri);
export const tutti = () => T;
