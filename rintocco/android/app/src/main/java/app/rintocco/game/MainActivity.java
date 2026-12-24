package app.rintocco.game;

import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    private static final long MAX_SPLASH_MS = 3000;

    private boolean pageLoaded = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        // Il gioco disegna anche sotto le barre di sistema: trasparenti, con icone chiare.
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));

        // Senza una WebView installata Capacitor mostra il suo avviso e non crea il ponte.
        if (bridge == null) return;

        // L'icona resta finché la pagina non è pronta, ma mai oltre il limite.
        long deadline = SystemClock.uptimeMillis() + MAX_SPLASH_MS;
        splash.setKeepOnScreenCondition(() -> !pageLoaded && SystemClock.uptimeMillis() < deadline);
        bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    pageLoaded = true;
                }
            }
        );

        // L'impaginazione del gioco è fissa: il testo ingrandito di sistema la romperebbe.
        bridge.getWebView().getSettings().setTextZoom(100);

        if (!bridge.isMinimumWebViewInstalled()) askForWebViewUpdate();
    }

    private void askForWebViewUpdate() {
        PackageInfo webView = WebView.getCurrentWebViewPackage();
        if (webView == null) return;
        CharSequence name = webView.applicationInfo.loadLabel(getPackageManager());
        Uri store = Uri.parse("https://play.google.com/store/apps/details?id=" + webView.packageName);
        new AlertDialog.Builder(this)
            .setMessage(getString(R.string.old_webview, name))
            .setPositiveButton(R.string.update, (dialog, which) -> open(store))
            .show();
    }

    private void open(Uri link) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, link));
        } catch (ActivityNotFoundException e) {
            // Senza Play Store né browser il link non si apre: l'avviso è già stato letto, il gioco non deve cadere.
        }
    }
}
