package com.neet.testgenerator;

import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** true while a long OCR / AI OCR job runs: the WebView keeps working in the background. */
    public static volatile boolean keep = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdaterPlugin.class);
        super.onCreate(savedInstanceState);
        UpdateChecker.init(this);
    }

    private void wake() {
        if (!keep || getBridge() == null) return;
        try {
            WebView w = getBridge().getWebView();
            if (w != null) { w.onResume(); w.resumeTimers(); }
        } catch (Throwable ignored) { }
    }

    @Override
    public void onPause() { super.onPause(); wake(); }

    @Override
    public void onStop() { super.onStop(); wake(); }
}
