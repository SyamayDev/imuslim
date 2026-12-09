# Audit & Migrasi iMuslim (Oktober 2026)

Dokumen ini mencatat kondisi situs lama, bukti pengujian API, dan keputusan migrasi ke iMuslim v2 (React + Vite).
Tanggal audit & pengujian: **24 Oktober 2026**. Lingkungan: Windows 11, Node.js 22.19, Google Chrome 156.
Kode situs lama tidak dihapus — seluruhnya diarsipkan di folder [`legacy/`](../legacy) untuk rujukan.

---

## 1. Inventaris situs lama → status di v2

| Halaman lama | Teknologi | Fitur yang ada | Status di v2 |
|---|---|---|---|
| `index.html` (beranda) | Bootstrap 4+5, jQuery, Owl, Swiper | Sapaan, carousel 8 foto + kutipan, pintasan fitur, slider motivasi, 4 video YouTube, footer | Dibangun ulang: sapaan sesuai waktu, tanggal Masehi + Hijriah, kartu sholat berikutnya, lanjutkan membaca, ayat & hadits hari ini (dari API), 4 video (judul asli terverifikasi) |
| `quran/` | Vue 2 + vue-resource, Select2 | Daftar surah, cari, suara, favorit, paginasi, detail modal, audio surah & per ayat, salin, bagikan, terakhir dibaca | Semua dipertahankan + route per surah, tafsir per ayat, 6 qari, bookmark ayat jamak, pintasan `2:255` |
| `jadwalsholatdanimsakiah/` | jQuery, Select2 | Pilih kota, GPS + reverse geocode, harian/bulanan, countdown, adzan otomatis, running text | Dipertahankan; GPS hanya saat diklik, tanpa kota bawaan, zona WIB/WITA/WIT, adzan hanya bila dinyalakan |
| `doa/` | Vue 2 | Daftar, cari, suara, paginasi, detail, salin, bagikan, simpan | Dipertahankan + koleksi kedua (equran.id, dengan latin & dalil) |
| `hadist/` | Vue 2 | 9 kitab, paginasi rentang, cari nomor, salin, bagikan, simpan | Dipertahankan + Arbain An-Nawawi; API diganti (lihat §3) |
| `kalender/` | JS + Bootstrap modal | Grid bulan, Hijriah, tandai acara, daftar acara, bagikan, countdown, notifikasi | Dipertahankan; Hijriah diganti metode yang dapat dijelaskan, acara jamak per tanggal |
| `kiblat/` | Vue 2 | GPS, sudut kiblat, kompas SVG, peta Google | Dipertahankan; ditambah input manual & pencarian tempat, peta `YOUR_API_KEY` dihapus |
| `kalkulatorzakat/` | Vue 2 | Zakat penghasilan, harga emas | Dipertahankan + zakat maal & fitrah; harga emas palsu dihapus |
| `setting/` | jQuery | Akun, sandi, bahasa, notifikasi, lokasi, metode, ukuran font, form dukungan | Diganti pengaturan yang benar-benar berfungsi (lihat §2) |
| `test.html` | — | Uji coba equran.id (judul salah: "Al-Ikhlas" vs isi Al-Fatihah) | Diarsipkan |

## 2. Masalah yang ditemukan di situs lama

**Fungsional & data**
- Halaman doa **kosong**: kode memeriksa `res.data.arab`/`res.data.indo`, padahal API myQuran kini mengembalikan `doa`/`artinya`; semua item tersaring. Kode juga menembakkan **108 request paralel** padahal ada `/v2/doa/semua`.
- Transliterasi doa **dikarang** dengan penggantian huruf Arab → Latin naif (`arabicToLatin`). Di v2 latin hanya ditampilkan bila disediakan sumber.
- Hadits: `api.hadith.gading.dev` gagal TLS (lihat §3) → halaman hadits tidak bisa memuat apa pun.
- Audio Al-Qur'an per ayat digabung dengan teks **berdasarkan indeks array** dari dua API berbeda.
- Basmalah ditampilkan juga di **At-Taubah** (seharusnya tidak).
- Kalkulator zakat "mengambil harga emas" dengan **angka tetap** `USD 2300/oz` dan kurs `15600` (data palsu yang tampak nyata), serta menampilkan nilai zakat walau tidak wajib.
- Kalender: Hijriah dihitung dari **satu tanggal acuan (26 Feb 2025)** dengan panjang bulan buatan; kunci tanggal acara dibuat dengan `toISOString()` sehingga di WIB **tersimpan mundur 1 hari**; modal hitung mundur muncul setiap kali halaman dibuka; izin notifikasi diminta saat startup; ikon notifikasi `via.placeholder.com`.
- Jadwal sholat: `confirm()` audio saat halaman dibuka, fallback diam-diam ke **Bekasi**, path audio `../../myassets/...` keluar dari `/muslimweb/`, header `User-Agent` palsu `email@example.com` ke Nominatim, `alert()` untuk error.
- Kiblat: URL Google Static Maps dengan `key=YOUR_API_KEY` (gambar selalu rusak).

