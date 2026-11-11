# Brief: Campanaro v2 (test del modello generato dalle tre viste)

Sostituisce il metodo del v1 (`../brief.md`), che Agostino ha respinto per l'aspetto (R-0011).
Voci del registro: R-0013, R-0014, R-0015, R-0016.

- **Uso e misura vera**: personaggio 3D per il gioco Runeraid, fatto in Godot. File GLB con scheletro umanoide. Camera e grandezza a schermo nel gioco: da chiedere quando si arriva alla porta «nel gioco».
- **Focus**: il modello accanto alle tre viste deve sembrare lo stesso personaggio, alla stessa qualità.
- **Riferimenti** (immagini di Agostino, da passare intere al generatore):
  - Image 1, fronte, identità: `../riferimenti/reference.png` (sha256 `3132e846…cb3f2`)
  - Image 2, profilo sinistro: `../riferimenti/vista_profilo.png` (sha256 `ceb945b3…b3ab`)
  - Image 3, spalle: `../riferimenti/vista_spalle.png` (sha256 `a48afeb0…8b19`)
- **Bloccato**: forme, proporzioni, parti e colori come nelle tre viste. Mazza nella mano destra, campana con la crepa sul telaio di legno dietro la schiena.
- **Libero**: quello che le viste non mostrano (interno della campana, sotto la gonna, suole).
- **Vietato**: costruire il personaggio da forme semplici via script (lezione dell'11/11); spendere senza il sì di Agostino; asset di terzi.
- **Cosa questo metodo non può dare**: un modello identico al pixel. Il generatore ricostruisce forme e colori dalle viste; i dettagli fini (cuciture, borchie, crepa, volto, dita) possono uscire più morbidi o sbagliati. Mano destra e mazza escono fuse in un'unica mesh, come campana, telaio e schiena: per animarle si lavora sui pesi o si tagliano le parti in Blender. In Blender via script si possono separare parti, pulire, correggere materiali e pesi, ma non riscolpire.
- **Porte** (ognuna aspetta un sì esplicito):
  1. Spesa per la generazione.
  2. Modello accanto alle tre viste, stesse angolazioni: sì sull'aspetto. Senza questo sì non si fa altro.
  3. Scheletro con i nomi del profilo umanoide di Godot, pesi, pose estreme.
  4. Nel gioco: GLB importato in Godot con un'animazione di libreria rimappata.
  5. Finale.
- **Definizione di finito**: per ogni porta una prova fresca accanto al riferimento; revisione indipendente che parte dalla domanda «accanto alle viste, lo prenderesti per lo stesso personaggio alla stessa qualità?».
- **Crediti stimati** (preventivi di Higgsfield dell'11/11/2026, saldo 0 crediti, piano gratuito):
  - Primo tentativo: Tripo H3.1 Multiview, geometria e texture «detailed», PBR: 18 crediti.
  - Ritentativi, al massimo 2: Hunyuan3D v3 con PBR 15 crediti; Meshy 7 con texture e PBR 38 crediti (preventivo da immagine singola).
  - Tetto: 75 crediti. Oltre, si chiede di nuovo.
