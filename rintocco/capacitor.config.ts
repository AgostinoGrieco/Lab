import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.rintocco.game',
  appName: 'Rintocco',
  webDir: 'dist',
  // Lo stesso prugna di splash, finestra e pagina: nessun lampo bianco all'avvio.
  backgroundColor: '#2a1440',
  android: {
    // La versione di Chrome per cui Vite compila; sotto questa avvisa MainActivity.
    minWebViewVersion: 111,
  },
  ios: {
    // Il gioco riempie lo schermo: la pagina non scorre e i link non hanno anteprima.
    scrollEnabled: false,
    allowsLinkPreview: false,
  },
  plugins: {
    SystemBars: {
      // DARK = fondo scuro, quindi icone chiare nella barra di stato.
      style: 'DARK',
      initialViewportFitValueHint: 'cover',
    },
    // Il gioco non usa la rete.
    CapacitorHttp: { disabled: true },
    CapacitorCookies: { disabled: true },
  },
}

export default config
