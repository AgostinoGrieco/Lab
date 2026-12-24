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
