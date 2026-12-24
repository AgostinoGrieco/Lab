# Lezione: chi pagava trovava ancora i lucchetti

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voci del registro: R-0012, R-0014.

## Fatto
La revisione indipendente del codice ha trovato quattro difetti sulla strada del pagamento. Dopo l'acquisto alcune
schermate mostravano ancora i lucchetti finché non si usciva e rientrava. Il gioco chiedeva un suono che non esisteva,
proprio nel momento del «grazie». Su Android chi annullava vedeva un messaggio di errore. Una faccia da forgiare poteva
perdersi per strada.

## Impatto
Nessuno: corretti prima della consegna. Sarebbero stati i difetti più cari di tutti, perché li vede solo chi paga, e chi
paga e non riceve chiede il rimborso e scrive una recensione.

## Causa nel processo
Le prove controllavano che il negozio si aprisse e che l'acquisto riuscisse. Nessuna guardava che cosa trova la persona
subito dopo, in ogni schermata che prima era chiusa.

## Aggiunta dello stesso giorno: anche questa lezione prometteva troppo
La prima versione di questa pagina diceva che la prova copriva il rimborso e ogni punto da cui si compra. Non era vero:
mancavano rimborso, Fucina e giorni passati. Scrivendo le prove mancanti è saltato fuori un quinto difetto, il più serio:
su iPhone un rimborso non avrebbe mai richiuso il gioco. Si guardavano solo gli acquisti attivi, e lì Apple dice che
[quelli rimborsati non compaiono](https://developer.apple.com/documentation/storekit/transaction/currententitlements).

## Azione (controlli)
- **Fatto**: `prove/acquisto.mjs` compra dalla mappa, dai rompicapo, dai giorni passati e dalla Fucina, e controlla che la
  cosa voluta si apra subito; prova annullo, pagamento in sospeso, store muto e «Ho già comprato»; prova il rimborso a
  gioco spento e a gioco aperto, il riacquisto, l'elenco vuoto e la mancanza di rete.
- **Sempre**: una lezione può scrivere «fatto» solo dopo aver aperto la prova e letto lì la riga che lo controlla.
- **Sempre**: per ogni cosa a pagamento la prova finisce quando si usa la cosa comprata, non quando il pagamento riesce.
- **Resta scoperto**: questi acquisti sono simulati. Almeno uno vero, con il suo rimborso, va fatto su un telefono vero prima
  di pubblicare (scritto in `docs/pubblicare.md`).
