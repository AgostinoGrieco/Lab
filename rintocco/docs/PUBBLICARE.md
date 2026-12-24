# Pubblicare Rintocco

Regole lette sulle pagine ufficiali il 23 dicembre 2026. Cambiano spesso: prima di inviare, ricontrolla i link.

## Quanto costa e quanto ci vuole

| | Google Play | App Store |
|---|---|---|
| Costo | [25 dollari, una volta sola](https://support.google.com/googleplay/android-developer/answer/6112435) | [99 dollari all'anno](https://developer.apple.com/programs/enroll/) |
| Serve | Documento d'identità, carta non prepagata, [un telefono Android vero con Android 10 o più](https://support.google.com/googleplay/android-developer/answer/14316361) | Account Apple con verifica in due passaggi, [un Mac con macOS 26.6 e Xcode 27](https://developer.apple.com/xcode/system-requirements) oppure un Mac in affitto online |
| Tempo minimo | [Almeno 12 persone che provano il gioco per 14 giorni di fila](https://support.google.com/googleplay/android-developer/answer/14151465), poi la revisione. Vale per gli account personali aperti dopo il 13 novembre 2023 | Nessun numero minimo di prove. [Il 90% delle revisioni finisce entro 48 ore](https://developer.apple.com/distribute/app-review/) |
| Nome visibile a tutti | [Nome e cognome, paese ed email](https://support.google.com/googleplay/android-developer/answer/13628312) | [Nome e cognome](https://developer.apple.com/programs/enroll/) |

Se un giorno il gioco diventa a pagamento o mette acquisti o pubblicità, Google mostra anche l'indirizzo di casa.

## Cosa c'è già

| Cosa | Dove |
|---|---|
| Testi della scheda, in italiano e inglese | `store/listing/` |
| Icona e fascia per Google Play | `store/play-icon-512.png`, `store/feature-graphic.jpg` |
| Schermate per Google Play (1080×1920) | `store/shots/play/` |
| Schermate per iPhone grande (1320×2868) e medio (1206×2622) | `store/shots/apple/`, `store/shots/apple-medium/` |
| Informativa sulla privacy, da leggere nel gioco e sul web | `src/ui/privacy.ts`, `docs/privacy/index.html` |
| Progetto Android | `android/` |
| Progetto iPhone | `ios/` |

## 1. Prima di tutto

Prepara il computer, una volta sola: installa [Node 24](https://nodejs.org) e, per l'app Android, [Android Studio](https://developer.android.com/studio), che porta con sé Java e gli strumenti di Android. Poi, nella cartella `rintocco`:

```bash
npm ci
```

Tutti i comandi di questa guida si danno da quella cartella.

1. **Il nome.** Sull'App Store non ho trovato un gioco che si chiama Rintocco, ma non è una ricerca sui marchi registrati. Puoi farla gratis su [TMview](https://www.tmdn.org/tmview/).
2. **Il codice dell'app** è `app.rintocco.game`. Dopo il primo invio [non si può più cambiare né riusare](https://support.google.com/googleplay/android-developer/answer/9859152).
3. **La privacy** va mostrata in due posti, anche se il gioco non raccoglie dati: dentro l'app (c'è già, in Impostazioni) e su un indirizzo pubblico. Apri `publisher.json`, scrivi il nome e l'email da mostrare, poi rifai la pagina:

```bash
node tools/privacy.mjs
```

   Metti online `docs/privacy/index.html` e scrivi il suo indirizzo in `publisher.json`, alla voce `privacyUrl`: così l'app mostra anche il link.
4. **Controlla che non manchi niente.** Questo comando elenca ciò che resta da fare prima dell'invio:

```bash
npm run ready
```

## 2. Google Play

1. Apri l'account su [Play Console](https://play.google.com/console/signup), scegli «personale», paga e fai la verifica del documento e del telefono.
2. Rispondi alla domanda «operatore commerciale» (*trader*). Un gioco gratis, senza acquisti né pubblicità, fatto per passione di solito non lo è. [La scelta è tua ed è una dichiarazione legale](https://support.google.com/googleplay/android-developer/answer/17594752).
3. Crea l'app: lingua italiano, tipo gioco, gratis. Attenzione: da gratis non si può più passare a pagamento.
4. Compila «Contenuti dell'app» con le risposte qui sotto.
5. Compila la scheda con i testi e le immagini di `store/`. Categoria: Rompicapo.
6. Vai su «Test chiuso», carica il file `.aab` firmato e invita almeno 12 persone con la loro email Google. Devono accettare l'invito e restare iscritte per 14 giorni di fila.
7. Finiti i 14 giorni chiedi l'accesso alla produzione. Alla domanda su che cosa rende unico il gioco puoi rispondere:

```text
In Rintocco the player builds the instrument and then plays it with one pull. Bells hang on a tower; each ringing bell passes the sound to the nearest silent bell in reach, and every step up in pitch raises the multiplier. The melody you hear is the tower you built. The game is played in turns, works offline and has no ads, purchases or accounts.
```

8. Nei paesi conviene lasciare fuori il Vietnam, che [chiede una licenza per i giochi](https://www.pocketgamer.biz/vietnam-issues-decree-1472024-to-regulate-online-games-and-internet-services). Nelle regole di Google non l'ho trovato scritto: è una prudenza.

### Risposte per «Contenuti dell'app»

| Domanda | Risposta |
|---|---|
| Pubblicità | No |
| Serve un accesso | No, tutto è disponibile senza |
| Sicurezza dei dati | Nessun dato raccolto, nessun dato condiviso |
| Funzioni finanziarie, funzioni per la salute | Nessuna |
| Classificazione dei contenuti | Tipo gioco. Violenza, paura, sesso, linguaggio, droghe, gioco d'azzardo, acquisti, contatti fra utenti, posizione: tutto no |
| Età del pubblico | Da 13 anni in su. Se scegli anche i bambini valgono [regole in più](https://support.google.com/googleplay/android-developer/answer/9867159) |
| ID pubblicità | Non usato |

## 3. App Store

1. Iscriviti all'[Apple Developer Program](https://developer.apple.com/programs/enroll/).
2. Su un Mac con Node 24 e Xcode 27, dopo `npm ci`:

```bash
npm run build && npx cap sync ios
```

```bash
open ios/App/App.xcodeproj
```

3. In Xcode: progetto App, «Signing & Capabilities», scegli il tuo Team. Poi Product, Archive, Distribute App, App Store Connect.
4. In [App Store Connect](https://appstoreconnect.apple.com) crea l'app con il codice `app.rintocco.game`, copia i testi da `store/listing/` e carica le schermate grandi e medie.
5. Metti un indirizzo di assistenza con un contatto vero: va bene la stessa pagina della privacy, che contiene la tua email.
6. Rispondi alla domanda [«trader» per l'Unione europea](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/). Senza risposta l'app non si vede in Europa.
7. Nei paesi lascia fuori Cina continentale e Vietnam: [per i giochi chiedono una licenza](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/).
8. Nelle note per la revisione incolla:

```text
Rintocco is an original turn-based puzzle. The player hangs bells on a tower and pulls a rope: each ringing bell passes the sound to the nearest silent bell in reach, so the tower the player builds becomes a melody and a score.

No login, no network, no ads, no in-app purchases. Everything is inside the app and works in airplane mode.

To see the full loop: tap Play, drag a bell from the bottom tray onto a hook, then pull one of the three ropes down. Towers, bells and charms unlock by playing; the Collection screen lists every one of them. There are no hidden features.

The game is not made from a template. Rules, 3D bells, music and sounds are generated by our own code. Haptic feedback, screen reader labels and Reduce Motion are supported. The privacy policy can be read inside the app, under Settings.
```

### Risposte per App Store Connect

| Domanda | Risposta |
|---|---|
| Privacy dell'app | Dati non raccolti |
| Classificazione per età | Tutto «Nessuno» o «No»: risulta 4+ |
| Crittografia | Già dichiarata nell'app: nessuna crittografia soggetta a obblighi |
| Categoria | Giochi, Rompicapo. Seconda: Strategia |
| Dispositivi | Solo iPhone |

Da aprile 2027 Apple chiederà anche [schermate per iPhone Duo](https://developer.apple.com/news/?id=kkphp5qo).

## 4. La chiave di Android

Google accetta solo pacchetti firmati con una chiave tua. La chiave e le password **non stanno in questo repository, che è pubblico, e non ci devono mai finire**.

1. Crea la chiave, una volta sola. Il comando chiede una password e il tuo nome:

```bash
keytool -genkeypair -v -keystore android/rintocco-caricamento.jks -alias rintocco -keyalg RSA -keysize 4096 -validity 10000
```

2. Accanto alla chiave, nella cartella `android/`, crea il file `keystore.properties`. La password va scritta due volte, sempre la stessa:

```text
storeFile=rintocco-caricamento.jks
storePassword=la tua password
keyAlias=rintocco
keyPassword=la tua password
```

3. Conserva chiave e password in due posti sicuri. Se le perdi, Google può [sostituire la chiave](https://support.google.com/googleplay/android-developer/answer/9842756): il gioco non va perso.
4. Prepara il pacchetto firmato, adesso e a ogni aggiornamento:

```bash
npm run build && npx cap sync android && cd android && ./gradlew bundleRelease
```

Il file da caricare è `android/app/build/outputs/bundle/release/app-release.aab`.

## 5. Pubblicare un aggiornamento

1. Cambia la versione in `package.json`, `android/app/build.gradle` (`versionName`) e nel progetto Xcode (`MARKETING_VERSION`). `npm run check` controlla che siano uguali.
2. Aumenta di 1 `versionCode` (Android) e `CURRENT_PROJECT_VERSION` (iPhone).
3. Rifai le schermate, se il gioco è cambiato. Serve un browser comandato dal computer, che non è fra i pacchetti del gioco:

```bash
npm i --no-save playwright && npx playwright install chromium
```

```bash
node tools/store.mjs
```

4. Se cambia l'informativa sulla privacy, aggiorna testo e data in `src/ui/privacy.ts` e rifai la pagina con `node tools/privacy.mjs`.

## Rischi da conoscere

- **Apple può rifiutarlo come gioco troppo simile ad altri** (regola [4.3](https://developer.apple.com/app-store/review/guidelines/#spam)). Nell'autunno 2026 è successo [due volte a un gioco originale](https://developer.apple.com/forums/thread/850422) fatto con la stessa tecnica. Se capita, rispondi nel messaggio di App Store Connect spiegando la regola del suono, con un video di una partita.
- **Google può allungare la prova** se i 12 invitati installano il gioco ma non lo aprono. Chiedi a ognuno di giocare qualche notte e di scriverti un parere.
- **Il gioco non è ancora stato provato su telefoni veri.** Fallo prima di inviarlo, meglio se anche su un telefono Android economico.
