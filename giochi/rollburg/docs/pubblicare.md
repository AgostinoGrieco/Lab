# Dal gioco pronto agli store — chi fa che cosa

Regole controllate il 24/12/2026 sulle pagine ufficiali (quelle su dati pubblici, casella postale e app fuori dagli store, il 25/12). Prima di ogni passo conviene rileggerle: cambiano spesso.

Per sapere a che punto siamo: `npm run pronto`. Elenca che cosa è pronto e che cosa manca, senza pubblicare niente.

## Prima di aprire qualunque account
1. **Scegliere l'indirizzo che diventerà pubblico.** Google fa vedere a chiunque nome e cognome legali, paese ed email di chi pubblica, anche se l'app è del tutto gratis. Chi guadagna con un'app è considerato commerciante, e allora si vede **già oggi anche il suo indirizzo completo** ([pagina ufficiale](https://support.google.com/googleplay/android-developer/answer/13628312?hl=it)). Dal 1° marzo 2027 si vedrà anche il telefono, in tutto il mondo ([regola](https://support.google.com/googleplay/android-developer/answer/17594752?hl=en)). Google non accetta una casella postale ([profilo pagamenti](https://support.google.com/paymentscenter/answer/7161426?hl=it)) e chiede un documento recente con quell'indirizzo sopra: chi non vuole usare quello di casa deve averne un altro vero (una sede, uno studio che offre la domiciliazione) prima di aprire l'account. Apple nell'Unione Europea può mostrare anche una casella postale.
   Apple chiede la stessa dichiarazione di commerciante per vendere nell'Unione Europea: senza, l'app non compare in Italia.
2. **Sentire un commercialista** su partita IVA e INPS (vedi `guadagno.md`).
3. **Rendere privato il repository.** Oggi il codice è pubblico, parte da 4,99 € compresa. Spostare solo il gioco non basta: le versioni vecchie restano nella storia. Lo fa solo il titolare, dalle impostazioni di GitHub (vedi `guadagno.md` per che cosa cambia nelle prove automatiche).
4. **Decidere nome e codice dell'app.** Il codice provvisorio è `com.rollburg.app`: dopo la prima pubblicazione non si cambia più. Il nome è libero nei due store al 24/12/2026, ma nessuno ha controllato i marchi registrati.

## Dati di chi pubblica (vale per tutti e due gli store)
1. Riempire le parti fra parentesi quadre in `store/privacy.md` e `store/termini.md`.
2. Mettere le due pagine a un indirizzo web fisso. In cima alla privacy va l'email di assistenza: così la stessa pagina vale anche come **pagina di assistenza**, che Apple chiede per forza.
3. Scrivere nome, email e i due indirizzi in `src/editore.js`: compaiono nel gioco, in «Privacy e licenze». Apple vuole il collegamento alla privacy anche dentro l'app (regola 5.1.1).
4. Lanciare `npm run pronto`: finché un campo è vuoto lo segnala.

