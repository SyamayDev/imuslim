package io.github.syamaydev.imuslim.adzan;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Pengingat ibadah (puasa, tilawah, dzikir) yang disusun aplikasi web untuk 7 hari ke depan
 * (src/features/reminders/plan.js) lalu disimpan di perangkat. Terpisah dari jadwal adzan agar
 * alarm adzan yang sudah ada tidak terpengaruh.
 */
public final class ReminderStore {

    private static final String PREFS = "imuslim_reminders";
    private static final String KEY_ITEMS = "items";
    static final int MAX_ITEMS = 60;
    static final Set<String> CATEGORIES = new HashSet<>(
        Arrays.asList("fasting", "fasting_reminder", "fasting_iftar", "quran_streak", "quran_target", "dhikr", "daily_reminder")
    );
    private static final Pattern ID_RE = Pattern.compile("^[a-z_]+:[\\w:.-]{1,70}$");
    private static final Pattern URL_RE = Pattern.compile("^[a-z0-9][a-z0-9/._?=&%-]{0,120}$", Pattern.CASE_INSENSITIVE);

    private ReminderStore() {}

    public static final class Item {

        public final String id;
        public final String cat;
        public final long at;
        public final String title;
        public final String body;
        public final String url;

        public Item(String id, String cat, long at, String title, String body, String url) {
            this.id = id;
            this.cat = cat;
            this.at = at;
            this.title = title;
            this.body = body;
            this.url = url;
        }

        JSONObject toJson() throws JSONException {
            return new JSONObject().put("id", id).put("cat", cat).put("at", at).put("title", title).put("body", body).put("url", url);
        }

        /** null bila tidak valid (aturan sama dengan validateItems di api/_lib/reminders.js). */
        static Item fromJson(JSONObject o) {
            if (o == null) return null;
            String id = o.optString("id", "");
            String cat = o.optString("cat", "");
            long at = o.optLong("at", 0);
            String title = clip(o.optString("title", ""), 80);
            String body = clip(o.optString("body", ""), 200);
            String url = o.optString("url", "");
            if (!ID_RE.matcher(id).matches() || !CATEGORIES.contains(cat) || at <= 0 || title.isEmpty()) return null;
            if (!URL_RE.matcher(url).matches() || url.contains("..")) url = "";
            return new Item(id, cat, at, title, body, url);
        }

        /** Rute internal aplikasi dari URL relatif (tanpa query), mis. "puasa/?tanggal=…" → "/puasa". */
        String route() {
            String path = url.split("\\?")[0].replaceAll("/+$", "");
            String route = "/" + path;
            return route.matches("^/[a-z0-9/-]{0,40}$") ? route : "/";
        }
    }

    private static String clip(String s, int max) {
        String t = s == null ? "" : s.replaceAll("\\s+", " ").trim();
        return t.length() > max ? t.substring(0, max) : t;
    }

    /** Ubah array JSON dari JavaScript menjadi daftar valid, urut waktu, tanpa duplikat & yang sudah lewat. */
    public static List<Item> parse(JSONArray arr, long now) {
        List<Item> list = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        if (arr == null) return list;
        for (int i = 0; i < arr.length() && list.size() < MAX_ITEMS; i++) {
            Item it = Item.fromJson(arr.optJSONObject(i));
            if (it == null || it.at < now - 60000L || !seen.add(it.id)) continue;
            list.add(it);
        }
        Collections.sort(list, (a, b) -> Long.compare(a.at, b.at));
        return list;
    }

    public static synchronized List<Item> load(Context ctx) {
        String raw = prefs(ctx).getString(KEY_ITEMS, null);
        if (raw == null) return new ArrayList<>();
        try {
            return parse(new JSONArray(raw), 0);
        } catch (JSONException e) {
            return new ArrayList<>();
        }
    }

    public static synchronized void save(Context ctx, List<Item> items) {
        JSONArray arr = new JSONArray();
        try {
            for (Item it : items) arr.put(it.toJson());
        } catch (JSONException ignored) {
            // tidak terjadi untuk nilai primitif
        }
        prefs(ctx).edit().putString(KEY_ITEMS, arr.toString()).apply();
    }

    /** Pengingat berikutnya setelah instan tertentu (null = tidak ada). */
    public static Item next(List<Item> items, long after) {
        for (Item it : items) if (it.at > after) return it;
        return null;
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
