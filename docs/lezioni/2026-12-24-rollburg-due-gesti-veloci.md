# Lezione: il secondo gesto, se fatto in fretta, andava perso

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Chi trascinava un dado e lo trascinava di nuovo prima che si fermasse (circa un quarto di secondo) perdeva il secondo
gesto. L'ha scoperto l'iPhone pieghevole simulato, così lento che il primo dado rotolava ancora.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Un giro di prove rosso. Un giocatore svelto avrebbe detto «ogni tanto
non prende il dito».

## Causa
- **Tecnica.** I tocchi sui numeri si mettevano in attesa, i trascinamenti no. Guardando lì vicino ne sono usciti altri
  quattro: il dado ripreso mentre rotola poteva tornare indietro da solo, un passo restava in attesa dopo «Annulla», una
  strisciata sul prato contava come un tocco, un dito posato sul dado a metà di una strada lo faceva tornare.
- **Nel processo.** Ogni prova muoveva il dado e poi aspettava che si fermasse: nessuna faceva due gesti di fila.

## Azione (controlli)
- **Fatto**: sei casi «gesti veloci» in `prove/tocchi.mjs`, col dado rallentato apposta. Cinque li ho visti fallire prima
  della correzione e passare dopo; il sesto controlla che una strisciata lunga valga ancora un passo solo.
- **Fatto**: una «scimmia» che fa gesti a caso, in fretta, e a ogni pausa controlla che il gioco sia intero (`prove/scimmia.mjs`,
  gira con tutte le altre prove). I sei casi li avevo pensati io, quindi coprivano solo quello a cui avevo pensato: la scimmia
  ha trovato subito altri tre difetti piccoli. Un dado scelto e lasciato nello stesso istante restava sospeso a mezz'aria. Premendo
  «Fine turno» mentre il dado rotolava, i numeri non si riaccendevano. «Da capo», in un rompicapo, toccato mentre il dado rotolava, si perdeva.
- **Fatto, dopo il quarto controllo**: un revisore ha trovato altri sette difetti nello stesso punto (il dado sbagliato
  che si muoveva, un tasto premuto che scattava più tardi, due colpi contati come due mosse…). La causa vera era una
  sola: avevo rattoppato tre volte, e ogni rattoppo teneva un appunto suo su «che cosa fare dopo». Ora c'è una fila
  sola, e i gesti si fanno nell'ordine in cui sono stati chiesti. La prova giusta non elenca i casi: fa lo stesso
  copione a caso due volte, in fretta e con calma, e pretende le stesse mosse (`inFretta` in `prove/scimmia.mjs`). Sulla
  versione di prima falliva in pochi secondi. I sette casi del revisore sono anche in `prove/tocchi.mjs`, uno per uno.
- **Sempre**: al secondo difetto nello stesso punto non si aggiunge un altro rimedio. Si chiede se i rimedi di prima si
  parlano fra loro.
- **Sempre**: se una prova cade solo su una macchina lenta, prima di dare la colpa alla macchina ci si chiede che cosa
  succede a una persona che ha fretta.
  - Giusto: «Il secondo gesto è arrivato mentre il dado rotolava: succede anche a chi gioca svelto?»
  - Sbagliato: «Il simulatore era lento, rilancio.»
