# Lezione: la prova automatica diceva «rotto», ma era rotta la prova

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voci del registro: R-0012, R-0013.

## Fatto
La prova che gioca da sola su Android simulato ha segnalato tre volte un menu «disegnato fuori posto» e una partita
«che non finisce». Le foto delle stesse prove mostravano il menu giusto e la scritta «Hai vinto». Gli errori erano due,
tutti e due nella prova: leggeva i colori dello schermo senza contare la barra dell'ora in alto, e dopo la fine della
partita aspettava ancora il turno di chi gioca.

## Impatto
Due giri di prove da circa venticinque minuti e una correzione al gioco cercata dove non serviva. Nessuna spesa.

## Causa nel processo
La prova non era mai stata provata. Diceva «NO» e quel «NO» è stato creduto prima di guardare la foto.

## Azione (controlli)
- **Sempre**: una prova nuova si controlla due volte prima di fidarsi, una volta su una schermata sicuramente giusta e una
  su una sicuramente rotta. Deve dire «sì» alla prima e «no» alla seconda. Fatto per questa: 41 punti di spostamento
  sulla foto giusta, nessuno valido su quella rotta.
- **Sempre**: ogni «NO» di una prova sullo schermo si guarda in foto prima di toccare il gioco.
  - Giusto: «La prova dice menu rotto. Nella foto il menu è a posto: correggo la prova.»
  - Sbagliato: «La prova dice menu rotto: cambio il menu.»
