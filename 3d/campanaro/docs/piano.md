# Campanaro: piano di lavoro (Step 1)

Personaggio originale costruito dal riferimento `riferimenti/reference.png`
(sha256 `3132e846…cb3f2`). Lo stile "unità da gioco mobile" è descritto a parole:
forme tozze, colori piatti e saturi, sagoma leggibile da lontano.
Blender 4.2 LTS, tutto generato da Python (`scripts/build.py` ricostruisce il file da zero).

## 1. Proporzioni (in teste)

Testa = 0,50 m. Altezza totale 1,75 m = **3,5 teste**. Fronte verso −Y, sinistra del personaggio = +X.

| Punto | Altezza (m) | Teste |
|---|---|---|
| Pavimento | 0,00 | 0 |
| Cima stivali | 0,33 | 0,65 |
| Ginocchio | 0,42 | 0,85 |
| Orlo della tunica | 0,52 | 1,05 |
| Cintura (centro) | 0,86 | 1,7 |
| Bordo alto del grembiule | 1,05 | 2,1 |
| Ascelle | 1,22 | 2,45 |
| Mento | 1,28 | 2,55 (la testa affonda nelle spalle) |
| Cima delle spalle | 1,42 | 2,85 |
| Cima della testa | 1,75 | 3,5 |
| Cima della campana | 2,25 | 4,5 |

Larghezze: spalle (deltoidi) 1,45 m = 2,9 teste; torace 0,80; cintura 0,76; testa 0,45;
braccio 0,34 di diametro (grosso quasi come la testa); mano 0,30; piedi lunghi 0,42,
distanti 0,84 fra i centri. Gambe corte: 0,50 m dal cavallo a terra.
Campana: lunga 1,15, bocca 0,85 di diametro. Testa della mazza: 0,42 di diametro.

## 2. Parti (oggetti separati) e costruzione

| Oggetto | Costruzione |
|---|---|
| `Body` (corpo, mesh unica) | Tubi ad anelli uniti: tronco a 16 lati, braccia a 8 dai fori laterali, gambe a 12 dal bacino, testa chiusa con griglia 4×4. Subdivision 2. Finisce dentro guanti e stivali (niente pelle nascosta). |
| `Tunic` | Copia del tronco spinta in fuori + gonna svasata. Solidify + Subdivision 2. Bordi strappati con crease. |
| `Apron` | Fascia sul ventre + telo frontale con spacco e cuciture. Solidify + Subdivision 2. |
| `Belt`, `Buckle` | Anello a sezione rettangolare sul profilo del tronco; fibbia = cornice + ardiglione. Bevel + Subdivision. |
| `Straps` (2) + fibbie e rivetti | Nastri piani + Shrinkwrap sul corpo + Solidify + Subdivision. Rivetti = sfere UV. |
| `Bandages` braccia e stinchi | Tubi ad anelli a gradini sul profilo degli arti. Subdivision 2. |
| `Glove.L/.R` | Palmo a scatola + 5 dita estruse (3 falangi) + polsino. Subdivision 2. |
| `Boot.L/.R` | Tubo piegato gambale→punta + suola + risvolto. Subdivision 2. |
| `Eye`, `Pupil`, `Highlight`, `Lid` (L/R) | Sfere UV; pupilla scura e riflesso bianco. |
| `Brow.L/.R`, `Nose`, `Mustache` | Mesh sagomate: capsule piegate, sfera con narici, tubi a manubrio con punta arricciata. Subdivision 2. |
| `Headphones` | Coppe = profilo + Screw; archetto = arco a nastro. Subdivision 2. |
| `Bell` | Profilo cavo + **Screw** 360° + Subdivision 2 + **Boolean** con cuneo a zig-zag (crepa). Battaglio a parte. |
| `Frame` | Montanti e traverse = cubi con Bevel; cappucci dorati; cinghie. |
| `Mace` | Manico a profilo + Screw; testa = **icosfera** con ombreggiatura piatta. |
| `Studio` | Pavimento con fondale curvo, 3 luci ad area, camera 50 mm. |

## 3. Giunture

Almeno 3 anelli di bordi per ogni giuntura che piega:

