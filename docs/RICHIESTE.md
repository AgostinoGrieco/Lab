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
| R-0001 | «STEP 1 – PLAN (write it before building)… Proportions in "heads"… List every part… Joint plan» | Piano scritto prima di costruire | Il file esiste, con teste, parti e giunture | in lavoro | `3d/campanaro/docs/piano.md` |
| R-0002 | «Build from primitives with Subdivision Surface (level 2)… At least three edge loops around every joint… Body as one mesh; clothes, belt, straps, headphones, bell, frame and mace as separate objects… Bell: hollow lathe shape (Screw modifier) with a jagged crack… mace head = icosphere with flat shading» | Modello | Elenco oggetti e modificatori stampato dal file; conteggio anelli alle giunture; render grigio | aperta | |
| R-0003 | «Saturated flat colors matching the reference… Skin: warm peach with light subsurface. Gold: metallic, slightly worn, with green patina from a noise texture mask on the bell and mace. Fabric with subtle noise; leather darker at the edges» | Materiali | Fotogrammi di controllo accanto al riferimento | aperta | |
| R-0004 | «Armature with spine, neck, head, jaw, clavicles, arms, 3 bones per finger, legs, feet, plus bones for mustache tips, brows, the bell (secondary) and the mace (child of the right hand with a switchable constraint). IK for legs and arms with pole targets; FK for the spine and fingers; one "curl" slider per hand. Automatic weights, then fix bad weights at the shoulders, elbows, knees and belt. Test extreme poses and show me renders of them. Name all controls clearly and color them by side» | Rig | Elenco ossa stampato; render delle pose estreme | aperta | |
| R-0005 | «8 seconds, 30 fps, 240 frames… Idle breathing, glancing sideways… Lifts the mace and hits the ground… bell swings and rings… Proud pose, mustache twitch, back to idle. Block the key poses first and show me the blocking, then polish the curves… Feet must never slide or go through the floor: check every frame» | Animazione | Tavola del blocking; rapporto del controllo piedi su 240 fotogrammi | aperta | |
| R-0006 | «Light grey studio background like the reference, soft three-point lighting, gentle shadow on the floor. Camera at a slight 3/4 angle, lens around 50 mm. Output 1080×1920 vertical. Render with Eevee first for previews, Cycles for the final» | Studio, camera, render | Proprietà del file video (1080×1920, 30 fps, 240 fotogrammi) | aperta | |
| R-0007 | «Before the full render, render 6 check frames as PNG, look at them next to the reference and list what's wrong… Fix and repeat until it matches. Do not say it's finished until you've shown me the final check frames and the test output» | Giro di revisione | Tavola dei 6 fotogrammi accanto al riferimento per ogni giro, con lista difetti | aperta | |
| R-0008 | «UPDATES: a one-line plan before each step, short updates, a final recap with the file paths (.blend, renders, video)» | Aggiornamenti e riepilogo | Riepilogo finale con i percorsi | aperta | |
