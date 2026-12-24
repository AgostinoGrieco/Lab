# Dal gioco pronto agli store — chi fa che cosa

Regole controllate il 24/12/2026 sulle pagine ufficiali. Prima di ogni passo conviene rileggerle: cambiano spesso.

## Prima di aprire qualunque account
1. **Scegliere l'indirizzo che diventerà pubblico.** Chi guadagna con un'app è considerato commerciante. Google mostra l'indirizzo completo già oggi; dal 1° marzo 2027 anche il telefono, in tutto il mondo ([regola](https://support.google.com/googleplay/android-developer/answer/17594752?hl=en)). Google non accetta caselle postali, Apple nell'Unione Europea sì.
2. **Sentire un commercialista** su partita IVA e INPS (vedi `guadagno.md`).
3. **Decidere nome e codice dell'app.** Il codice provvisorio è `com.rollburg.app`: dopo la prima pubblicazione non si cambia più. Il nome è libero nei due store al 24/12/2026, ma nessuno ha controllato i marchi registrati.

## Android (Google Play)
| Passo | Chi | Tempo |
|---|---|---|
| Aprire l'account: 25 $ una volta, documento, prova di indirizzo degli ultimi 90 giorni, un telefono Android vero | solo il titolare | qualche giorno di controlli |
| Creare la chiave di caricamento e conservarla in due posti sicuri, mai in una repository pubblica | insieme | 10 minuti |
| Mettere online privacy e condizioni (`store/privacy.md`, `store/termini.md`) con i dati veri | insieme | un'ora |
| Creare la scheda: testi, icona, immagini, questionari (`store/`) | l'agente prepara, il titolare conferma | mezza giornata |
| Creare l'acquisto `gioco_completo` a 4,99 € e provarlo con un account di prova | insieme | un'ora |
| **Prova chiusa: almeno 12 persone iscritte per 14 giorni di fila** ([regola](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)); meglio trovarne 20 | il titolare le trova, l'agente corregge | 2 settimane |
| Chiedere l'accesso alla pubblicazione | il titolare | fino a 7 giorni |
| Uscita | solo con il sì del titolare | |

In tutto almeno un mese dalla prima versione in prova. Un gioco uscito senza prezzo non può più diventare a pagamento; gli acquisti invece si possono aggiungere dopo.

Pubblico da dichiarare: dai 13 anni in su. La grafica è colorata: se si dichiarano bambini scattano le regole per le famiglie.

## iPhone e iPad (App Store)
| Passo | Chi | Tempo |
|---|---|---|
| Account Apple: 99 $ l'anno, nome e cognome legali compaiono come venditore | solo il titolare | 1-2 giorni |
| Chiedere subito lo [Small Business Program](https://developer.apple.com/app-store/small-business-program/): commissione 15% invece di 26% | il titolare | parte 15 giorni dopo la fine del mese dell'approvazione |
| Firmare il contratto per le app a pagamento, con conto bancario | il titolare | qualche giorno |
| Compilare il gioco su un Mac: basta quello a noleggio di GitHub, senza comprarlo | l'agente | un'ora, la prima volta di più |
| Prova su un iPhone vero con TestFlight | il titolare | qualche giorno |
| Invio alla revisione | con il sì del titolare | 9 volte su 10 entro 48 ore |

Conviene partire da Android, che costa poco, e pagare Apple quando si vede che chi prova torna a giocare. Il contro: compra chi ha l'iPhone, circa tre volte più spesso.

## Date che contano nel 2027
- 1° febbraio: dichiarazione di commerciante per tutti gli account Google.
- 1° marzo: indirizzo e telefono pubblici su Google Play.
- Aprile: Xcode 27 per l'App Store (il progetto è già a posto) e immagini anche per l'iPhone pieghevole (si rifanno con un comando, vedi sotto).
- Agosto: Android 17 e regole per pieghevoli e schermi grandi (il gioco si adatta già a tutte le forme).

## Immagini e filmato per le schede
In `store/immagini` ci sono icona, grafica in evidenza e otto schermate per Google Play, in italiano e in inglese. Le altre misure pesano troppo per stare qui e si rifanno col gioco vero (serve Playwright):
```
npm run build
node strumenti/vetrina/schermate.cjs <cartella> telefono,tablet,medio,iphone,ipad,duo,duoaperto it,en
node strumenti/vetrina/grafica.cjs <cartella>
node strumenti/vetrina/filmato.cjs <cartella> it
node strumenti/vetrina/filmato.cjs <cartella> it unisci
```
Obbligatorie per Apple: `medio` (iPhone) e `ipad`. Obbligatorie da aprile 2027: `duo` e `duoaperto`. Il filmato dura meno di 30 secondi, come chiede l'App Store; Google Play vuole invece il collegamento a un video su YouTube, ed è facoltativo.

## Prima di ogni invio
```
npm ci
npm test
npm run app
```
Poi si apre `android/` con Gradle (`bundleRelease`) e `ios/` con Xcode. Numero di versione: `package.json`, `android/app/build.gradle` e il progetto iOS devono dire la stessa cosa.
