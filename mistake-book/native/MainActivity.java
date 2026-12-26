package com.neet.mistakebook;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** kept only so the shared updater/keep-alive classes compile. */
    public static volatile boolean keep = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdaterPlugin.class);
        registerPlugin(MistakeNativePlugin.class);
        super.onCreate(savedInstanceState);
        UpdateChecker.init(this);
        MistakeWatcher.init(this);
    }
}
