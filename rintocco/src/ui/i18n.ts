// Tutti i testi del gioco, in italiano e in inglese. {n} = valore inserito al momento; {n|uno|molti} = la parola giusta per quel numero, dove # è il numero stesso.
import { BELLS } from '../core/bells.ts'
import { CHARMS } from '../core/charms.ts'
import type { Goal } from '../core/meta.ts'
import { FOG_LIMIT } from '../core/ring.ts'
import { rulesFor } from '../core/run.ts'
import type { TowerId } from '../core/tower.ts'
import type { BellKind, CharmId, OmenId, Pull } from '../core/types.ts'

export type Lang = 'it' | 'en'
export type Both = readonly [it: string, en: string]
type Named = [name: Both, text: Both]

const B = BELLS, C = CHARMS

export const BELL_TEXT: Record<BellKind, Named> = {
  plain: [['Campana', 'Bell'], [`Vale ${B.plain.value}.`, `Worth ${B.plain.value}.`]],
  big: [['Campanone', 'Great Bell'], [`Vale ${B.big.value}. Il suo suono arriva a 2 passi.`, `Worth ${B.big.value}. Its sound reaches 2 steps.`]],
  cow: [['Campanaccio', 'Cowbell'], [`Vale ${B.cow.value}. Ogni volta che suona guadagna +${B.cow.k} per sempre.`, `Worth ${B.cow.value}. Gains +${B.cow.k} for good each time it rings.`]],
  cluster: [['Sonagli', 'Jingles'], [`Valgono ${B.cluster.value}, più ${B.cluster.k} per ogni campana accanto.`, `Worth ${B.cluster.value}, plus ${B.cluster.k} for each bell next to them.`]],
  vane: [['Banderuola', 'Weathervane'], [`Vale ${B.vane.k} per ogni fila, contando dal basso.`, `Worth ${B.vane.k} per row, counting from the bottom.`]],
  silver: [['Argento', 'Handbell'], [`Vale ${B.silver.value}. Quando suona: +${B.silver.k} al moltiplicatore.`, `Worth ${B.silver.value}. When it rings: +${B.silver.k} multiplier.`]],
  gold: [['Campana d’oro', 'Golden Bell'], [`Vale ${B.gold.value}.`, `Worth ${B.gold.value}.`]],
  hermit: [['Eremita', 'Hermit'], [`Vale ${B.hermit.k} se non ha campane accanto, altrimenti ${B.hermit.value}. Suono a 2 passi.`, `Worth ${B.hermit.k} with no bells next to it, otherwise ${B.hermit.value}. Reaches 2 steps.`]],
  choir: [['Corista', 'Chorister'], [`Vale ${B.choir.k} per ogni campana appesa col suo stesso numero, lei compresa.`, `Worth ${B.choir.k} for each bell in the tower with its number, itself included.`]],
  echo: [['Eco', 'Echo'], [`Vale ${B.echo.value}. La campana dopo di lei suona due volte.`, `Worth ${B.echo.value}. The bell after it rings twice.`]],
  fork: [['Diapason', 'Tuning Fork'], [`Vale ${B.fork.value}. Arrivarci da un’altra campana è sempre una salita, e lo è anche ripartirne.`, `Worth ${B.fork.value}. Reaching it from another bell always counts as a climb, and so does leaving it.`]],
  hour: [['Campana delle ore', 'Hour Bell'], [`Vale ${B.hour.k} per ogni ora passata, compresa questa.`, `Worth ${B.hour.k} for every hour so far, this one included.`]],
  crystal: [['Cristallo', 'Crystal'], [`Vale ${B.crystal.value}. +1 al moltiplicatore ogni ${B.crystal.k} rintocchi già suonati.`, `Worth ${B.crystal.value}. +1 multiplier for every ${B.crystal.k} rings before it.`]],
  twin: [['Gemelle', 'Twins'], [`Valgono ${B.twin.value}. Il suono si divide e prosegue in due direzioni.`, `Worth ${B.twin.value}. The sound splits and goes two ways.`]],
  chimes: [['Tubolari', 'Chimes'], [`Valgono ${B.chimes.value}. Fanno suonare tutta la loro fila, in ordine di numero.`, `Worth ${B.chimes.value}. Ring their whole row, in number order.`]],
  bowl: [['Ciotola', 'Singing Bowl'], [`Vale ${B.bowl.value}. Le campane dopo di lei valgono +${B.bowl.k}.`, `Worth ${B.bowl.value}. Every bell after it is worth +${B.bowl.k}.`]],
  alarm: [['Sveglia', 'Alarm Clock'], [`Vale ${B.alarm.value}. Le campane accanto che hanno già suonato possono suonare ancora, se il suono ci ripassa.`, `Worth ${B.alarm.value}. Bells next to it that have already rung can ring again, if the sound comes back to them.`]],
  musicbox: [['Carillon', 'Music Box'], [`Vale ${B.musicbox.value}. Il suono salta al numero subito più alto, ovunque sia. Se contano le discese, a quello subito più basso.`, `Worth ${B.musicbox.value}. The sound jumps to the next higher number, wherever it is. If drops count, to the next lower one.`]],
  gong: [['Gong', 'Gong'], [`Vale ${B.gong.value} e raddoppia il moltiplicatore. Poi il suono si ferma.`, `Worth ${B.gong.value} and doubles the multiplier. Then the sound stops.`]],
  cracked: [['Crepata', 'Cracked Bell'], [`Vale ${B.cracked.value} e raddoppia il moltiplicatore. Si rompe dopo ${B.cracked.k} rintocchi.`, `Worth ${B.cracked.value} and doubles the multiplier. Breaks after ${B.cracked.k} rings.`]],
  pendulum: [['Pendolo', 'Pendulum'], [`Vale ${B.pendulum.value}. Da qui in poi salite e discese si scambiano.`, `Worth ${B.pendulum.value}. From here on, climbs and drops trade places.`]],
}