**Tautan, aset, branding**
- `index.html` memuat `myasset/js/homepages.js` (folder tidak ada), `_manifest.json` dan `service-worker.js` (tidak ada → 404), Font Awesome **Pro** kit, Bootstrap 4 **dan** 5 sekaligus.
- Tautan mati: `page-about.html`, `page-profile.html`, `page-signin-email.html`, `href="#"` (sosial, kebijakan privasi, "Motivasi"), logo ke `../quranweb/`.
- Share memakai `example.com`, `alquran-digital.example.com`, `hadith-digital.example.com`, dan modal share template **"Checkout Nepro!" → orinostudio.com**.
- Metadata template "Nepro – The Multipurpose Mobile HTML5 Template", `lang="en"`, `maximum-scale=1` (zoom dikunci).
- Branding lama "Kita Berbagi Community", tautan forum kitaberbagi.com dan easydigital.co.id.
- Teks placeholder: deskripsi Haji "Professional-grade CSS extension language."; kutipan "Doa adalah senjata seorang mukmin" diatribusikan ke Abu Dawud & Tirmidzi (tidak dapat diverifikasi — dihapus; v2 mengambil ayat & hadits langsung dari API).

**Privasi & keamanan**
- **Nama dan nomor telepon pribadi** tertanam di menu profil semua halaman.
- Form "ubah kata sandi" menyimpan **kata sandi teks polos** ke `localStorage.userPassword` (v2 menghapus kunci ini saat migrasi).
- Form dukungan hanya `alert()` tanpa mengirim apa pun.

**Aset**
- 8 foto beranda (1,7–2,8 MB/foto, total ±19 MB) berukuran 1792×1024 — format khas generator gambar AI — dengan detail tidak akurat (kantong uang bersimbol `$`, Masjidil Haram yang tidak sesuai aslinya). Tidak dipakai di v2.
- ±20 MB aset template (gambar `brands/`, `persons/`, ikon pembayaran, dst.) yang tidak terkait aplikasi.

## 3. Pengujian API (24 Oktober 2026)

Diuji dari Node.js 22 (`fetch`, OpenSSL) dan curl (Schannel) dengan header `Origin: https://syamaydev.github.io`, lalu dari Chrome lewat Playwright. Respons asli direkam di [`src/test/fixtures/`](../src/test/fixtures) dan dipakai tes pemetaan.

