# Lezione: il lavoro diceva «riuscito», ma le foto non c'erano

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voci del registro: R-0012, R-0013.

## Fatto
Tre segnali verdi che non dicevano il vero, tutti dello stesso giorno:
- la prova sugli iPhone simulati risultava riuscita, ma mancavano quasi tutte le foto: l'errore dello scatto finiva
  buttato via, e il lavoro restava verde;
- il documento per pubblicare diceva che le immagini degli store erano già nella cartella, prima che ci fossero;
- le case dei paesi si staccavano poco dal terreno (contrasto 1,4 a 1) e nessuno lo aveva misurato, perché le misure di
  contrasto erano solo sulle scritte.

## Impatto
Due giri di prove sugli iPhone guardati a metà. Nessuna spesa.

## Causa nel processo
Si controllava che il lavoro finisse senza errori, non che la prova esistesse.

## Azione (controlli)
- **Fatto**: `strumenti/telefono/prova-ios.sh` conta le foto, scrive quali mancano e con quale errore, e il lavoro diventa
  rosso se ne mancano.
- **Fatto**: `npm run pronto` guarda i file uno per uno, misure comprese, e non si fida del documento.
- **Sempre**: una prova è «riuscita» quando esiste il file che la mostra, non quando il programma esce senza errori.
