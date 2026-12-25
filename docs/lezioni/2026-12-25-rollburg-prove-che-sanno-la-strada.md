# Lezione: le prove sapevano già la strada

Data: 25/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Un revisore ha aperto il gioco come chi non l'ha mai visto e ha trovato dodici cose che le mie prove non dicevano. Le più
serie: in quattro lezioni su cinque chi sbagliava strada girava a vuoto davanti alla stessa frase; il gesto «indietro» del
telefono, nella pagina web, buttava fuori dal gioco anche a partita in corso; alcuni fogli non avevano un tasto per
chiuderli (bastava toccare fuori, ma non era scritto da nessuna parte); dove il browser non lascia salvare, i progressi si
perdevano senza avvisare.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Nessuna spesa.

## Causa nel processo
Le prove delle lezioni facevano solo la strada giusta, perché l'avevo scritta io. Le prove dei fogli li chiudevano dal codice,
o toccando fuori perché sapevo che funziona. Le prove del salvataggio partivano sempre da un browser che salva. Provavano che
la strada prevista funziona, non che cosa succede a chi non la conosce.

## Azione (controlli)
- **Fatto**: `prove/lezioni.mjs` gira a vuoto apposta, anche ricominciando «Da capo», e pretende che dopo un po' arrivi un
  aiuto e che seguendolo la lezione finisca. Sulla versione di prima l'aiuto non arrivava mai.
- **Fatto**: `prove/pagina.mjs` usa il gesto «indietro» vero del browser dal tavolo fino al menu, cerca in ogni foglio un tasto
  per chiuderlo e lo tocca, apre il gioco dove salvare è vietato e dove copiare è vietato. L'elenco dei fogli era scritto a mano
  e ne mancavano quattro su undici: ora un test li cerca nel codice e diventa rosso se l'elenco ne dimentica uno.
- **Sempre**: per ogni cosa che si insegna o si chiede, una prova fa la cosa sbagliata e guarda se il gioco se ne accorge.
  - Giusto: «Faccio dieci mosse che non servono: il gioco mi aiuta?»
  - Sbagliato: «Faccio le tre mosse giuste: la lezione finisce, quindi insegna.»

## Di nuovo, 25/12: una promessa mai provata
Il gioco prometteva di funzionare col motore web dei telefoni «dalla versione 100». I fogli però usavano da giorni una funzione
che esiste solo dalla 105, e il telefono simulato più vecchio che provavo ha la 109: nessuna prova poteva accorgersene. Ora
promette la 105, sotto quella compare l'avviso di aggiornare, e un test cerca nel codice del gioco una sessantina di novità più
recenti. Non sono tutte: una che l'elenco non conosce gli sfugge, quindi chi usa qualcosa di nuovo la aggiunge lì.
