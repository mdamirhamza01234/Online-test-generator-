package com.neet.mistakebook;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** JS -> native bridge: the web app tells native the Firebase URL and which counts the user has already seen. */
@CapacitorPlugin(name = "MistakeNative")
public class MistakeNativePlugin extends Plugin {
    @PluginMethod
    public void setFirebase(PluginCall call) {
        try {
            SharedPreferences.Editor e = getContext().getSharedPreferences(MistakeWatcher.PREFS, Context.MODE_PRIVATE).edit();
            e.putString("url", call.getString("url", ""));
            e.putString("auth", call.getString("auth", ""));
            e.apply();
            call.resolve();
        } catch (Throwable t) {
            call.reject(String.valueOf(t.getMessage()));
        }
    }

    /** subj + idx ({id: ts}) = the questions the user can see right now: no notification for these. */
    @PluginMethod
    public void markSeen(PluginCall call) {
        try {
            String subj = call.getString("subj", "");
            JSObject idx = call.getObject("idx");
            if (subj.isEmpty()) { call.resolve(); return; }
            getContext().getSharedPreferences(MistakeWatcher.PREFS, Context.MODE_PRIVATE)
                    .edit().putString("known_" + subj, idx == null ? "{}" : idx.toString()).apply();
            call.resolve();
        } catch (Throwable t) {
            call.reject(String.valueOf(t.getMessage()));
        }
    }
}
