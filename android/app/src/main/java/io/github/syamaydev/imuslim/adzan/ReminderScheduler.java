package io.github.syamaydev.imuslim.adzan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import java.util.List;

/**
 * SATU alarm sistem untuk pengingat ibadah berikutnya (berantai, seperti AdzanScheduler).
 * Pengingat tidak sepenting adzan, jadi memakai setExactAndAllowWhileIdle (tanpa ikon jam alarm
 * di bilah status); tanpa izin alarm tepat waktu, Android boleh menundanya beberapa menit.
 */
public final class ReminderScheduler {

    private static final String TAG = "iMuslimReminder";
    static final String ACTION_FIRE = "io.github.syamaydev.imuslim.action.REMINDER_FIRE";
    static final String EXTRA_ID = "id";
    private static final int REQ = 1101;

    private ReminderScheduler() {}

    public static synchronized ReminderStore.Item scheduleNext(Context ctx) {
        List<ReminderStore.Item> items = ReminderStore.load(ctx);
        AlarmManager am = ctx.getSystemService(AlarmManager.class);
        ReminderStore.Item next = ReminderStore.next(items, System.currentTimeMillis() + 1000);
        if (am == null) return next;
        if (next == null) {
            am.cancel(pending(ctx, null));
            return null;
        }
        PendingIntent pi = pending(ctx, next.id);
        try {
            if (AdzanScheduler.canExact(ctx)) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, pi);
                return next;
            }
        } catch (SecurityException e) {
            Log.w(TAG, "Alarm tepat waktu ditolak, memakai alarm biasa", e);
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, pi);
        return next;
    }

    public static void cancel(Context ctx) {
        AlarmManager am = ctx.getSystemService(AlarmManager.class);
        if (am != null) am.cancel(pending(ctx, null));
    }

    private static PendingIntent pending(Context ctx, String id) {
        Intent i = new Intent(ctx, ReminderReceiver.class).setAction(ACTION_FIRE);
        if (id != null) i.putExtra(EXTRA_ID, id);
        return PendingIntent.getBroadcast(ctx, REQ, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
