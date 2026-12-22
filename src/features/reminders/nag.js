// Teks pengingat "bawel" (gaya aplikasi belajar bahasa): banyak variasi supaya tidak terasa
// berulang, makin mendesak menjelang malam, dan menyesuaikan keadaan pengguna — streak yang sedang
// dijaga, streak yang baru putus, atau sudah beberapa hari tidak membaca. Nadanya akrab dan sedikit
// usil, tetapi tidak menyalahkan atau menakut-nakuti soal ibadah.
// Murni (tanpa akses browser) agar mudah diuji. Judul ≤ 80 karakter, isi ≤ 200 (batas server/native).

const fill = (text, vars) => text.replace(/\{(\w)\}/g, (_, k) => String(vars[k] ?? ''));
const pick = (pool, seed) => pool[((seed % pool.length) + pool.length) % pool.length];

// {n} = panjang streak · {d} = hari tanpa bacaan · {k} = pengingat ke-berapa hari ini
const QURAN = {
  // Belum pernah ada bacaan tercatat di perangkat ini.
  new: [
    ['Mulai streak pertamamu hari ini', 'Baca satu ayat saja dan api streak pertamamu langsung menyala.'],
    ['Hari pertama yang baik', 'Kebiasaan besar dimulai dari satu ayat. Coba sekarang, cukup satu menit.'],
    ['Al-Qur’an sudah siap dibaca', 'Belum ada bacaan tercatat di iMuslim. Yuk mulai dari surah yang paling kamu suka.'],
    ['Satu ayat, satu langkah', 'Kami akan mengingatkan beberapa kali hari ini sampai bacaan pertamamu tercatat.'],
  ],
  // Streak masih utuh, hari ini belum membaca.
  protect: [
    ['Streak {n} hari menunggumu', 'Belum ada ayat terbaca hari ini. Satu ayat pun cukup untuk menjaga api streak tetap menyala.'],
    ['Api streak-mu mulai redup', '{n} hari berturut-turut sudah kamu jaga. Jangan biarkan hari ini jadi yang pertama terlewat.'],
    ['Halo, ini iMuslim lagi', 'Kami akan terus mengingatkan sampai ada bacaan hari ini. Cara tercepat membuat kami diam: baca satu ayat.'],
    ['{n} hari, sayang kalau putus', 'Lima menit tilawah sekarang, lalu tenang seharian. Yuk!'],
    ['Sudah buka mushaf hari ini?', 'Streak {n} hari-mu belum aman. Lanjutkan dari ayat terakhir yang kamu baca.'],
    ['Ayat-ayat menunggumu', 'Streak {n} hari masih aman kalau kamu membaca hari ini. Satu ayat saja sudah tercatat.'],
  ],
  // Kemarin terlewat → streak baru saja putus.
  broken: [
    ['Streak-mu putus kemarin', 'Tidak apa-apa. Hari ini kesempatan memulai lagi — satu ayat untuk menyalakan streak baru.'],
    ['Ayo bangkit lagi hari ini', 'Kemarin terlewat, hari ini jangan. Streak baru dimulai dari satu ayat.'],
    ['Kemarin terlewat, hari ini belum', 'Kami masih di sini mengingatkan. Yuk lanjutkan tilawahmu.'],
    ['Mulai lagi dari hari ini', 'Yang penting bukan tidak pernah terlewat, tapi segera kembali. Satu ayat dulu?'],
  ],
  // 2–3 hari tanpa bacaan.
  miss: [
    ['Sudah {d} hari tanpa tilawah', 'iMuslim kangen melihatmu membaca. Satu ayat saja hari ini, yuk.'],
    ['Kami kangen kamu', '{d} hari belum ada bacaan tercatat. Mushafmu menunggu di halaman terakhir.'],
    ['Pengingat dari teman lama', 'Sudah {d} hari. Tidak perlu banyak — beberapa ayat sudah sangat berarti.'],
    ['Masih ingat ayat terakhirmu?', 'Sudah {d} hari berlalu. Yuk lanjutkan sebelum lupa.'],
  ],
  // ≥ 4 hari tanpa bacaan.
  long: [
    ['{d} hari tanpa Al-Qur’an', 'Kami tidak akan bosan mengingatkan. Buka iMuslim dan baca satu ayat hari ini.'],
    ['Halo? Masih di sana?', 'Sudah {d} hari sejak bacaan terakhirmu. Satu ayat untuk memulai kembali?'],
    ['Tidak ada kata terlambat', 'Sudah {d} hari, tapi pintu untuk kembali membaca selalu terbuka. Mulai hari ini, yuk.'],
  ],
};