| Endpoint | Hasil | CORS | Catatan & keputusan |
|---|---|---|---|
| `api.myquran.com/v2/sholat/kota/semua` | 200 · 518 kota · ±0,4 s | `*` | Dipakai |
| `api.myquran.com/v2/sholat/jadwal/{id}/{y}/{m}` | 200 · 31 hari, field `date` ISO · `data.id` berupa **angka** (nol di depan hilang: `"0105"` → `105`) | `*` | Dipakai. ID tidak dikenal → 400 `{status:false, message:"Data not found"}` |
| `api.myquran.com/v2/doa/{n}` & `/doa/semua` | 200 · 108 doa · **skema berubah** (`doa`, `artinya`, `latin` kosong) | `*` | Dipakai `/semua` (1 request) |
| `equran.id/api/v2/surat`, `/surat/{n}`, `/tafsir/{n}` | 200 · gzip | `*` | Sumber utama Al-Qur'an (latin, terjemahan, 6 qari) |
| `equran.id/api/surat` (v1, dipakai kode lama) | 200 | `*` | Diganti v2 (audio per ayat langsung dari sumber yang sama) |
| `equran.id/api/doa` | 200 · 227 doa + latin + dalil | `*` | Koleksi doa utama |
| `api.alquran.cloud/v1/...` | 200 · rate limit 12 req/detik | `*` | Ayat harian & cadangan detail surah (dipetakan per `numberInSurah`) |
| `cdn.islamic.network` audio | 200 `audio/mpeg` | — | Audio cadangan |
| **`api.hadith.gading.dev/books`** | **Gagal TLS handshake** — 3× via curl/Schannel (`SEC_E_ILLEGAL_MESSAGE`), 2× via Node/OpenSSL (`ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE`); HTTP biasa → 404 | — | Bukan timeout: sertifikat edge tidak tersedia. **Diganti** |
| `hadis-api-id.vercel.app/hadith…` | 200 · 9 kitab, paginasi `page/limit`, 404 JSON untuk data tidak ada | `*` | Sumber hadits utama |
| `api.myquran.com/v2/hadits/perawi`, `/{slug}/{n}`, `/arbain/semua` | 200 · dataset 9 kitab yang sama | `*` | Cadangan hadits (konkurensi maks. 4) + Arbain |
| `api.hadith.sutanlab.id` | Sertifikat kedaluwarsa | — | Tidak dipakai |
| `api.myquran.com/v2/cal/hijr/{date}` | 200 · memakai `adj: -1` | `*` | Hanya pembanding tanggal Hijriah |
| `api.aladhan.com` (gToH, calendar method 20) | 200 | `*` | Diuji, tidak dipakai (menghindari metode hitung berbeda) |
| `cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/…/xau.min.json` | 200 · bertanggal | `*` | Harga spot emas referensi (cadangan: `currency-api.pages.dev`) |
| `api.exchangerate-api.com/v4/latest/IDR` (kode lama) | 200 | `*` | Tidak dipakai — kode lama mengalikannya dengan harga emas palsu |
| `data-asg.goldprice.org` | 403 | — | Tidak dipakai |
| `nominatim.openstreetmap.org` reverse & search | 200 | `*` | Hanya atas klik pengguna, ≤ 1 req/detik, dengan atribusi |
| YouTube oEmbed (4 video lama) | 200 | — | Judul & kanal asli diverifikasi; judul lama hanya parafrase |

Pemetaan ID kota → zona waktu: ID kota myQuran berprefiks 2 digit per provinsi (34 provinsi, diverifikasi dengan mengambil satu jadwal per prefiks).

### Pemeriksaan ulang jadwal — seluruh 518 kota (24 Oktober 2026, malam)

Laporan pengguna: beranda menampilkan *"Jadwal belum bisa dimuat — format data berubah"*. Penyebabnya bug validasi
iMuslim, bukan API: ID kota dari daftar berbentuk teks 4 digit (`"0105"`), sedangkan respons jadwal mengirim angka
(`105`). Pembandingan teks `"105" !== "0105"` menolak **semua kota berawalan 0** (Aceh, Sumatra Utara, Sumatra Barat,
Riau, Kepulauan Riau, Jambi, Bengkulu, Sumatra Selatan, Bangka Belitung). Perbaikan: ID dibandingkan sebagai angka,
ID asli (`"0105"`) tetap dipakai untuk zona waktu; respons asli `0105` direkam sebagai fixture tes regresi.

Setelah perbaikan, jadwal Oktober 2026 untuk **518 kota** diambil satu per satu (jeda 400 ms, mundur otomatis saat
HTTP 429): **517 lolos validasi**. Satu-satunya yang gagal, **Kota Sofifi (3212)**, memang tidak punya data di sumber
(HTTP 400 `Data not found`); aplikasi kini menampilkannya sebagai *"Data tidak ditemukan di sumber"*, bukan galat umum.

## 4. Data pengguna lama → migrasi

`src/app/migrate-legacy.js` berjalan sekali (`imuslim:migrated`) tanpa menghapus kunci lama milik proyek lain di origin `syamaydev.github.io`:

