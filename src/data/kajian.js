// Perpustakaan kajian: kanal YouTube pilihan awal + kategori topik.
//
// Kanal diverifikasi pada 2 Desember 2026 lewat feed resmi YouTube
// (https://www.youtube.com/feeds/videos.xml?channel_id=…): ID cocok dengan nama kanal dan kanal
// aktif mengunggah video. Daftar ini sengaja mencakup lembaga & penceramah dari beragam latar
// (ormas, lembaga tafsir, dan dai), BUKAN rekomendasi mazhab tertentu, dan bukan jaminan
// kebenaran setiap materi. Pemilik iMuslim dapat mengubahnya di berkas ini.
export const KAJIAN_VERIFIED_AT = '2026-12-02';

export const CHANNELS = [
  { id: 'UCO3muy2MWpMLBB21a_9DVpw', name: 'NU Online', note: 'Media Nahdlatul Ulama' },
  { id: 'UCQ6rjPZ_Zj7yK9A5jJWCohA', name: 'tvMu Channel', note: 'Televisi Muhammadiyah' },
  { id: 'UCdrvZwKNB9Ys37y2rhInSPA', name: 'Pusat Studi Al-Quran', note: "Lembaga kajian tafsir Al-Qur'an" },
  { id: 'UCg8r6lAzXP9OCyR0G1uBewg', name: 'Kemenag RI', note: 'Kementerian Agama Republik Indonesia' },
  { id: 'UC5KW9VowHehb_jHAhDMZpEQ', name: 'Adi Hidayat Official', note: 'Kanal resmi Ustadz Adi Hidayat' },
  { id: 'UClvc6c04-xEYKFFyeP3yjKA', name: 'Ustadz Abdul Somad Official', note: 'Kanal resmi Ustadz Abdul Somad' },
  { id: 'UC50vyjmknAf3nMvOr37gm1Q', name: 'Al-Bahjah TV', note: 'Lembaga Al-Bahjah (Buya Yahya)' },
  { id: 'UCX-4mrOc5r691SzDhHtkOgw', name: 'Yufid.TV', note: 'Pengajian & ceramah' },
  { id: 'UCP-tWGFUAmVWFz4XyHDz07A', name: 'RodjaTV', note: 'Televisi dakwah Rodja' },
  { id: 'UCJHC3VbFsp7kJ2NxPGltwiw', name: 'Khalid Basalamah Official', note: 'Kanal resmi Ustadz Khalid Basalamah' },
  { id: 'UCIm0qD-5Yk38NM6KuQvfjfQ', name: 'Hanan Attaki', note: 'Kanal Ustadz Hanan Attaki' },
  { id: 'UCp7hJfiiocdY085XnWVrp2Q', name: 'Jeda Nulis', note: "Kanal Habib Husein Ja'far" },
];
export const CHANNEL_IDS = new Set(CHANNELS.map((c) => c.id));
export const channelById = (id) => CHANNELS.find((c) => c.id === id) ?? null;

// Kategori: `query` untuk pencarian YouTube, `keywords` untuk menyaring video kanal pilihan.
export const KAJIAN_CATEGORIES = [
  { id: 'aqidah', label: 'Aqidah & tauhid', query: 'kajian aqidah tauhid', keywords: ['aqidah', 'akidah', 'tauhid', 'iman', 'syirik', 'asmaul husna'] },
  { id: 'fiqih', label: 'Fiqih', query: 'kajian fiqih ibadah', keywords: ['fiqih', 'fikih', 'fiqh', 'hukum', 'halal', 'haram', 'zakat', 'puasa', 'wudhu', 'wudu', 'thaharah'] },
  { id: 'sholat', label: 'Tata cara sholat', query: 'tata cara sholat sesuai sunnah kajian', keywords: ['sholat', 'shalat', 'salat', 'solat', 'tahajud', 'dhuha', 'witir'] },
  { id: 'tafsir', label: "Tafsir Al-Qur'an", query: 'kajian tafsir al quran', keywords: ['tafsir', 'surah', 'surat', 'ayat', "qur'an", 'quran', 'al-quran', 'tadabbur'] },
  { id: 'hadits', label: 'Hadits', query: 'kajian syarah hadits', keywords: ['hadits', 'hadis', 'hadith', 'arbain', 'riyadhus', 'bulughul', 'syarah'] },
  { id: 'sirah', label: 'Sirah Nabawiyah', query: 'kajian sirah nabawiyah', keywords: ['sirah', 'rasulullah', 'nabi muhammad', 'sahabat', 'perang badar', 'hijrah'] },
  { id: 'akhlak', label: 'Akhlak & adab', query: 'kajian akhlak adab islam', keywords: ['akhlak', 'adab', 'sabar', 'syukur', 'ikhlas', 'hati', 'lisan'] },
  { id: 'sejarah', label: 'Sejarah Islam', query: 'kajian sejarah islam', keywords: ['sejarah', 'khilafah', 'kekhalifahan', 'ottoman', 'andalusia', 'walisongo', 'peradaban'] },
  { id: 'pendidikan', label: 'Pendidikan Islam', query: 'kajian pendidikan islam anak', keywords: ['pendidikan', 'pesantren', 'santri', 'ilmu', 'belajar', 'mendidik', 'guru'] },
  { id: 'keluarga', label: 'Keluarga & kehidupan Muslim', query: 'kajian keluarga sakinah islam', keywords: ['keluarga', 'nikah', 'menikah', 'suami', 'istri', 'anak', 'orang tua', 'rumah tangga'] },
  { id: 'motivasi', label: 'Motivasi memperbaiki diri', query: 'kajian hijrah memperbaiki diri', keywords: ['hijrah', 'taubat', 'tobat', 'motivasi', 'semangat', 'memperbaiki diri', 'istiqamah', 'istiqomah'] },
  { id: 'bulan-hijriah', label: 'Tematik bulan Hijriah', query: 'kajian keutamaan bulan', keywords: ['muharram', 'asyura', 'rajab', "sya'ban", 'syaban', 'ramadhan', 'ramadan', 'syawal', 'dzulhijjah', 'zulhijah', 'arafah', 'maulid', 'isra'] },
];
export const categoryById = (id) => KAJIAN_CATEGORIES.find((c) => c.id === id) ?? null;

/** Kategori yang cocok dengan judul/deskripsi video (untuk penyaringan & rekomendasi). */
export function categoriesOf(video) {
  const text = `${video.title} ${video.description ?? ''}`.toLowerCase();
  return KAJIAN_CATEGORIES.filter((c) => c.keywords.some((k) => text.includes(k))).map((c) => c.id);
}

export const DURATIONS = [
  { id: 'any', label: 'Semua durasi' },
  { id: 'short', label: '< 4 menit' },
  { id: 'medium', label: '4–20 menit' },
  { id: 'long', label: '> 20 menit' },
];

export const youtubeWatchUrl = (id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
export const youtubeSearchUrl = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
export const youtubeChannelUrl = (id) => `https://www.youtube.com/channel/${encodeURIComponent(id)}`;
export const youtubeThumb = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
