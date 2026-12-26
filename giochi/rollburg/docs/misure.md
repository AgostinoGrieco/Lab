# Misure del gioco (26/12/2026)

Partite fra computer, a lati scambiati, rifatte dopo l'ultima modifica alle regole e agli avversari con `node strumenti/misure.js`, che riscrive le tabelle segnate. Quelle di chi comincia livello per livello, del rivale vero e dei numeri accesi si rifanno a parte, con `node strumenti/scala.js`.
Dicono se il gioco è equilibrato e se pensare paga. **Non dicono se diverte**: quello lo dicono solo le persone, e nessuna persona ci ha ancora giocato.

Le soglie sono in `brief.md`: dieci scritte prima delle misure definitive, due (numeri accesi e 40 terre) aggiunte dopo la prima revisione, quando una prima misura c'era già. «±» è l'intervallo al 95%. Una soglia è passata solo se tutto l'intervallo sta dalla parte giusta, salvo dove è scritto «in media».

## Riassunto

<!-- tabella -->
| Che cosa | Soglia | Misura | Esito |
|---|---|---|---|
| Chi comincia vince, sulle 120 terre delle partite libere | 46–54% in media, almeno 2.000 partite | 49,0% ±1,8 fra giocatori medi (2.880 partite); 48,6% ±3,2 fra giocatori forti (960) | passata |
| Pareggi | 0 | 0 su 11.400 | passata |
| Ogni livello batte quello sotto | almeno 60% | 2° contro 1°: 92% ±2; 3° contro 2°: 85% ±3; 4° contro 3°: 87% ±2; 5° contro 4°: 75% ±3; 6° contro 5°: 76% ±3; 7° contro 6°: 78% ±3; 8° contro 7°: 81% ±4 | passata |
| Sette trucchi semplici contro il 4° e il 5° avversario | sotto 20% | il migliore («principiante», contro il 4°) vince 4,8% ±1,7 | passata |
| Seguire solo i numeri che il gioco accende, senza pensare | sotto 20% dal 5° avversario in su | contro il 4° vince 33% ±4, contro il 5° 13% ±3 | passata |
| Paesi strappati al rivale in una partita (4°, 5° e 6° avversario) | almeno 8 | da 18,5 a 26,4 | passata |
| Sorpassi in una partita | almeno 0,8 | da 1,43 a 1,78 | passata |
| Chi è sotto a due terzi e poi vince | 20–40% | da 28% a 30% | passata |
| Ogni numero del dado viene usato | fra 8% e 30% degli arrivi | 1: 15%, 2: 14%, 3: 15%, 4: 17%, 5: 19%, 6: 20% | passata |
| Rompicapo risolti col minimo dichiarato | tutti | 950 controllati, 0 sbagliati | passata |
| Le 40 terre del Viaggio a parità di forza | ognuna fra 40% e 60% | chi gioca vince da 42% a 57% (±3 per terra; prato 5 e duna 8, le più vicine al limite, rimisurate con quattro volte le partite: ±1) | passata |
| Tempo di risposta dell’avversario più forte | sotto 1,5 s su una macchina rallentata 4 volte | la mossa più lenta: 131 ms qui, circa 0,53 s rallentata 4 volte | passata |
<!-- /tabella -->

Le 120 terre delle partite libere sono state scelte apposta fra quelle in parità. La misura di chi comincia è fatta con partite nuove, mai usate per sceglierle. Su terre prese a caso chi comincia vince fra il 43% e il 51% delle volte, secondo il tipo di terra.

### Chi comincia, livello per livello

La parità della tabella vale fra giocatori di prova, fatti solo per le misure: uno medio, che non guarda che cosa risponderà il rivale, e uno forte, che lo guarda. Nel gioco non ci sono: fra due uguali agli avversari veri cambia. Ai livelli più bassi chi comincia ha un vantaggio, in mezzo uno svantaggio. Misurato con `node strumenti/scala.js comincia`, due giocatori uguali sulle 120 terre delle partite libere.

