# Le prove toccavano meglio di una persona

**Fatto.** Un revisore ha toccato due volte in fretta «Rompicapo» e si è aperta la pagina dell'acquisto: il secondo tocco cadeva su ciò che era appena comparso. Lo stesso per «In due qui» (partita cominciata da sola) e per il risultato che sale da solo a fine partita. Altri due guasti dello stesso tipo: il dito lasciato giù mentre tocca al rivale poteva rimettere il tavolo com'era prima, e il telefono girato mentre il tavolo si sposta faceva sparire i numeri sui paesi.

**Impatto.** Trovato alla terza revisione, dopo oltre trecento controlli verdi. In un negozio di app sarebbero state recensioni da una stella («mi apre l'acquisto da solo»).

**Causa.** Le prove toccavano una volta, al centro, quando tutto era fermo. Una persona tocca due volte, resta giù col dito, gira il telefono, tocca mentre qualcosa compare.

**Azione.** `prove/tocchi.mjs`: dieci situazioni col dito vero, ciascun tocco con la sua ora scritta sopra, così vale anche su una macchina lenta. Ho rotto apposta le correzioni in una copia e la prova è diventata rossa ogni volta. Ogni schermata nuova che compare da sola va aggiunta lì.

Giusto: provare la schermata toccando come chi ha fretta. Sbagliato: provarla solo come chi sa già dove premere.
