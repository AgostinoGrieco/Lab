# Risposte per le schede degli store

## Categoria
- App Store: Giochi → Strategia (principale), Da tavolo (secondaria).
- Google Play: Strategia. Etichette: strategia a turni, strategia astratta, tattica, rompicapo, offline.

## Sicurezza dei dati (Google Play)
- L'app raccoglie o condivide dati degli utenti? **No.** I salvataggi restano sul telefono; il pagamento lo gestisce Google.
- Informativa privacy: indirizzo web della pagina (testo in `store/privacy.md`).

## Privacy dell'app (App Store)
- «Dati non raccolti».
- Il file `ios/App/App/PrivacyInfo.xcprivacy` dichiara la sola lettura delle preferenze locali.

## Età
Risposte al questionario: nessuna violenza realistica (dadi che spostano dadi, paesi che cambiano colore), nessun linguaggio, nessuna scommessa simulata, nessun oggetto casuale a pagamento, nessuna chat, nessuna posizione; **sì** agli acquisti digitali.
Età che mi aspetto: PEGI 3 e 4+ su Apple. La decide il questionario, non noi. Attenzione alla domanda sui premi per chi torna ogni giorno: la risposta è **no**: la sfida del giorno non dà premi, non conta i giorni di fila e chi salta un giorno lo trova aperto per una settimana.

## Acquisto dentro l'app
| Campo | Valore |
|---|---|
| Codice prodotto (uguale nei due store) | `gioco_completo` |
| Tipo | acquisto unico, non consumabile |
| Prezzo | 4,99 € |
| Nome | Gioco completo / Full game |
| Descrizione (massimo 45 caratteri per Apple) | 24 terre, 120 rompicapo, sfide e la Fucina / 24 lands, 120 puzzles, challenges, the Forge |
| Rimborsi su Google Play | «contenuto digitale» |

## Nota per chi controlla l'app (Apple), in inglese
> Rollburg is a turn-based strategy game that runs entirely on the device. There is no login and no server: everything can be tested offline.
> How to reach the main parts: on first launch tap Play to start the five short lessons (tap “I know how to play” to skip). The Journey, Quick match, Two players, Puzzles and Today’s challenge are on the main screen.
> The single non-consumable purchase “gioco_completo” can be reached from the Journey (tap the Snow region) or from Puzzles (tap a locked book). “Restore purchase” is on the same sheet.
> The game is an original work: rules, 3D graphics, sounds and icon were made for this app. It uses system haptics, the system share sheet, StoreKit and saves with UserDefaults.

## Paesi e lingue
Tutti i Paesi in cui gli store lo permettono. Testi in italiano e in inglese (Regno Unito). L'inglese serve dal primo giorno: il pubblico italiano da solo è piccolo e soprattutto Android (conto in `docs/guadagno.md`). I testi inglesi vanno riletti da una persona madrelingua prima dell'uscita.
