package com.biblecomet.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import androidx.core.app.NotificationCompat;

/** Hears from Android how an update went (UpdatesPlugin), and says so once the new version is in place, because the app was closed for it. */
public class UpdatesReceiver extends BroadcastReceiver {

    static final String ANSWER = "com.biblecomet.app.UPDATE_ANSWER";
    private static final int NOTE = 7_000_001;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (ANSWER.equals(intent.getAction())) UpdatesPlugin.answered(intent);
        else if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) tell(context);
    }

    private void tell(Context context) {
        SharedPreferences notes = context.getSharedPreferences(UpdatesPlugin.NOTES, Context.MODE_PRIVATE);
        if (!notes.getBoolean(UpdatesPlugin.BY_ITSELF, false)) return;
        notes.edit().remove(UpdatesPlugin.BY_ITSELF).apply();
        NotificationManager phone = context.getSystemService(NotificationManager.class);
        if (!phone.areNotificationsEnabled()) return;
        phone.createNotificationChannel(new NotificationChannel("updates", "Updates", NotificationManager.IMPORTANCE_HIGH));
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        phone.notify(NOTE, new NotificationCompat.Builder(context, "updates")
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(context.getColor(R.color.burgundy))
            .setContentTitle("Bible Comet is up to date")
            .setContentText("Tap to open it again.")
            .setContentIntent(PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE))
            .setAutoCancel(true)
            .build());
    }
}
