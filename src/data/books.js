// Perpustakaan buku keislaman (katalog Open Library).
// Kueri kategori diuji 2 Desember 2026 (bahasa Indonesia): semuanya mengembalikan hasil.
export const BOOK_CATEGORIES = [
  { id: 'sholat', label: 'Panduan sholat', query: 'sholat OR shalat OR salat' },
  { id: 'fiqih', label: 'Fiqih ibadah', query: 'fiqih OR fikih OR fiqh' },
  { id: 'aqidah', label: 'Aqidah', query: 'aqidah OR akidah OR tauhid' },
  { id: 'akhlak', label: 'Akhlak & adab', query: 'akhlak OR adab' },
  { id: 'tafsir', label: "Tafsir Al-Qur'an", query: 'tafsir' },
  { id: 'hadits', label: 'Hadits', query: 'hadits OR hadis OR hadith' },
  { id: 'sirah', label: 'Sirah Nabawiyah', query: 'sirah OR "nabi muhammad"' },
  { id: 'sejarah', label: 'Sejarah Islam', query: '"sejarah islam" OR "peradaban islam"' },
  { id: 'pendidikan', label: 'Pendidikan Islam', query: '"pendidikan islam"' },
  { id: 'pemula', label: 'Untuk pemula', query: '"pengantar islam" OR "mengenal islam" OR "dasar-dasar islam"' },
  { id: 'diri', label: 'Pengembangan diri', query: '"pengembangan diri" islam OR motivasi islam' },
];
export const bookCategoryById = (id) => BOOK_CATEGORIES.find((c) => c.id === id) ?? null;

// Buku pilihan awal: karya ulama/penulis Indonesia & rujukan sirah yang tercatat di Open Library
// (ID work diverifikasi 2 Desember 2026). Hampir semuanya hanya berstatus katalog di Open Library;
// labelnya ditampilkan apa adanya. Pilihan ini bukan peringkat, dan bisa diubah pemilik iMuslim.
export const BOOK_PICKS = [
  { id: 'OL295667W', note: 'Panduan sholat — Prof. T.M. Hasbi Ash Shiddieqy' },
  { id: 'OL295651W', note: 'Pengantar fiqih muamalah — Hasbi Ash Shiddieqy' },
  { id: 'OL2609754W', note: 'Renungan tafsir — M. Quraish Shihab' },
  { id: 'OL24321730W', note: 'Sirah Nabawiyah — Shafiyyurrahman Al-Mubarakfuri' },
  { id: 'OL24321719W', note: "Sirah Nabawiyah — Muhammad Sa'id Ramadhan Al-Buthy" },
  { id: 'OL23977142W', note: 'Sejarah peradaban Islam di Indonesia — Musyrifah Sunanto' },
];
export const BOOK_PICK_QUERY = `key:(${BOOK_PICKS.map((b) => `/works/${b.id}`).join(' OR ')})`;
