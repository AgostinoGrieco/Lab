# Rintocco

Gioco per telefono, in italiano e in inglese. Si appendono campane a una torre e si tira una corda: ogni campana passa il suono alla più vicina, e la torre costruita diventa una melodia che vale punti. Una notte dura dodici ore, da superare una alla volta fino all'alba.

Si gioca a turni e senza internet. Non ha pubblicità, acquisti, account né raccolta di dati.

## Comandi

Servono Node 24 e, per l'app Android, il JDK 21 con l'SDK di Android.

| Comando | Cosa fa |
|---|---|
| `npm ci` | Installa ciò che serve |
| `npm run dev` | Apre il gioco nel browser |
| `npm run check` | Controlla codice, regole, testi e versioni |
| `npm run bots` | Fa giocare migliaia di notti ai giocatori automatici e misura la difficoltà |
| `npm run build` | Prepara la versione da distribuire |
| `npm run ready` | Elenca che cosa manca per inviarlo agli store |

## Dove sono le cose

| Cartella | Contenuto |
|---|---|
| `src/core` | Le regole, senza grafica: suono, punti, campane, talismani, imprevisti, salvataggi |
| `src/view` | Torre e campane in 3D, cielo, effetti |
| `src/audio` | Suoni e musica, tutti generati dal codice |
| `src/ui` | Partita, schermate, testi, informativa sulla privacy |
| `android`, `ios` | I progetti delle due app |
| `store` | Testi e immagini per gli store |
| `tools` | Giocatori automatici, immagini, prove su telefoni simulati |

Per pubblicarlo: [docs/PUBBLICARE.md](docs/PUBBLICARE.md).
