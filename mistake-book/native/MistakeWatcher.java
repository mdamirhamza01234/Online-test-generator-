package com.neet.mistakebook;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.concurrent.TimeUnit;

/** Every ~15 min (even when the app is closed) counts the questions in Firebase; a higher count than last time = notification. */
public class MistakeWatcher {
    static final String CHANNEL = "mistake_new";
    static final String PREFS = "mistake_watch";
    static final String[] SUBJ = {"physics", "chemistry", "biology"};
    static final String[] NAME = {"Physics", "Chemistry", "Biology"};

    public static void init(Activity a) {
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "Naye mistake questions", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("MQAST se naya question aane par");
                NotificationManager nm = (NotificationManager) a.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.createNotificationChannel(ch);
            }
            if (Build.VERSION.SDK_INT >= 33
                    && a.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                a.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 4712);
            }
            Constraints net = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
            PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(Watch.class, 15, TimeUnit.MINUTES).setConstraints(net).build();
            WorkManager.getInstance(a.getApplicationContext()).enqueueUniquePeriodicWork("mb-watch", ExistingPeriodicWorkPolicy.KEEP, req);
        } catch (Throwable ignored) {
        }
    }

    public static class Watch extends Worker {
        public Watch(@NonNull Context c, @NonNull WorkerParameters p) {
            super(c, p);
        }

        @NonNull
        @Override
        public Result doWork() {
            try {
                Context c = getApplicationContext();
                SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
                String url = sp.getString("url", "").trim().replaceAll("/+$", "");
                if (url.isEmpty()) return Result.success();
                String auth = sp.getString("auth", "").trim();
                StringBuilder msg = new StringBuilder();
                int add = 0;
                SharedPreferences.Editor ed = sp.edit();
                for (int i = 0; i < SUBJ.length; i++) {
                    String q = url + "/mistakes/" + SUBJ[i] + ".json?shallow=true" + (auth.isEmpty() ? "" : "&auth=" + URLEncoder.encode(auth, "UTF-8"));
                    HttpURLConnection con = (HttpURLConnection) new URL(q).openConnection();
                    con.setConnectTimeout(15000);
                    con.setReadTimeout(15000);
                    if (con.getResponseCode() != 200) continue;
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader r = new BufferedReader(new InputStreamReader(con.getInputStream(), "UTF-8"))) {
                        String line;
                        while ((line = r.readLine()) != null) sb.append(line);
                    }
                    String t = sb.toString().trim();
                    int n = (t.isEmpty() || t.equals("null")) ? 0 : new JSONObject(t).length();
                    int seen = sp.getInt("seen_" + SUBJ[i], -1);
                    if (seen >= 0 && n > seen) {
                        add += n - seen;
                        if (msg.length() > 0) msg.append(", ");
                        msg.append(NAME[i]).append(" +").append(n - seen);
                    }
                    ed.putInt("seen_" + SUBJ[i], n);
                }
                ed.apply();
                if (add > 0) {
                    Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
                    if (open != null) open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                    PendingIntent pi = open == null ? null : PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                    NotificationCompat.Builder nb = new NotificationCompat.Builder(c, CHANNEL)
                            .setSmallIcon(android.R.drawable.ic_dialog_info)
                            .setContentTitle("\uD83D\uDCD5 Mistake Book mein " + add + " naya question")
                            .setContentText(msg.toString() + " \u2013 tap karke practice karo")
                            .setPriority(NotificationCompat.PRIORITY_HIGH)
                            .setAutoCancel(true);
                    if (pi != null) nb.setContentIntent(pi);
                    try {
                        NotificationManagerCompat.from(c).notify(7101, nb.build());
                    } catch (SecurityException ignored) {
                    }
                }
            } catch (Throwable ignored) {
            }
            return Result.success();
        }
    }
}
