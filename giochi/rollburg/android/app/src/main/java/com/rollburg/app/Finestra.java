package com.rollburg.app;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.drawable.ColorDrawable;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Con un motore web più vecchio del 140 (Android 8 e 9 restano lì) la pagina si ferma sotto l'ora e sopra la barra in fondo.
 * Quelle due strisce sono lo sfondo della finestra, e Capacitor lo lascia sempre del verde del Prato: qui il gioco dice di che
 * colore vanno, quella in alto e quella in basso.
 */
@CapacitorPlugin(name = "Finestra")
public class Finestra extends Plugin {

    private static final int PRATO = 0xFFB9D3C6;
    private final Strisce strisce = new Strisce();

    /**
     * Lo sfondo si mette qui, una volta sola, quando la finestra non ha ancora margini. Dopo no: a ogni sfondo nuovo Android
     * azzera i margini della finestra, e la pagina finisce sotto l'ora (è successo sui telefoni simulati, il 26/12/2026).
     */
    @Override
    public void load() {
        getActivity().getWindow().getDecorView().setBackground(strisce);
    }

    @PluginMethod
    public void colora(PluginCall call) {
        final int su = 0xFF000000 | call.getInt("su", PRATO);
        final int giu = 0xFF000000 | call.getInt("giu", PRATO);
        getActivity().runOnUiThread(() -> {
            strisce.tingi(su, giu);
            call.resolve();
        });
    }

    /**
     * Mezzo di un colore e mezzo dell'altro: il confine sta dietro la pagina. È un ColorDrawable perché Capacitor, a ogni rotazione,
     * ridà il suo colore allo sfondo: uno sfondo di questo tipo lo ritocca (e qui non conta), uno di un altro tipo lo sostituisce.
     */
    private static final class Strisce extends ColorDrawable {

        private final Paint pennello = new Paint();
        private int su = PRATO;
        private int giu = PRATO;

        Strisce() {
            super(PRATO);
        }

        void tingi(int su, int giu) {
            this.su = su;
            this.giu = giu;
            invalidateSelf();
        }

        @Override
        public void draw(Canvas tela) {
            Rect r = getBounds();
            pennello.setColor(su);
            tela.drawRect(r.left, r.top, r.right, r.centerY(), pennello);
            pennello.setColor(giu);
            tela.drawRect(r.left, r.centerY(), r.right, r.bottom, pennello);
        }
    }
}
