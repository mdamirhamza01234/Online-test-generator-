package com.neet.testgenerator;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** In-app update: downloads the new APK (with progress events) and opens Android's installer. */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private volatile boolean running = false;

    private void progress(long done, long total) {
        JSObject o = new JSObject();
        o.put("done", done);
        o.put("total", total);
        o.put("pct", total > 0 ? (int) (done * 100 / total) : -1);
        notifyListeners("progress", o);
    }

    /** Start / stop the foreground service that keeps OCR running with the screen off. */
    @PluginMethod
    public void keepAlive(final PluginCall call) {
        try {
            Context c = getContext();
            boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
            Intent i = new Intent(c, KeepAliveService.class);
            if (on) {
                i.putExtra("text", call.getString("text", "OCR / AI OCR is running in the background..."));
                if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED && getActivity() != null) {
                    getActivity().requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7312);
                }
                MainActivity.keep = true;
                if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
            } else {
                MainActivity.keep = false;
                c.stopService(i);
            }
            call.resolve();
        } catch (Throwable t) {
            call.reject(t.getClass().getSimpleName() + ": " + String.valueOf(t.getMessage()));
        }
    }

    @PluginMethod
    public void info(final PluginCall call) {
        Context c = getContext();
        JSObject o = new JSObject();
        int b = 0;
        try { b = Integer.parseInt(c.getString(c.getResources().getIdentifier("update_build", "string", c.getPackageName())).trim()); } catch (Throwable ignored) { }
        int rid = c.getResources().getIdentifier("update_repo", "string", c.getPackageName());
        int nid = c.getResources().getIdentifier("update_native", "string", c.getPackageName());
        int nv = 0;
        try { if (nid != 0) nv = Integer.parseInt(c.getString(nid).trim()); } catch (Throwable ignored) { }
        o.put("native", nv);
        o.put("build", b);
        o.put("repo", rid == 0 ? "" : c.getString(rid));
        call.resolve(o);
    }

    @PluginMethod
    public void install(final PluginCall call) {
        final String url = call.getString("url");
        if (url == null || !url.startsWith("https://")) {
            call.reject("bad_url");
            return;
        }
        final Context c = getContext();
        if (Build.VERSION.SDK_INT >= 26 && !c.getPackageManager().canRequestPackageInstalls()) {
            try {
                Intent s = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + c.getPackageName()));
                s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(s);
            } catch (Exception ignored) {
            }
            call.reject("needs_permission");
            return;
        }
        if (running) {
            call.reject("busy");
            return;
        }
        running = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File dir = new File(c.getCacheDir(), "updates");
                    dir.mkdirs();
                    File[] old = dir.listFiles();
                    if (old != null) for (File f : old) f.delete();
                    File out = new File(dir, "update.apk");

                    HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
                    con.setConnectTimeout(20000);
                    con.setReadTimeout(30000);
                    con.setInstanceFollowRedirects(true);
                    con.setRequestProperty("User-Agent", "mock-test-generator-app");
                    int code = con.getResponseCode();
                    if (code != 200) {
                        call.reject("http_" + code);
                        return;
                    }
                    long total = con.getContentLengthLong();
                    long done = 0, last = 0;
                    try (InputStream in = con.getInputStream(); FileOutputStream os = new FileOutputStream(out)) {
                        byte[] buf = new byte[64 * 1024];
                        int n;
                        while ((n = in.read(buf)) > 0) {
                            os.write(buf, 0, n);
                            done += n;
                            long now = System.currentTimeMillis();
                            if (now - last > 250) {
                                last = now;
                                progress(done, total);
                            }
                        }
                    }
                    if (total > 0 && out.length() != total) {
                        call.reject("incomplete");
                        return;
                    }
                    progress(done, total > 0 ? total : done);

                    Uri uri = FileProvider.getUriForFile(c, c.getPackageName() + ".fileprovider", out);
                    Intent i = new Intent(Intent.ACTION_VIEW);
                    i.setDataAndType(uri, "application/vnd.android.package-archive");
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    c.startActivity(i);
                    call.resolve();
                } catch (Throwable t) {
                    call.reject(t.getClass().getSimpleName() + ": " + String.valueOf(t.getMessage()));
                } finally {
                    running = false;
                }
            }
        }).start();
    }
}
