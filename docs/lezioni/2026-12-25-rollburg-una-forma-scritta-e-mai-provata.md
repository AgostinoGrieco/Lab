# Lezione: la forma dello schermo era scritta nel brief, ma nessuna prova la usava

Data: 25/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Il brief elenca le forme di schermo da provare. Fra queste c'è il pieghevole che da chiuso è largo e corto. Le prove
ne usavano undici, e quella non c'era: c'era un altro pieghevole, stretto e lungo. L'ho scoperto rileggendo il brief a lavoro
finito, dopo sei revisioni.

Provandola sono usciti tre difetti veri:
- nel menu il tavolo coi dadi diventava un francobollo, e se la pagina era ancora più bassa finiva sotto «Gioca»;
- con lo schermo diviso fra due app il nome del gioco finiva sotto un tasto;
- aprendo il Viaggio, in cima restava mezza riga tagliata.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Nessuna spesa. Ma la prima cosa che si vede del gioco sarebbe stata
brutta proprio su uno dei telefoni per cui è fatto.

## Causa nel processo
Il brief lo legge chi comincia il lavoro; le liste di misure le scrive chi fa le prove. Niente collegava le due cose, e i
revisori controllavano le misure che trovavano già nelle prove. In più nessuno aveva pensato alle pagine **basse**: dentro un
browser, o a schermo diviso, l'altezza che resta è molta meno di quella del telefono.

## Azione (controlli)
- **Fatto**: `npm test` legge le forme dal brief e pretende che le due prove sull'aspetto le usino. Con le liste di prima è rossa.
- **Fatto**: `prove/schermi.mjs` guarda il menu su 19 schermi, anche con le scritte ingrandite e dove non si può salvare, il
  Viaggio su 16, la partita e la lezione a schermo diviso. Sulla versione di prima segnalava 22 errori, adesso nessuno.
- **Fatto**: fra i telefoni simulati su GitHub ce n'è uno con quella forma, provato chiuso e poi aperto.
- **Sempre**: ogni misura scritta in un brief deve stare in una prova che diventa rossa se la si toglie.
  - Giusto: «Il brief dice 0,633: quale prova apre il gioco a 0,633?»
  - Sbagliato: «Ho provato un pieghevole, quindi i pieghevoli vanno.»