- Spalle (3 anelli sul deltoide), gomiti (3), polsi (3, sotto il polsino)
- Dita: 3 anelli per ogni nocca, 3 falangi per dito (pollice compreso)
- Anche (3 all'attacco coscia), ginocchia (3), caviglie (3 nello stivale)
- Colonna: 3 ossa, anelli fitti fra bacino e torace; collo (3)
- Mandibola: piega a 3 anelli alla bocca; l'interno scuro si apre con l'osso
- Baffi: 2 ossa per lato (base e punta)

## 4. Rig (riassunto)

Radice → bacino → colonna (3) → collo → testa → mandibola; clavicole; braccia e gambe in IK
con bersagli polo; colonna e dita in FK; cursore `curl` per mano; ossa per punte dei baffi,
sopracciglia, occhi, palpebre, campana, battaglio; mazza con vincolo Child Of spegnibile.
Controlli colorati: sinistra blu, destra rosso, centro giallo.

## 5. Palette (dal riferimento)

| Parte | HEX |
|---|---|
| Fondo | `#E2E3E4` |
| Pelle / ombra / guance / naso | `#F2A878` / `#D98A5E` / `#F08A66` / `#F47C5C` |
| Blu tunica e cuffie | `#2350E0` |
| Arancio grembiule | `#E8761F` |
| Cuoio cintura / cinghie | `#5A3528` / `#884F39` |
| Oro / oro chiaro / oro scuro | `#F2B632` / `#FDD14A` / `#C17426` |
| Patina verde | `#7FB89A` |
| Bende | `#F6E7C8` |
| Guanti / stivali / suola | `#6B3A26` / `#8D4A2B` / `#5E3021` |
| Baffi e sopracciglia | `#6E4532` |
| Legno del manico | `#D9822F` |

## 6. Animazione (240 fotogrammi, 30 fps)

1. 1–75: respiro, sguardo di lato (la posa del riferimento)
2. 76–165: carica, mazza su, colpo a terra (impatto al 118), schiacciamento e assestamento; la campana oscilla in ritardo
3. 166–240: posa fiera, scatto dei baffi, ritorno alla posa iniziale

## 7. Controlli prima di dire "finito"

- 6 fotogrammi di controllo accanto al riferimento, con la lista dei difetti e le correzioni
- Pose estreme del rig
- Controllo di ogni fotogramma: piedi fermi e sopra il pavimento, mazza mai sotto il pavimento

## 8. Com'è stato costruito davvero (aggiornato l'11/11/2026 dopo i giri di revisione)

Le sezioni 1-7 sono il piano scritto prima di costruire e restano com'erano. Qui sotto quello che è cambiato strada facendo.

- **Palette usata nei materiali** (`scripts/materials.py`). I colori di base sono più scuri di quelli del piano perché luci e gradienti li schiariscono: così i colori *misurati sui pixel del render* cadono vicino a quelli del riferimento. Pelle `#EDA276`, blu `#1B46CC`, arancio `#DB6C19`, cintura `#5A3022`, cinghie `#84452D`, oro `#CC861C` (metallico 0,62), patina `#3F6E5A`, bende `#F6E7C8`, guanti `#6B3A26`, stivali `#8D4A2B`, suola `#5E3021`, baffi `#5C3824`, legno del manico `#D9822F`, legno del telaio `#8C4A2C`.
- **Screw**: solo la campana usa il modificatore Screw (come chiesto). Coppe delle cuffie, manico della mazza e battaglio sono profili fatti ruotare dallo script (`kit.lathe`), perché hanno più materiali e pieghe marcate.
- **Corpo sotto i vestiti**: il corpo resta una mesh unica, ma le parti coperte (busto sotto la tunica, ginocchio sotto la benda, gamba e piede dentro lo stivale) sono nascoste con un modificatore Mask, per non farle spuntare dai vestiti.
- **Anelli alle giunture**: tre o più per giuntura sul corpo; la tunica, che è la parte che si vede piegare sul busto, ha tre file di bordi attorno a ogni giuntura della schiena.
- **Subdivision**: livello 2 su tutte le parti organiche. Fibbie, telaio, rivetti e cuciture usano Bevel; la testa della mazza resta a facce piatte.
- **Campana**: alta 1,0 m, cima a 2,02 m (corona fino a 2,2 m), inclinata di circa 28°. È appesa per la corona a un braccio che sale dal telaio, così può oscillare. La crepa è un cuneo a zig-zag largo da 4 a 12 cm tolto con Boolean.
- **Telaio**: due montanti corti dietro la testa (fino a 1,9 m), due laterali, due traverse, cappucci dorati.
- **Luci**: tre punti (Key 730 W, Fill 150 W, Rim 700 W) più una luce morbida dall'alto (Top 380 W). Key e Rim illuminano solo il personaggio; l'ombra a terra la fanno Top e Fill, così resta piccola e leggera. In tutto sono quattro luci.
- **Fondo**: il render ha il fondo trasparente e viene composto sopra un grigio piatto (`#E2E3E4`); il pavimento raccoglie solo l'ombra. Così non resta nessuna riga all'orizzonte.
- **Camera**: 50 mm, 8° di lato, 7° dall'alto, a 7,95 m. È larga perché nel formato verticale devono starci la mazza alzata di lato e la campana.
- **Animazione**: il colpo è una pestata verso terra (impugnatura rovescia come nel riferimento). Campana, battaglio e testa della mazza hanno un moto secondario calcolato con una molla smorzata; il suono è sintetizzato da `scripts/make_audio.py` sugli stessi fotogrammi.
- **Uso in un gioco**: `scripts/export_glb.py` applica i modificatori a livello 1, crea le mappe UV e scrive `export/campanaro.glb` (scheletro, pesi e animazione inclusi, materiali a colore pieno).
