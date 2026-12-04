package io.github.syamaydev.imuslim.adzan;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.json.JSONObject;
import org.junit.Test;

/** Masjid terdekat di notifikasi adzan: hanya teks wajar + rute Google Maps yang diterima. */
public class AdzanStoreMosqueTest {

    private static final String LINE = "Masjid terdekat dari lokasi tersimpan: Masjid Al-Ikhlas (350 m)";
    private static final String URL = "https://www.google.com/maps/dir/?api=1&destination=-6.2075,106.8552&travelmode=walking";

    @Test
    public void menerimaTeksDanRuteGoogleMaps() throws Exception {
        AdzanStore.Config c = new AdzanStore.Config();
        AdzanStore.readMosque(new JSONObject().put("line", LINE).put("url", URL), c);
        assertTrue(c.hasMosque());
        assertEquals(LINE, c.mosqueLine);
        assertEquals(URL, c.mosqueUrl);
    }

    @Test
    public void nullAtauTautanLainMenghapusDataLama() throws Exception {
        AdzanStore.Config c = new AdzanStore.Config();
        AdzanStore.readMosque(new JSONObject().put("line", LINE).put("url", URL), c);
        AdzanStore.readMosque(null, c);
        assertFalse(c.hasMosque());
        AdzanStore.readMosque(new JSONObject().put("line", LINE).put("url", "https://contoh.example/maps"), c);
        assertFalse(c.hasMosque());
        AdzanStore.readMosque(new JSONObject().put("line", "").put("url", URL), c);
        assertFalse(c.hasMosque());
    }
}
