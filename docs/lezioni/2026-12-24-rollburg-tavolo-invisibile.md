# Lezione: il tavolo non si vedeva e tutte le prove dicevano «bene»

Data: 24/12/2026. Progetto: `giochi/rollburg/`. Voci del registro: R-0012, R-0013.

## Fatto
Sui telefoni simulati con Android 13 e 14 il tavolo 3D non compariva: c'erano i tasti, i numeri e un fondo vuoto. Il gioco
non segnalava errori e le prove automatiche erano verdi. L'ho scoperto solo guardando le foto.

## Impatto
Nessuno per chi gioca: è successo prima della consegna. Tre giri di prove spesi a cercare la causa. Su quei telefoni il
gioco non si poteva usare, e la prima recensione sarebbe stata «schermo vuoto».

## Causa
- **Tecnica.** Sulle versioni 109 e 113 del browser interno di Android la prima memoria di disegno con i bordi lisci resta
  invisibile. Se la si rifà, il tavolo compare.
- **Nel processo.** Le prove chiedevano al gioco «dove sono i dadi?» e il gioco rispondeva bene: nessuna guardava lo
  schermo. Le foto c'erano, ma le avevo fatte senza aprirle.
- **Durante la ricerca.** Una parte delle prove di confronto non applicava davvero la modifica che doveva provare, e per un
  giro ho creduto a risultati che non dicevano niente.

## Azione (controlli)
- **Fatto**: il gioco guarda da solo se il tavolo è disegnato, e se è vuoto rifà la memoria (`#guarda` in `src/scena.js`).
  Visto funzionare su Android 13 e 14 simulati, a ogni apertura.
- **Fatto**: la prova sui telefoni simulati cerca il colore dei dadi nella foto vera dello schermo, in sei momenti diversi
  (`strumenti/telefono/occhi.mjs`). Anche questa prova è provata: deve dire sì a una foto giusta e no a una vuota
  (`test/occhi.test.js`).
- **Fatto**: fra i telefoni simulati ci sono Android 13 e 14, e su due si apre il pacchetto identico a quello da pubblicare.
- **Sempre**: una foto fatta è una foto guardata. Se non l'ho aperta, scrivo «foto non ancora guardate», non «provato».
- **Sempre**: in una prova di confronto si controlla prima che la modifica sia attiva, poi si legge il risultato.
  - Giusto: «Variante B: la pagina conferma che i bordi lisci sono spenti. Il tavolo si vede.»
  - Sbagliato: «Variante B: il tavolo si vede», senza sapere se la B era accesa.
- **Resta scoperto**: succede su telefoni simulati. Un telefono vero di solito ha il browser interno aggiornato, ma va
  comunque guardato su un Android vero prima di pubblicare.
