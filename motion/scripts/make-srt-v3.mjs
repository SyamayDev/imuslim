// Subtitle SRT Bahasa Indonesia untuk video v3 (reel & film memakai timeline yang sama).
// Video tanpa voice-over: SRT memuat teks layar (judul, subjudul, isi notifikasi asli).
//   node scripts/make-srt-v3.mjs   → out/imuslim-v3.srt
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import v3 from '../src/data/v3.json' with { type: 'json' };
import { CUES_V3, SEGMENTS } from '../src/v3/timeline.js';

const motion = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FPS = 60;
const item = (time, cat) => v3.reminders.items.find((i) => i.time === time && (!cat || i.cat === cat));
const notif = (n) => `${n.title} — ${n.body}`;
const seg = (scene) => SEGMENTS.find((s) => s.scene === scene);
const head = (scene) => {
  const s = seg(scene);
  return s.time ? `${s.time} · ${s.part}` : '';
};

/** [adegan, frame lokal mulai, selesai, teks] — teks sama persis dengan yang tampil di layar. */
const CUES = [
  ['V3Open', 150, 272, 'iMuslim 3\nApa saja yang baru?'],
  ['V3Dawn', 14, 272, `Satu hari bersama iMuslim.\nKamis, 24 Desember 2026 · ${v3.day.hijri} · jadwal sholat asli Kota Bekasi`],
  ['V3Adzan', 8, 150, `${head('V3Adzan')} — Adzan berbunyi, walau aplikasi ditutup.\nAplikasi Android · volume per waktu sholat · lengkap dengan masjid terdekat.`],
  ['V3Adzan', 150, 280, `${v3.adzan.title} — ${v3.adzan.body}\n${v3.adzan.mosqueLine.replace('\n', ' · ')}`],
  ['V3Radar', 8, 280, `${head('V3Radar')} — Masjid terdekat, langsung dari notifikasi.\n${v3.masjid.nearest.name}: ${v3.masjid.radar[0].label} · ±${v3.masjid.radar[0].walk} menit jalan kaki (contoh di Kota Bekasi, data OpenStreetMap)`],
  ['V3MasjidPhone', 8, 280, `${head('V3MasjidPhone')} — Ke masjid, rutenya siap.\nRute jalan kaki atau kendaraan dibuka di aplikasi peta · ditambah 2 alternatif terdekat.`],
  ['V3HariIni', 8, 280, `${head('V3HariIni')} — Hari Ini: yang penting, tepat waktunya.\nIsinya berganti mengikuti bagian hari: pagi · siang · petang · malam.`],
  ['V3StreakPagi', 8, 140, `${head('V3StreakPagi')} — Streak tilawah, dijaga sepanjang hari.\nTercatat otomatis dari ayat yang benar-benar dibaca.`],
  ['V3StreakPagi', 140, 280, notif(item('06:30', 'quran_streak'))],
  ...CUES_V3.bawel.notifs
    .filter((n) => n[3] != null)
    .map(([tm, cat, , big], i, all) => ['V3Bawel', big, all[i + 1]?.[3] ?? CUES_V3.bawel.app - 8, `${tm.replace(':', '.')} · Pengingat yang (sedikit) bawel. Mode Bawel: ±11× sehari — sampai Anda membaca.\n${notif(item(tm, cat))}`]),
  ['V3Bawel', CUES_V3.bawel.app, 568, 'Juga di dalam aplikasi — dan bisa diatur.\nBawel · Ketat · Sangat ketat · Sekali sehari'],
  ['V3Baca', 8, 280, `${head('V3Baca')} — Cukup satu ayat.\nStreak terjaga — pengingat tilawah hari itu pun berhenti. (Al-Kahf ayat 10 · tercatat · streak 13 hari)`],
  ['V3Kajian', 8, 280, `${head('V3Kajian')} — Belajar di sela kesibukan.\nKajian video dari ${v3.kajian.channels} kanal pilihan, dalam ${v3.kajian.topics.length} topik.`],
  ['V3Buku', 8, 280, `${head('V3Buku')} — Perpustakaan di saku Anda.\n${v3.buku.total} buku berbahasa Indonesia · dibaca langsung di iMuslim · dari IslamHouse · halaman terakhir diingat.`],
  ['V3Kiblat', 8, 280, `${head('V3Kiblat')} — Kiblat yang lebih presisi.\n${String(v3.qibla.bearing).replace('.', ',')}° ke arah barat laut · ± ${v3.qibla.distanceKm.toLocaleString('id-ID')} km ke Ka'bah · dikoreksi ke utara sejati (WMM2025, deklinasi +${String(v3.qibla.declination).replace('.', ',')}°)`],
  ['V3Tasbih', 8, 280, `${head('V3Tasbih')} — Tasbih digital, hitungan tersimpan.\nTarget 33 · 99 · 100 · 1000 — riwayat 7 hari. (Subhanallah · Mahasuci Allah)`],
  ['V3Puasa', 8, 280, `${head('V3Puasa')} — Puasa sunnah, terencana.\nHari ini: ${v3.fasting.today.map((f) => f.label).join(' + ')} · berbuka pukul ${v3.day.times.maghrib.replace(':', '.')}`],
  ['V3Maghrib', 8, 280, `${head('V3Maghrib')} — Waktunya berbuka.\n${notif(item('18:09'))}`],
  ['V3Sudah', 8, 280, `${head('V3Sudah')} — “Sudah sholat Maghrib?”\nDitanyakan setelah waktu sholat — kecuali sudah Anda centang di Hari Ini.`],
  ['V3Tour', 8, 280, `${head('V3Tour')} — Baru pertama kali? Ada panduannya.\nBagian penting disorot satu per satu, di beranda & fitur utama · tombol “?” memutarnya lagi.`],
  ['V3Recap', 10, 222, 'Yang baru di iMuslim 3: Satu hari. Setiap hari.\nAdzan Android · Masjid terdekat · Hari Ini · Streak tilawah · Pengingat bawel · Kajian · 365 buku · Kiblat presisi · Tasbih digital · Kalender puasa · “Sudah sholat?” · Panduan sorotan'],
  ['V3Finale', 24, 168, 'iMuslim 3 · Teman ibadah harian.'],
  ['V3Finale', 168, 834, `Pindai untuk membuka iMuslim — ${v3.url}\nWeb · bisa dipasang · aplikasi Android · Gratis · tanpa akun · tanpa iklan`],
];

const tc = (frame) => {
  const ms = Math.round((frame / FPS) * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

const rows = CUES.map(([scene, a, b, text]) => {
  const s = seg(scene);
  return [s.from + a, s.from + Math.min(b, s.dur), text];
}).sort((x, y) => x[0] - y[0]);
for (let i = 1; i < rows.length; i++) if (rows[i][0] < rows[i - 1][1]) rows[i - 1][1] = rows[i][0];
const srt = rows.map(([a, b, t], i) => `${i + 1}\n${tc(a)} --> ${tc(b)}\n${t}\n`).join('\n');
await mkdir(resolve(motion, 'out'), { recursive: true });
const file = resolve(motion, 'out/imuslim-v3.srt');
await writeFile(file, srt, 'utf8');
const short = rows.filter(([a, b]) => b - a < 90);
console.log(`${file}: ${rows.length} cue${short.length ? `, ${short.length} di bawah 1,5 dtk` : ', semua ≥ 1,5 dtk'}`);