| Kunci lama | Ke |
|---|---|
| `darkMode`, `OliveraTheme`, `theme` | `imuslim:prefs.theme` |
| `quranFontSize` | `imuslim:prefs.arabicScale` |
| `userName` (kecuali nama bawaan yang tertanam) | `imuslim:prefs.name` |
| `bookmarkedSurahs`, `lastRead` | `imuslim:quran` |
| `savedDoas` | `imuslim:doa` (koleksi myQuran) |
| `savedHadiths` (`abu-daud` → `abu-dawud`) | `imuslim:hadits` |
| `markedEvents` (kunci tanggal digeser +1 hari di zona timur UTC) | `imuslim:events` |
| `userPassword` | **dihapus** (kata sandi teks polos) |

## 5. Keterbatasan yang masih ada

- Pengingat adzan & notifikasi hanya bekerja selama iMuslim terbuka (tanpa server push).
- Tanggal Hijriah dihitung (Umm al-Qura); penetapan resmi Indonesia bisa berbeda ±1 hari — tersedia penyesuaian manual & pembanding myQuran.
- Kompas bergantung sensor perangkat; desktop umumnya tidak punya magnetometer.
- Konten agama bergantung pada API pihak ketiga; bila sumber berubah skema, validasi akan menolak data dan UI menampilkan error (bukan data tebakan).
- Deep link detail hadits (`/hadits/{kitab}/{nomor}`) dilayani lewat `404.html` di GitHub Pages: tampil normal di browser, tetapi berstatus HTTP 404 untuk crawler. Di Vercel, rewrite di `vercel.json` membuatnya berstatus 200.
- Kota Sofifi (3212) tidak memiliki data jadwal di api.myquran.com.

## 6. Deploy (pembaruan 24 Oktober 2026)

- Repositori diganti nama `muslimweb` → **`imuslim`**. Situs GitHub Pages kini di `https://syamaydev.github.io/imuslim/`;
  alamat lama `/muslimweb/` tidak dialihkan otomatis oleh GitHub Pages.
- Saat diperiksa, GitHub Pages masih menayangkan **kode sumber mentah dari branch `main`** (`index.html` Vite dengan
  `%BASE_URL%` yang belum diganti → logo rusak, aplikasi tidak berjalan). Deploy kini memakai branch **`gh-pages`**
  (seperti proyek SyamayDev lainnya): workflow mem-build dan mempublikasikan `dist/` ke branch itu setiap push ke `main`.
- Belum ada proyek Vercel untuk repositori ini di akun yang terhubung; `vercel.json` menyiapkan build, header keamanan,
  dan rewrite. Base path otomatis: `/imuslim/` (GitHub Pages) atau `/` (Vercel, `VERCEL=1`).

## 7. Ekspansi fitur ibadah (2 Desember 2026)

Fitur baru: Kalender Puasa, Tilawah & Quran Streak, volume adzan, Kajian, Perpustakaan Buku, Hari Ini
(teman ibadah harian), Tasbih, checklist ibadah, rencana khatam, dan satu sistem pengingat untuk web,
PWA, dan aplikasi Android. Lingkungan uji: Windows 11, Node.js 22.19, Google Chrome 159, Android Studio JBR.

### 7.1 Pengujian API baru

Diuji langsung dari Node.js (fetch) dan curl, dengan header `Origin: https://syamaydev.github.io`.

