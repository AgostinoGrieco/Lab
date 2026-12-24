// Solo nell'app installata: collega il gioco alle parti del telefono (indietro, vibrazione, salvataggio, acquisto).
import { Capacitor, registerPlugin } from '@capacitor/core';
globalThis.Capacitor ||= Capacitor; Capacitor.Plugins ||= {};
for (const n of ['App', 'Haptics', 'Preferences', 'NativePurchases', 'Share']) Capacitor.Plugins[n] = registerPlugin(n);
