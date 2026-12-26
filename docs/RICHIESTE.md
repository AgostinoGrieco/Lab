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

## Esito (11/11/2026)

Agostino ha respinto l'aspetto del personaggio (R-0011). Le voci R-0001…R-0008 e R-0010 restano senza approvazione:
il lavoro è fermo e non va ripreso senza una sua richiesta nuova.

## PASSAGGIO (11/11/2026)

- **Stato: rosso.** Personaggio respinto per l'aspetto. Lavoro fermo su sua indicazione.
- **Sintesi**: modello, materiali, scheletro (79 ossa), animazione di 240 fotogrammi, studio, esportazione GLB e suono
  sono nel ramo `claude/project-thread-nwjmec`, ultimo commit del lavoro `cab1243`. Tutto si ricostruisce con
  `blender -b -P 3d/campanaro/scripts/build.py -- --stage all`. Il test dei piedi passa. Il render finale Cycles è
  arrivato a 120 fotogrammi su 240 e non è nella repository; il video finale non esiste. La seconda revisione
  indipendente non è finita (limite settimanale di utilizzo). La pagina di consegna non è stata pubblicata.
- **Voci aperte**: nessuna in lavoro. R-0011 respinta; le altre restano «da mostrare» senza approvazione.
- **Rischi**: se si vuole riprovare, il modello va rifatto con un altro metodo (scolpito o generato dal disegno, con
  spesa da approvare); di questo lavoro si possono riusare scheletro, animazione, controllo dei piedi, studio e script
  di esportazione, ma i pesi vanno rifatti sul modello nuovo.
- **Cosa NON fare**: non riprendere il render, non rilanciare revisioni, non ritoccare ancora questo modello: altri
  giri di correzioni non cambiano il giudizio. Leggere prima la lezione in `docs/lezioni/`.

---

# Gioco di strategia per App Store e Play Store (dal 24/12/2026)

Messaggio di origine: thread del 24/12/2026 (`session_01CJXWCgy1VG59m6Rwn1UvSp`), parole testuali:
«Crea il miglior gioco di strategia che le persone possono scaricare dall'Apple Store o dal Play Store. Con la possibilità di guadagnare in qualche modo.»

Tre cose diverse in una frase, quindi tre voci. Progetto nuovo e separato dal Campanaro.

| Id | Parole testuali | Oggetto e cosa cambia | Controllo | Stato | Prova |
|---|---|---|---|---|---|
| R-0012 | «Crea il miglior gioco di strategia» | Gioco nuovo, originale, da giocare davvero. «Il migliore» non si può provare: al suo posto valgono misure scritte prima di costruire (vedi il brief) | Si gioca dall'inizio alla fine sul telefono; le soglie coi bot sono passate; revisore separato | da mostrare | `giochi/rollburg/`, commit `7c04616`; [gioco da provare](https://claude.ai/artifact/3wY9rQ3aHfhLcUF8YNNdVT); misure in `giochi/rollburg/docs/misure.md`; 1.058 controlli nel browser e 53 test, tutti passati; sette giri di controllo (tre grandi e quattro piccoli) fatti da programmi che non avevano scritto il gioco: all'ultimo grande sei su sei «si può mostrare», nessuno «pronto per gli store». «Il migliore» resta non dimostrato: nessuna persona ci ha ancora giocato |
| R-0013 | «che le persone possono scaricare dall'Apple Store o dal Play Store» | App vera per Android e iOS, più tutto il materiale che gli store chiedono. Non si pubblica niente senza il suo sì: servono i suoi account | Il file Android si installa; il progetto iOS si compila; elenco di ciò che manca e che può fare solo lui | da mostrare | App Android costruita e giocata su cinque Android simulati, uno con la forma del pieghevole largo e corto (su un sesto, un Android 11 mai aggiornato, compare l'avviso di aggiornarlo), progetto iOS compilato e aperto su iPhone, iPhone pieghevole e iPad mini simulati ([giro](https://github.com/AgostinoGrieco/Lab/actions/runs/51898293965)); materiale in `giochi/rollburg/store/`; che cosa può fare solo lui in `giochi/rollburg/docs/pubblicare.md`. Mancano telefoni veri, account, dati di chi pubblica |
| R-0014 | «Con la possibilità di guadagnare in qualche modo» | Letto come: chi pubblica il gioco guadagna. Non: chi gioca vince soldi veri (sarebbe gioco con vincite in denaro, vietato senza concessione) | Negozio nel gioco collegabile agli acquisti veri; nessun acquisto rende più forti; conti dei ricavi con le ipotesi scritte | da mostrare | Un solo acquisto da 4,99 €, collegato ai componenti veri degli store e provato con un negozio finto (`prove/acquisto.mjs`); chi compra non diventa più forte; conti e fonti in `giochi/rollburg/docs/guadagno.md`. Nessun acquisto vero è stato fatto |

Pagina di consegna, da commentare: https://claude.ai/artifact/7SnN3bF3VA9g7XFCTbu6S6

## Decisioni correnti (26/12/2026)

- Il nome «Rollburg», il codice `com.rollburg.app` e tutto l'aspetto sono provvisori: aspettano il suo sì.
- «Guadagnare» vuol dire: guadagna chi pubblica. Nessuna vincita in denaro per chi gioca.
- Un solo acquisto, mai pubblicità, monete, casse, attese o abbonamenti nella prima versione.
- Vince chi gioca meglio: nessun dado si tira, nessun acquisto rende più forti.
- Tecnica: JavaScript, three.js e Capacitor (`giochi/rollburg/docs/adr-0001-motore.md`).

## PASSAGGIO (26/12/2026)

- **Stato: giallo.** Il gioco è completo e provato da computer e su telefoni simulati. Mancano il suo sì su aspetto e nome, e la prova con le persone.
- **Sintesi**: `giochi/rollburg/` nel ramo `claude/blissful-pasteur-3msuv8`, commit del gioco `7c04616`. Cinque lezioni, otto avversari, 40 terre, 150 rompicapo, sfida del giorno, partita in due. App Android e progetto iOS, testi, immagini, privacy e condizioni in italiano e inglese. Prove: `npm test`, `npm run build && npm run prove` (circa 20 minuti), `node strumenti/misure.js` e `node strumenti/scala.js`; telefoni simulati con il lavoro `rollburg.yml`. Punti deboli dichiarati in `giochi/rollburg/docs/cosa-manca.md`.
- **Voci aperte**: R-0012, R-0013 e R-0014 «da mostrare». La domanda che aspetta risposta è una sola: aspetto e nome vanno bene così?
- **Rischi**: la repository è pubblica e il codice si legge tutto; se il gioco si vende va resa privata, e lo può fare solo il titolare: spostare il gioco non basta, le versioni vecchie restano nella storia. Da privata le prove automatiche hanno una quota gratuita, circa quattro giri completi al mese. Se l'aspetto non piace, prima si riapre la porta dell'aspetto e poi si tocca il resto. Se meno di metà di chi prova comincia da sola una seconda partita, si cambia il gioco prima di spendere: per primo un dado solo da muovere per turno; se non basta, si riapre la scelta fra le idee.
- **Cosa NON fare**: non aprire account, non pubblicare, non spendere crediti senza un suo sì. Non cambiare `com.rollburg.app` dopo la prima pubblicazione. Non cambiare regole, avversari o terre senza rifare le misure: rompicapo, sfide e terre in parità valgono solo per le regole di adesso (`REGOLE = 2`).