| Endpoint | Hasil | CORS | Keputusan |
|---|---|---|---|
| `www.googleapis.com/youtube/v3/search` (tanpa kunci) | **403** `PERMISSION_DENIED` | — | Wajib kunci. Dipanggil **hanya dari server** (`api/kajian/search`, env `YOUTUBE_API_KEY`). Tanpa kunci server menjawab 503 `{code:"not-configured"}` dan aplikasi menawarkan tautan pencarian YouTube. Bentuk respons `search.list`/`videos.list` diuji terhadap contoh sesuai dokumentasi resmi, **belum** dengan kunci asli (tidak tersedia). |
| `www.youtube.com/feeds/videos.xml?channel_id=…` | 200 · Atom · 15 video terbaru + `media:statistics views`; Shorts terlihat dari tautan `/shorts/` | **tidak ada** | Sumber utama kanal pilihan (tanpa kunci), lewat server `api/kajian/feed` (cache Redis/memori/CDN 30 menit). 12 kanal diuji satu per satu: semua 200 & aktif. Rekaman asli: `src/test/fixtures/youtube-feed-psq.xml`. Uji handler dengan jaringan sungguhan: 133 video, 0 kanal gagal. |
| `www.youtube-nocookie.com/embed/…`, `www.youtube.com/iframe_api`, `i.ytimg.com/vi/…` | 200 | — | Pemutar resmi YouTube (mode privasi), dimuat hanya setelah pengguna menekan putar. |
| `www.googleapis.com/books/v1/volumes` (tanpa kunci) | **429** konsisten (5×, curl & Node): `RATE_LIMIT_EXCEEDED`, `quota_limit_value: "0"` | `Access-Control-Allow-Origin` ada | Kuota anonim Google Books = 0 → **tidak dipakai**. Butuh kunci server + verifikasi respons asli sebelum ditambahkan. |
| `openlibrary.org/search.json` | 200 · ±1,5 dtk · filter `language=ind`, `sort=readinglog/new`, kueri `key:(…)` | `*` | Sumber buku. Field `ebook_access` (public/borrowable/printdisabled/no_ebook) dipakai apa adanya untuk label ketersediaan. Rekaman: `src/test/fixtures/openlibrary-*.json`. Catatan: data komunitas bisa keliru (mis. satu edisi tafsir terhubung ke pindaian buku lain), karena itu tautan selalu ke halaman *work* Open Library, bukan langsung ke berkas pindaian. |
| `openlibrary.org/works/{id}.json` | 200 | `*` | Deskripsi buku (string atau `{value}`). |
| `covers.openlibrary.org/b/id/{id}-M.jpg` | 200 `image/jpeg` | — | Sampul, `loading="lazy"` dengan ukuran eksplisit. |
| `api.alquran.cloud/v1/meta` | 200 · 604 halaman, 6.236 ayat | `*` | Tabel awal halaman mushaf Madinah → `src/data/mushaf-pages.json` (statis) untuk target "halaman". |
| `equran.id/api/doa`, `api.myquran.com/v2/doa/semua` | 200 | `*` | Tidak ada koleksi "dzikir pagi-petang" lengkap. Yang dipakai (tanpa mengarang teks): myQuran #65 *Doa Menyambut Datangnya Pagi*, #67 *Doa Menyambut Petang Hari*, equran #204–210 *Lafal Dzikir*, equran #141 *Doa Berbuka Puasa*. |
| `imuslim-seven.vercel.app/api/push/config/` | 200 `{"enabled":true}` | — | Server push produksi aktif; pengingat ibadah memakai infrastruktur yang sama. Endpoint baru (`api/kajian/*`, `api/push/reminders`, `api/push/remind`) **belum dideploy** saat audit (404) — aktif setelah push ke `main`. |

### 7.2 Rujukan dalil puasa (diverifikasi dari sumber data hadits iMuslim)

Seluruh kitab Muslim, Bukhari, Tirmidzi, dan Ahmad diunduh dari `hadis-api-id.vercel.app` (penomoran
dataset itu, sama dengan halaman `/hadits/{kitab}/{nomor}`), lalu teks terjemahannya dibaca satu per satu.
Aplikasi **tidak mengutip** teks hadits; ia menautkan ke halaman hadits yang memuat teks dari API.

| Jenis | Rujukan | Isi yang diverifikasi |
|---|---|---|
| Senin | Muslim 1870 | ditanya tentang puasa Senin: "hari aku dilahirkan dan wahyu diturunkan" |
| Senin & Kamis | Tirmidzi 678 | amalan dinaikkan pada Senin & Kamis |
| Ayyamul Bidh | Tirmidzi 692 | Abu Dzar: tanggal 13, 14, dan 15 |
| Nabi Daud | Muslim 1862 | puasa paling dicintai Allah: sehari puasa, sehari berbuka |
| Arafah & Asyura | Muslim 1868 | Abu Qatadah: Arafah menghapus dosa setahun sebelum & sesudahnya; Asyura setahun sebelumnya |
| Tasua | Muslim 1811 | "akan berpuasa pada hari kesembilan" |
| Syawal | Muslim 1876 | Abu Ayyub: enam hari di bulan Syawal |
| Larangan dua hari raya | Muslim 1815 | larangan puasa Idulfitri & Iduladha |
| Hari Tasyrik | Muslim 1820 | hari makan dan minum |

