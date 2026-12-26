package com.rollburg.app;

import android.graphics.drawable.GradientDrawable;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Con un motore web più vecchio del 140 (Android 8 e 9 restano lì) la pagina si ferma sotto l'ora e sopra la barra in fondo.
 * Quelle due strisce sono lo sfondo della finestra, e Capacitor lo lascia sempre del verde del Prato: qui il gioco dice di che
 * colore vanno, quella in alto e quella in basso. Nel mezzo c'è la pagina, quindi la sfumatura fra i due non si vede.
 */
@CapacitorPlugin(name = "Finestra")
public class Finestra extends Plugin {

    @PluginMethod
    public void colora(PluginCall call) {
        final int su = 0xFF000000 | call.getInt("su", 0xB9D3C6);
        final int giu = 0xFF000000 | call.getInt("giu", 0xB9D3C6);
        getActivity().runOnUiThread(() -> {
            GradientDrawable due = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] { su, su, giu, giu });
            getActivity().getWindow().getDecorView().setBackground(due);
            call.resolve();
        });
    }
}
