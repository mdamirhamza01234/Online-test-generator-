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

    /** counts = {physics:n, chemistry:n, biology:n}: what the user can see right now (no notification for these). */
    @PluginMethod
    public void markSeen(PluginCall call) {
        try {
            JSObject c = call.getObject("counts");
            SharedPreferences.Editor e = getContext().getSharedPreferences(MistakeWatcher.PREFS, Context.MODE_PRIVATE).edit();
            for (String k : new String[]{"physics", "chemistry", "biology"}) {
                if (c != null && c.has(k)) e.putInt("seen_" + k, c.getInteger(k));
            }
            e.apply();
            call.resolve();
        } catch (Throwable t) {
            call.reject(String.valueOf(t.getMessage()));
        }
    }
}
