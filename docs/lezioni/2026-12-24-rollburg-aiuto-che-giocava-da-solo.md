# Lezione: bastava toccare il numero più alto acceso

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Quando si tocca un dado, il gioco accende i numeri che uscirebbero. Un revisore che giocava per la prima volta si è
annoiato: gli bastava toccare sempre il numero più alto. Aveva ragione. Misurato, quel modo di giocare senza pensare
batteva metà degli avversari. Nello stesso giro si è visto che tre terre su quaranta del Viaggio erano troppo facili o
troppo dure e altre sette ci andavano vicino, e che una media di tutte insieme lo nascondeva: ne sono state cambiate dieci.

## Impatto
Una scala di avversari da rifare e un giorno di misure da ripetere. Consegnato così, il gioco sarebbe sembrato facile e
piatto a chi cominciava, cioè proprio a chi decide in cinque minuti se tenerlo.

## Causa nel processo
Le misure confrontavano gli avversari fra loro e con dei trucchi semplici, ma gli aiuti del gioco non erano fra i trucchi.
E il conto delle terre era uno solo per tutte.

## Azione (controlli)
- **Fatto**: `strumenti/misure.js` fa giocare anche «chi tocca il numero più alto acceso» contro il quarto e il quinto
  avversario, con una soglia scritta (meno del 20% dal quinto in su).
- **Fatto**: ogni terra del Viaggio ha il suo conto, fra 40% e 60% a parità di forza, e la tabella le mostra una per una.
- **Sempre**: ogni aiuto che il gioco dà si prova come se fosse un modo di vincere senza pensare.
- **Sempre**: accanto a una media si scrive il valore peggiore.
