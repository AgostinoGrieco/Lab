# Lezione: una prova non aspetta l'orologio, e non aspetta per sempre

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voci del registro: R-0012, R-0013.

## Fatto
Quattro prove aspettavano un tempo fisso («due secondi e il dado sarà fermo», «mezzo secondo e lo schermo si sarà girato»).
Sul computer a noleggio di GitHub, quattro o cinque volte più lento, sono diventate rosse senza che il gioco avesse colpa.
Per lo stesso motivo sette immagini per gli store avevano il rivale a occhi chiusi.

Lo stesso giorno è successo anche il contrario: due prove hanno aspettato senza fine.
- Un Android 14 simulato, appena acceso, ha riavviato i servizi Google e ha chiuso con loro anche il gioco. La prova ha continuato a fare domande all'app chiusa: 41 minuti senza scrivere una riga.
- Sull'iPad simulato il comando che scatta una foto è rimasto appeso 17 minuti. Il limite di 4 minuti c'era, ma chiedeva al comando di fermarsi invece di chiuderlo.

## Impatto
Un giro intero di prove da rifare. Il rischio vero è un altro: chi vede spesso un rosso senza motivo smette di guardarlo.

## Causa
Un'attesa fissa è una scommessa sulla velocità della macchina. Un'attesa senza fine nasconde il motivo del guasto.

## Azione (controlli)
- **Fatto**: le prove aspettano la cosa, non il tempo: «tocca a me e il dado è fermo», «il gioco ha la misura nuova»
  (`x.schermo` in `prove/base.mjs`, `strumenti/telefono/prova-ios.js` e `prova-android.mjs`).
- **Fatto**: le prove nel browser girano su tre macchine invece di una, e un test controlla che nessuna resti fuori dai gruppi.
- **Fatto**: se l'app si chiude, la prova Android se ne accorge subito e scrive il motivo che dà il telefono. La riapre solo se è il riavvio dei servizi Google; per ogni altro motivo è rossa.
- **Fatto**: uno scatto appeso si chiude di forza e si rifà, e mentre si scatta il gioco non disegna (`fotografo.mjs`, `prova-ios.js`).
- **Fatto**: chi fotografa il gioco prima rimette il rivale a occhi aperti (`svegli` in `strumenti/vetrina/comune.cjs`).
- **Fatto**: poche ore dopo aver scritto questa lezione l'ho violata due volte. Una prova nuova aspettava 0,4 secondi fissi, un'altra
  leggeva i dati un attimo dopo averli salvati: rosse su GitHub tutte e due, senza colpa del gioco. Ricordarselo non basta, quindi ora
  un test (`test/contenuti.test.js`) dice di no a ogni prova che aspetta un tempo fisso dentro la pagina. Ha trovato subito altre due attese vecchie.
- **Sempre**: una prova diventata più paziente si ricontrolla col gioco rotto, per essere sicuri che sappia ancora dire di no.
- **Sempre**: ogni attesa ha un limite di tempo vero e, quando scade, dice che cosa aspettava e perché non è arrivato.

## Di nuovo, 25/12: tre prove che contavano i millesimi
Una sera le macchine di GitHub andavano a metà della velocità solita, e tre prove sono diventate rosse senza colpa del gioco: una
guardava quanto si solleva un dado per 0,7 secondi, una pretendeva di premere un tasto entro 3,4 secondi, una contava su chi arriva
prima fra due eventi. Il test che vieta le attese fisse non le vedeva, perché il tempo era scritto in un altro modo.

- **Fatto**: la prima guarda finché la ripetizione dura; la seconda, se arriva tardi, si rifà invece di giudicare; la terza rende
  sempre lento l'evento che di solito è veloce, così la gara capita ogni volta. Rifatte col browser sei volte più lento: verdi.
- La prima versione della prova corretta era verde anche col difetto rimesso dentro: guardava anche il secondo dado, che si
  solleva comunque. Me ne sono accorto solo perché l'ho rifatta sul gioco di prima, come dice la regola qui sopra.

Poche ore dopo, un quarto rosso senza colpa. Un Android 14 simulato ha finito di registrare l'installazione otto secondi dopo che
l'app era già aperta, e ne ha rifatto la schermata. Il programma era sempre lo stesso, ma la prova ha visto cadere il collegamento e
ha scritto «l'app si è chiusa da sola».

- **Fatto**: la prova Android guarda il numero del programma. Se è lo stesso di prima, ed è la prima apertura dopo l'installazione,
  si ricollega e lo scrive. Se il numero cambia, o se capita più tardi, resta rossa.

E poi il contrario: un verde che non aveva guardato. Riguardando una per una le foto di due Android simulati, quella di «Partita
libera» mostrava ancora il menu, mentre la prova diceva «tutto bene». Il foglio nella pagina c'era; lo schermo del telefono finto era
indietro fino a cinque secondi. La prova chiedeva alla pagina, non allo schermo.

- **Fatto**: prima di ogni foto e di ogni controllo coi colori la prova accende un quadratino, aspetta di vederlo sullo schermo, lo
  spegne e aspetta che sparisca. E controlla che i fogli aperti si vedano davvero. Con uno schermo in ritardo di quattro secondi passa;
  con un foglio invisibile o con lo schermo fermo diventa rossa.
- **Sempre**: le foto delle prove si guardano una per una anche quando il giro è verde.

## Di nuovo, 26/12: due attese fisse rimaste, trovate dal telefono nuovo
Il primo giro con lo schermo largo e corto ha dato due rossi, tutti e due senza colpa del gioco.

- Il telefono simulato, una volta aperto, disegna circa due fotogrammi al secondo. La prova aspettava 0,8 secondi e misurava dov'era
  «Gioca» mentre il foglio stava ancora salendo: toccava 250 punti più in basso, fuori dallo schermo. Rifatto qui con una pagina
  lenta uguale: fuori nove volte su nove col vecchio modo, giusto otto su otto col nuovo.
- La risposta «Pagamento in attesa» doveva comparire entro 0,7 secondi. Su un processore carico ne servono da 0,9 a 1,3: misurato.

La prima spiegazione che mi ero dato per il telefono era un'altra (il dito tenuto giù troppo a lungo) e sembrava convincente. Una
prova di due minuti l'ha smentita: senza quella avrei corretto la cosa sbagliata e aspettato altri 25 minuti per scoprirlo.

- **Fatto**: prima di ogni tocco la prova Android aspetta che i fogli siano fermi, come facevano già le prove nel browser. E se una
  cosa aspettata non succede scrive nel registro gli ultimi tocchi sentiti dalla pagina, così non si va a indovinare.
- **Fatto**: nelle prove nel browser «aspetta 350 millesimi» conta il tempo vissuto dalla pagina, non quello dell'orologio: se un
  disegno la ferma mezzo secondo, si aspetta di più. E nella prova dell'acquisto ogni scritta che deve comparire si aspetta davvero.
- **Fatto**: `FRENO=8 node prove/acquisto.mjs` rallenta apposta la pagina, per rifare qui un rosso visto su GitHub.
- **Sempre**: la causa di un rosso si riproduce prima di correggerlo. Se l'esperimento non la conferma, si cerca ancora.
