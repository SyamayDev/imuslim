// Bagian hari untuk halaman Hari Ini.
import { instantOf } from './prayer.js';

/** Bagian hari: dari jadwal sholat kota bila ada (Subuh–Dzuhur–Ashar–Isya), selain itu dari jam. */
export function periodOf(now, times, tz, today) {
  if (times) {
    const at = (k) => instantOf(today, times[k], tz);
    if (now >= at('subuh') && now < at('dzuhur')) return 'pagi';
    if (now >= at('dzuhur') && now < at('ashar')) return 'siang';
    if (now >= at('ashar') && now < at('isya')) return 'petang';
    return 'malam';
  }
  const h = new Date(now).getHours();
  if (h >= 4 && h < 11) return 'pagi';
  if (h >= 11 && h < 15) return 'siang';
  if (h >= 15 && h < 19) return 'petang';
  return 'malam';
}
