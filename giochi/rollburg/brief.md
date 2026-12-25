# Rollburg — brief (v2, 24/12/2026: regole 5-7 completate dopo le misure)

Nome provvisorio: «Rollburg» (libero su App Store e Google Play il 24/12/2026, nessun marchio trovato con una ricerca web; la verifica legale non è fatta).
Voci del registro: R-0012 (il gioco), R-0013 (store), R-0014 (guadagno).

## In una frase
Dadi senza fortuna. Il dado si muove rotolando: il numero che resta sopra diventa il tuo paese, e i suoi punti diventano case.

## Uso e misura vera
- Telefono in verticale, una mano, partite da 3-5 minuti, senza internet, senza account.
- Forme da provare, in punti: 360×640, 412×915, 475×751 (pieghevole chiuso, largo e corto: 0,633), 704×933 (lo stesso aperto: 0,755), 768×1024 (tablet, 3:4). `npm test` controlla che le prove le usino davvero.
- Prima consegna: pagina da giocare nel browser. Poi app Android e progetto iOS con lo stesso codice.

## Focus (una cosa sola)
Capire in dieci secondi che il numero sopra il dado conta, e scoprire dopo dieci partite che si può pensare tre rotolamenti avanti.

## Regole bloccate
1. Tre dadi a testa (due nelle prime terre del Viaggio). A turno, fino a tre rotolamenti con i dadi che vuoi, su caselle vicine (niente diagonali). Chi comincia ne ha quattro, solo al primo turno.
2. Dove il dado si ferma nasce un paese grande quanto il numero sopra.
3. Un paese o un dado rivale si batte solo con un numero più alto. Eccezione: l'1 batte il 6.
4. Il dado battuto torna alla sua riga di casa.
5. Vince chi ha più paesi alla fine dei giri (dodici nelle partite libere, da otto a dodici nel Viaggio); a pari paesi vince chi ha cominciato. Il caso non c'è mai: la posizione di partenza è uguale per tutti e due.
6. Terre: l'acqua non si attraversa; una città vale tre paesi e ha le mura (si difende come un numero in più); un paese libero si prende come gli altri.
7. Simboli delle facce forgiate (Viaggio, Fucina e partite libere coi dadi forgiati): mura = il paese si difende come un numero in più; vento = un rotolamento in regalo, solo sui propri paesi e una volta a turno; gli altri sei sono descritti nel gioco. Nessuna faccia si compra: si forgiano vincendo, e il rivale ne ha sempre altrettante. Vento, spia e martello compaiono nelle regioni e nella Fucina del gioco completo (precisato il 24/12/2026 dopo la terza revisione).

## Libero
Terreni, facce speciali, modalità, colori, suoni, testi, prezzi.

## Vietato
Pagare per vincere, casse a sorpresa, energia, attese, serie che puniscono chi salta, pubblicità forzata, dati personali raccolti, spese o pubblicazioni senza un sì esplicito.

## Soglie, scritte prima delle misure definitive
Misure con computer che giocano da soli, a lati scambiati. Una soglia è passata solo se tutto l'intervallo al 95% sta dalla parte giusta, salvo dove è scritto «media».

| Che cosa | Soglia |
|---|---|
| Chi comincia vince | fra 46% e 54% (media, almeno 2.000 partite) |
| Pareggi | 0 (spareggio scritto nelle regole) |
| Ogni livello del computer batte quello sotto | almeno 60% |
| Trucchi semplici (copiare, un dado solo, solo numeri alti, mai attaccare, attaccare sempre) contro il livello medio | sotto 20% |
| Paesi strappati al rivale in una partita | almeno 8 |
| Sorpassi in una partita | almeno 0,8 |
| Chi è sotto a due terzi e poi vince | fra 20% e 40% |
| Ogni numero del dado usato | fra 8% e 30% degli arrivi |
| ~~Squadre di dadi diverse~~ | tolta il 24/12: le squadre non ci sono più. Al loro posto ci sono le facce forgiate, sempre in numero pari per i due giocatori |
| Seguire solo i numeri che il gioco accende (aggiunta dopo la revisione) | sotto 20% dal 5° avversario in su: ai primi quattro l'aiuto può bastare, sono fatti per imparare |
| Le 40 terre del Viaggio a parità di forza (aggiunta dopo la revisione) | ognuna fra 40% e 60%, sia al primo viaggio sia ricominciando |
| Rompicapo | tutti risolti dal risolutore, con il minimo di mosse dichiarato |
| Tempo di risposta del computer | sotto 1,5 secondi a mossa su questa macchina rallentata 4 volte |

## Definizione di finito
- Si gioca dall'inizio alla fine su tutte le forme elencate; nessun testo tagliato; tocco di almeno 48 dp; contrasto di almeno 4,5:1.
- Test automatici verdi: regole, computer, rompicapo, salvataggi, percorsi principali nel browser.
- APK che si installa, pacchetto per Google Play che si costruisce, progetto iOS pronto da compilare.
- Icona, schermate, testi store in italiano e inglese, privacy, conti dei ricavi con le ipotesi.
- Revisione di chi non ha fatto il lavoro; elenco di ciò che non è fatto.

## Porta di approvazione
La prima versione giocabile è la porta: l'aspetto e il nome li decide il titolare. Prima del suo sì non si pubblica e non si spende niente.

## Crediti stimati
Zero. Grafica, suoni e icona nascono dal codice.

## Che cosa questo metodo non può dare
- Personaggi disegnati a mano, volti, scene illustrate: qui lo stile è un gioco da tavolo di ceramica e legno, fatto di forme semplici.
- La certezza che piaccia: i computer misurano equilibrio e profondità, non il divertimento. Quello lo dicono solo le persone.
- Download: senza pubblicità la maggior parte dei giochi nuovi resta sotto le mille installazioni.