// Pengingat pertama hari itu (pagi).
const MORNING = {
  protect: [
    ['Pagi! Streak {n} hari menunggu', 'Awali hari dengan beberapa ayat — setelah itu pengingat hari ini langsung berhenti.'],
    ['Selamat pagi, penjaga streak', 'Hari ke-{m} streak-mu dimulai sekarang. Satu ayat sebelum beraktivitas?'],
  ],
  plain: [
    ['Selamat pagi! Tilawah dulu?', 'Beberapa ayat pagi ini sudah cukup untuk memulai kebiasaan baik.'],
    ['Pagi yang tenang untuk tilawah', 'Sebelum sibuk, sempatkan satu-dua ayat. Kami ingatkan lagi nanti kalau belum.'],
  ],
};

// Pengingat ke-4 dan seterusnya: terang-terangan menghitung.
const COUNTER = {
  streak: [
    ['Pengingat ke-{k} hari ini', 'Kami tidak akan berhenti sampai ada ayat terbaca hari ini. Streak {n} hari dipertaruhkan.'],
    ['Kami muncul lagi (ke-{k})', 'Satu ayat dan kami diam sampai besok. Streak {n} hari-mu aman.'],
    ['Masih belum, ya?', 'Ini sudah pengingat ke-{k}. Streak {n} hari-mu tinggal menunggu satu ayat.'],
  ],
  plain: [
    ['Pengingat ke-{k} hari ini', 'Kami tidak akan berhenti sampai ada ayat terbaca hari ini. Satu ayat saja cukup.'],
    ['Kami muncul lagi (ke-{k})', 'Baca satu ayat dan pengingat hari ini langsung berhenti.'],
  ],
};

// Satu atau dua pengingat terakhir sebelum jam tenang.
const LATE = {
  streak: [
    ['Streak {n} hari belum aman', 'Hari hampir berakhir dan belum ada bacaan. Cukup beberapa ayat untuk menyelamatkannya.'],
    ['Malam ini penentuan', 'Streak {n} hari akan terputus malam ini bila belum membaca. Satu ayat sekarang?'],
  ],
  plain: [
    ['Hari ini belum ada tilawah', 'Belum ada bacaan tercatat hari ini. Cukup beberapa ayat sebelum tidur.'],
    ['Sebelum hari berganti', 'Masih ada waktu membaca satu ayat hari ini. Yuk sempatkan.'],
  ],
};

const LAST = {
  streak: [
    ['Kesempatan terakhir hari ini', 'Ini pengingat terakhir kami hari ini. Selamatkan streak {n} hari dengan satu ayat sekarang.'],
    ['Darurat streak!', 'Sebentar lagi hari berganti. Streak {n} hari hilang kalau belum membaca sekarang.'],
    ['Streak {n} hari di ujung tanduk', 'Buka mushaf satu menit saja — setelah itu kami janji diam sampai besok.'],
  ],
  plain: [
    ['Kesempatan terakhir hari ini', 'Baca beberapa ayat sebelum hari berganti agar tilawah hari ini tercatat.'],
    ['Pengingat terakhir hari ini', 'Sebelum tidur, sempatkan satu ayat. Kami tidak akan mengganggu lagi sampai besok.'],
  ],
};

