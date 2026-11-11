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

## Decisioni correnti (11/11/2026)

- Impugnatura della mazza come nel riferimento (testa dal lato del mignolo): il colpo è una pestata verso terra, non un colpo dall'alto sopra la testa.
- Quando la mazza appoggia a terra il vincolo `in_hand` è a 0 (mazza libera, ferma al millimetro); in aria è a 1 (segue la mano destra).
- Render finale Cycles a 16 campioni con denoise (circa 40 s a fotogramma su 4 core, senza GPU): a 48 campioni l'immagine è quasi identica e costa più del doppio.
- Anteprime Eevee a metà risoluzione: in Eevee il pavimento non può fare da «shadow catcher», quindi lì l'ombra a terra è una macchia morbida finta.

- Campana: grandezza piena (scala 1,00), appesa per l'anello a un braccio corto che esce dietro il telaio; inclinazione misurata sul riferimento (circa 28°).
- Testa: scala 1,12 (3,5 teste) ma più stretta (larghezza × 0,80). Le proporzioni si misurano in 3D o rispetto alla larghezza delle spalle, non a occhio su un ritaglio.
- Camera: 50 mm, 8° di lato, 7° dall'alto, a 7,85 m; tiene dentro il quadro mazza alzata e campana in tutti i 240 fotogrammi.
- Il file `campanaro.blend` si salva con Cycles come motore di render.

## Giri di revisione dello Step 7 (11/11/2026)

- Giro 1, difetti trovati accanto al riferimento: testa troppo larga, bocca assente, occhi piccoli, cinghie strette con fibbie piccole, testa della mazza piccola, colori più chiari del riferimento, campana e mazza tagliate dal quadro. Corretti.
- Giro 2: occhi diventati troppo grandi e strabici (ridotti e allontanati); campana prima staccata dal telaio, poi troppo piccola (riportata a grandezza piena e appesa al braccio dietro il telaio, viste di lato e da dietro senza intersezioni); testa rimpicciolita per errore di misura (rimessa a 3,5 teste e resa più stretta).
- Giro 3: blu, arancione e patina scuriti verso il riferimento (misurati sui pixel); 6 fotogrammi finali rifatti dal file definitivo.
- Differenze rimaste e dichiarate: campana più semplice (senza fasce sulla cupola, anello squadrato) e in parte coperta dalla testa da fermo; braccia lisce senza muscoli segnati; stivali più tondi; scollo della tunica non a V netta; niente rughe sulla fronte; disco dorato delle cuffie non visibile di fronte.
