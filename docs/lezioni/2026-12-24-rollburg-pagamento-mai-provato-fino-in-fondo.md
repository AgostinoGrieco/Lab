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

## Azione (controlli)
- **Fatto**: `prove/acquisto.mjs` compra da ogni punto del gioco da cui si può comprare e controlla che la cosa voluta si
  apra subito; prova anche annullo, pagamento in sospeso, rimborso e «Ho già comprato».
- **Sempre**: per ogni cosa a pagamento la prova finisce quando si usa la cosa comprata, non quando il pagamento riesce.
- **Resta scoperto**: questi acquisti sono simulati. Almeno uno vero, su un telefono vero, va fatto prima di pubblicare
  (scritto in `docs/pubblicare.md`).
