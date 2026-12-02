package io.github.syamaydev.imuslim.adzan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.util.ArrayList;
import java.util.List;

/**
 * Menampilkan pengingat ibadah yang jatuh tempo lalu memasang alarm berikutnya. Tidak diekspor.
 * Pengingat yang terlambat lebih dari 30 menit (mis. HP mati) tidak ditampilkan lagi.
 */
public class ReminderReceiver extends BroadcastReceiver {

    static final long LATE_MS = 30 * 60 * 1000L;

    @Override
    public void onReceive(Context context, Intent intent) {
        Context ctx = context.getApplicationContext();
        if (!ReminderScheduler.ACTION_FIRE.equals(intent.getAction())) return;
        long now = System.currentTimeMillis();
        List<ReminderStore.Item> items = ReminderStore.load(ctx);
        List<ReminderStore.Item> keep = new ArrayList<>();
        for (ReminderStore.Item it : items) {
            if (it.at <= now + 1000) {
                // Jatuh tempo (termasuk yang tertunda Doze): tampilkan bila belum terlalu terlambat.
                if (now - it.at <= LATE_MS) Notifications.showReminder(ctx, it);
            } else {
                keep.add(it);
            }
        }
        ReminderStore.save(ctx, keep);
        ReminderScheduler.scheduleNext(ctx);
    }
}
