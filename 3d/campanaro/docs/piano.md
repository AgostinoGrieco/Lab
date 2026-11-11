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
