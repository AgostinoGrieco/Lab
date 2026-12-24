# Misure del gioco (24/12/2026)

Partite fra computer, a lati scambiati, rifatte dopo l'ultima modifica con un comando solo: `node strumenti/misure.js`, che riscrive le tabelle qui sotto.
Dicono se il gioco è equilibrato e se pensare paga. **Non dicono se diverte**: quello lo dicono solo le persone, e nessuna persona ci ha ancora giocato.

Le soglie sono scritte in `brief.md` prima delle misure. «±» è l'intervallo al 95%. Una soglia è passata solo se tutto l'intervallo sta dalla parte giusta, salvo dove è scritto «in media».

## Riassunto

<!-- tabella -->
da rifare
<!-- /tabella -->

Le 120 terre delle partite libere sono state scelte apposta fra quelle in parità. La misura di chi comincia è fatta con partite nuove, mai usate per sceglierle. Su terre prese a caso chi comincia vince fra il 43% e il 51% delle volte, secondo il tipo di terra.

## Un trucco solo non basta

Quante volte vince chi segue una regola semplice e non pensa ad altro. «Numeri accesi» è un caso a parte: non è un trucco, è chi tocca soltanto i numeri che il gioco stesso mette in evidenza.

<!-- trucchi -->
da rifare
<!-- /trucchi -->

## Quanto rende pensare un turno solo

Qui gioca un computer che guarda i turni possibili (circa 200 per volta) e sceglie con una regola sola, senza chiedersi che cosa risponderà il rivale. Nessuna persona ne guarda 200: per questo la prima riga ne guarda 20. Le altre due dicono quanto vale il calcolo puro, e perché i due avversari più forti restano una sfida.

<!-- turno -->
da rifare
<!-- /turno -->

Il punto debole che resta: contro gli avversari di mezzo, vedere più turni possibili conta quasi quanto pensare meglio.

## I modi di giocare si riconoscono

Dal 2° al 7° avversario ognuno ha un'abitudine, scritta nella sua descrizione. Qui si vede quanto pesa: lui, gli altri cinque in media, e lui stesso se gliela si toglie.

<!-- abitudini -->
da rifare
<!-- /abitudini -->

## Il Viaggio

40 terre, giocate da due computer uguali, con facce prese a caso fra le proposte vere del gioco. Le ha scelte `node strumenti/genera-terre.js`.

<!-- viaggio -->
da rifare
<!-- /viaggio -->

Il primo viaggio e le ripartenze si misurano separati: contarli insieme aveva lasciato passare una terra (Neve 8) in cui, al primo viaggio, chi gioca vinceva solo il 40% delle volte.

## Che cosa queste misure non dicono
- Se una persona si diverte e ricomincia da sola: servono 5-10 persone vere e due domande, «ne fai un'altra?» e «perché hai perso?».
- Se far girare un dado in testa per tre passi stanca chi non è abituato.
- Quanto è forte l'ultimo avversario contro una persona esperta: qui ha giocato solo contro altri computer.