| Livello di tutti e due | Chi comincia vince | Partite |
|---|---|---|
| 1° | 57,4% ±2,0 | 2.400 |
| 2° | 52,4% ±2,0 | 2.400 |
| 3° | 47,4% ±2,0 | 2.400 |
| 4° | 42,5% ±2,0 | 2.400 |
| 5° | 51,1% ±3,7 | 720 |
| 6° | 45,7% ±3,6 | 720 |

Il 1° e il 4° sono fuori dal 46–54% che ci eravamo dati. Nelle partite libere contro il computer pesa poco, perché chi comincia cambia da una partita all'altra. Fra due persone allo stesso telefono si comincia a turno, e la rivincita pareggia i conti. Nel Viaggio invece comincia sempre chi gioca, e lì il difetto resta: quanto pesa è scritto più sotto, in «Il Viaggio contro il rivale vero».

## Un trucco solo non basta

Quante volte vince chi segue una regola semplice e non pensa ad altro. «Numeri accesi» è un caso a parte: non è un trucco, è chi tocca soltanto i numeri che il gioco stesso mette in evidenza.

<!-- trucchi -->
| Trucco | contro il 4° | contro il 5° |
|---|---|---|
| caso | 0% ±0 | 0% ±0 |
| principiante | 5% ±2 | 2% ±1 |
| numeri alti | 0% ±0 | 0% ±0 |
| mai attaccare | 0% ±0 | 0% ±0 |
| sempre attaccare | 0% ±0 | 1% ±1 |
| un dado solo | 0% ±0 | 1% ±1 |
| copiare il rivale | 0% ±0 | 0% ±0 |
| numeri accesi | 33% ±4 | 13% ±3 |
<!-- /trucchi -->

## Quanto rende pensare un turno solo

Qui gioca un computer che guarda i turni possibili (circa 200 per volta) e sceglie con una regola sola, senza chiedersi che cosa risponderà il rivale. Nessuna persona ne guarda 200: per questo la prima riga ne guarda 20. Le altre due dicono quanto vale il calcolo puro, e perché i due avversari più forti restano una sfida.

<!-- turno -->
| Regola | contro il 4° | contro il 5° | contro il 6° | contro il 7° |
|---|---|---|---|---|
| il massimo adesso, guardando 20 turni | 2% ±2 | 1% ±1 | 0% ±1 | 0% ±1 |
| il massimo adesso, guardandoli tutti | 43% ±6 | 25% ±5 | 4% ±2 | 1% ±1 |
| il massimo adesso, con a metà i paesi in pericolo | 83% ±4 | 43% ±6 | 25% ±5 | 11% ±4 |
<!-- /turno -->

Il punto debole che resta: contro gli avversari di mezzo, vedere più turni possibili conta quasi quanto pensare meglio.

## I modi di giocare si riconoscono

Dal 2° al 7° avversario ognuno ha un'abitudine, scritta nella sua descrizione. Qui si vede quanto pesa: lui, gli altri cinque in media, e lui stesso se gliela si toglie.

<!-- abitudini -->
| Avversario | Abitudine | Lui | Gli altri cinque | Lui, senza l’abitudine |
|---|---|---|---|---|
| 2° | arriva sui bordi | 48% degli arrivi | 29% | 34% |
| 3° | muove un dado solo per turno | 88% dei turni | 62% | 48% |
| 4° | strappa paesi già fatti | 13,1 a partita | 8,8 | 11,6 |
| 5° | batte i dadi | 4,5 a partita | 2,3 | 2,8 |
| 6° | arriva nelle caselle in mezzo | 41% degli arrivi | 23% | 25% |
| 7° | fa paesi da 5 e da 6 | 60% dei paesi | 46% | 46% |
<!-- /abitudini -->

## Il Viaggio

40 terre, giocate da due computer uguali, forti circa come il 6° avversario, con facce prese a caso fra le proposte vere del gioco. Le ha scelte `node strumenti/genera-terre.js`.

<!-- viaggio -->
Al primo viaggio chi gioca vince fra il 42% e il 57% delle volte, in media il 50%; ricominciando una regione, fra il 44% e il 56%, in media il 50%. Margine: ±3 per terra; prato 5 e duna 8, le più vicine al limite, rimisurate con quattro volte le partite: ±1.
<!-- /viaggio -->

