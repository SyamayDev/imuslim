// Timeline video v3 — "Satu Hari bersama iMuslim". Satu sumber untuk gambar DAN audio
// (scripts/audio/song-v3.mjs mengimpor berkas ini). 60 fps · 100 BPM · 1 ketukan = 36 frame ·
// 1 bar = 144 frame. Semua potongan jatuh di awal bar. File ini sengaja tanpa JSX.
//
// Cerita: satu hari (Kamis, 24 Desember 2026 · 15 Rajab 1448 H · Kota Bekasi), dari Subuh
// sampai malam. Langit di belakang semua adegan mengikuti JAM DUNIA (CLOCK) yang mengalir
// tanpa putus; setiap fitur baru muncul pada jam alaminya.

export const FPS = 60;
export const BEAT = 36;
export const BAR = 144;

/**
 * Segmen: { scene, from, dur, theme, label }
 *  theme: 'dark' | 'light' — warna teks & kartu (langit gelap → teks terang, dan sebaliknya)
 *  time : label jam di eyebrow (format Indonesia "04.14"), part: bagian hari
 */
export const SEGMENTS = [
  { scene: 'V3Open', from: 0, dur: 288, theme: 'dark' },
  { scene: 'V3Dawn', from: 288, dur: 288, theme: 'dark' },
  { scene: 'V3Adzan', from: 576, dur: 288, theme: 'dark', time: '04.14', part: 'Subuh' },
  { scene: 'V3Radar', from: 864, dur: 288, theme: 'dark', time: '04.16', part: 'Subuh' },
  { scene: 'V3MasjidPhone', from: 1152, dur: 288, theme: 'dark', time: '04.20', part: 'Subuh' },
  { scene: 'V3HariIni', from: 1440, dur: 288, theme: 'light', time: '06.35', part: 'Pagi' },
  { scene: 'V3StreakPagi', from: 1728, dur: 288, theme: 'light', time: '06.30', part: 'Pagi' },
  // Bawel: eyebrow judul pertama dihitung adegan dari jam notifikasi yang tampil (PAGI/SIANG menurut
  // batas Dzuhur); `part` di sini hanya untuk judul kedua ("14.30 · Siang")
  { scene: 'V3Bawel', from: 2016, dur: 576, theme: 'light', time: '08.30', part: 'Siang' },
  { scene: 'V3Baca', from: 2592, dur: 288, theme: 'light', time: '14.40', part: 'Siang' },
  { scene: 'V3Kajian', from: 2880, dur: 288, theme: 'light', time: '15.00', part: 'Sore' },
  { scene: 'V3Buku', from: 3168, dur: 288, theme: 'light', time: '15.10', part: 'Sore' },
  { scene: 'V3Kiblat', from: 3456, dur: 288, theme: 'light', time: '15.30', part: 'Ashar' },
  { scene: 'V3Tasbih', from: 3744, dur: 288, theme: 'light', time: '16.50', part: 'Sore' },
  { scene: 'V3Puasa', from: 4032, dur: 288, theme: 'light', time: '17.30', part: 'Menjelang Maghrib' },
  { scene: 'V3Maghrib', from: 4320, dur: 288, theme: 'dark', time: '18.09', part: 'Maghrib' },
  { scene: 'V3Sudah', from: 4608, dur: 288, theme: 'dark', time: '18.39', part: 'Maghrib' },
  { scene: 'V3Tour', from: 4896, dur: 288, theme: 'dark', time: '20.30', part: 'Malam' },
  { scene: 'V3Recap', from: 5184, dur: 288, theme: 'dark' },
  { scene: 'V3Finale', from: 5472, dur: 864, theme: 'dark' },
];
export const DURATION = 6336; // 44 bar = 105,6 dtk

export const VARIANTS_V3 = {
  v3reel: { id: 'IMuslimV3Reel', width: 1080, height: 1920, durationInFrames: DURATION },
  v3film: { id: 'IMuslimV3Film', width: 1920, height: 1080, durationInFrames: DURATION },
};

const hm = (s) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Jam dunia: [frame, "HH:MM"] — interpolasi halus (glide) di antara titik. Lonjakan waktu di antara
 * adegan (mis. 04:40 → 06:00) terjadi cepat di sekitar potongan, seperti time-lapse.
 */