export const CHARM_TEXT: Record<CharmId, Named> = {
  wind: [['Vento', 'Wind'], ['Il suono di ogni campana arriva un passo più lontano.', 'Every bell’s sound reaches one step farther.']],
  octave: [['Ottava', 'Octave'], ['Anche passare da 5 a 1 è una salita.', 'Going from 5 to 1 is a climb too.']],
  unison: [['Unisono', 'Unison'], ['Anche ripetere lo stesso numero è una salita.', 'The same number again is a climb too.']],
  staircase: [['Scalinata', 'Staircase'], [`Ogni 4 salite di fila: +${C.staircase.k} al moltiplicatore.`, `Every 4 climbs in a row: +${C.staircase.k} multiplier.`]],
  firstrope: [['Primo colpo', 'First Pull'], [`La prima corda di ogni ora parte con +${C.firstrope.k} al moltiplicatore.`, `The first rope of each hour starts with +${C.firstrope.k} multiplier.`]],
  lastrope: [['Ultima corda', 'Last Rope'], ['La terza corda dell’ora raddoppia il moltiplicatore.', 'The third rope of the hour doubles the multiplier.']],
  fullhouse: [['Tutto esaurito', 'Full House'], ['Se suonano tutte le campane, il moltiplicatore raddoppia.', 'If every bell rings, the multiplier doubles.']],
  lows: [['Bassi', 'Deep Notes'], [`Gli 1 valgono +${C.lows.k}.`, `Every 1 is worth +${C.lows.k}.`]],
  highs: [['Acuti', 'High Notes'], [`Ogni 5 che suona: +${C.highs.k} al moltiplicatore.`, `Every 5 that rings: +${C.highs.k} multiplier.`]],
  space: [['Aria', 'Open Air'], [`Si parte con +1 al moltiplicatore ogni ${C.space.k} ganci vuoti.`, `Start with +1 multiplier for every ${C.space.k} empty hooks.`]],
  crowd: [['Folla', 'Crowd'], [`Si parte con +1 al moltiplicatore ogni ${C.crowd.k} campane appese.`, `Start with +1 multiplier for every ${C.crowd.k} bells in the tower.`]],
  steady: [['Pazienza', 'Patience'], [`Si parte con +${C.steady.k} al moltiplicatore per ogni mossa non usata.`, `Start with +${C.steady.k} multiplier for each move you kept.`]],
  craft: [['Artigiano', 'Craftsman'], ['Una mossa in più ogni ora.', 'One more move every hour.']],
  summit: [['Vetta', 'Summit'], ['Le campane delle due file più alte valgono il triplo.', 'Bells in the two top rows are worth triple.']],
  cellar: [['Cantina', 'Cellar'], [`Le campane della fila più bassa valgono +${C.cellar.k}.`, `Bells in the lowest row are worth +${C.cellar.k}.`]],
  valley: [['Valle', 'Valley'], [`L’ultima campana della catena vale altre ${C.valley.k} volte.`, `The last bell of the chain counts ${C.valley.k} more times.`]],
  overture: [['Ouverture', 'Overture'], [`La prima campana suona ${C.overture.k + 1} volte.`, `The first bell rings ${C.overture.k + 1} times.`]],
  nocturne: [['Notturno', 'Nocturne'], [`Dall’ora 7 in poi ogni campana vale +${C.nocturne.k}.`, `From hour 7 on, every bell is worth +${C.nocturne.k}.`]],
  collector: [['Collezionista', 'Collector'], ['Ogni tipo diverso di campana che suona: +1 al moltiplicatore.', 'Each different kind of bell that rings: +1 multiplier.']],
  marathon: [['Maratona', 'Marathon'], [`Dal ${C.marathon.k}° rintocco in poi, ognuno dà +1 al moltiplicatore.`, `From ring number ${C.marathon.k} on, each one gives +1 multiplier.`]],
  thrift: [['Salvadanaio', 'Piggy Bank'], [`Si parte con +1 al moltiplicatore ogni ${C.thrift.k} bronzi in tasca.`, `Start with +1 multiplier for every ${C.thrift.k} bronze you hold.`]],
  descent: [['Discesa', 'Descent'], [`Quando il numero scende, la campana vale +${C.descent.k}.`, `When the number goes down, the bell is worth +${C.descent.k}.`]],
  twins: [['Ciliegie', 'Cherries'], ['Se il suono si è diviso, il moltiplicatore raddoppia.', 'If the sound has split, the multiplier doubles.']],
  solo: [['Assolo', 'Solo'], [`Se suona al massimo metà delle campane appese, il moltiplicatore va ×${C.solo.k}.`, `If at most half of the bells in the tower ring, multiplier ×${C.solo.k}.`]],
}

