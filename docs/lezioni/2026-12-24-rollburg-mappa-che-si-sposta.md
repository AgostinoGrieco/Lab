# Lezione: la mappa si spostava mentre si disegnava

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voce del registro: R-0012.

## Fatto
Su una macchina lenta la prova del negozio falliva ogni tanto: toccava una regione del Viaggio e non succedeva niente.
Non era la prova. Le cinque regioni si disegnano una dopo l'altra e, finché non erano pronte, il loro posto era più basso
del disegno vero: la pagina cresceva sotto il dito, da 34 fino a circa 460 punti.

## Impatto
Nessuno: corretto prima della consegna. Su un telefono lento chi toccava «Neve» poteva aprire un'altra regione.

## Causa nel processo
Le schermate si guardavano a disegno finito. E la prova passava sui computer veloci, quindi il primo sospetto è caduto
sulla prova e non sul gioco.

## Azione (controlli)
- **Fatto**: il posto riservato ha la stessa forma del disegno finito. `prove/viaggio.mjs` misura la posizione di ogni
  regione prima e dopo, su tre forme di schermo: prima della correzione falliva 3 volte su 6, ora passa.
- **Fatto**: la prova su Android legge i nomi dei tasti dai testi del gioco. Prima erano copiati a mano e un nome cambiato
  l'aveva fatta fallire.
- **Sempre**: una prova che fallisce «ogni tanto» si ripete rallentando la macchina, prima di dire che è colpa sua.
