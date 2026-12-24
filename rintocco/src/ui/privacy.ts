// L'informativa sulla privacy, una volta sola: la mostra il gioco e la usa tools/privacy.mjs per scrivere la pagina web.
export const UPDATED = '2026-12-24'
export interface Policy { title: string; short: string; parts: [title: string, text: string][]; publisher: string; questions: string }

export const POLICY: Record<'it' | 'en', Policy> = {
  it: {
    title: 'Informativa sulla privacy',
    short: 'Rintocco non raccoglie dati personali, quindi non li usa, non li vende e non li dà a nessuno. Non ha pubblicità, acquisti, account o strumenti di statistica, e funziona senza internet.',
    parts: [
      ['Che cosa resta sul telefono', 'Il gioco salva sul telefono i progressi, i primati, le impostazioni e la partita in corso. Servono solo a farti ritrovare il gioco come lo avevi lasciato. Chi pubblica Rintocco non li riceve e non può vederli.'],
      ['Copia di sicurezza', 'Se sul telefono è attiva la copia di sicurezza di Google o di iCloud, i salvataggi possono farne parte, come quelli delle altre app. La copia appartiene al tuo account e la gestisci dalle impostazioni del telefono. Chi pubblica Rintocco non può leggerla.'],
      ['Internet e permessi', 'Rintocco non contatta nessun server. Su Android l’app elenca due permessi comuni, che il sistema concede da solo: la vibrazione, che accompagna i rintocchi e si può spegnere, e l’accesso a internet, richiesto dal componente di sistema che mostra il gioco. Non chiede posizione, contatti, fotocamera, microfono o file.'],
      ['Quando condividi', 'Se tocchi «Condividi», il telefono apre la sua finestra di condivisione con un breve testo sulla tua notte. Decidi tu se inviarlo e con quale app. Da quel momento valgono le regole dell’app che hai scelto.'],
      ['Bambini', 'Il gioco non raccoglie dati di nessuno, nemmeno dei bambini.'],
      ['Google Play e App Store', 'I negozi da cui scarichi il gioco hanno le loro regole sulla privacy. Possono mostrare a chi pubblica un’app i numeri complessivi dei download e le segnalazioni di errore, secondo le scelte fatte sul telefono. Non dicono chi sei.'],
      ['Conservare e cancellare', 'I salvataggi restano finché li tieni. Progressi, primati e partita in corso si cancellano dal gioco, in Impostazioni, con «Cancella i progressi». Disinstallando l’app si cancella tutto, impostazioni comprese.'],
      ['Se qualcosa cambia', 'Se una versione futura avrà bisogno di dati, questa informativa sarà aggiornata prima che quella versione esca.'],
    ],
    publisher: 'Chi pubblica Rintocco', questions: 'Per domande sulla privacy',
  },
  en: {
    title: 'Privacy policy',
    short: 'Rintocco collects no personal data, so it does not use it, sell it or give it to anyone. It has no ads, purchases, accounts or analytics, and it works offline.',
    parts: [
      ['What stays on your phone', 'The game saves your progress, records, settings and current run on your phone. This only lets you find the game as you left it. The publisher of Rintocco does not receive this information and cannot see it.'],
      ['Backup', 'If Google or iCloud backup is turned on, your saves may be part of it, like those of other apps. The backup belongs to your account and you manage it in your phone’s settings. The publisher of Rintocco cannot read it.'],
      ['Internet and permissions', 'Rintocco contacts no server. On Android the app lists two common permissions, which the system grants by itself: vibration, which goes with the bells and can be turned off, and internet access, required by the system component that displays the game. It does not ask for location, contacts, camera, microphone or files.'],
      ['When you share', 'If you tap “Share”, your phone opens its own share sheet with a short text about your night. You decide whether to send it and with which app. From then on, the rules of the app you chose apply.'],
      ['Children', 'The game collects no data from anyone, including children.'],
      ['Google Play and the App Store', 'The stores you download the game from have their own privacy rules. They may show publishers overall download numbers and crash reports, depending on the choices made on your phone. They do not say who you are.'],
      ['Keeping and deleting', 'Your saves stay for as long as you keep them. Progress, records and the current run can be deleted in the game, under Settings, with “Erase progress”. Uninstalling the app deletes everything, settings included.'],
      ['If something changes', 'If a future version needs any data, this policy will be updated before that version is released.'],
    ],
    publisher: 'Publisher', questions: 'Privacy questions',
  },
}