export const CLOCK = [
  [0, '03:20'],
  [260, '03:30'],
  [560, '04:10'],
  [600, '04:14'],
  [1100, '04:20'],
  [1380, '04:40'],
  [1452, '06:20'],
  [1700, '06:30'],
  [1740, '06:30'],
  [2010, '06:40'],
  // pengingat "bawel": jam dunia tepat sama dengan jam tiap notifikasi (lihat CUES_V3.bawel)
  [2016 + 18, '08:30'],
  [2016 + 72, '10:30'],
  [2016 + 108, '12:25'],
  [2016 + 198, '12:30'],
  [2016 + 288, '14:30'],
  [2560, '14:34'],
  [2600, '14:38'],
  [2870, '14:45'],
  [2900, '15:00'],
  [3180, '15:10'],
  [3460, '15:24'],
  [3740, '15:40'],
  [3770, '16:48'],
  [4020, '16:56'],
  [4050, '17:30'],
  [4300, '17:40'],
  [4340, '18:09'],
  [4360, '18:09'],
  [4600, '18:16'],
  [4620, '18:39'],
  [4660, '18:39'],
  [4880, '18:52'],
  [4930, '20:30'],
  [5180, '20:40'],
  [5470, '21:30'],
  [DURATION, '21:45'],
].map(([f, t]) => [f, hm(t)]);

/** Kerapatan siluet kubah/menara di cakrawala (0..1) per frame. */
export const SKYLINE = [
  [0, 0],
  [300, 0],
  [420, 1],
  [576, 1],
  [600, 0.55],
  [1440, 0.55],
  [1460, 0.35],
  [4320, 0.35],
  [4340, 0.9],
  [4880, 0.9],
  [4900, 0.5],
  [5184, 0.5],
  [5300, 0],
  [DURATION, 0],
];

/** Titik penting (frame lokal adegan) — sumber sinkron efek suara & musik. */
export const CUES_V3 = {
  // ---- dipakai langsung oleh adegan & audio (jangan diubah tanpa memeriksa keduanya) ----
  bawel: {
    // [jam, kategori, muncul kecil di ponsel, muncul besar (null = hanya di ponsel)] — di grid
    // seperdelapan; tiap kartu besar tampil ≥ 90 frame (1,5 dtk)
    notifs: [
      ['08:30', 'quran_streak', 18, 18],
      ['10:30', 'quran_streak', 72, null],
      ['12:25', 'daily_reminder', 108, 108],
      ['12:30', 'quran_streak', 198, 198],
      ['14:30', 'quran_streak', 288, 288],
    ],
    app: 396,
    ring: 408,
    settings: 432,
  },
  tourStep: 108,
  recapTile: 12,
  sudahCheck: 180,
  V3Open: { star: 6, morph: 60, hit: 144, wordmark: 168, question: 200 },
  V3Dawn: { title: 20, birds: [190, 236, 262] },
  V3Adzan: { notif: 30, waves: 54, highlight: 216 },
  V3Radar: { rings: 6, pings: [60, 96, 132, 168], nearest: 150, route: 168 },
  V3MasjidPhone: { pop: 144 },
  V3HariIni: { states: [0, 72, 144, 216] },
  V3StreakPagi: { notif: 30, flame: 150 },
  V3Bawel: { notifs: [18, 72, 108, 198, 288], nag: 396, settings: 432 },
  V3Baca: { ayah: 60, count: [96, 120, 144], flame: 216 },
  V3Kajian: { chips: 24 },
  V3Buku: { count: 30, open: 156 },
  V3Kiblat: { lock: 150 },
  V3Tasbih: { notif: 10, count: 54, done: 246 },
  V3Puasa: { today: 120 },
  V3Maghrib: { notif: 24, doa: 140 },
  V3Sudah: { notif: 18, big: 30, ring: 168, check: 180 },
  V3Tour: { steps: [0, 108, 216] },
  V3Recap: { tiles: 12, gather: 222 },
  V3Finale: { hit: 0, qr: 168, cadence: 576 },
};
