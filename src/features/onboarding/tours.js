// Isi panduan sorotan (tur). Tiap langkah menyorot elemen nyata di layar (`target`, selektor CSS;
// elemen pertama yang terlihat dipakai) dengan cincin beranimasi, lalu menjelaskan cara memakainya.
// Langkah tanpa `target` tampil di tengah layar. Langkah yang elemennya tidak ada/tersembunyi
// (mis. navigasi bawah di desktop) dilewati otomatis, jadi satu tur cocok untuk HP & desktop.
// Berkas ini kecil dan ikut bundel utama (dipakai tombol "Panduan"); mesinnya dimuat terpisah.

export const TOURS = {
  welcome: {
    label: 'Panduan iMuslim',
    steps: [
      {
        title: 'Selamat datang di iMuslim',
        // Singkat: kartu ini tampil saat halaman baru dimuat, jadi jangan lebih besar dari judul beranda.
        text: 'Teman ibadah harian Anda, tanpa akun & iklan. Ikuti tur ±1 menit untuk mengenal fiturnya.',
        brand: true,
      },
      {
        target: '.next-prayer',
        title: 'Waktu sholat berikutnya',
        text: 'Hitung mundur ke sholat berikutnya selalu tampil di sini. Belum ada kota? Tekan “Pilih kota” atau gunakan lokasi Anda.',
      },
      {
        target: '.hero__cta',
        title: 'Mulai membaca Al-Qur’an',
        text: 'Ayat yang Anda baca tercatat otomatis, jadi streak tilawah harian langsung berjalan tanpa perlu menandai apa pun.',
      },
      {
        target: '.continue__item--streak',
        title: 'Streak tilawah Anda',
        text: 'Api ini menyala selama Anda membaca setiap hari. Bila hari ini belum membaca, kartu ini berubah mendesak — dan iMuslim akan rajin mengingatkan.',
      },
      {
        target: '.features',
        title: 'Semua fitur ada di sini',
        text: 'Jadwal sholat, masjid terdekat, kalender puasa, doa & dzikir, hadits, kajian, buku, tasbih, kiblat, dan zakat. Ketuk kartunya untuk membuka.',
      },
      {
        target: '[data-tour="nav"]',
        title: 'Pindah fitur kapan saja',
        text: 'Fitur inti selalu bisa dijangkau dari bilah navigasi ini, di halaman mana pun Anda berada.',
      },
      {
        target: '[data-tour="menu"]',
        title: 'Tombol Menu',
        text: 'Fitur yang tidak muat di bilah bawah ada di sini: Masjid, Tilawah, Kiblat, Pengingat, Pengaturan, dan lainnya.',
      },
      {
        target: '[data-tour="help"]',
        title: 'Butuh petunjuk lagi?',
        text: 'Tekan tombol tanda tanya ini di halaman mana pun untuk melihat panduan khusus halaman tersebut.',
      },
      {
        title: 'Siap memulai',
        text: 'Dua langkah agar iMuslim bekerja maksimal: pilih kota untuk jadwal sholat & adzan, lalu aktifkan pengingat tilawah dan ibadah lainnya.',
        actions: [
          { to: '/sholat', label: 'Pilih kota jadwal sholat' },
          { to: '/pengingat', label: 'Aktifkan pengingat' },
        ],
      },
    ],
  },
  quran: {
    label: 'Panduan Al-Qur’an',
    steps: [
      { target: '.quran-tools__search', title: 'Cari surah atau ayat', text: 'Ketik nama surah (mis. “kahfi”), nomor surah, atau “18:10” untuk langsung ke ayat tertentu.' },
      { target: '.last-read', title: 'Lanjutkan bacaan', text: 'Posisi ayat terakhir yang Anda baca tersimpan di sini. Sekali ketuk, langsung lanjut.' },
      { target: '.surah-row', title: 'Buka sebuah surah', text: 'Ketuk surah untuk membaca teks Arab, latin, terjemahan, dan memutar audio per ayat.' },
    ],
  },
  surah: {
    label: 'Panduan membaca surah',
    steps: [
      { target: '.surah-head__actions', title: 'Dengarkan murattal', text: 'Putar audio seluruh surah. Ayat yang sedang dibacakan disorot dan layar mengikutinya.' },
      { target: '.surah-bar', title: 'Pindah ayat & pilih qari', text: 'Lompat ke ayat tertentu dan pilih suara qari favorit Anda.' },
      { target: '.ayah__actions', title: 'Aksi per ayat', text: 'Putar, tandai (bookmark), salin, bagikan, atau buka tafsir untuk ayat ini.' },
      { target: '.ayah', title: 'Streak tercatat otomatis', text: 'Ayat yang tampil cukup lama di layar dihitung terbaca. Tidak perlu menekan apa pun untuk menjaga streak.' },
    ],
  },
  sholat: {
    label: 'Panduan jadwal sholat',
    steps: [
      { target: '.sholat-city', title: 'Pilih kota Anda', text: 'Tekan “Gunakan lokasi saya” atau ketik nama kota. Jadwal dari Kemenag (lewat myQuran) untuk kota tersebut.' },
      { target: '.today-hero', title: 'Hitung mundur sholat', text: 'Waktu sholat berikutnya dan sisa waktunya. Garis di bawah menunjukkan posisi Anda di antara dua waktu sholat.' },
      { target: '.sholat-tabs', title: 'Harian atau sebulan', text: 'Ganti ke tampilan bulanan untuk jadwal imsakiyah satu bulan penuh.' },
      { target: '.sholat-adzan', title: 'Adzan & notifikasi', text: 'Aktifkan agar iMuslim mengumandangkan adzan / memberi notifikasi tiap waktu sholat — lengkap dengan rekomendasi masjid terdekat.' },
    ],
  },
  masjid: {
    label: 'Panduan masjid terdekat',
    steps: [
      { target: '.masjid-start__cta', title: 'Satu ketukan saja', text: 'Tekan “Gunakan lokasi saya”. Lokasi hanya diminta saat tombol ini ditekan dan tersimpan di perangkat Anda.' },
      { target: '.masjid-recommend', title: 'Rekomendasi masjid terdekat', text: 'Masjid paling dekat beserta jarak, waktu jalan kaki, dan tombol rute langsung ke Google Maps.' },
      { target: '.mosque--nearest', title: 'Masjid paling dekat', text: 'Daftar diurutkan dari yang terdekat. Tekan “Rute jalan kaki” atau “Kendaraan” untuk membuka peta.' },
      { target: '.masjid-here', title: 'Sedang di tempat lain?', text: 'Perbarui lokasi, ganti tempat, atau perluas radius pencarian ke 8 km.' },
      {
        target: '[aria-labelledby="masjid-notif"]',
        title: 'Masjid di notifikasi adzan',
        text: 'Saat adzan berbunyi, notifikasinya langsung menyebut masjid terdekat dan tombol “Rute ke masjid”.',
      },
    ],
  },
  tilawah: {
    label: 'Panduan tilawah & streak',
    steps: [
      { target: '.streak-hero', title: 'Streak harian Anda', text: 'Jumlah hari berturut-turut Anda membaca Al-Qur’an. Baca minimal satu ayat setiap hari agar api tidak padam.' },
      { target: '.goal', title: 'Target harian', text: 'Atur target ayat atau halaman per hari. Lingkaran ini penuh begitu target hari ini tercapai.' },
    ],
  },
  kiblat: {
    label: 'Panduan arah kiblat',
    steps: [
      { target: '.qibla-start__cta', title: 'Tentukan lokasi', text: 'Tekan tombol ini; arah kiblat dihitung di perangkat dari koordinat Anda ke Ka’bah.' },
      { target: '.compass-panel', title: 'Kompas kiblat', text: 'Tekan “Aktifkan kompas”, pegang ponsel mendatar jauh dari logam, lalu putar badan sampai penanda Ka’bah berada di atas.' },
      { target: '.kiblat-howto', title: 'Tips akurasi', text: 'Arah melompat-lompat? Gerakkan ponsel membentuk angka 8 beberapa kali untuk kalibrasi, lalu bandingkan dengan arah saf masjid.' },
    ],
  },
  pengingat: {
    label: 'Panduan pengingat',
    steps: [
      { target: '.remind-status', title: 'Aktifkan pengingat', text: 'Satu tombol untuk mengizinkan notifikasi. Status di sini menunjukkan apakah pengingat benar-benar terpasang.' },
      { target: '.streak-mode', title: 'Seberapa bawel?', text: 'Mode “Bawel” mengingatkan berkali-kali sepanjang hari sampai Anda membaca — seperti aplikasi belajar bahasa. Pengingat langsung berhenti begitu ada ayat terbaca.' },
      { target: '[aria-labelledby="r-dzikir"]', title: 'Dzikir & sholat', text: 'Pengingat dzikir pagi/petang dan “sudah sholat?” akan bertanya lagi sampai Anda mencentangnya di halaman Hari Ini.' },
      { target: '[aria-labelledby="r-tenang"]', title: 'Jam tenang', text: 'Tidak ada pengingat di jam ini (kecuali sahur), jadi tidur Anda tetap tenang.' },
    ],
  },
};

/** Id tur untuk sebuah path, atau null. */
export function tourForPath(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/') return 'welcome';
  if (p === '/quran') return 'quran';
  if (/^\/quran\/\d+$/.test(p)) return 'surah';
  const id = p.slice(1);
  return ['sholat', 'masjid', 'tilawah', 'kiblat', 'pengingat'].includes(id) ? id : null;
}

// Tur yang sedang berjalan (satu saja) — dibagi antara tombol Panduan, host tur, dan Pengaturan.
let active = null;
const listeners = new Set();
export const tourState = {
  get: () => active,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
export function startTour(id) {
  if (!TOURS[id] || active === id) return;
  active = id;
  listeners.forEach((fn) => fn());
}
export function endTour() {
  if (active === null) return;
  active = null;
  listeners.forEach((fn) => fn());
}
