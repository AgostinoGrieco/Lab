# Lezione: sull'iPhone il cappello finiva sopra il titolo

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voci del registro: R-0012, R-0013.

## Fatto
Nel menu di un iPhone simulato il cappello del personaggio copriva il nome del gioco e il motto. Era la prima schermata che si
vede aprendo il gioco. L'ho trovato guardando le foto dell'ultimo giro: le prove erano tutte verdi.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Su un iPhone vero avrebbe rovinato la prima impressione, per mezzo minuto a ogni avvio.

## Causa
- **Tecnica.** La fascia della fotocamera e quella in basso non sono note subito: l'iPhone le comunica un attimo dopo l'avvio, senza
  dire che lo schermo è cambiato. Il titolo si spostava da solo, il tavolo 3D no.
- **Nel processo.** Sapevo già che quei bordi arrivano tardi (sull'iPhone pieghevole avevo corretto l'ora che spariva), ma avevo
  corretto solo quel sintomo. E nei giri prima la foto del menu era scattata più tardi, quando tutto era già tornato a posto:
  una foto venuta bene non prova che sia sempre così.

## Azione (controlli)
- **Fatto**: il gioco si accorge quando i bordi cambiano e rimette tutto in fila (`ascoltaBordi` in `src/telefono.js`).
- **Fatto**: una prova nel browser apre il menu e fa arrivare i bordi dopo, su tre misure di iPhone: titolo, personaggio, tavolo e
  tasti non si devono toccare. L'ho vista fallire senza la correzione. Lo stesso controllo gira dentro l'iPhone simulato.
- **Sempre**: trovata una causa («i bordi arrivano tardi»), si cerca tutto ciò che ne dipende, non solo il punto dove si è vista.
- **Sempre**: le foto dell'ultimo giro si guardano tutte, anche quando le prove sono verdi e quelle di ieri andavano bene.
