# Un commento in mezzo a una riga ha spento lingua, suoni e vibrazione

**Fatto.** Nella riga che avvia il gioco ho aggiunto un commento `//` fra un'istruzione e l'altra. Tutto quello che veniva dopo sulla stessa riga è diventato commento: scelta della lingua, suoni e vibrazione. Chi ha il telefono in inglese vedeva il gioco in italiano, e chi aveva spento i suoni se li ritrovava accesi.

**Impatto.** Circa un'ora, solo nella copia di lavoro: non è mai arrivato in un giro sui telefoni né in una pagina consegnata. Se ne è accorta l'immagine inglese per gli store, con i tasti in italiano, e non una prova: 43 test e 7 gruppi di prove nel browser erano verdi col difetto dentro.

**Causa.** Le righe del gioco sono molto lunghe e il commento sembrava stare in fondo. E nessuna prova apriva il gioco con il telefono in inglese o guardava se i suoni spenti restano spenti: tutte giravano in italiano e senza suoni.

**Azione (due controlli, visti fallire sul difetto prima di correggerlo).**
- `test/contenuti.test.js`, «nessun pezzo di codice finito dentro un commento»: legge tutti i file di `src/` e diventa rosso se dopo un `//` c'è del codice.
- `prove/aspetto.mjs`, «lingua, suoni e vibrazione: valgono quelli scelti, da subito e anche riaprendo»: telefono in italiano e in inglese, lingua scelta a mano, suoni e vibrazione accesi e spenti, riapertura.

Giusto: `... } /* di regole vecchie */ usaLingua(...)`. Sbagliato: `... } // di regole vecchie usaLingua(...)`.