/** Keadaan pengguna untuk memilih nada pesan. `missed` = hari penuh tanpa bacaan (null = belum pernah). */
export function quranMood({ streak = 0, missed = null } = {}) {
  if (missed === null) return 'new';
  if (missed === 0) return streak > 0 ? 'protect' : 'new';
  if (missed === 1) return 'broken';
  return missed <= 3 ? 'miss' : 'long';
}

/** "Lanjut: Al-Kahfi ayat 23." bila muat dalam batas isi notifikasi. */
function withLastRead(body, lastRead) {
  if (!lastRead?.surahLatin || !lastRead.ayah) return body;
  const extra = ` Lanjut: ${lastRead.surahLatin} ayat ${lastRead.ayah}.`;
  return body.length + extra.length <= 200 ? body + extra : body;
}

/**
 * Teks pengingat tilawah ke-`index` dari `total` hari itu.
 * @param ctx { streak, missed, dayNum, lastRead } — streak/missed berlaku untuk hari pengingat itu.
 */
export function streakText(index, total, { streak = 0, missed = null, dayNum = 0, lastRead = null } = {}) {
  const mood = quranMood({ streak, missed });
  const hasStreak = mood === 'protect';
  const vars = { n: streak, m: streak + 1, d: missed ?? 0, k: index + 1 };
  const seed = dayNum * 3 + index;
  let pool;
  if (total === 1) pool = QURAN[mood];
  else if (index === total - 1) pool = LAST[hasStreak ? 'streak' : 'plain'];
  else if (index === total - 2 && total >= 4) pool = LATE[hasStreak ? 'streak' : 'plain'];
  else if (index === 0) pool = mood === 'protect' ? MORNING.protect : mood === 'new' ? MORNING.plain : QURAN[mood];
  else if (index >= 3) pool = COUNTER[hasStreak ? 'streak' : 'plain'];
  else pool = QURAN[mood];
  const [title, body] = pick(pool, seed);
  return [fill(title, vars), withLastRead(fill(body, vars), lastRead)];
}

const TARGET = [
  ['Target tilawah hari ini', 'Target bacaan hari ini belum tercapai. Sedikit lagi, insyaAllah.'],
  ['Sedikit lagi sampai target', 'Kamu sudah membaca hari ini — tinggal sedikit lagi menuju target harian.'],
  ['Target harian memanggil', 'Lingkaran target hari ini belum penuh. Beberapa ayat lagi?'],
];
export const targetText = (dayNum) => pick(TARGET, dayNum);

const DHIKR_FOLLOW = {
  pagi: [
    ['Dzikir pagi belum dicentang', 'Masih ada waktu sebelum siang. Centang di Hari Ini setelah selesai supaya kami berhenti bertanya.'],
    ['Sudah dzikir pagi?', 'Beberapa menit dzikir pagi menenangkan seharian. Kalau sudah, centang di Hari Ini.'],
  ],
  petang: [
    ['Dzikir petang belum dicentang', 'Masih sempat sebelum malam. Centang di Hari Ini setelah selesai, ya.'],
    ['Sudah dzikir petang?', 'Tutup hari dengan dzikir petang. Kalau sudah, centang di Hari Ini supaya kami tidak bertanya lagi.'],
  ],
};
export const dhikrFollowText = (kind, dayNum) => pick(DHIKR_FOLLOW[kind], dayNum);

const PRAYER_FOLLOW = [
  ['Sudah sholat {p}?', 'Waktu {p} masuk pukul {t}. Kalau sudah, centang di Hari Ini supaya kami berhenti bertanya.'],
  ['{p} sudah ditunaikan?', 'Kami tanya karena peduli. Centang “Sholat {p}” di Hari Ini bila sudah.'],
  ['Jangan sampai {p} terlewat', 'Waktunya sudah masuk sejak pukul {t}. Masih sempat, yuk.'],
];
/** "Sudah sholat Dzuhur?" — `label` nama sholat, `time` "HH:MM" waktu masuknya. */
export function prayerFollowText(label, time, seed) {
  const [title, body] = pick(PRAYER_FOLLOW, seed);
  const vars = { p: label, t: time };
  return [title.replace(/\{p\}/g, label), body.replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '')];
}
