# Lezione: il tavolo disegnato non era quello della partita

Data: 25/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Le mura delle città appena fondate non si vedevano: la regola c'era e contava, il disegno no. Chi attaccava una città «senza
mura» veniva respinto e non capiva perché. Nella stessa ricerca sono usciti altri tre casi: le case restavano sotto un dado
appena battuto; una ripetizione interrotta lasciava un paese in più sul tavolo vero; il numerino di un paese finiva stampato
sul dado davanti, e in certe posizioni due numerini si coprivano.

Mura e numerini li hanno trovati due revisori guardando le foto. Le mie prove, 611 controlli tutti verdi, non dicevano niente.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Nessuna spesa. In un gioco che promette «nessun trucco nascosto»
sarebbe stato il difetto peggiore possibile: una regola vera che non si vede.

## Causa nel processo
Per andare veloce, dopo una mossa il gioco ridisegna solo le caselle toccate, seguendo un racconto («qui nasce un paese», «qui
un dado torna a casa»). Se al racconto manca un dato, il disegno resta indietro. Le prove controllavano le regole da una parte
e l'aspetto delle schermate dall'altra: nessuna confrontava le due cose. E i numerini si misuravano solo sulla loro casella,
mai rispetto ai dadi che li coprono.

## Azione (controlli)
- **Fatto**: `prove/viaggio.mjs` gioca a caso 172 partite sulle 43 terre e dopo ognuna delle 11.641 mosse confronta il
  tavolo disegnato con quello ridisegnato da capo dalla partita: case, mura, monete, cornici, dadi. Sulla versione di prima
  segnalava 178 mosse sbagliate, ora zero.
- **Fatto**: `test/regole.test.js` controlla che il racconto di una mossa basti da solo a ricostruire il tavolo.
- **Fatto**: `prove/tavolo.mjs` guarda, su sette misure di schermo, che ogni numerino stia sul paese giusto: mai sul dado
  davanti, mai addosso a un altro numero. Sulla versione di prima ne trovava da 15 a 79 fuori posto per misura.
- **Sempre**: quando il disegno viene aggiornato a pezzi, una prova confronta i pezzi con il disegno fatto da capo.
  - Giusto: «Dopo ogni mossa, il tavolo aggiornato e quello ridisegnato sono uguali.»
  - Sbagliato: «Le regole sono giuste e le schermate sono belle, quindi il tavolo è giusto.»
