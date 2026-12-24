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
  aiuto: ['Aiuto', 'Hint'], daCapo: ['Da capo', 'Restart'], prendiTutti: ['Prendi tutti i paesi ambra', 'Take every amber village'], minimo: ['minimo {0}', 'best {0}'], nessunaVia: ['Da qui non vedo una strada breve: prova ad annullare', 'No short way from here: try undoing'], ancoraUno: ['Ancora un rotolamento', 'One more roll'], ancoraN: ['Da qui ne bastano {0}', '{0} rolls are enough from here'],
  lez0a: ['Trascina il dado in avanti', 'Drag the die forward'], lez0b: ['Il numero che resta sopra diventa il paese', 'The number on top becomes the village'],
  lez1: ['Un numero più alto prende il paese rivale', 'A higher number takes a rival village'],
  lez2: ['5 contro 5 non basta: gira intorno', '5 against 5 is not enough: go around'],
  lez3: ['Solo l’1 batte il 6', 'Only a 1 beats a 6'],
  lez4: ['Anche un dado si batte: torna a casa sua', 'Dice can be beaten too: they go back home'],
  lezioni: ['Come si gioca', 'How to play'], lezT: ['Lezione {0} di {1}', 'Lesson {0} of {1}'], saltaLez: ['So già giocare', 'I know how to play'], primaPartita: ['Adesso una partita vera', 'Now a real match'], primaPartitaT: ['Tre rotolamenti a turno, con i dadi che vuoi. Dopo {0} giri vince chi ha più paesi.', 'Three rolls a turn, with any of your dice. After {0} rounds, whoever has more villages wins.'], comincio: ['Comincia', 'Start'],
  f1: ['Mura', 'Walls'], f2: ['Cannone', 'Cannon'], f3: ['Coloni', 'Settlers'], f4: ['Vento', 'Wind'], f5: ['Oro', 'Gold'], f6: ['Bandiera', 'Banner'], f7: ['Spia', 'Spy'], f8: ['Martello', 'Hammer'],
  f1d: ['Quando esce il {0}, il paese ha le mura: resiste al primo assalto', 'When {0} comes up, the village gets walls: it survives the first attack'],
  f2d: ['Quando esce il {0}, i paesi rivali vicini scendono di 1', 'When {0} comes up, neighbouring rival villages drop by 1'],
  f3d: ['Quando esce il {0}, sulle caselle vuote vicine nasce un paese da 1', 'When {0} comes up, empty neighbouring tiles get a village of 1'],
  f4d: ['Quando esce il {0}, quel rotolamento non si conta (una volta a turno)', 'When {0} comes up, that roll is free (once per turn)'],
  f5d: ['Quando esce il {0}, il paese vale 1 in più per tutta la partita', 'When {0} comes up, the village is worth 1 more for the whole match'],
  f6d: ['Quando esce il {0}, i tuoi paesi vicini salgono di 1', 'When {0} comes up, your neighbouring villages go up by 1'],
  f7d: ['Quando esce il {0}, prende il paese rivale qualunque numero abbia', 'When {0} comes up, it takes the rival village whatever its number'],
  f8d: ['Quando esce il {0}, batte qualunque dado', 'When {0} comes up, it beats any die'],
  perfetto: ['Perfetto', 'Perfect'], risoltoT: ['Risolto', 'Solved'], in1: ['{0} rotolamenti: è il minimo possibile', '{0} rolls: the fewest possible'], in2: ['{0} rotolamenti, il minimo è {1}', '{0} rolls, the fewest is {1}'], conAiuto: ['con aiuto', 'with hints'],
  condividi: ['Condividi', 'Share'], copiato: ['Copiato: incollalo dove vuoi', 'Copied: paste it anywhere'], sfidaDel: ['Sfida del {0}', 'Challenge of {0}'], domani: ['Domani ce n’è un’altra', 'There is a new one tomorrow'], giorniPassati: ['Giorni passati', 'Past days'],
  libro0: ['Primi passi', 'First steps'], libro1: ['Sentieri', 'Paths'], libro2: ['Guardie', 'Guards'], libro3: ['In coppia', 'In pairs'], libro4: ['Imprese', 'Feats'],
  fattaOggi: ['Fatta: rigiocala', 'Done: play again'], chiusoLibro: ['Altri {0} rompicapo nel gioco completo', '{0} more puzzles in the full game'], vinteSu: ['vinte {0} su {1}', 'won {0} of {1}'],
  l1d: ['si distrae spesso', 'often distracted'], l2d: ['si distrae ogni tanto', 'sometimes distracted'], l3d: ['guarda il suo turno', 'plans its own turn'], l4d: ['pensa anche al tuo', 'thinks about yours too'], l5d: ['valuta quaranta piani', 'weighs forty plans'], l6d: ['guarda due turni avanti', 'looks two turns ahead'], l7d: ['guarda più lontano di tutti', 'sees furthest of all'],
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
