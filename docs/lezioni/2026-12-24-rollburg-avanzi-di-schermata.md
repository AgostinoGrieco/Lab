# Lezione: pezzi di una schermata rimasti in quella dopo

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Tre difetti della stessa famiglia, trovati guardando i fogli delle schermate durante la revisione: uscendo da una lezione a
metà, la manina e il tasto «So già giocare» restavano nel rompicapo aperto dopo; ricominciando una partita, l'occhio dei
pericoli restava rosso; in orizzontale la battuta del rivale copriva la pausa e il risultato.

## Impatto
Nessuno: corretti prima della consegna. Nessuno dei tre era un errore per il computer, quindi nessuna prova diventava rossa.

## Causa nel processo
Le prove aprivano ogni schermata partendo da zero. Chi gioca invece passa da una all'altra, e lo spazio si sporca così.

## Azione (controlli)
- **Fatto**: tre prove nuove che fanno il giro sbagliato apposta (lezione a metà e poi rompicapo; occhio acceso e poi
  «Ricomincia»; battuta in vista e poi pausa). Viste fallire prima della correzione dove si poteva, passare dopo.
- **Sempre**: per ogni schermata nuova si prova anche l'uscita a metà e il ritorno, non solo l'apertura pulita.

## Di nuovo, 25/12
Lo stesso difetto è tornato in un punto che questa lezione non copriva: le animazioni. Mentre il gioco ripeteva la mossa
sfuggita, tornando al risultato con un dado a metà strada, il racconto di quella mossa continuava sopra il tavolo vero e
lasciava un paese che non c'era. L'ha trovato un revisore, interrompendo la ripetizione in momenti diversi; la mia prova la
interrompeva una volta sola, prima che il dado si muovesse.
- **Fatto**: adesso chi interrompe un'animazione ferma anche il suo racconto, in un punto solo del codice
  (`finisciSubito` in `src/scena.js`). `prove/partita.mjs` interrompe la ripetizione in quattro momenti, con un dado che
  rotola, e confronta ogni casella e ogni dado con la partita vera. Sulla versione di prima era rossa quattro volte su quattro.
- **Sempre**: un'interruzione si prova mentre qualcosa si muove, non quando è tutto fermo.
