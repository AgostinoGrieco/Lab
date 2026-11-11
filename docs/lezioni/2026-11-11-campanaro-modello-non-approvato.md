# Lezione: personaggio 3D portato fino al render senza un sì sull'aspetto

Data: 11/11/2026. Progetto: `3d/campanaro/`. Voce del registro: R-0011.

## Fatto
Agostino ha visto i fotogrammi di controllo finali e ha scritto: «se quelle sono le immagini del personaggio
finale di Blender, ci possiamo anche fermare senza buttare token, perché non va bene». Il lavoro si è fermato lì.

## Impatto
Circa quattro ore di lavoro e di calcolo (dalle 00:29 alle 04:35 UTC): modello, materiali, scheletro, animazione, quattro giri di correzioni,
due anteprime Eevee, metà del render finale in Cycles, una revisione indipendente completa e una seconda
interrotta dal limite settimanale di utilizzo. Nessuna spesa in crediti esterni. Risultato non utilizzabile.

## Causa nel processo
1. Il limite del metodo non è stato dichiarato all'inizio. Un personaggio fatto solo con forme semplici da script
   resta liscio e schematico: non può arrivare a un disegno dipinto con muscoli, pieghe e volto scolpiti.
2. La porta sull'aspetto è stata saltata. Il messaggio diceva «This project is yours», e l'ho letto come permesso
   di non aspettare nessun sì. Il primo render a colori è stato mostrato come bozza e il lavoro è andato avanti.
3. I giri di revisione e il revisore controllavano la lista delle richieste voce per voce (c'è la campana, c'è la
   crepa, i colori misurati tornano), non la domanda che contava: messo accanto al disegno, sembra lo stesso
   personaggio alla stessa qualità?

## Azione (controlli, non buoni propositi)
- **Prima chiedi**: in ogni lavoro di grafica o 3D la porta sull'aspetto non si salta mai, nemmeno se il progetto
  è affidato per intero. Dopo il primo render a colori accanto al riferimento ci si ferma e si aspetta il sì di
  Agostino prima di scheletro, animazione e render lunghi.
  - Giusto: «Ecco il modello a colori accanto al tuo disegno. Vado avanti con lo scheletro solo se l'aspetto ti va bene.»
  - Sbagliato: «Bozza del modello, difetti in lista. Prossimo: scheletro.»
- **Sempre**: nel piano, prima di costruire, una riga «cosa questo metodo non può dare» con un esempio visivo del
  livello raggiungibile. Se il riferimento è dipinto o scolpito e il metodo è «forme semplici da script», va
  proposta subito l'alternativa (modello scolpito o generato dal disegno, da approvare con la spesa).
- **Sempre**: la revisione indipendente parte da una domanda sola, prima della lista: «accanto al riferimento,
  lo prenderesti per lo stesso personaggio alla stessa qualità? sì o no, e perché». Un no ferma tutto.
- **Mai**: lanciare render di ore o revisioni lunghe su un aspetto che Agostino non ha ancora approvato.