### Il Viaggio contro il rivale vero

La riga qui sopra usa sempre lo stesso arbitro. Ma chi comincia ha un vantaggio o uno svantaggio secondo quanto sono forti i due giocatori, e nel Viaggio comincia sempre chi gioca. Qui le stesse terre sono giocate da due computer uguali **al rivale che c'è davvero**: `node strumenti/scala.js viaggio 1000 1,2,3,4,5,6 --tutte`, poi meno partite per il 7° e l'8°, che pensano a lungo.

| Rivale | Terre | Chi gioca vince | Partite |
|---|---|---|---|
| 1° | 1 | 61,9% ±3,0 | 1.000 |
| 2° | 3 | 56,3% ±1,8 | 3.000 |
| 3° | 7 | 47,2% ±1,2 | 7.000 |
| 4° | 9 | 41,4% ±1,0 | 9.000 |
| 5° | 8 | 49,4% ±1,1 | 8.000 |
| 6° | 7 | 44,3% ±1,2 | 7.000 |
| 7° | 4 | 45,4% ±2,4 | 1.600 |
| 8° | 1 | 54,2% ±6,3 | 240 |

**Di sicuro fuori dal 40–60%: Neve 4 (34,8% ±3,0) e Sera 3 (32,5% ±2,9).** Altre sette sono sul bordo: Prato 1 (61,9%), Prato 3 (60,7%) e Neve 5 (61,2%) un po' troppo facili; Prato 8 (38,7%), Duna 7 (38,6%), Laguna 7 (38,9%) e Laguna 8 (36,8% ±4,7) un po' troppo dure.

Non le ho cambiate. Una persona non gioca mai come un computer uguale al suo rivale, quindi quanto sia dura davvero una terra lo dirà chi la prova. Chi perde due volte nella stessa terra può comunque scegliere un rivale di un livello più basso. Se poi le persone si fermano lì, la cura è scegliere le terre con il rivale vero al posto dell'arbitro unico: un cambio piccolo in `strumenti/genera-terre.js`.

### Quali terre aperte a tutti si vincono toccando solo il numero più vistoso

Quanto vince chi tocca solo i numeri che il gioco accende, contro il rivale che c'è davvero in quella terra. 600 partite per terra, `node strumenti/scala.js accesi 600`.

| Terra | Prato | Duna |
|---|---|---|
| 1 | 1° avversario: 98% ±1 | 2°: 86% ±3 |
| 2 | 2°: 95% ±2 | 3°: 57% ±4 |
| 3 | 2°: 86% ±3 | 3°: 57% ±4 |
| 4 | 3°: 70% ±4 | 3°: 58% ±4 |
| 5 | 3°: 64% ±4 | 4°: 22% ±3 |
| 6 | 3°: 68% ±4 | 4°: 17% ±3 |
| 7 | 4°: 23% ±3 | 4°: 22% ±3 |
| 8 | 4°: 14% ±3 | 5°: 5% ±2 |

Le prime sei terre sono facili apposta: servono a imparare. Il gradino vero è alla settima di Prato e alla quinta di Duna. Prima dell'ultima correzione anche la settima e l'ottava di Prato si vincevano così, due volte su tre.

Il primo viaggio e le ripartenze si misurano separati: contarli insieme aveva lasciato passare una terra (Neve 8) in cui, al primo viaggio, chi gioca vinceva solo il 40% delle volte.

## Che cosa queste misure non dicono
- Se una persona si diverte e ricomincia da sola: servono 5-10 persone vere e due domande, «ne fai un'altra?» e «perché hai perso?».
- Se far girare un dado in testa per tre passi stanca chi non è abituato.
- Quanto è forte l'ultimo avversario contro una persona esperta: qui ha giocato solo contro altri computer.
- Quanto cambia la difficoltà da una terra all'altra. Un indizio c'è: contro la Leggenda lo stesso giocatore automatico vince il 19% ±9 nella Duna e l'1-2% in Prato e in Laguna. «La tua forza» non ne tiene conto: una vittoria nella Duna vale come le altre.