export const OMEN_TEXT: Record<OmenId, Named> = {
  fog: [['Nebbia', 'Fog'], [`Si sentono solo i primi ${FOG_LIMIT} rintocchi di ogni corda.`, `Only the first ${FOG_LIMIT} rings of each rope are heard.`]],
  frost: [['Gelo', 'Frost'], ['Le campane con il {n} sono gelate: non suonano.', 'Bells with number {n} are frozen: they stay silent.']],
  crows: [['Corvi', 'Crows'], ['Le campane con un corvo sopra non suonano. Spostale e tornano a suonare.', 'Bells with a crow on them stay silent. Move them and they ring again.']],
  brokenrope: [['Corda spezzata', 'Broken Rope'], ['La corda di mezzo non c’è.', 'The middle rope is gone.']],
  icytop: [['Ghiaccio in cima', 'Icy Heights'], ['Le campane delle due file più alte non suonano.', 'Bells in the two top rows stay silent.']],
  stiff: [['Ruggine', 'Rust'], ['Per quest’ora le campane appese non si spostano.', 'Bells already in the tower cannot be moved this hour.']],
  upside: [['Sottosopra', 'Upside Down'], ['Contano le discese, non le salite. A parità di distanza il suono va al numero subito più basso.', 'Drops count, climbs don’t. If two bells are equally near, the sound goes to the next lower number.']],
  hush: [['Silenzio', 'Hush'], ['Il moltiplicatore parte da 0.', 'The multiplier starts from 0.']],
}

export const TOWER_TEXT: Record<TowerId, Named> = {
  campanile: [['Campanile', 'Bell Tower'], ['File piene e regolari.', 'Full, regular rows.']],
  faro: [['Faro', 'Lighthouse'], ['Alto e stretto, con la base larga.', 'Tall and narrow, wide at the base.']],
  mulino: [['Mulino', 'Windmill'], ['Un grande vuoto nel mezzo.', 'A big gap in the middle.']],
  teatro: [['Teatro', 'Theatre'], ['Pieno in alto, rado in basso.', 'Full above, sparse below.']],
}

