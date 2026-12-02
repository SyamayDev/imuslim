package io.github.syamaydev.imuslim.adzan;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

/** Validasi pengingat native harus sama dengan server (api/_lib/reminders.js validateItems). */
public class ReminderStoreTest {

    private static final long NOW = 1_796_000_000_000L;

    private static JSONObject item(String id, String cat, long at, String url) throws Exception {
        return new JSONObject().put("id", id).put("cat", cat).put("at", at).put("title", "Judul").put("body", "Isi").put("url", url);
    }

    @Test
    public void menerimaPengingatValidUrutWaktuTanpaDuplikat() throws Exception {
        JSONArray arr = new JSONArray()
            .put(item("quran_streak:2026-12-03", "quran_streak", NOW + 7_200_000, "tilawah/"))
            .put(item("dhikr:2026-12-03:pagi", "dhikr", NOW + 3_600_000, "doa/myquran/65/"))
            .put(item("dhikr:2026-12-03:pagi", "dhikr", NOW + 3_700_000, "doa/myquran/65/")) // duplikat
            .put(item("prayer:x", "prayer", NOW + 3_600_000, "")) // adzan bukan bagian pengingat ini
            .put(item("fasting:lama", "fasting", NOW - 3_600_000, "")); // sudah lewat
        List<ReminderStore.Item> list = ReminderStore.parse(arr, NOW);
        assertEquals(2, list.size());
        assertEquals("dhikr:2026-12-03:pagi", list.get(0).id);
        assertEquals("quran_streak:2026-12-03", list.get(1).id);
    }

    @Test
    public void ruteDariUrlTanpaQueryDanUrlLuarDibuang() throws Exception {
        ReminderStore.Item a = ReminderStore.Item.fromJson(item("fasting_reminder:x:eve", "fasting_reminder", NOW, "puasa/?tanggal=2026-12-24"));
        assertEquals("/puasa", a.route());
        ReminderStore.Item b = ReminderStore.Item.fromJson(item("fasting_iftar:x:maghrib", "fasting_iftar", NOW, "doa/equran/141/"));
        assertEquals("/doa/equran/141", b.route());
        ReminderStore.Item c = ReminderStore.Item.fromJson(item("dhikr:x", "dhikr", NOW, "https://evil.example/"));
        assertEquals("", c.url);
        assertEquals("/", c.route());
        assertNull(ReminderStore.Item.fromJson(item("dhikr:x", "dhikr", NOW, "").put("title", "")));
    }

    @Test
    public void berikutnyaSetelahInstan() throws Exception {
        List<ReminderStore.Item> list = ReminderStore.parse(new JSONArray().put(item("dhikr:a", "dhikr", NOW + 1000, "")).put(item("dhikr:b", "dhikr", NOW + 5000, "")), NOW);
        assertEquals("dhikr:b", ReminderStore.next(list, NOW + 1000).id);
        assertNull(ReminderStore.next(list, NOW + 5000));
    }

    @Test
    public void volumeAdzanDibatasi10Sampai100Persen() throws Exception {
        AdzanStore.Config c = new AdzanStore.Config();
        assertEquals(1f, c.volume("subuh"), 0.0001);
        AdzanStore.readVolumes(new JSONObject().put("subuh", 0.5).put("isya", 0).put("dzuhur", 3).put("bukan", 0.2), c);
        assertEquals(0.5f, c.volume("subuh"), 0.0001);
        assertEquals(0.1f, c.volume("isya"), 0.0001);
        assertEquals(1f, c.volume("dzuhur"), 0.0001);
        assertEquals(3, c.volumes.size());
    }
}
