# Lezione: dopo quaranta partite di fila il gioco si sarebbe bloccato

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Le partite libere pescano da un elenco di terre scelte in parità e non ripetono quelle già viste. Con quaranta terre e la
memoria di tutte quelle giocate, alla quarantunesima partita sulla stessa terra l'elenco restava vuoto e la partita non
partiva più. Trovato rileggendo il codice, prima che lo trovasse qualcuno giocando.

## Impatto
Nessuno: corretto lo stesso giorno. Per chi gioca molto sarebbe stato il guasto peggiore, proprio per i più affezionati.

## Causa nel processo
Le prove facevano una partita per volta. Nessuna provava a giocarne tante di fila, che è quello che fa chi si appassiona.

## Azione (controlli)
- **Fatto**: il gioco ricorda solo le ultime venti terre, e `test/contenuti.test.js` ne chiede cento di fila per ogni
  tipo di terra: se l'elenco finisce, la prova diventa rossa.
- **Sempre**: ogni elenco da cui si pesca «senza ripetere» ha una prova che pesca molte più volte di quanti sono gli elementi.