Riwayat tentang puasa **11 Muharram** tidak ditemukan di dataset (pencarian di Ahmad, 4.305 hadits), sehingga
aplikasi hanya menyebut bahwa sebagian ulama menyebutnya dan menyarankan bertanya kepada guru.

### 7.3 Keputusan rancangan

- **Satu sistem pengingat.** `src/features/reminders/plan.js` menyusun daftar pengingat 7 hari ke depan
  (puasa, sahur, berbuka, tilawah, target, dzikir) dengan jam tenang & batas per hari. Daftar yang sama dikirim
  ke alarm native Android, ke server Web Push, atau ditampilkan lokal saat iMuslim terbuka — tidak pernah dobel.
  Adzan tetap memakai jalur lamanya (jadwal kota di server & AlarmManager) tanpa perubahan perilaku.
- **Hemat kuota QStash.** Satu pesan terjadwal per **menit unik**, bukan per pengguna; `api/push/remind`
  mengirim semua pengingat yang jatuh tempo di menit itu.
- **Privasi.** Server hanya menyimpan judul, isi, waktu, dan tautan relatif tiap pengingat (dihapus saat
  dimatikan). Histori tilawah, puasa, checklist, tasbih, kajian & buku tetap di perangkat.
- **Penyimpanan.** Preferensi kecil di `localStorage` (namespace `imuslim:`, tervalidasi); histori yang bisa
  bertambah di IndexedDB `imuslim-data` (per hari / per entri, riwayat dibatasi 150 per jenis). Ekspor v2
  menyertakan keduanya; impor v1 lama tetap diterima.
- **Quran Streak** menghitung ayat yang benar-benar tampil cukup lama (2,5–15 dtk sebanding panjang teks) atau
  didengarkan, bukan pembukaan halaman. Satu ayat sekali per hari; tanggal lokal perangkat.
- **Hijriah** memakai kalender iMuslim yang ada (Umm al-Qura + penyesuaian pengguna). Semua tanggal puasa
  ditandai perkiraan; penetapan resmi Indonesia bisa berbeda ±1 hari.
- **Palet penanda jenis puasa** memakai palet kategorikal 8 slot yang lolos validator (CVD ΔE ≥ 8,4; normal
  ≥ 19,3) di permukaan terang & gelap iMuslim, dan selalu disertai label teks.

## 8. Masjid Terdekat & perbaikan CORS aplikasi Android (3–4 Desember 2026)

### 8.1 Kajian tidak bisa dicari di aplikasi Android

- Pencarian di web sudah bekerja setelah `YOUTUBE_API_KEY` dipasang dan deployment baru dibuat
  (`/api/kajian/search/?q=tafsir` → 200 berisi video). Redeploy pertama pengguna tidak pernah terbentuk:
  satu-satunya deployment produksi saat itu dibuat ±14 menit **sebelum** variabel ditambahkan.
- Di aplikasi Android, WebView Capacitor memanggil API dari origin `https://localhost`. Origin itu tidak ada di
  daftar CORS `api/_lib/http.js`, sehingga respons (feed & pencarian kajian) diblokir browser walau server
  menjawab 200. Diuji: `curl -H "Origin: https://localhost"` → 200 tanpa `Access-Control-Allow-Origin`.
  Perbaikan: `https://localhost` ditambahkan (tes: `api/_lib/push.test.js`). Berlaku setelah deploy server;
  APK tidak perlu diubah untuk perbaikan ini.

### 8.2 Pengujian sumber data masjid

