# Che cosa non c'è, che cosa non è provato (26/12/2026)

## Nel gioco non c'è
| Che cosa | Perché |
|---|---|
| Partite a distanza, contro un amico o uno sconosciuto | Servono un server, account e controllo dei comportamenti: costi e regole in più. Prima si vede se il gioco piace. L'idea più leggera per dopo: una partita che si passa con un link |
| Classifiche | Chiedono account o i servizi di Apple e Google; senza controlli si riempiono di risultati falsi |
| Musica | Ci sono solo gli effetti sonori. Chi gioca a turni spesso ascolta altro |
| Altre lingue oltre a italiano e inglese | I testi sono tutti in un file, `src/testi.js`: aggiungerne una non tocca il resto |
| Salvataggi fra telefoni diversi | Il salvataggio resta sul telefono e nelle sue copie di sicurezza |
| Squadre di dadi diverse da scegliere | Era un'idea del primo brief. Al suo posto ci sono le facce forgiate: stessa varietà, e i due rivali restano sempre pari |

## Punti deboli che conosciamo già
- **L'inizio è facile.** Chi tocca sempre il numero più vistoso vince quasi sempre le prime tre terre di Prato e circa due volte su tre dalla quarta alla sesta; nelle ultime due non basta più (23 e 14 volte su 100). La seconda regione, Duna, ricomincia piano: le prime quattro terre si vincono allo stesso modo da 57 a 86 volte su 100, le altre no. È voluto, per imparare, ma chi è già bravo può annoiarsi: quando vince due volte di fila con almeno cinque paesi di scarto, il gioco glielo dice e gli apre con un tocco una partita contro il Capitano, il 5° avversario.
- **Nel Viaggio cominciare non pesa sempre uguale.** Comincia sempre chi gioca: contro i primi due avversari è un vantaggio, contro il 4°, il 6° e il 7° uno svantaggio, più piccolo contro il 3° (fra due computer uguali al rivale vero, chi comincia vince da 41 a 62 volte su 100). Due terre, Neve 4 e Sera 3, sono di sicuro più dure di quanto volevamo: 35 e 33 volte su 100. Altre sette sono sul filo: quattro forse troppo dure, tre forse troppo facili. I numeri sono in `misure.md`.
- **La Fucina si capisce poco prima di comprare.** Un revisore l'ha detto chiaro: aperto a tutti c'è già molto, e i 4,99 € la prima settimana non li pagherebbe.
- **«Condividi» non porta ancora da nessuna parte.** Il messaggio racconta il risultato, ma l'indirizzo da cui scaricare il gioco esiste solo dopo la pubblicazione: quel giorno si scrive in `src/editore.js` e compare da solo.
- **Col telefono coricato le caselle sono piccole.** Sette righe in uno schermo alto 300 punti danno caselle da 35 punti su un pieghevole chiuso stretto e lungo, 38 su un Android comune, 44 su un Pixel, da 35 a 51 su un pieghevole chiuso largo e corto (secondo quanto sono grandi le scritte scelte nel telefono): la misura consigliata per un dito è 48, che in piedi c'è quasi ovunque (da 48 a 58). Trascinare il dado resta comodo, perché conta la direzione e non il punto esatto; toccare la casella giusta un po' meno. La cura sarebbe una visuale diversa per lo schermo coricato: è un lavoro a parte. Sempre coricato, se il dado scelto ha cinque o sei facce forgiate (succede di rado: nella Fucina, o nel Viaggio a chi forgia quasi sempre lo stesso dado), sul tavolo i tasti che le spiegano sono alti 38 punti invece di 48, e la spiegazione può coprire un angolo del tavolo, a volte anche un dado del rivale, finché si legge. Con quattro facce o meno non succede, salvo che le scritte del telefono siano ingrandite.
- **A schermo diviso in due si gioca male.** Con due app una sopra l'altra le caselle scendono a 20-36 punti. Niente si copre e niente si rompe (nelle finestre più basse il menu si scorre col dito), ma toccare la casella giusta è difficile.
- **Contro la Leggenda la Duna è più facile** di Prato e Laguna, e la forza stimata non ne tiene conto.
- **Con la lampadina si prendono lo stesso tre stelle.** Chi nei rompicapo si fa indicare ogni passo finisce col minimo dei rotolamenti. Il foglio finale lo dice («Risolto… con aiuto» al posto di «Perfetto»), l'elenco dei rompicapo no. È una scelta, non un guasto: si può cambiare in «con l'aiuto, al massimo due stelle».
- **Il gioco si può leggere tutto.** Il codice sta in un repository pubblico, avversari e rompicapo compresi: oggi chi sa usare GitHub può avere senza pagare anche la parte da 4,99 €. Prima dell'uscita va reso privato, e lo può fare solo il titolare: spostare il gioco non basta, perché le versioni vecchie restano nella storia. Il rovescio: le prove automatiche sui telefoni simulati oggi sono gratuite perché è pubblico; da privato quelle gratuite bastano per circa quattro giri completi al mese.

## Non è ancora provato
| Che cosa | Che cosa sappiamo oggi |
|---|---|
| **Se diverte.** Nessuna persona ci ha ancora giocato | Le misure vengono da computer che giocano fra loro: dicono che è equilibrato e profondo, non che venga voglia di rifarne un'altra |
| Telefoni veri | Solo telefoni simulati, Android e iPhone, compreso un Android con lo schermo di un pieghevole largo e corto. Fluidità, calore, batteria e vibrazione si sentono solo in mano |
| Android fermi da anni | Serve Android 8 o più, con il motore web del telefono (Android System WebView) dalla versione 105 in su, uscita all'inizio di settembre 2022: di solito si aggiorna da solo dal Play Store. La più vecchia provata è la 109. Su un Android 11 simulato e mai aggiornato il gioco non parte: compare l'avviso con il collegamento per aggiornarlo. Quanti telefoni siano in questa condizione non lo so |
| Un iPad vero | Provato solo un iPad mini simulato, col tavolo 3D disegnato a metà finezza: a finezza piena il computer a noleggio che lo simula si blocca, e con lui la prova. A finezza piena ha girato soltanto una versione del 24 dicembre. Prima di spuntare «iPad» nella scheda Apple conviene aprirlo una volta su un iPad vero |
| Un acquisto vero | Provato solo con un negozio finto che risponde come i componenti veri |
| Il nome | Nessun gioco omonimo trovato nei due store; nessuno ha controllato i marchi registrati |
| L'inglese | Scritto con cura, ma mai riletto da una persona madrelingua |
| Tasse, contributi, condizioni d'uso, privacy | Bozze ragionate: serve un commercialista, e per i testi legali un professionista |

## La prova da fare per prima
Da cinque a dieci persone, 15 minuti ciascuna, senza spiegare niente. Si segnano tre cose:
1. hanno finito le lezioni da sole?
2. sanno dire perché hanno perso o vinto?
3. **hanno cominciato un'altra partita senza che nessuno glielo chiedesse?**

Se meno di metà ne comincia un'altra, prima di spendere un euro si cambia il gioco. La prima cosa da provare è un dado solo da muovere per turno, che è più semplice da vedere in testa. Se non basta, si riapre la scelta fra le idee di partenza.
