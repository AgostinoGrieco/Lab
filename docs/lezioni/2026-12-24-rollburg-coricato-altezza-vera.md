# Lezione: col telefono coricato provavo un'altezza che non esiste

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Col telefono coricato i consigli a fine turno uscivano dal loro fondo scuro e cadevano sul prato: 46 frasi su 52, su un
telefono comune. Chi tiene anche le scritte grandi nel menu non vedeva più «In due qui» e non poteva raggiungerlo.
L'ha trovato un revisore, non le mie prove.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Ma le prove dicevano «tutto a posto» su dodici misure di schermo.

## Causa
- **Tecnica.** Su Android le barre del telefono restano fuori dalla pagina e tolgono una cinquantina di punti. Un telefono
  da 360 punti, coricato, ne lascia fra 308 e 336. Io provavo 360.
- **Nel processo.** Tre buchi insieme: l'altezza presa dalla scheda del telefono e non misurata; le scritte grandi provate
  solo in piedi; una frase lunga scelta a mano al posto di tutte.

## Azione (controlli)
- **Fatto**: `prove/coricati.mjs` (allora in `prove/grandi.mjs`) prova il telefono coricato con l'altezza vera, dal pieghevole chiuso al tablet piccolo
  (otto misure), scritte normali, ×1,3 e ×1,6, italiano e inglese, con **tutte** le frasi. Le legge dal codice, quindi una frase nuova entra da sola nella prova. Sulla
  versione di prima ne bocciava 174 su 212 già con le scritte normali.
- **Fatto**: lo stesso controllo gira sui telefoni Android simulati, dove l'altezza la decide il telefono
  (`frasiIntere` in `strumenti/telefono/prova-android.mjs`).
- **Fatto**: 780×312 e 882×293 sono fra le misure di `prove/tavolo.mjs` e `prove/aspetto.mjs`.
- **Sempre**: dopo una modifica alla colonna dei comandi si guardano tutti e tre i tavoli (partita, rompicapo, lezione). Il
  mio primo rimedio aggiustava la partita e toglieva le parole ad «Annulla» e «Da capo» nei rompicapo.
  - Giusto: «Quanto è alta la pagina su quel telefono? La misuro lì.»
  - Sbagliato: «Il telefono è 780×360, quindi provo 780×360.»
