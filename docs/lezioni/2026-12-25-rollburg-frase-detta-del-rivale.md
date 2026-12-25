# Lezione: la frase era giusta per me e sbagliata per il rivale

Data: 25/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Le facce forgiate si spiegano con una frase. La stessa frase compariva toccando un dado proprio e toccando un dado del rivale,
sempre con «tuo» e «tuoi». Per il rivale diceva quindi il contrario del vero: del suo Cannone si leggeva che non tocca «i tuoi
paesi», quando sono proprio quelli che colpisce. Succedeva per 62 facce del rivale su 140, sul tavolo e nella scheda della terra.
L'ha trovato un revisore, che non doveva nemmeno guardare lì.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Nessuna spesa. Ma chi avesse letto quella frase per decidere la mossa
avrebbe deciso male, in un gioco che promette di non nascondere niente.

## Causa nel processo
Le mie prove controllavano che la frase ci fosse, che ci stesse e che si leggesse. Nessuna controllava che fosse vera nel posto
in cui compare. E quando ho aggiunto le facce del rivale ho riusato le frasi già scritte senza rileggerle da quella parte.

## Azione (controlli)
- **Fatto**: le frasi che cambiano senso hanno una seconda versione per il rivale, e una funzione sola (`cheFa`) sceglie quale
  mostrare.
- **Fatto**: se una spiegazione parla di «tuo» o del «rivale», `test/contenuti.test.js` pretende che ne esista anche la versione
  per il dado del rivale, in italiano e in inglese; `prove/viaggio.mjs` tocca 64 facce, mie e del rivale, sul tavolo e nella
  scheda, e legge di chi parla la frase. Sulla versione di prima 44 erano sbagliate.
- **Sempre**: una frase riusata in un posto nuovo si rilegge lì, chiedendosi chi parla e di chi.
  - Giusto: «Questa frase ora compare anche sui dadi del rivale. La leggo toccando un suo dado: è ancora vera?»
  - Sbagliato: «La frase c'è già ed è giusta, la mostro anche lì.»