export const LEVEL_TEXT: Both[] = [
  ['Notte serena', 'Clear night'],
  ['Traguardi più alti di un quarto', 'Targets a quarter higher'],
  ['Un imprevisto ogni 3 ore', 'An omen every 3 hours'],
  ['A fine ora solo il bronzo delle corde avanzate', 'Bronze only for unused ropes'],
  ['Traguardi più alti del 60%', 'Targets 60% higher'],
  ['Si parte con 3 campane', 'Start with 3 bells'],
  ['Una sola mossa per ora', 'Only one move per hour'],
  ['Traguardi doppi', 'Targets doubled'],
]

export const GOAL_TEXT: Record<Goal['type'], Both> = {
  hour: ['Arriva all’ora {n}', 'Reach hour {n}'],
  chain: ['{n} rintocchi con una corda', '{n} rings from one rope'],
  mult: ['Porta il moltiplicatore a ×{n}', 'Reach a ×{n} multiplier'],
  score: ['Segna {n} con una corda', 'Score {n} with one rope'],
  melt: ['Fondi {n} campane in una notte', 'Melt {n} bells in one night'],
  dawn: ['{n|Vedi l’alba|Vedi l’alba # volte}', '{n|See the dawn|See the dawn # times}'],
  bronze: ['Tieni {n} bronzi in tasca', 'Hold {n} bronze'],
  fall: ['Fai suonare {n} numeri in discesa di fila', 'Ring {n} numbers going down in a row'],
  hung: ['Appendi {n} campane insieme', 'Have {n} bells in the tower'],
  top: ['Con una corda suona {n} campane della fila più alta', 'Ring {n} bells of the top row with one rope'],
  onerope: ['In una notte supera {n} ore con una corda sola', 'Clear {n} hours with a single rope in one night'],
  kinds: ['Suona {n} tipi diversi di campana con una corda', 'Ring {n} different kinds of bell with one rope'],
  split: ['Dividi il suono {n} volte con una corda', 'Split the sound {n} times with one rope'],
  few: ['Dall’ora 4: supera il traguardo con una corda che suona al massimo {n} campane', 'From hour 4: clear the target with a rope that rings at most {n} bells'],
}

