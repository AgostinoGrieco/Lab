# Lezione: il tasto funzionava, ma la risposta era sotto il bordo

Data: 25/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Col telefono coricato alcuni tasti sembravano non fare niente. «Ho già comprato» rispondeva sotto il bordo del foglio. Nella
Fucina, scegliendo un simbolo, non si vedeva quale faccia del dado cambiava. Girando il telefono sulla mappa del Viaggio il
cartello «Gioca» spariva dallo schermo. Tre casi li ha trovati un revisore, non le mie prove. Cercando lo stesso difetto su
tutti i tasti ne sono usciti altri: sul pieghevole chiuso e coricato 27 tocchi su 50 cambiavano qualcosa che non si vedeva.

Altri due casi della stessa famiglia, sul tavolo di gioco: dopo aver chiesto un consiglio con la lampadina, girando il telefono
la casella consigliata non era più segnata; e le frasi lunghe, mentre sparivano, si allungavano e saltavano.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Nessuna spesa. Ma chi avesse cercato di ritrovare il suo acquisto
col telefono coricato avrebbe pensato che il gioco non rispondeva.

## Causa nel processo
Le prove guardavano ogni schermata ferma, appena aperta: niente fuori, niente tagliato, tutto leggibile. Nessuna guardava che
cosa succede **dopo** un tocco o dopo aver girato il telefono, nelle pagine che scorrono.

## Azione (controlli)
- **Fatto**: `prove/risposte.mjs` tocca uno per uno tutti i tasti (un centinaio) delle pagine che cambiano sul posto, su
  quattro misure di schermo, e pretende che ciò che è cambiato si veda. Che cosa doveva cambiare lo dice la pagina, quindi una
  voce nuova entra da sola nella prova. Appena scritta, sulla versione di prima segnalava 33, 37, 15 e 1 casi sulle quattro misure.
- **Fatto**: `prove/viaggio.mjs` gira il telefono in quattro modi e controlla che la mappa, i rompicapo, i giorni passati e
  le regole restino dov'erano.
- **Fatto**: `prove/enigmi.mjs` gira il telefono con il consiglio, la meta di una lezione, le strade del dado e i pericoli
  segnati, e pretende che restino segnati; `prove/coricati.mjs` controlla che 49 frasi, mentre se ne vanno, non si muovano.
- **Sempre**: quando qualcuno trova un difetto, prima di correggerlo si cercano gli altri dello stesso tipo in tutte le
  pagine.
  - Giusto: «La risposta del negozio finiva fuori vista. Tocco tutti i tasti e guardo se ce ne sono altri così.»
  - Sbagliato: «La risposta del negozio finiva fuori vista. Sistemo il negozio.»

## Di nuovo, 25/12: una risposta uguale a ciò che c'era già
Nei rompicapo la lampadina segnava la casella consigliata con un bordo blu. Ma in quattro passi su dieci quella casella il bordo
blu l'aveva già, perché lì si prende un paese: chi chiedeva aiuto vedeva il tavolo fermo, e la soluzione veniva segnata lo stesso
«con aiuto». L'ha trovato un revisore. La mia prova passava perché guardava un rompicapo solo, proprio uno in cui il bordo compare.

- **Fatto**: adesso la mano della prima lezione porta il dado verso la casella giusta, e finché vale il consiglio il bordo blu è uno
  solo. `prove/enigmi.mjs` segue la lampadina per 17 passi in tre rompicapo e pretende che ogni volta compaia la mano, che parta
  dal dado e arrivi alla casella giusta. In 8 di quei passi il bordo c'era già: sulla versione di prima è rossa.
- **Sempre**: la prova di una risposta guarda che lo schermo **cambi**, non che il segno ci sia, e la guarda in più di un caso.
  - Giusto: «Seguo la lampadina fino in fondo in tre rompicapo: a ogni passo il tavolo cambia?»
  - Sbagliato: «Tocco la lampadina: c'è un bordo blu sulla casella giusta, quindi funziona.»

La stessa sera un altro revisore ha rimesso il difetto della Fucina apposta, e la prova è rimasta verde: le bastava che cambiasse
la frase accanto. Adesso pretende che si veda la faccia del dado. E aspetta che il foglio abbia finito di salire: misurava a metà
strada, e una volta su ventuno era rossa senza motivo.

L'ultima rilettura ha trovato lo stesso difetto nella scheda di una terra: toccando una faccia forgiata la spiegazione compariva in
cima, al posto della frase sul rivale, e il foglio saltava su per farla vedere. Non l'avevo cercato lì perché l'elenco delle pagine
da provare l'avevo scritto io. Ora la spiegazione esce sotto la faccia toccata, e `prove/risposte.mjs` prova anche quelle schede e
pretende che la faccia toccata resti in vista.
