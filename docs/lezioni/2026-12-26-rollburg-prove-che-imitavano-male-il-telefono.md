# Lezione: le prove erano verdi, ma imitavano male il telefono

Data: 26/12/2026. Progetto: `giochi/rollburg/`. Voci del registro: R-0012, R-0013.

## Fatto
Con 948 controlli verdi, i due revisori che guardavano le foto e il codice hanno trovato lo stesso una ventina di difetti piccoli ma
visibili. I principali:
- con le scritte grandi le cifre sui paesi cadevano sul fondo del cartellino (1,9 punti fuori centro a ×1,3; 8,9 a ×2);
- sui telefoni piccoli coricati, nella scheda di una terra «Contro il Mercante» finiva sotto la colonna accanto;
- sugli Android col motore web fermo da più di un anno due strisce restavano verdi anche nella notte della Sera e sopra i fogli;
- la riga dei tasti era più stretta di quella in alto, e «Giro» stava 5 punti fuori centro;
- il fumetto del rivale copriva il punteggio sugli schermi larghi e corti.

E la prima correzione delle strisce ha fatto un danno più grosso: sugli Android simulati la pagina è finita sotto l'orologio. Su uno dei
telefoni ogni controllo, compreso quello nuovo sulle strisce, diceva «sì».

Tolto il danno, il controllo delle strisce ha trovato un bordo visibile sopra il menu del pieghevole aperto: lo sfondo sfuma, la striscia
no. La cura che ho provato per prima era verde, ma nella foto era sparita mezza fascia coi rombi. Cercando il perché è venuto fuori che
sugli schermi larghi, a certe altezze, quella fascia spariva tutta già da prima, e nessuna prova l'aveva mai visto.

## Impatto
Qualche ora, nessuna spesa: è successo prima della consegna. Nessuno di questi difetti faceva perdere partite o acquisti, ma tutti si
vedevano a occhio.

## Causa nel processo
- Ingrandivano le scritte a modo loro: facevano crescere anche i riquadri. Un Android vero fa crescere le lettere e la riga, non il riquadro.
- Chiedevano «esce dallo schermo?» e «sta sopra un altro tasto?», mai «è al centro?» e «è allineato con la riga di sopra?».
- Le strisce le dipinge il telefono, fuori dalla pagina: una prova nella pagina non le può vedere.
- Quando a una finestra si cambia lo sfondo, Android ne azzera i margini. Il pezzo nuovo era compilato, ma nessuno l'aveva visto girare.
- Il controllo sulle strisce, se le strisce non c'erano più, non aveva niente da guardare. E diceva «sì».

## Azione (controlli)
- **Fatto**: una prova ingrandisce le scritte come fa Android e misura il centro di ogni cifra (sui paesi, sulle caselle, nel Viaggio).
- **Fatto**: nelle prove del tavolo le due righe devono avere gli stessi bordi, «Giro» stare al centro, e nessuna battuta coprire il punteggio.
- **Fatto**: le 40 schede delle terre si aprono coricate a cinque misure: nessuna parola sotto la colonna accanto.
- **Fatto**: sui telefoni simulati il colore delle strisce si legge dallo schermo, non dalla pagina.
- **Fatto**: con un motore web vecchio la prova misura dove comincia la pagina: meno di 20 punti sotto il bordo dello schermo è un errore.
- **Fatto**: le strisce si confrontano anche sugli schermi larghi, fino agli angoli; e nel menu la fascia coi rombi si conta a sinistra e a
  destra, su tredici misure di schermo.
- **Fatto**: chi in una prova cambia misura allo schermo usa l'aiuto che aspetta il gioco; un test dice «no» a chi aspetta un tempo fisso. La
  prima versione della prova sulla fascia non lo faceva, e su GitHub, più lento, è stata rossa a una misura su 17. Aspettando il gioco, sulle
  stesse macchine la fascia c'era 1.680 volte su 1.680: quasi di sicuro era una foto scattata prima del disegno.
- **Sempre**: dopo una correzione che cambia l'aspetto si guarda anche la foto, non solo il numero della prova.
- **Sempre**: un controllo che non trova niente da guardare dice «no».
- **Sempre**: prima di fidarsi di una prova che imita il telefono, si guarda una volta che cosa fa il telefono davvero.
  - Giusto: «A ×1,3 su Android il riquadro resta 18 punti e la riga diventa 23: la prova fa lo stesso?»
  - Sbagliato: «La prova a ×1,3 è verde, quindi con le scritte grandi va bene».
- **Sempre**: ogni prova nuova si lancia anche sul gioco di prima. Se lì è verde, non misura quello che credo.
