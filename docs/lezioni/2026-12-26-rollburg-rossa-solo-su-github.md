# Lezione: la prova era rossa solo su GitHub, e aveva ragione lei

Data: 26/12/2026. Progetto: `giochi/rollburg/`. Voci del registro: R-0012, R-0013.

## Fatto
Una prova sull'aspetto è stata rossa su GitHub, sulle sue macchine lentissime, e verde sul nostro computer: con la pausa aperta la foto
mostrava ancora il tavolo. Ho pensato a una foto scattata troppo presto e stavo per correggere la prova. Era sbagliato.

Rifacendo la stessa mossa centinaia di volte su GitHub: 18 pause su 453 non sono mai arrivate sullo schermo. Il foglio era nella pagina e
prendeva i tocchi, ma non si vedeva finché non cambiava qualcos'altro. Il browser, quando è lentissimo, a volte salta l'ultimo fotogramma di
un'animazione che ha affidato alla scheda grafica; e il primo, nel foglio, era invisibile.

## Impatto
Mezza giornata, nessuna spesa: è successo prima della consegna. Sul nostro computer non è mai capitato, in più di mille aperture: su un
telefono vero è improbabile, ma a chi capitasse il gioco sembrerebbe bloccato.

## Causa nel processo
- La prova diceva «no» senza far vedere che cosa aveva visto: nessuna foto salvata.
- Ho dato per buona una spiegazione che non avevo provato, perché da noi era verde.

## Azione (controlli)
- **Fatto**: ciò che entra partendo da invisibile (foglio, velo, numeri, battuta, frasi, festone) lo muove la pagina, non la scheda grafica:
  0 volte su 405 nella prova della cura, 0 su 382 nel gioco vero, con lo stesso movimento di prima.
- **Fatto**: un test legge lo stile e dice «no» a un'animazione nuova che ricade nello stesso difetto; una prova legge nella registrazione
  del browser chi muove che cosa. Tutte e due erano rosse sul gioco di prima.
- **Fatto**: le foto bocciate si salvano, e GitHub le conserva una settimana.
- **Sempre**: se una prova è rossa solo su GitHub, prima si guarda la foto e si ripete la stessa mossa là centinaia di volte. La prova si tocca
  solo dopo aver dimostrato che sbaglia lei.
  - Giusto: «Su GitHub il foglio manca 18 volte su 453; senza animazione 0 su 228: è l'animazione».
  - Sbagliato: «Da noi è verde: sarà la foto arrivata presto».
