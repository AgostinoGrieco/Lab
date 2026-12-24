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