| Endpoint | Hasil (3 Des 2026) | CORS | Keputusan |
|---|---|---|---|
| `overpass-api.de/api/interpreter` | Dari Chrome: **502** "server is currently at capacity". Dari curl/Node (User-Agent iMuslim): **406** Not Acceptable | — | Tetap dicoba terakhir; tidak diandalkan sendirian. |
| `overpass.private.coffee`, `overpass.kumi.systems` | 200 berisi **halaman galat HTML** (`runtime error: open64 … osm3s_osm_base`) | `*` | Server cermin: JSON divalidasi, halaman galat dianggap gagal. |
| `maps.mail.ru/osm/tools/overpass/api/interpreter` | Sekali 200 (40 tempat, ±14 dtk), lalu 504 | `*` | Server cermin. |
| Overpass via `api/masjid/terdekat` (Bekasi, −6,24/107,00, r 3 km) | 200 · 97 tempat (65 masjid, 5 musala, 27 jenis tak diketahui; 33 tanpa nama) | — | Rekaman asli: `src/test/fixtures/overpass-masjid-bekasi.json`. |
| `photon.komoot.io/api` (`q`=masjid/musholla/mushola, `osm_tag=amenity:place_of_worship`, bbox) | 200 · 50/50/34 hasil · ±0,5–1,3 dtk | `*` | **Cadangan**. Hanya menemukan nama yang memuat kata kunci → hasil ditandai `complete: false` ("daftar sementara"). Jakarta Pusat: 127 tempat. Rekaman: `src/test/fixtures/photon-musholla-jakarta.json`. |
| `nominatim.openstreetmap.org/search?q=masjid&bounded=1` | 200 · **0 hasil** | `*` | Tidak cocok untuk "terdekat"; tetap dipakai hanya untuk mencari nama tempat. |
| `www.openstreetmap.org/export/embed.html` + tile | 200 (tile termuat di Chrome) | iframe | Peta lokasi, dimuat hanya saat tombol "Peta" ditekan. |

**Rute** memakai URL publik Google Maps (`https://www.google.com/maps/dir/?api=1&destination=…&travelmode=…`) dan
OpenStreetMap directions — tidak memerlukan kunci API maupun biaya. Google Maps Platform (Places/Directions API)
sengaja tidak dipakai: wajib kunci + penagihan, dan kunci tidak boleh berada di aplikasi.

### 8.3 Keputusan rancangan

- **Lewat server iMuslim**, bukan langsung dari ponsel: Overpass publik tidak stabil, jadi hasil di-cache per
  petak 0,01° (±1,1 km) — Redis 30 hari untuk data Overpass, 2 hari untuk cadangan Photon; CDN 1 hari / 6 jam.
  Permintaan berikutnya di area yang sama tidak membebani layanan OSM sukarelawan. Batas 30 permintaan/menit/IP.
- **Privasi**: klien hanya mengirim petak (koordinat dibulatkan 2 desimal); server membulatkan lagi. Jarak, arah,
  dan urutan dihitung di perangkat dari posisi persis yang tidak pernah dikirim.
- **Tidak mengarang**: jenis masjid/musala hanya dari nama/tag OSM (selain itu "Tempat sholat"); tempat tanpa nama
  ditampilkan apa adanya; bila semua sumber gagal → 502 `upstream` + tautan pencarian Google Maps.
- **Notifikasi adzan** menyebut masjid terdekat dari **lokasi tersimpan** (teks menyebutnya demikian) dan
  menambahkan tombol "Rute ke masjid":
  - web/PWA: halaman menyalin `{ line, url }` ke Cache Storage `imuslim-local` (tidak dihapus saat update);
    service worker membacanya saat push adzan datang;
  - Android: `AdzanAlarm.configure({ mosque })` → SharedPreferences; `AdzanService`/notifikasi cadangan
    menambahkan baris & aksi `ACTION_VIEW` ke Google Maps. Hanya URL `https://www.google.com/maps/` diterima.
  - Imsak & notifikasi uji tidak menyertakan masjid. Lokasi tidak dibaca di latar belakang.

## 9. Kompas kiblat, streak ketat, panduan pertama kali, baca buku, lokasi masjid (4–8 Desember 2026)

### 9.1 Kompas kiblat yang kadang salah arah

Akar masalah yang ditemukan di kode lama:

1. Dua sumber event dicampur (`deviceorientationabsolute` **dan** `deviceorientation`). Di sebagian browser
   Android keduanya menandai diri "absolut" dengan acuan berbeda → arah melompat-lompat.
2. Tanpa cek kemiringan: rumus `360 − alpha` hanya benar selama |beta| < 90°. Saat ponsel dimiringkan
   melewati posisi tegak, arah meleset **180°** (dibuktikan di `src/utils/compass.test.js` dengan matriks
   rotasi W3C).
3. Animasi rotasi CSS mengambil jalur terjauh saat melewati utara (359° → 1°).
4. Kompas membaca utara magnetik, sedangkan bearing kiblat mengacu utara sejati (deklinasi tidak dikoreksi).