export const UI = {
  tagline: ['Appendi le campane. Tira la corda.\nAccendi la città.', 'Hang the bells. Pull the rope.\nLight up the town.'],
  play: ['Gioca', 'Play'], resume: ['Riprendi', 'Continue'], newNight: ['Nuova notte', 'New night'],
  daily: ['Notte del giorno', 'Daily night'], dailySub: ['Uguale per tutti, solo oggi', 'The same for everyone, today only'],
  dailyDone: ['Oggi: ora {h} · {s}', 'Today: hour {h} · {s}'], dailyDawn: ['Oggi: alba! · {s}', 'Today: dawn! · {s}'],
  collection: ['Collezione', 'Collection'], settings: ['Impostazioni', 'Settings'], howto: ['Come si gioca', 'How to play'],
  hour: ['Ora {h}', 'Hour {h}'], hourOf: ['Ora {h} di 12', 'Hour {h} of 12'], beyond: ['Ora {h} · oltre l’alba', 'Hour {h} · past dawn'],
  target: ['Traguardo', 'Target'], moves0: ['Mosse finite', 'No moves left'], movesStuck: ['Bloccate', 'Stuck'],
  movesTitle: ['Mosse', 'Moves'], movesText: ['Quante campane appese puoi ancora spostare gratis in quest’ora. Poi ogni spostamento costa 1 bronzo.', 'How many bells in the tower you can still move for free this hour. After that, each move costs 1 bronze.'],
  bronzeText: ['Compra altre campane, cambia l’offerta, ritocca un numero o tira di nuovo una corda. Arriva alla fine di ogni ora: di più se avanzi delle corde.', 'Buys more bells, rerolls the offer, changes a number or pulls a rope again. You earn it at the end of each hour: more if you have ropes to spare.'],
  peek: ['Guarda la torre', 'Look at the tower'], unpeek: ['Torna alla scelta', 'Back to the choice'],
  bronze: ['Bronzo', 'Bronze'], free: ['gratis', 'free'], fresh: ['nuova', 'new'],
  skip: ['Salta', 'Skip'], reroll: ['Cambia', 'Reroll'], undo: ['Annulla', 'Undo'],
  plan: ['{n} {n|rintocco|rintocchi}', '{n} {n|ring|rings}'], climbs: ['{m} {m|salita|salite}', '{m} {m|climb|climbs}'], drops: ['{m} {m|discesa|discese}', '{m} {m|drop|drops}'], planNone: ['Da qui il suono non arriva a nessuna campana', 'From here the sound reaches no bell'],
  chooseFirst: ['Prima appendi una campana, oppure salta', 'Hang a bell first, or skip'], skipNone: ['La campana di quest’ora è già a posto', 'This hour’s bell is already settled'], endHere: ['Finisci', 'Finish'],
  noRope: ['Questa corda non c’è', 'This rope is gone'], noBronze: ['Non hai abbastanza bronzo', 'Not enough bronze'], keepRope: ['Tieni 4 bronzi per tirare di nuovo una corda', 'Keep 4 bronze to pull a rope again'],
  again: ['Si può tirare di nuovo per 4 bronzi', 'Can be pulled again for 4 bronze'], againNo: ['Per tirarla di nuovo servono 4 bronzi', 'Pulling it again takes 4 bronze'], againDrag: ['Trascinala giù per tirarla di nuovo: 4 bronzi', 'Drag it down to pull it again: 4 bronze'], pullCost: ['costa {n} {n|bronzo|bronzi}', 'costs {n} bronze'],
  short: ['Così arrivi a {a} su {b}', 'This gets you to {a} of {b}'], shortMoves: ['Hai ancora {n} {n|mossa|mosse}', '{n} {n|move|moves} left'],
  meltMore: ['Fondi {n} {n|campana|campane} per un’altra corda', 'Melt {n} {n|bell|bells} for one more rope'],
  stranded: ['{n|Manca 1 punto|Mancano # punti}, ma puoi ancora farcela: tocca {k|una campana che serve poco e fondila|le campane che servono poco e fondine #}. Avrai il bronzo per un’altra corda.', '{n|1 point|# points} short, but you can still make it: tap {k|a bell you can do without and melt it|bells you can do without and melt # of them}. That buys one more rope.'],
  strandedMove: ['{n|Manca 1 punto|Mancano # punti}, ma puoi ancora farcela: tocca {k|una campana che serve poco e fondila|le campane che servono poco e fondine #}, poi sposta le altre con le mosse gratis. Avrai il bronzo per un’altra corda.', '{n|1 point|# points} short, but you can still make it: tap {k|a bell you can do without and melt it|bells you can do without and melt # of them}, then use your free moves on the others. That buys one more rope.'],
  outOfReach: ['Con le campane messe così non basta più.', 'With the bells like this it’s no longer enough.'], undoOrEnd: ['Annulla, oppure finisci qui', 'Undo, or finish here'], justEnd: ['Puoi finire qui la notte', 'You can finish the night here'],
  replaces: ['Quella appesa si fonde: +1 bronzo', 'The old bell melts: +1 bronze'], swaps: ['Si scambiano di posto', 'They trade places'],
  tuneUp: ['Numero +1', 'Number +1'], tuneDown: ['Numero −1', 'Number −1'], melt: ['Fondi', 'Melt'], number: ['Numero {n}', 'Number {n}'], grown: ['cresciuta di {n}', 'grown by {n}'], left: ['ancora {n} {n|rintocco|rintocchi}', '{n} {n|ring|rings} left'],
  now: ['Ora vale {n}', 'Worth {n} now'], steps: ['suono a {n} {n|passo|passi}', 'reach {n}'],
  cleared: ['Traguardo superato!', 'Target reached!'], oneRope: ['Con una corda sola!', 'With a single rope!'], pay: ['+{n} {n|bronzo|bronzi}', '+{n} bronze'], spare: ['{n} {n|corda avanzata|corde avanzate}', '{n} {n|rope|ropes} to spare'],
  pickCharm: ['Scegli un talismano', 'Choose a charm'], takeIt: ['Prendi', 'Take'], pickSub: ['Resta con te fino alla fine della notte', 'It stays with you all night'],
  omenNow: ['Imprevisto', 'Omen'], omenSoon: ['Fra {n} ore', 'In {n} hours'], omenNext: ['Prossima ora', 'Next hour'], omenEase: ['In cambio il traguardo è più basso.', 'In exchange, the target is lower.'], ok: ['Va bene', 'All right'],
  lost: ['La notte finisce qui', 'The night ends here'], lostSub: ['Ora {h}: {n|mancava 1 punto|mancavano # punti}.', 'Hour {h}: {n|1 point|# points} short.'],
  lessonMoves: ['Avevi ancora mosse gratis: prima di tirare, sposta le campane per mettere i numeri in ordine.', 'You still had free moves: before you pull, move bells to put the numbers in order.'],
  lessonClimb: ['Il grosso dei punti arriva dalle salite: metti i numeri in ordine lungo il percorso, 1, 2, 3, 4, 5.', 'Most of the points come from climbs: line the numbers up along the path, 1, 2, 3, 4, 5.'],
  lessonMix: ['Cerca campane e talismani che si aiutano a vicenda: è lì che il moltiplicatore prende il volo.', 'Look for bells and charms that help each other: that’s when the multiplier takes off.'],
  won: ['È l’alba!', 'It’s dawn!'], wonSub: ['Tutta la città si sveglia con le tue campane.', 'The whole town wakes up to your bells.'],
  total: ['Punti della notte', 'Night total'], bestPull: ['Corda migliore', 'Best rope'], longest: ['Catena più lunga', 'Longest chain'], topMult: ['Moltiplicatore', 'Multiplier'], record: ['primato', 'record'],
  melody: ['La tua melodia', 'Your melody'], listen: ['Riascolta', 'Play again'], share: ['Condividi', 'Share'], copied: ['Copiato: incollalo dove vuoi', 'Copied: paste it anywhere'],
  onward: ['Continua oltre l’alba', 'Go on past dawn'], retry: ['Un’altra notte', 'Another night'], tryLevel: ['Prova il livello {n}', 'Try level {n}'], home: ['Inizio', 'Home'],
  unlocked: ['Sbloccato', 'Unlocked'], newLevel: ['Nuovo livello: {n}', 'New level: {n}'], bell: ['Campana', 'Bell'], charm: ['Talismano', 'Charm'], tower: ['Torre', 'Tower'],
  bells: ['Campane', 'Bells'], charms: ['Talismani', 'Charms'], towers: ['Torri', 'Towers'], omens: ['Imprevisti', 'Omens'], locked: ['Da sbloccare', 'Locked'], found: ['{n} di {m}', '{n} of {m}'],
  chooseTower: ['Scegli la torre', 'Choose a tower'], level: ['Livello {n}', 'Level {n}'], levelHint: ['Ogni livello aggiunge una regola a quelle prima.', 'Each level adds a rule to the ones before.'], begin: ['Comincia', 'Begin'], wonAt: ['Alba al livello {n}', 'Dawn at level {n}'],
  overwrite: ['C’è una notte a metà. Se cominci questa, l’altra si perde.', 'A night is in progress. Starting this one will lose it.'], startAnyway: ['Comincia lo stesso', 'Start anyway'], cancel: ['Lascia stare', 'Never mind'],
  sfx: ['Campane e suoni', 'Bells and sounds'], music: ['Musica', 'Music'], haptics: ['Vibrazione', 'Vibration'], buzz0: ['No', 'Off'], buzz1: ['Lieve', 'Light'], buzz2: ['Piena', 'Full'], speed: ['Melodia veloce', 'Fast melody'], calm: ['Meno movimento', 'Less motion'], lang: ['Lingua', 'Language'], privacy: ['Privacy', 'Privacy'], credits: ['Crediti', 'Credits'],
  erase: ['Cancella i progressi', 'Erase progress'], eraseSure: ['Cancellare tutto? Non si può tornare indietro.', 'Erase everything? This cannot be undone.'], eraseYes: ['Sì, cancella', 'Yes, erase'],
  pause: ['Pausa', 'Paused'], leave: ['Esci e salva', 'Save and quit'], giveUp: ['Abbandona la notte', 'Give up this night'], giveUpSure: ['Abbandonare questa notte?', 'Give up this night?'],
  privacyWeb: ['Apri la pagina sul sito', 'Open the page on the web'], contact: ['Contatti', 'Contact'], updated: ['Aggiornata il {d}', 'Updated on {d}'],
  creditsText: ['Caratteri: Caprasimo (docrepair-fonts) e Figtree (Erik Kennedy), licenza SIL Open Font 1.1. L’app usa Capacitor (Drifty Co., licenza MIT). Campane, città, suoni e musica sono generati dal codice del gioco.', 'Fonts: Caprasimo (docrepair-fonts) and Figtree (Erik Kennedy), SIL Open Font License 1.1. The app uses Capacitor (Drifty Co., MIT License). Bells, town, sounds and music are generated by the game’s own code.'],
  shareNight: ['Rintocco · ora {h} · {s}', 'Rintocco · hour {h} · {s}'], shareDawn: ['Rintocco · alba! · {s}', 'Rintocco · dawn! · {s}'], shareDaily: ['Notte del {d}', 'Night of {d}'],
  noGl: ['Questo telefono non riesce a mostrare la grafica del gioco. Prova ad aggiornare il sistema o il browser.', 'This device cannot show the game’s graphics. Try updating the system or the browser.'],
  tipHang: ['Trascina una campana su un gancio.', 'Drag a bell onto a hook.'],
  tipPull: ['Ora trascina giù la corda. Vanno bene anche due tocchi veloci.', 'Now drag the rope down. A quick double tap works too.'],
  tipClimb: ['Il moltiplicatore cresce ogni volta che il numero sale lungo il percorso. Metti i numeri in ordine: 1, 2, 3…', 'The multiplier grows every time the number goes up along the path. Line the numbers up: 1, 2, 3…'],
  tipRopes: ['Non basta ancora, ma hai altre corde. Ognuna parte da un punto diverso: toccala per vedere il percorso.', 'Not enough yet, but you have more ropes. Each starts somewhere else: tap one to see its path.'],
  tipPaid: ['{n|Manca 1 punto|Mancano # punti} e le corde gratis sono finite. Trascina giù una corda per tirarla di nuovo: costa 4 bronzi.', '{n|1 point|# points} short, and no free ropes left. Drag a rope down to pull it again: it costs 4 bronze.'],
  tipMove: ['Puoi trascinare anche le campane già appese. Le prime mosse di ogni ora sono gratis.', 'You can drag bells that are already in the tower, too. The first moves of each hour are free.'],
  tipTap: ['Tocca una campana appesa per cambiarle il numero o per fonderla.', 'Tap a bell in the tower to change its number or melt it.'],
  tipBronze: ['Con il bronzo compri altre campane, cambi l’offerta, ritocchi un numero o tiri di nuovo una corda.', 'Bronze buys more bells, rerolls the offer, changes a number or pulls a rope again.'],
  how1: ['Ogni ora scegli una campana e la appendi alla torre.', 'Each hour, choose a bell and hang it in the tower.'],
  how2: ['Tira una corda: il suono passa alla campana più vicina, poi alla successiva. A parità di distanza va al numero subito più alto.', 'Pull a rope: the sound moves to the nearest bell, then the next. If two are equally near, it goes to the next higher number.'],
  how3: ['Quando il numero sale (per esempio da 2 a 4) il moltiplicatore cresce di 1. Quando scende non succede niente.', 'When the number goes up (say from 2 to 4) the multiplier grows by 1. When it goes down, nothing happens.'],
  how4: ['Punti = somma dei valori × moltiplicatore. Hai tre corde per superare il traguardo dell’ora.', 'Score = sum of values × multiplier. You have three ropes to beat the hour’s target.'],
  how5: ['Ogni due ore scegli un talismano. Le ore segnate da un rombo portano un imprevisto. Dopo 12 ore è l’alba.', 'Every two hours you choose a charm. Hours marked with a diamond bring an omen. After 12 hours, it’s dawn.'],
  tricks: ['Buono a sapersi', 'Good to know'],
  trick1: ['Tocca una corda per vedere dove passa il suono. Per tirarla, trascinala giù.', 'Tap a rope to see where the sound goes. To pull it, drag it down.'],
  trick2: ['Puoi trascinare le campane già appese: le prime mosse di ogni ora sono gratis, poi costano 1 bronzo.', 'You can drag bells already in the tower: the first moves of each hour are free, then they cost 1 bronze.'],
  trick3: ['Tocca una campana appesa per cambiarle il numero o per fonderla: fondere dà 1 bronzo.', 'Tap a bell in the tower to change its number or melt it: melting gives 1 bronze.'],
  trick4: ['Il bronzo arriva a fine ora, di più per ogni corda avanzata. Compra campane, cambia l’offerta e, per 4, fa tirare di nuovo una corda.', 'Bronze comes at the end of each hour, more for every rope to spare. It buys bells, rerolls the offer and, for 4, pulls a rope again.'],
  trick5: ['Finite le corde, se il traguardo è a portata puoi fondere campane per tirarne ancora una.', 'Out of ropes? If the target is within reach, you can melt bells to pull one more.'],
  on: ['sì', 'on'], off: ['no', 'off'], close: ['Chiudi', 'Close'], back: ['Indietro', 'Back'], menu: ['Menù', 'Menu'],
  pullRope: ['Tira la corda {n}', 'Pull rope {n}'], place: ['Fila {r}, posto {k}', 'Row {r}, place {k}'], empty: ['vuoto', 'empty'], moveTo: ['Scegli un posto vuoto per spostarla', 'Choose an empty place to move it'],
  heard: ['{n} {n|rintocco|rintocchi} per {m}: {s} {s|punto|punti}.', '{n} {n|ring|rings} times {m}: {s} {s|point|points}.'],
} satisfies Record<string, Both>

