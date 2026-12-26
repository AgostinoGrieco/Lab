package com.rollburg.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(Finestra.class); // prima di super.onCreate: dopo, il gioco non lo vede
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
