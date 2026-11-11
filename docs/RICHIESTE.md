# Registro delle richieste: Lab

Una voce per richiesta. Non si cancella: una correzione è una voce nuova collegata.
Stati: aperta → in lavoro → provata → da mostrare → approvata | respinta | accettata con limite.

Messaggio di origine di tutte le voci qui sotto: `cmsg_01HrZK57wKgZbCeUrWyqow1qY6i7xuDHrgy2j7pwe1QXoo` (11/11/2026).
Oggetto: personaggio 3D «Campanaro» in `3d/campanaro/`.

Nota sulle porte: nel messaggio Agostino scrive «This project is yours: plan it, build it, review your own
renders and fix problems before telling me it's done». Le porte intermedie quindi non aspettano un sì:
ogni tappa viene mostrata con una prova e il lavoro prosegue. Resta sua l'approvazione finale.

| Id | Parole testuali | Oggetto e cosa cambia | Controllo | Stato | Prova |
|---|---|---|---|---|---|
| R-0001 | «STEP 1 – PLAN (write it before building)… Proportions in "heads"… List every part… Joint plan» | Piano scritto prima di costruire | Il file esiste, con teste, parti e giunture | da mostrare | `3d/campanaro/docs/piano.md` (mostrato nel thread l'11/11) |
| R-0002 | «Build from primitives with Subdivision Surface (level 2)… At least three edge loops around every joint… Body as one mesh; clothes, belt, straps, headphones, bell, frame and mace as separate objects… Bell: hollow lathe shape (Screw modifier) with a jagged crack… mace head = icosphere with flat shading» | Modello | Elenco oggetti e modificatori stampato dal file; conteggio anelli alle giunture; render grigio | da mostrare | `scripts/body.py`, `parts.py`, `clothes.py`, `face.py`, `props.py`; tavola `step2_modello_grigio_bozza.png` |
| R-0003 | «Saturated flat colors matching the reference… Skin: warm peach with light subsurface. Gold: metallic, slightly worn, with green patina from a noise texture mask on the bell and mace. Fabric with subtle noise; leather darker at the edges» | Materiali | Fotogrammi di controllo accanto al riferimento | da mostrare | `scripts/materials.py`; tavola `step3_materiali_bozza.png` |
| R-0004 | «Armature with spine, neck, head, jaw, clavicles, arms, 3 bones per finger, legs, feet, plus bones for mustache tips, brows, the bell (secondary) and the mace (child of the right hand with a switchable constraint). IK for legs and arms with pole targets; FK for the spine and fingers; one "curl" slider per hand. Automatic weights, then fix bad weights at the shoulders, elbows, knees and belt. Test extreme poses and show me renders of them. Name all controls clearly and color them by side» | Rig | Elenco ossa stampato; render delle pose estreme | da mostrare | `scripts/rig.py` (79 ossa); tavola `step4_pose_estreme_bozza.png` |
| R-0005 | «8 seconds, 30 fps, 240 frames… Idle breathing, glancing sideways… Lifts the mace and hits the ground… bell swings and rings… Proud pose, mustache twitch, back to idle. Block the key poses first and show me the blocking, then polish the curves… Feet must never slide or go through the floor: check every frame» | Animazione | Tavola del blocking; rapporto del controllo piedi su 240 fotogrammi | da mostrare | `scripts/anim.py`; tavola `step5_blocking_bozza.png`; controllo `scripts/check_anim.py` sul file finale (commit f08d7d8): 240 fotogrammi, PASS, scivolamento massimo 0,02 mm, punto più basso degli stivali -0,02 mm, fotogramma 240 uguale all'1; uscita in `test_piedi_240_fotogrammi.txt` (mostrata nel thread l'11/11) |
| R-0006 | «Light grey studio background like the reference, soft three-point lighting, gentle shadow on the floor. Camera at a slight 3/4 angle, lens around 50 mm. Output 1080×1920 vertical. Render with Eevee first for previews, Cycles for the final» | Studio, camera, render | Proprietà del file video (1080×1920, 30 fps, 240 fotogrammi) | in lavoro | `scripts/scene_setup.py` |
| R-0007 | «Before the full render, render 6 check frames as PNG, look at them next to the reference and list what's wrong… Fix and repeat until it matches. Do not say it's finished until you've shown me the final check frames and the test output» | Giro di revisione | Tavola dei 6 fotogrammi accanto al riferimento per ogni giro, con lista difetti | da mostrare | Tre giri (vedi «Giri di revisione» qui sotto); tavola finale `step7_fotogrammi_controllo_finali.png` (Cycles 1080×1920, commit f08d7d8) e uscita del test mostrate nel thread l'11/11 prima del render completo |
| R-0008 | «UPDATES: a one-line plan before each step, short updates, a final recap with the file paths (.blend, renders, video)» | Aggiornamenti e riepilogo | Riepilogo finale con i percorsi | in lavoro | aggiornamenti nel thread a ogni step |
| R-0009 | «Mentre lavori, ti faccio anche un'altra domanda: riesco a vedere come sta lavorando su Blender?» (`cmsg_01HrZK57wKgZbCeUrWyqow1qDJoMnuDSgoYQJQTwPf9KJk`) | Domanda, nessun cambio al lavoro | Risposta data nel thread | provata | Risposta: non dal vivo (Blender gira senza schermo nel cloud); render a ogni step e file .blend alla fine |
| R-0010 | «GOAL: a game-ready stylized character that matches the reference silhouette and colors, with a working rig and a short animation, rendered in a clean studio» | Uso in un gioco: mappe UV, materiali semplici, file di scambio. Voce aggiunta dopo la prima revisione indipendente, che non trovava prove di «game-ready» | Il file GLB si riapre: mesh con UV, scheletro, animazione di 240 fotogrammi | da mostrare | `scripts/export_glb.py`, `scripts/check_glb.py`; `3d/campanaro/export/campanaro.glb` (2,85 MB, 65.468 triangoli a suddivisione 1, 79 ossa, 21 materiali, 240 fotogrammi; riaperto: nessuna mesh senza UV) |
| R-0011 | «Guarda, se quelle sono le immagini del personaggio finale di Blender, ci possiamo anche fermare senza buttare token, perché non va bene.» (`cmsg_01HrZK57wKgZbCeUrWyqow1qEuTkYCKk624hUmwCee74bk`, 11/11/2026) | Giudizio sull'aspetto del personaggio nei fotogrammi di controllo finali: non va bene. Il lavoro si ferma. Collegata a R-0001…R-0010 | Nessun altro render, revisione o consegna | respinta | Risposta nel thread; lezione in `docs/lezioni/2026-11-11-campanaro-modello-non-approvato.md` |
| R-0012 | «Dimmi cosa c'è nella scena aperta in Blender» (`cmsg_01DPXY7zHmKtmPZRhV63Lrf6LtUmtEAjXymVZ7DWEehf51`, 11/11/2026) | Domanda, nessun cambio al lavoro | Risposta data nel thread | provata | Risposta: scena di partenza di Blender 5.3 sul suo computer (Cube, Light, Camera), mai salvata |
| R-0013 | «Sì, vorrei fare un test su un personaggio che sto creando per un gioco. Vorrei capire se riesci a farlo in 3D in modo perfetto.» (`cmsg_01DPXY7zHmKtmPZRhV63Lrf6XJu9s7WxTWFt1qx8cvJ4z1`, 11/11/2026) | Nuovo test del Campanaro in 3D (v2). Cambia il metodo del modello: generato dalle viste, non costruito da script. Non cambia: il lavoro v1 resta fermo e non si ritocca | Modello accanto alle viste: giudizio di Agostino sull'aspetto | aperta | Brief `3d/campanaro/v2/brief.md`. Fermo alla porta 1 (spesa) |
| R-0014 | «Chi abbia uno scheletro perfetto per poter poi andare a fare qualsiasi tipo di animazione» (`cmsg_01DPXY7zHmKtmPZRhV63Lrf6JKAwTPt2vUwi1g6xKqBEfd`, 11/11/2026; «Chi» è la dettatura di «Che») | Scheletro del v2 adatto a qualsiasi animazione | Ossa con i nomi del profilo umanoide di Godot; render delle pose estreme; un'animazione di libreria rimappata in Godot | aperta | Si fa solo dopo il sì sull'aspetto (porta 2) |
| R-0015 | «Sto facendo un gioco che si chiama runeraid, il gioco e' in godot.» (`cmsg_01DPXY7zHmKtmPZRhV63Lrf666pnis2kLdQsJM1aNB1Lq8x`, 11/11/2026) | Destinazione: gioco Runeraid, motore Godot | Il GLB si importa in Godot con scheletro e materiali | aperta | Versione di Godot da chiedere alla porta «nel gioco» |
| R-0016 | «Vorrei fare un test nella creazione di questo personaggio, ma deve essere identico all'immagine, quindi super dettagliato.» con tre immagini: fronte, profilo, spalle (`cmsg_01DPXY7zHmKtmPZRhV63Lrf6YUyTYh79oaJ5uKjHCJmSbJ`, 11/11/2026) | Fedeltà del v2 alle tre viste. Riferimenti: `riferimenti/reference.png` (fronte, stesso sha256 di prima), `vista_profilo.png`, `vista_spalle.png` | Render del modello dalle stesse tre angolazioni accanto alle tre immagini, parte per parte | aperta | Risposto nel thread: «identico» non si può promettere, limite scritto nel brief v2. Chiesto il sì sulla spesa (scheda di scelta `cmsg_01DPXY7zHmKtmPZRhV63Lrf6QXpqJ4mcxdceHBp5JCJiBL`) |
| R-0017 | «Non ho capito perché devi utilizzare i crediti. Non puoi farlo tu?» (`cmsg_01DPXY7zHmKtmPZRhV63Lrf6KbcbQQCcPpmxQtY488iqSk`, 11/11/2026) | Domanda sulla spesa, nessun cambio al lavoro. Collegata a R-0016 | Risposta data nel thread | provata | Risposta: in Blender lavoro gratis ma solo via codice che assembla forme (è il v1 respinto); il dettaglio delle viste richiede un generatore da immagini a 3D, servizio a parte e a crediti; il resto (pulizia, scheletro, pesi, pose, esportazione) è a costo zero. Alternativa senza spesa: lo genera lui con un piano gratuito e passa il GLB |
| R-0018 | «Quindi mi stai dicendo che devo farlo su tripo e poi tu lo modifichi?» (`cmsg_01DPXY7zHmKtmPZRhV63Lrf6FnwXkiG7aQvNCuY1jzcEEw`, 11/11/2026) | Domanda sul metodo, nessun cambio al lavoro. Collegata a R-0016 e R-0017 | Risposta data nel thread | provata | Risposta: sì, è una delle due strade (l'altra: lo lancio io da Higgsfield se aggiunge i crediti). Io non riscolpisco: l'aspetto che esce dal generatore è in pratica quello finale; faccio controllo accanto alle viste, pulizia, separazione delle parti, scheletro, pesi, pose, esportazione. Per la via gratuita Meshy pare più adatto di Tripo (dati da ricontrollare) |
| R-0019 | «Avevo visto un video in cui, con Fable 5.2, riuscivi a farlo da zero anche tu in modo perfetto. Forse è una truffa.» (`cmsg_01DPXY7zHmKtmPZRhV63Lrf6MnKHGM9UEJFKtNhQAPdp1b`, 11/11/2026) | Dubbio sul metodo «da zero», nessun cambio al lavoro. Collegata a R-0011 e R-0016 | Risposta data nel thread | provata | Risposta: il video non l'ho visto e non lo giudico; questo thread gira su Fable 5.2 (verificato sulla sessione) e i commit del v1 sono firmati Fable 5.2, quindi il v1 respinto è il risultato reale «da zero» su questo personaggio. Offerto: leggere il link del video; riprovare da zero con un'altra tecnica senza crediti, dichiarando che non mi aspetto «identico» |
| R-0020 | «Allora, fammi un test con un oggetto semplice.» (`cmsg_01DPXY7zHmKtmPZRhV63Lrf6SNvhcKGyVTHDxk5GTxqCxS`, 11/11/2026) | Test «da zero» su un oggetto semplice. Oggetto scelto da me e dichiarato nel thread: la mazza del Campanaro, costruita da script in Blender sul suo computer, senza crediti. Non cambia: il personaggio, il v1 respinto (R-0011), la decisione sulla spesa (R-0016). Collegata a R-0019 | Le tre viste della mazza affiancate ai ritagli delle sue immagini, alla stessa scala; revisione indipendente con la domanda unica | da mostrare | `3d/test_mazza/` (script `scripts/build_mace.py` v10, render in `render/`, tavola `confronto/confronto_tre_viste.png`); pagina di confronto https://claude.ai/artifact/4k3c3xWfTzhWpX64qBSfMH (versione 1, privata); esito e limiti in «Decisioni correnti del test della mazza» |

## Decisioni correnti (11/11/2026)

- Impugnatura della mazza come nel riferimento (testa dal lato del mignolo): il colpo è una pestata verso terra, non un colpo dall'alto sopra la testa.
- Quando la mazza appoggia a terra il vincolo `in_hand` è a 0 (mazza libera, ferma al millimetro); in aria è a 1 (segue la mano destra).
- Render finale Cycles a 16 campioni con denoise (da 25 a 40 s a fotogramma su 4 core, senza GPU): a 48 campioni l'immagine è quasi identica e costa più del doppio.
- Anteprime Eevee a metà risoluzione: in Eevee il pavimento non può fare da «shadow catcher», quindi lì l'ombra a terra è una macchia morbida finta.

- Campana: grandezza piena (scala 1,00), appesa per l'anello a un braccio che sale dal telaio e passa nell'anello; dal giro 4 è più alta e più indietro e i montanti sono più bassi, così da fermo si vedono campana e crepa (sostituisce «braccio corto che esce dietro il telaio»).
- Testa: scala 1,12 (3,5 teste) ma più stretta (larghezza × 0,80). Le proporzioni si misurano in 3D o rispetto alla larghezza delle spalle, non a occhio su un ritaglio.
- Camera: 50 mm, 8° di lato, 7° dall'alto, a 7,95 m, puntata un po' a sinistra e in alto (sostituisce «a 7,85 m»); tiene dentro il quadro mazza alzata e campana in tutti i 240 fotogrammi. Per questo il personaggio occupa circa metà dell'altezza del quadro.
- Il file `campanaro.blend` si salva con Cycles come motore di render.

## Giri di revisione dello Step 7 (11/11/2026)

- Giro 1, difetti trovati accanto al riferimento: testa troppo larga, bocca assente, occhi piccoli, cinghie strette con fibbie piccole, testa della mazza piccola, colori più chiari del riferimento, campana e mazza tagliate dal quadro. Corretti.
- Giro 2: occhi diventati troppo grandi e strabici (ridotti e allontanati); campana prima staccata dal telaio, poi troppo piccola (riportata a grandezza piena e appesa al braccio dietro il telaio, viste di lato e da dietro senza intersezioni); testa rimpicciolita per errore di misura (rimessa a 3,5 teste e resa più stretta).
- Giro 3: blu, arancione e patina scuriti verso il riferimento (misurati sui pixel); 6 fotogrammi finali rifatti dal file definitivo.
- Differenze rimaste e dichiarate: campana più semplice (senza fasce sulla cupola, anello squadrato) e in parte coperta dalla testa da fermo; braccia lisce senza muscoli segnati; stivali più tondi; scollo della tunica non a V netta; niente rughe sulla fronte; disco dorato delle cuffie non visibile di fronte.

## Prima revisione indipendente e giro 4 (11/11/2026)

Revisore: sotto-agente che non ha fatto il lavoro, con sole parole di Agostino, registro, brief e prove (commit f08d7d8).
Esito: 110 voci «si vede», 7 «non si vede», 3 «non verificabile». Ho fermato io il render finale e ho fatto il giro 4.

| Voce del revisore | Cosa non si vedeva | Cosa ho fatto | Prova |
|---|---|---|---|
| «game-ready» | Niente UV, niente esportazione | UV su ogni mesh, esportazione GLB con scheletro e animazione, riapertura di controllo | R-0010 |
| Silhouette | Campana coperta, impalcatura alta sopra la testa | Montanti abbassati, campana più alta e indietro, crepa più larga, camera ricentrata | tavola `step7_fotogrammi_controllo_finali_giro4.png` |
| Anelli alla colonna | Meno di 3 anelli sulla parte visibile | Tre file di bordi in più sulla tunica (da 4 a 9 anelli per giuntura della colonna); sul corpo 3 anelli per giuntura | conteggio con `loops.py` sul file |
| «rings» | Nessun suono, battaglio non visibile | Suono sintetizzato (fendente, tonfo, campana crepata) sincronizzato sui fotogrammi dell'animazione; i colpi del battaglio sono salvati nel file | `scripts/make_audio.py`, `audio/campanaro_8s.wav` |
| Mazza che segue il braccio | Mazza rigida con la mano | Ritardo a molla sulla mazza quando è in mano (fino a 12,6°) | uscita di `build.py`: `JIGGLE CTRL_mace` |
| «Fix and repeat until it matches» | Difetti ancora visibili | Vedi elenco sotto | tavola del giro 4 |
| Piano in una riga prima di ogni step | Mancava nel thread prima degli step 3, 6 e 7 | Non si può più rimediare: lo dichiaro nella consegna | limite dichiarato |

Difetti corretti nel giro 4: tappi dorati delle cuffie e anelli dorati del manico della mazza persi per un errore
nell'assegnazione dei materiali (rimessi); braccio sinistro dentro il fianco nella posa fiera; avambraccio destro dentro la
tunica al colpo; polsini degli stivali sopra le bende; coppe delle cuffie dentro cinghie e spalle; campana che toccava il
telaio fra i fotogrammi 121 e 142; manico della mazza dentro la benda; baffi che toccavano la cinghia; pelle della gamba che
spuntava dallo stivale (la gamba dentro lo stivale ora è nascosta); occhi spostati un po' più in fuori e in alto; oro più
metallico; riga chiara sul fondo all'altezza dell'orizzonte (ora il render è composto sopra un grigio piatto: misurata
prima 510 pixel fuori tono su una striscia di prova, dopo 1); file salvato con la cartella di uscita `render/final/`.

Correzioni a frasi scritte prima in questo registro:
- «disco dorato delle cuffie non visibile di fronte»: non era una scelta, era l'errore dei materiali qui sopra. Ora l'anello dorato c'è.
- «viste di lato e da dietro senza intersezioni»: era giudicato a occhio. Ora le intersezioni sono misurate (vedi sotto).
- «three-point lighting»: le luci sono quattro, tre classiche (principale, riempimento, controluce) più una luce morbida dall'alto che fa l'ombra a terra.

Intersezioni misurate sul file del giro 4 (un fotogramma ogni 4, triangoli che si toccano fra oggetti diversi):
- Per costruzione, sempre presenti e nascoste: vestiti a strati (cinghie sulla tunica, cintura sul grembiule), benda infilata nel polsino dello stivale, guanto attorno al manico, palpebre sugli occhi, baffi sotto il naso.
- Brevi e visibili solo cercandole: grembiule sul polsino dello stivale sinistro nello schiacciamento (fotogrammi 121-141), guanto e benda destri che sfiorano la tunica al colpo (117), fibbia destra nella tunica (149), coppa sinistra delle cuffie e cinghia (121), cintura e telaio (109), benda destra e manico (85-89).
- Non più presenti: baffi e cinghia, campana e telaio, pelle e stivale.

## Decisioni correnti del test v2 (11/11/2026, mattina)

- Il personaggio del test è il Campanaro, per il gioco Runeraid in Godot (R-0013, R-0015).
- Il modello v2 non si costruisce da script: si genera dalle tre viste di Agostino e si rifinisce in Blender. Il v1 resta com'è.
- Preventivi di Higgsfield (11/11, senza inviare nulla): Tripo H3.1 Multiview «detailed» con PBR 18 crediti (9 in qualità standard); Hunyuan3D v3 con PBR 15; Meshy 7 con texture e PBR 38. Saldo: 0 crediti, piano gratuito.
- Spesa proposta ad Agostino e non ancora approvata: primo tentativo 18 crediti, tetto 75, al massimo 2 ritentativi. Le immagini non sono state caricate su nessun servizio.
- Blender 5.3 sul suo computer Windows: Rigify presente ma spento, esportatori FBX e glTF accesi.
- Piani gratuiti dei generatori, letti l'11/11 e da ricontrollare sul sito prima di usarli: Meshy (documentazione ufficiale) 100 crediti al mese, da immagine a 3D 20 crediti più 10 per la texture, licenza CC BY 4.0 con uso commerciale se si cita l'autore; se il piano gratuito permetta il download del GLB la pagina non lo dice. Tripo (fonte di terzi, numeri discordi fra 200 e 300 crediti al mese): al massimo 15 download al mese, da più viste a 3D solo a pagamento, modelli pubblici e uso non commerciale.

## Decisioni correnti del test della mazza (11/11/2026, R-0020)

- Oggetto del test: la mazza del Campanaro, rifatta da zero con uno script in Blender 5.3 sul computer di Agostino. Nessun credito speso, nessuna immagine caricata su servizi esterni.
- Versione mostrata: v10 (`3d/test_mazza/scripts/build_mace.py`). Render Cycles 1600 px, 256 campioni, circa 11 secondi a vista sulla scheda video. sha256 dei render (prime 16 cifre): fronte `13b974da499e2a6d`, profilo `fbaad702cab4b605`, spalle `fad1c5257edd934c`.
- Confronto: `scripts/compare.py` ritaglia la mazza dalle tre viste di riferimento e allinea il render sul centro e sul diametro della testa. Tavola in `confronto/confronto_tre_viste.png`.
- Revisione indipendente, giro 1 sulla v8: alla domanda unica risponde no («stesso progetto, non la stessa mano»); verdetto «pronto da mostrare come simile, con i limiti dichiarati». Notava per prime: patina a chiazze nette, ombra nera e dura, oro piatto con anelli gonfi.
- Correzioni dopo il giro 1 (v9 e v10): ombra morbida disegnata sotto la testa al posto dell'ombra calcolata; patina più sfumata; oro con sfumatura dall'alto al basso; pila degli anelli più corta e anelli meno gonfi; manico più sottile (circa il 24% della testa) con 6 scanalature; manico più inclinato; luce di contorno a sinistra.
- Revisione indipendente, giro 2 sulla v10 (stesso revisore): domanda unica ancora no; verdetto ancora «pronto da mostrare come simile, con i limiti dichiarati». Risolti: ombra nera e dura, seconda ombra, manico troppo spesso, inclinazione di fronte e di profilo. Migliorati: pila degli anelli, colore dell'anello d'oro e del manico, collare. Uguali: facce giallo limone, sagoma della testa. Nuovi: macchia di patina grande al centro nella vista di spalle, manico quasi liscio di fronte, ombra senza nucleo scuro. Dopo due giri mi fermo qui e dichiaro il limite: la v10 è quella mostrata.
- Limiti dichiarati ad Agostino: il risultato è «simile», non «identico». Restano diversi la patina (chiazze nette in punti diversi), la finitura dell'oro (più opaco, con facce giallo limone), la sagoma della testa, la forma dell'anello d'oro, le scanalature del manico. Il fondo del manico e il tratto sotto la mano sono inventati (nelle viste non si vedono). Non esistono ancora il file GLB né le texture: i materiali sono procedurali e vanno «cotti» prima di esportare per Godot.
- Sul computer di Agostino: scena `Test_Mazza` nel Blender aperto (la scena `Scene` è intatta, il file aperto resta non salvato); cartella `Documenti\Runeraid3D\test_mazza` con script, render, sottocartella `anteprima` e copia `mazza_test.blend`; preferenza di Cycles impostata sulla scheda video (HIP), valore di prima non annotato.

## Esito del v1 (11/11/2026)

Agostino ha respinto l'aspetto del personaggio (R-0011). Le voci R-0001…R-0008 e R-0010 restano senza approvazione:
il lavoro è fermo e non va ripreso senza una sua richiesta nuova.

## PASSAGGIO (11/11/2026, mattina, thread «Crea il personaggio 3D del gioco»)

- **Stato: giallo.** Due cose aspettano Agostino: il suo giudizio sul test della mazza (R-0020) e la scelta sulla
  spesa per il personaggio (R-0016).
- **Sintesi**: richieste R-0012…R-0020 registrate. Test «da zero» su un oggetto semplice fatto: mazza del Campanaro
  in `3d/test_mazza/` (script v10, tre render, tavola e pagina di confronto), giudicata «simile, non identica» dal
  revisore indipendente e mostrata così. Per il personaggio: tre viste in `3d/campanaro/riferimenti/`, brief in
  `3d/campanaro/v2/brief.md`, preventivi presi senza spendere, nessun modello v2. Ramo `claude/project-thread-e9pban`,
  nato da `claude/project-thread-nwjmec` (commit `5480930`).
- **Voci aperte**: R-0013, R-0014, R-0015, R-0016, R-0020 (da mostrare, senza il suo sì). Il v1 resta respinto (R-0011).
- **Dal v1** (ramo `claude/project-thread-nwjmec`, ultimo commit del lavoro `cab1243`): modello respinto, video finale mai
  fatto. Si possono riusare scheletro, animazione, controllo dei piedi, studio e script di esportazione; i pesi vanno
  rifatti sul modello nuovo.
- **Rischi**: se dice sì alla mazza, il passo dopo è cuocere le texture ed esportare il GLB per Godot, poi mostrarlo
  nel gioco prima di dire «fatto». Se dice no, fermarsi: dopo dieci giri il limite del metodo da script è dichiarato.
  Se il saldo Higgsfield resta a 0 la generazione del personaggio non parte. Se sceglie di generare lui il modello
  altrove, chiedere il file GLB e ripartire dalla porta 2. Se Blender viene chiuso senza salvare, la scena
  `Test_Mazza` si ricostruisce lanciando `build_mace.py` oppure aprendo `mazza_test.blend`.
- **Cosa NON fare**: non spendere né caricare le immagini su un servizio senza il suo sì; non rifare il personaggio da
  script (il test della mazza vale solo per oggetti semplici); non fare scheletro, animazioni, esportazioni o render
  lunghi prima del sì sull'aspetto; non ritoccare il v1. Leggere prima la lezione in `docs/lezioni/`.
