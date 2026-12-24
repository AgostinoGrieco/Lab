# ADR 0001 — Con che cosa è costruito

Data: 24/12/2026. Stato: corrente.

## Decisione
JavaScript puro in moduli, three.js per la grafica 3D, Capacitor per farne un'app Android e iOS.

## Perché
- Le stesse regole e lo stesso avversario girano in tre posti: nella pagina da provare sul telefono, nell'app, e nelle migliaia di partite simulate per il bilanciamento. Non esistono due copie delle regole.
- La pagina pesa meno di un megabyte e si apre con un tocco: chi deve giudicare il gioco non installa niente.
- In una prova misurata qui, la ricerca delle mosse in JavaScript è da 15 a 50 volte più veloce del linguaggio di Godot: conta, perché il computer avversario pensa sul telefono.
- L'app Android è già stata costruita su Linux, senza Mac e senza Android Studio. Per iOS serve un Mac solo per compilare e firmare, come con qualunque altro motore.

## Il miglior argomento contrario
Godot darebbe grafica nativa, un editor visivo e una fluidità più prevedibile sui telefoni economici. Qui il gioco vive dentro il browser di sistema del telefono, che non controlliamo: su iPhone la grafica può spegnersi senza avviso, e Apple può respingere un'app che sembra un sito.

## Che cosa facciamo per ridurre quel rischio
- Partita salvata a ogni rotolamento e grafica che si ricostruisce da sola se si spegne.
- Il gioco guarda da solo se il tavolo si vede davvero, e se no rifà la memoria del disegno. Su due versioni vecchie del browser interno di Android il tavolo non compariva, senza nessun errore: è successo sui telefoni simulati, e nessuna prova se n'era accorta finché non abbiamo guardato le foto.
- Tutto dentro il pacchetto, giocabile senza rete, senza indirizzi web.
- Si ridisegna solo quando qualcosa si muove.
- Prima di pubblicare: prova su un Android economico e su un iPhone vero.

## Quando cambiare idea
Se la prova su un telefono Android economico resta sotto i 40 fotogrammi al secondo durante i rotolamenti, o se servono molti personaggi animati.
