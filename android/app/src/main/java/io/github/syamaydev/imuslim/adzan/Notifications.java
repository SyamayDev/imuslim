package io.github.syamaydev.imuslim.adzan;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import io.github.syamaydev.imuslim.MainActivity;
import io.github.syamaydev.imuslim.R;

/** Kanal & notifikasi adzan. */
final class Notifications {

    /** Notifikasi saat adzan diputar oleh iMuslim (kanal tanpa suara: suaranya dari pemutar adzan). */
    static final String CH_ADZAN = "adzan_waktu_sholat";
    /** Cadangan bila adzan tidak bisa diputar: notifikasi dengan bunyi notifikasi perangkat. */
    static final String CH_SOUND = "pengingat_cadangan";
    /** Info jadwal (mis. perlu diperbarui). */
    static final String CH_INFO = "info_jadwal";
    /** Pengingat ibadah: puasa, sahur, berbuka, tilawah, dzikir (suara notifikasi bawaan HP). */
    static final String CH_REMIND = "pengingat_ibadah";

    static final int ID_PRAYER = 2001;
    static final int ID_INFO = 2002;
    private static final int REQ_OPEN = 3001;
    static final int REQ_MOSQUE = 3002;
    static final int REQ_MOSQUE_LIST = 3003;

    private Notifications() {}

    static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel adzan = new NotificationChannel(CH_ADZAN, "Adzan waktu sholat", NotificationManager.IMPORTANCE_HIGH);
        adzan.setDescription("Muncul saat adzan diputar. Suara adzan diputar iMuslim dengan volume alarm dan mengikuti mode senyap/getar HP.");
        adzan.setSound(null, null);
        adzan.enableVibration(false);
        adzan.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        NotificationChannel sound = new NotificationChannel(CH_SOUND, "Pengingat cadangan", NotificationManager.IMPORTANCE_HIGH);
        sound.setDescription("Dipakai bila adzan tidak dapat diputar: notifikasi dengan bunyi notifikasi perangkat.");
        sound.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        NotificationChannel info = new NotificationChannel(CH_INFO, "Info jadwal", NotificationManager.IMPORTANCE_DEFAULT);
        info.setDescription("Pemberitahuan bila jadwal sholat di perangkat perlu diperbarui.");
        NotificationChannel remind = new NotificationChannel(CH_REMIND, "Pengingat ibadah", NotificationManager.IMPORTANCE_DEFAULT);
        remind.setDescription("Pengingat puasa, sahur, berbuka, tilawah, dan dzikir yang Anda atur di halaman Pengingat. Mengikuti mode senyap & Jangan Ganggu.");
        remind.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(adzan);
        nm.createNotificationChannel(sound);
        nm.createNotificationChannel(info);
        nm.createNotificationChannel(remind);
    }

    /** Membuka iMuslim di rute tertentu (mis. "/puasa") saat notifikasi diketuk. */
    static PendingIntent openRoute(Context ctx, String route, int req) {
        Intent open = new Intent(ctx, MainActivity.class)
            .putExtra(MainActivity.EXTRA_ROUTE, route)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, req, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /**
     * Satu notifikasi pengingat ibadah (ID per pengingat agar tidak saling menimpa). Pengingat streak
     * bertingkat ("…:s1", "…:s2") memakai ID hari yang sama, jadi yang baru menggantikan yang lama.
     */
    static void showReminder(Context ctx, ReminderStore.Item it) {
        ensureChannels(ctx);
        int id = 5000 + (it.id.replaceFirst(":s\\d+$", "").hashCode() & 0x0fff);
        NotificationCompat.Builder b = base(ctx, CH_REMIND, it.title, it.body)
            .setContentIntent(openRoute(ctx, it.route(), 6000 + (it.id.hashCode() & 0x0fff)))
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setWhen(it.at)
            .setAutoCancel(true);
        notify(ctx, id, b);
    }

    /**
     * Tombol masjid di notifikasi adzan: "Rute ke masjid" (Google Maps) + "Masjid lain" bila
     * rekomendasi masjid terdekat sudah ada, selain itu "Cari masjid terdekat" yang membuka halaman
     * Masjid dan langsung mencari lokasi. Pemanggil memastikan ini adzan (bukan imsak/uji).
     */
    static void addMosqueActions(Context ctx, NotificationCompat.Builder b, AdzanStore.Config c, String key) {
        String waktu = key != null && key.matches("^[a-z]{4,8}$") ? "&waktu=" + key : "";
        if (c.hasMosque()) {
            b.addAction(R.drawable.ic_stat_imuslim, "Rute ke masjid", openUrl(ctx, c.mosqueUrl, REQ_MOSQUE));
            b.addAction(R.drawable.ic_stat_imuslim, "Masjid lain", openRoute(ctx, "/masjid?dari=adzan" + waktu, REQ_MOSQUE_LIST));
        } else {
            b.addAction(R.drawable.ic_stat_imuslim, "Cari masjid terdekat", openRoute(ctx, "/masjid?dari=adzan&cari=1" + waktu, REQ_MOSQUE_LIST));
        }
    }

    /** Membuka tautan di aplikasi lain (mis. rute Google Maps ke masjid terdekat). */
    static PendingIntent openUrl(Context ctx, String url, int req) {
        Intent view = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(ctx, req, view, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent openApp(Context ctx) {
        Intent open = new Intent(ctx, MainActivity.class)
            .putExtra(MainActivity.EXTRA_ROUTE, "/sholat")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, REQ_OPEN, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static NotificationCompat.Builder base(Context ctx, String channel, String title, String body) {
        return new NotificationCompat.Builder(ctx, channel)
            .setSmallIcon(R.drawable.ic_stat_imuslim)
            .setColor(0xFF0E4D3B)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(openApp(ctx))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setShowWhen(true);
    }

    /** Adzan tidak dapat diputar (layanan ditolak sistem/berkas gagal dibuka): tetap beri tahu dengan bunyi. */
    static void showFallback(Context ctx, Bundle extras) {
        ensureChannels(ctx);
        String key = extras == null ? null : extras.getString(AdzanScheduler.EXTRA_KEY);
        boolean test = extras != null && extras.getBoolean(AdzanScheduler.EXTRA_TEST, false);
        AdzanStore.Config c = AdzanStore.load(ctx);
        String time = extras == null ? null : extras.getString(AdzanScheduler.EXTRA_TIME);
        boolean adzan = !test && !"imsak".equals(key);
        boolean mosque = adzan && c.hasMosque();
        String body = Labels.body(time, c.tz, c.cityName, test);
        NotificationCompat.Builder b = base(ctx, CH_SOUND, Labels.title(key, test), mosque ? body + "\n" + c.mosqueLine : body)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true);
        if (adzan) addMosqueActions(ctx, b, c, key);
        notify(ctx, ID_PRAYER, b);
    }

    static void notify(Context ctx, int id, NotificationCompat.Builder b) {
        try {
            NotificationManagerCompat.from(ctx).notify(id, b.build());
        } catch (SecurityException ignored) {
            // izin notifikasi dicabut pengguna
        }
    }
}