## Android (Google Play)
| Passo | Chi | Tempo |
|---|---|---|
| Aprire l'account: 25 $ una volta, documento, prova di indirizzo degli ultimi 90 giorni, un telefono Android vero | solo il titolare | qualche giorno di controlli |
| Creare la chiave di caricamento e conservarla in due posti sicuri, mai in una repository pubblica | insieme | 10 minuti |
| Riempire i dati di chi pubblica (vedi sopra) | insieme | un'ora |
| Creare la scheda: testi, icona, immagini, questionari (`store/`) | l'agente prepara, il titolare conferma | mezza giornata |
| Controllare in Play Console se per la commissione del 15% serve ancora iscriversi ([regola](https://support.google.com/googleplay/android-developer/answer/10632485)): le tariffe europee sono cambiate a giugno 2026 | il titolare | 10 minuti |
| Creare l'acquisto `gioco_completo` a 4,99 € e provarlo con un account di prova: pagamento, annullo, «Ho già comprato», rimborso | insieme | un'ora |
| **Prova chiusa: almeno 12 persone iscritte per 14 giorni di fila** ([regola](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)); meglio trovarne 20. Vale solo per gli account personali aperti dopo il 13/11/2023 | il titolare le trova, l'agente corregge | 2 settimane |
| Chiedere l'accesso alla pubblicazione | il titolare | fino a 7 giorni |
| Uscita | solo con il sì del titolare | |

In tutto almeno un mese dalla prima versione in prova. Un gioco uscito senza prezzo non può più diventare a pagamento; gli acquisti invece si possono aggiungere dopo.

Pubblico da dichiarare: dai 13 anni in su. La grafica è colorata: se si dichiarano bambini scattano le regole per le famiglie.

## iPhone e iPad (App Store)
| Passo | Chi | Tempo |
|---|---|---|
| Account Apple: 99 $ l'anno, nome e cognome legali compaiono come venditore | solo il titolare | di solito 1-2 giorni, a volte settimane |
| Chiedere subito lo [Small Business Program](https://developer.apple.com/app-store/small-business-program/): commissione 15% invece di 26% | il titolare | parte 15 giorni dopo la fine del mese dell'approvazione |
| Dichiararsi commerciante per l'Unione Europea, con i dati pubblici | il titolare | un'ora |
| Firmare il contratto per le app a pagamento, con conto bancario | il titolare | qualche giorno |
| Compilare il gioco su un Mac: basta quello a noleggio di GitHub, senza comprarlo | l'agente | un'ora, la prima volta di più |
| Prova su un iPhone vero con TestFlight | il titolare | qualche giorno |
| Invio alla revisione | con il sì del titolare | 9 volte su 10 entro 48 ore ([Apple](https://developer.apple.com/distribute/app-review/)) |

Conviene partire da Android, che costa poco, e pagare Apple quando si vede che chi prova torna a giocare. Il contro: compra chi ha l'iPhone, circa tre volte più spesso. Android per primo è una prova che costa poco, non la strada per guadagnare.

## Date che contano nel 2027
- 1° febbraio: dichiarazione di commerciante per tutti gli account Google.
- 1° marzo: su Google Play diventa pubblico anche il telefono di chi guadagna con un'app (l'indirizzo lo è già oggi).
- Da gennaio, un paese alla volta: Android mette ostacoli alle app installate **fuori dagli store** da chi non si è fatto riconoscere da Google ([annuncio del 19/11/2026](https://developer.android.com/blog/posts/android-developer-verification-2027)). Il file di prova da mandare agli amici è proprio così: conviene farlo provare presto.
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
npm run pronto
npm run app
```
Poi si apre `android/` con Gradle (`./gradlew bundleRelease`) e `ios/` con Xcode.

**Versione.** `package.json`, `android/app/build.gradle` e il progetto iOS devono dire la stessa cosa (lo controlla `npm run pronto`). A ogni invio va aumentato anche il numero interno: `versionCode` su Android, `CURRENT_PROJECT_VERSION` su iPhone. Gli store rifiutano un numero già usato.

**Firma Android.** Si crea una volta la chiave di caricamento:
```
keytool -genkeypair -v -keystore caricamento.jks -alias caricamento -keyalg RSA -keysize 2048 -validity 10000
```
Poi si scrive `android/firma.properties`, che resta solo sul computer:
```
file=/percorso/di/caricamento.jks
chiave=caricamento
password=...
```
Da lì in poi `bundleRelease` firma da solo. Il file e la chiave sono esclusi dalla repository: non vanno mai aggiunti. La chiave finale la custodisce Google; se si perde quella di caricamento si può chiedere di cambiarla ([regola](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en)).

**Prova su un Android acceso, vero o simulato:** `node strumenti/telefono/prova-android.mjs <file apk> <cartella per le foto>` apre il gioco, gioca una partita, gira il telefono, ingrandisce le scritte, chiude e riapre. Le stesse prove, anche su iPhone e iPad simulati, partono da sole su GitHub a ogni cambio del gioco.
