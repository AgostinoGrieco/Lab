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
- **Fatto**: `prove/risposte.mjs` tocca uno per uno i 79 tasti delle pagine che cambiano sul posto, su quattro misure di
  schermo, e pretende che ciò che è cambiato si veda. Che cosa doveva cambiare lo dice la pagina, quindi una voce nuova
  entra da sola nella prova. Sulla versione di prima segnalava 27 casi su una misura e 10 su un'altra.
- **Fatto**: `prove/viaggio.mjs` gira il telefono in quattro modi e controlla che la mappa, i rompicapo, i giorni passati e
  le regole restino dov'erano.
- **Fatto**: `prove/enigmi.mjs` gira il telefono con il consiglio, la meta di una lezione, le strade del dado e i pericoli
  segnati, e pretende che restino segnati; `prove/grandi.mjs` controlla che 49 frasi, mentre se ne vanno, non si muovano.
- **Sempre**: quando qualcuno trova un difetto, prima di correggerlo si cercano gli altri dello stesso tipo in tutte le
  pagine.
  - Giusto: «La risposta del negozio finiva fuori vista. Tocco tutti i tasti e guardo se ce ne sono altri così.»
  - Sbagliato: «La risposta del negozio finiva fuori vista. Sistemo il negozio.»
