# Rollburg (nome provvisorio)

Gioco di strategia a turni per telefono. Dadi senza fortuna: non si tirano, si fanno rotolare. Il numero che resta sopra diventa un paese, e vince chi ne ha di più.

Stesso codice per la pagina da provare nel browser, l'app Android e quella iOS. Funziona senza internet, non raccoglie dati, non ha pubblicità. Si gioca senza pagare; uno sblocco solo apre il resto e non rende più forti.

## Da leggere per primo
| Che cosa | Dove |
|---|---|
| Che cosa è e che cosa deve saper fare | `brief.md` |
| Le misure, con le loro soglie | `docs/misure.md` |
| Quanto può rendere, coi conti | `docs/guadagno.md` |
| Che cosa manca per gli store e chi lo può fare | `docs/pubblicare.md` |
| Che cosa nel gioco non c'è e che cosa non è provato | `docs/cosa-manca.md` |
| Perché è fatto così e non con un altro motore | `docs/adr-0001-motore.md` |
| Richieste, stato e passaggio di consegne | `../../docs/RICHIESTE.md` |

## Comandi
```
npm ci
npm test               prove di regole, computer, rompicapo, salvataggi
npm run build          pagina in dist/pagina, app in dist/app
npm run prove          usa il gioco costruito col dito, in un browser vero (serve Playwright)
                       fra queste c'è una «scimmia» che tocca a caso; per farla più lunga: SEME=5 SECONDI=60 node prove/scimmia.mjs
npm run app            costruisce e aggiorna android/ e ios/
npm run pronto         che cosa manca prima di mandarlo agli store
node strumenti/misure.js   rifà le misure principali e le riscrive in docs/misure.md; le altre tre tabelle con strumenti/scala.js
```

## Dove si mette mano
| Per cambiare | File |
|---|---|
| Regole e simboli delle facce | `src/regole.js` (poi alzare `REGOLE`: le partite salvate con le regole vecchie si chiudono) |
| Avversari e modi di giocare | `src/cervello.js`; dopo, rifare le misure |
| Testi, italiano e inglese insieme | `src/testi.js`; dopo, `node strumenti/controlla-testi.js` |
| Aspetto dei pulsanti e delle schermate | `src/stile.css`; dopo, `npm run build && npm run prove` |
| Tavolo, dadi, case, luci, rivale seduto | `src/scena.js`, `src/forme.js`, `src/ospite.js` |
| Mappa del Viaggio | `src/mappa.js`, `src/plastico.js` |
| Acquisto | `src/negozio.js` |
| Dati di chi pubblica (oggi vuoti) | `src/editore.js` |

## Regole che valgono sempre
- Niente si compra per vincere. Niente casse a sorpresa, energia, attese o monete.
- Un cambio alle regole o agli avversari vale solo dopo aver rifatto le misure.
- Mai chiavi, password o dati personali in questi file: la repository è pubblica.
- Si pubblica solo con il sì esplicito del titolare.