Perbaikan: satu sumber event; arah hanya dipakai bila ponsel portrait & kemiringan ≤ 45°, terkalibrasi
(iOS `webkitCompassAccuracy`, Android status sensor), dan tanpa lonjakan berulang; selain itu peringatan
jujur dan penanda Ka'bah diredupkan. Deklinasi dihitung lokal dengan WMM2025 (`src/utils/wmm.js`,
implementasi sendiri) yang cocok dengan **12 nilai uji resmi NOAA** (X/Y/Z ±0,2 nT, D/I ±0,01°).
Contoh deklinasi Desember 2026: Banda Aceh −0,58°, Jakarta +0,65°, Makassar +0,42°, Jayapura +2,74°.
Aplikasi Android memakai plugin native `Compass` (rotation vector + remap rotasi layar + status kalibrasi
magnetometer). Paket npm `magvar` sempat dipertimbangkan, tetapi dependensi baru ditolak sistem izin;
koefisien WMM2025 (domain publik) dipakai langsung.

### 9.2 Pengingat streak ketat

Mode `ketat` (bawaan) 07.00 · 12.00 · 17.00 · 19.30 + "kesempatan terakhir" 30 menit sebelum jam tenang;
`sangat-ketat` ±9×; `sekali`. Teks menyebut panjang streak (hanya untuk hari ini) dan makin mendesak tanpa
menyalahkan. Satu tag per hari (`quran_streak:YYYY-MM-DD`; ID bertingkat `…:sN`) sehingga notifikasi
berikutnya menggantikan yang lama, di web/PWA (service worker, `renotify`), server push, dan Android.
Pengingat streak mode ketat tidak dihitung dalam batas harian. Setelah ada ayat terbaca, rencana disusun
ulang dan sisa pengingat hari itu batal.

### 9.3 Buku yang dibaca langsung di iMuslim

| Endpoint | Hasil (8 Des 2026) | CORS | Keputusan |
|---|---|---|---|
| `api3.islamhouse.com/v3/{kunci}/main/books/id/id/{hal}/50/json` | 200 · 368 buku berbahasa Indonesia (8 halaman), 365 ber-PDF | `*` | Sumber buku utama, lewat `api/buku/islamhouse` (cache 12 jam). Rekaman: `src/test/fixtures/islamhouse-books-id-p1.json`. |
| `d1.islamhouse.com/…/*.pdf` | 200 `application/pdf`; Range → 206, tetapi `Accept-Ranges` tidak diekspos lewat CORS | `*` | Dibaca langsung dengan PDF.js (berkas diunduh utuh; ≥ 20 MB meminta konfirmasi). |

Keputusan pemilik proyek (8 Des 2026): memakai IslamHouse walau situsnya tidak memuat pernyataan lisensi
tertulis dan kunci API hanya terdokumentasi di SDK komunitas; memasang `pdfjs-dist` 6.5.438 (Apache-2.0).
Isi buku tidak disalin ke server iMuslim; atribusi & tautan sumber selalu tampil. Worker PDF.js dikeluarkan
sebagai `.js` karena server lokal (dan server lokal Capacitor) mengirim `.mjs` dengan MIME salah.

### 9.4 Lokasi masjid terdekat ikut berpindah

Laporan pengguna: setelah berpindah ±12 km, notifikasi masih menyebut masjid 300 m dari lokasi lama.
Perbaikan: bila pengguna pernah memakai "Gunakan lokasi saya" dan izin lokasi **sudah** diberikan (dicek
tanpa dialog: Permissions API di web, `checkSelfPermission` di Android), posisi diperbarui saat iMuslim
dibuka/kembali ke depan (paling sering tiap 10 menit) dan setiap kali halaman Masjid dibuka. Pindah ≥ 150 m →
masjid terdekat dihitung ulang; data gagal diambil → masjid lama dihapus dari notifikasi.

### 9.5 Panduan pertama kali

Lima langkah singkat, muncul sekali di beranda / saat aplikasi Android dibuka, bisa dilewati (Esc), dan bisa
dibuka lagi dari Pengaturan. Tidak menutupi tautan langsung (mis. halaman doa yang dibagikan). Teks dibuat
ringkas; versi awal yang panjang membuat paragraf dialog menjadi elemen LCP (Lighthouse mobile 88) — setelah
diringkas kembali 100 dengan panduan tetap tampil.