export type Key = keyof typeof UI

let lang: Lang = 'it'
let numbers = new Intl.NumberFormat('it-IT')
export const language = () => lang
export function setLang(l: Lang): void {
  lang = l
  // In italiano il punto delle migliaia serve già da 1.000, non solo da 10.000.
  numbers = new Intl.NumberFormat(l === 'it' ? 'it-IT' : 'en-GB', { useGrouping: true, maximumFractionDigits: 0 })
  document.documentElement.lang = l
}
export const systemLang = (): Lang => (navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en')

const fill = (s: string, v?: Record<string, string | number>) => (v ? s.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, k: string, one?: string, many?: string) => {
  const x = String(v[k] ?? '')
  return many === undefined ? x : (x === '1' ? one! : many).replace('#', x)
}) : s)
export const say = (b: Both, v?: Record<string, string | number>) => fill(b[lang === 'it' ? 0 : 1], v)
export const t = (k: Key, v?: Record<string, string | number>) => say(UI[k], v)

/** «5 rintocchi · 4 salite»; con «Sottosopra» si contano le discese. */
export function planText(p: Pull, down: boolean): string {
  const n = p.rings.length, m = p.rings.filter((r) => r.climb).length
  if (n < 2) return n ? t('plan', { n }) : t('planNone')
  return `${t('plan', { n })}\u00a0· ${t(down ? 'drops' : 'climbs', { m })}`
}

/** Le regole di un livello: quelle dei livelli prima più la sua. Dei traguardi più alti vale solo l'ultimo. */
export function levelRules(level: number): string[] {
  const higher = (l: number) => l > 1 && rulesFor(l).target > rulesFor(l - 1).target
  const all = Array.from({ length: level }, (_, i) => i + 1), top = all.filter(higher).at(-1)
  return all.filter((l) => (l > 1 || level === 1) && (!higher(l) || l === top)).map((l) => say(LEVEL_TEXT[l - 1]!))
}

/** 1.248 · 12.480 · 1,25 M · 3,1 Mrd: sempre corto. */
export function num(n: number): string {
  if (n < 1e6) return numbers.format(Math.round(n)).replace(/^(\d)(\d{3})$/, `$1${lang === 'it' ? '.' : ','}$2`)
  const units: [number, Both][] = [[1e12, ['Bln', 'T']], [1e9, ['Mrd', 'B']], [1e6, ['M', 'M']]]
  const [by, u] = units.find(([x]) => n >= x)!
  const v = n / by
  return `${v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0).replace('.', lang === 'it' ? ',' : '.')} ${say(u)}`
}
