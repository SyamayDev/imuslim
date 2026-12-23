# Storyboard v3 — "Satu Hari bersama iMuslim"

Video pembaruan iMuslim versi 3: semua fitur yang ditambahkan sejak video Oktober 2026, diceritakan sebagai **satu hari** — dari Subuh sampai malam. Satu timeline (`src/v3/timeline.js`) dipakai dua komposisi:

| Komposisi | Ukuran | Durasi | Pemakaian |
|---|---|---|---|
| `IMuslimV3Reel` | 1080×1920, 60 fps | 6336 frame (105,6 dtk) | Instagram Reels, TikTok, YouTube Shorts |
| `IMuslimV3Film` | 1920×1080 (dirender 3840×2160), 60 fps | 6336 frame (105,6 dtk) | YouTube, presentasi |

Tempo 100 BPM: 1 ketukan = 36 frame, 1 bar = 144 frame. Setiap potongan adegan jatuh di awal bar. Kedua format memakai lagu yang sama (`scripts/audio/song-v3.mjs`).

Animatic (satu still per shot, diambil dari video final dengan `node scripts/make-animatic.mjs v3reel`): [`storyboard-v3-reel-animatic.jpg`](storyboard-v3-reel-animatic.jpg).

## Konsep

- **Satu hari yang nyata.** Hari contoh: Kamis, 24 Desember 2026 · 15 Rajab 1448 H, Kota Bekasi. Jadwal sholatnya respons asli api.myquran.com (Subuh 04.14, Dzuhur 11.55, Ashar 15.21, Maghrib 18.09, Isya 19.25). Hari itu memang puasa Kamis sekaligus Ayyamul Bidh (dihitung `src/utils/fasting.js` aplikasi).
- **Langit yang mengalir.** Satu "jam dunia" (`CLOCK`) menggerakkan langit di belakang semua adegan: malam → fajar → siang terang → emas sore → senja Maghrib → malam. Matahari, bulan, bintang, dan siluet kubah ikut jam itu, jadi tidak ada potongan yang memutus suasana.
- **Bulan purnama, bukan sabit.** 15 Rajab adalah Ayyamul Bidh, hari-hari bermalam terang. Purnama Desember 2026 jatuh pada 24 Desember pukul 08.28 WIB (algoritma fase bulan Meeus). Matahari terbit di kiri layar dan terbenam di kanan, jadi menjelang Subuh bulan berada di kanan (barat) dan perlahan turun, lalu selepas Maghrib terbit di kiri (timur) dan naik.
- **Setiap fitur di jamnya.** Adzan Subuh dengan rekomendasi masjid → Hari Ini di pagi hari → pengingat "bawel" sepanjang siang → satu ayat menghentikannya → kajian & buku di sore → kiblat saat Ashar → tasbih saat dzikir petang → kalender puasa menjelang berbuka → berbuka → "Sudah sholat Maghrib?" → panduan sorotan di malam hari.
- **Motif "3".** Pembuka: titik cahaya menjadi pena yang menggambar bintang delapan, lalu goresannya mengalir menjadi angka 3 (glif Fraunces asli) dan terisi emas. Penutup: kilau berjalan di tanda, wordmark, dan angka 3 tepat pada tiga nada motif. Musik: tiga nada naik A–D–F (minor) di pembuka dan C–F–A (mayor) di penutup.
- **Cincin sorotan aplikasi sebagai bahasa visual.** Cincin emas beranimasi dari panduan sorotan iMuslim (riak + garis putus-putus berputar + komet) dipakai untuk menyorot elemen penting sepanjang video.

## Shot per shot

| # | Bar | Frame | Waktu | Jam cerita | Adegan | Visual | Teks layar | Audio (versi musik) |
|---|---|---|---|---|---|---|---|---|
| 1 | 0–1 | 0–287 | 0:00,0–0:04,8 | malam | `V3Open` | Titik cahaya (terlihat sejak frame 0) → pena cahaya menggambar bintang khatam → goresan mengalir menjadi angka 3 → **hentakan emas** (f144) dengan kedalaman & kilau → lockup iMuslim | iMuslim · 3 · Apa saja yang baru? · iMuslim versi 3 | Arpeggio qanun D minor, riser, isian darbuka → **impact + akor Dm + motif A–D–F** di f144 |
| 2 | 2–3 | 288–575 | 0:04,8–0:09,6 | 03.30→04.10 | `V3Dawn` | Angka 3 mengecil menjadi bintang fajar; jam besar berjalan; garis hari dengan 6 waktu sholat asli; siluet kubah naik | Satu hari bersama iMuslim. · Kamis, 24 Desember 2026 · 15 Rajab 1448 H · jadwal sholat asli Kota Bekasi | Ney Nahawand, detik jam tiap ketukan, kicau burung |
| 3 | 4–5 | 576–863 | 0:09,6–0:14,4 | 04.14 | `V3Adzan` | Layar kunci Android, notifikasi adzan + baris masjid terdekat; kartu besar terangkat; cincin sorotan | Adzan berbunyi, walau aplikasi ditutup. · notifikasi asli (Labels.java + nearby.js) | Denyut rebana, ostinato qanun, bunyi notifikasi |
| 4 | 6–7 | 864–1151 | 0:14,4–0:19,2 | 04.16 | `V3Radar` | Radar 800 m: 14 masjid OSM asli pada jarak & arah hitungan aplikasi; sapuan 1,5 dtk; Al-Barkah 390 m disorot, rute garis lurus | Masjid terdekat, langsung dari notifikasi. | Ping sonar bernada tiap masjid, bel saat disorot |
| 5 | 8–9 | 1152–1439 | 0:19,2–0:24,0 | 04.20 | `V3MasjidPhone` | Halaman Masjid asli bergulir; kartu rekomendasi diangkat (film: keluar dari tepi kiri ponsel, di bawah subjudul) | Ke masjid, rutenya siap. | Oud Nahawand, groove ringan → isian |
| 6 | 10–11 | 1440–1727 | 0:24,0–0:28,8 | 06.35 | `V3HariIni` | Matahari terbit; layar Hari Ini berganti pagi → siang → petang → malam | Hari Ini: yang penting, tepat waktunya. | **Modulasi A → F (terbit)**, hook utama oud |
| 7 | 12–13 | 1728–2015 | 0:28,8–0:33,6 | 06.30 | `V3StreakPagi` | Notifikasi "Selamat pagi, penjaga streak" → halaman Tilawah; api streak 12 | Streak tilawah, dijaga sepanjang hari. | Hook utama + qanun oktaf |
| 8 | 14–17 | 2016–2591 | 0:33,6–0:43,2 | 08.30→14.30 | `V3Bawel` | Notifikasi asli menumpuk (08.30 · 10.30 · 12.25 · 12.30 · 14.30), jam di layar kunci ikut; banner streak di dalam aplikasi; pengaturan mode Bawel | Pengingat yang (sedikit) bawel. → Juga di dalam aplikasi — dan bisa diatur. | Groove maqsum penuh, motif "nada diulang-ulang", denting notifikasi makin tinggi |
| 9 | 18–19 | 2592–2879 | 0:43,2–0:48,0 | 14.40 | `V3Baca` | Al-Kahf ayat 10 di aplikasi (tanpa elemen di atas teks ayat); "+1 ayat"; api streak 13 | Cukup satu ayat. | **Tanpa perkusi**: pad, ney, ostinato lembut |
| 10 | 20–21 | 2880–3167 | 0:48,0–0:52,8 | 15.00 | `V3Kajian` | Pita 12 topik kajian asli berjalan pelan | Belajar di sela kesibukan. | Groove kembali, hook kedua |
| 11 | 22–23 | 3168–3455 | 0:52,8–0:57,6 | 15.10 | `V3Buku` | Rak dengan judul buku IslamHouse asli; hitungan 365; katalog → pembaca PDF | Perpustakaan di saku Anda. | Hook kedua, desir halaman |
| 12 | 24–25 | 3456–3743 | 0:57,6–1:02,4 | 15.30 | `V3Kiblat` | Kompas besar; utara sejati vs magnetik (+0,7°, WMM2025); jarum mengunci 295,1° | Kiblat yang lebih presisi. | Qanun naik mengikuti jarum, bunyi "kunci" |
| 13 | 26–27 | 3744–4031 | 1:02,4–1:07,2 | 16.50 | `V3Tasbih` | Notifikasi dzikir petang; 33 butir; lafaz tegak & utuh | Tasbih digital, hitungan tersimpan. | **Tanpa perkusi**; klik butir sangat lembut |
| 14 | 28–29 | 4032–4319 | 1:07,2–1:12,0 | 17.30 | `V3Puasa` | Kalender Desember 2026 (dihitung aplikasi); 24 Des disorot; kartu "Hari ini" | Puasa sunnah, terencana. | Groove ringan, oud |
| 15 | 30–31 | 4320–4607 | 1:12,0–1:16,8 | 18.09 | `V3Maghrib` | Senja; notifikasi "Saatnya berbuka puasa" → Doa Berbuka Puasa (equran.id) | Waktunya berbuka. | **Hijaz D, tanpa perkusi**, ney |
| 16 | 32–33 | 4608–4895 | 1:16,8–1:21,6 | 18.39 | `V3Sudah` | "Sudah sholat Maghrib?" → checklist Hari Ini; baris Maghrib disorot & dicentang | "Sudah sholat Maghrib?" | Denyut rebana, denting centang |
| 17 | 34–35 | 4896–5183 | 1:21,6–1:26,4 | 20.30 | `V3Tour` | Panduan sorotan asli: kartu sholat → Menu → tombol "?" | Baru pertama kali? Ada panduannya. | Qanun malam, denting tiap cincin |
| 18 | 36–37 | 5184–5471 | 1:26,4–1:31,2 | malam | `V3Recap` | 12 ubin "yang baru" muncul dalam triol, lalu berkumpul ke tengah (film: judul "Satu hari. / Setiap hari.", kisi 4×3 rata kanan pada margin judul) | Satu hari. Setiap hari. | Build: darbuka menanjak, riser, lari qanun A mayor |
| 19 | 38–43 | 5472–6335 | 1:31,2–1:45,6 | malam | `V3Finale` | **Hentakan**: lockup iMuslim 3; lalu kartu QR diam, URL, "Web · bisa dipasang · aplikasi Android"; di kadens: denyut cahaya + kilau berjalan tanda → wordmark → 3. Film: dua kolom, lockup + tagline + info di kiri dan QR di kanan; cahaya kadens ikut di belakang lockup | iMuslim 3 · Teman ibadah harian. · Pindai untuk membuka iMuslim · imuslim-seven.vercel.app | Hook utama (F mayor) penuh → kadens F + motif C–F–A di f6048, berdering sampai akhir |

## Aturan yang membentuk keputusan

- **Teks suci tidak diganggu.** Layar Al-Kahf, lafaz tasbih, dan Doa Berbuka tampil tegak dan utuh, tanpa blur, partikel, atau elemen yang melintas di atas teks Arab. Selama layar itu tampil, musik **tanpa perkusi** (bar 18–19, 26–27, 30–31). Sebelumnya perkusi menurun perlahan dalam setengah bar, tidak berhenti mendadak.
- **Tanpa makhluk bernyawa.** Gambar mini video kajian (wajah) diblokir saat pengambilan layar. Buku hanya tampil sebagai punggung buku berjudul dan halaman pembaca.
- **Data asli, bukan karangan.** Semua teks notifikasi keluar dari kode aplikasi (perencana pengingat, Labels.java, nearby.js). Data masjid berasal dari respons Overpass asli, dan semua jarak, arah, kiblat, deklinasi, Hijriah, serta hari puasa dihitung modul aplikasi. Titik lokasi di Bekasi diberi label "contoh". Angka 12 kanal, 12 topik, dan 365 buku diperiksa dari sumbernya.
- **Teks ≥ 1,5 dtk.** Kartu notifikasi besar di adegan Bawel diberi jarak 90 frame (1,5 dtk) masing-masing. `scripts/make-srt-v3.mjs` memeriksa semua cue.
- **Jam selalu cocok.** Jam di layar kunci dan eyebrow mengikuti jam dunia, yang dikunci tepat ke jam tiap notifikasi: 04.14, 06.30, 08.30, 10.30, 12.25, 12.30, 14.30, 18.09, dan 18.39. Di adegan Bawel, jam yang tampil menahan jam notifikasi terakhir lalu melompat bersama notifikasi berikutnya. Jam tidak berputar dua menit per frame, sehingga angkanya terbaca dan tidak terhitung kedipan. Label bagian hari mengikuti aturan aplikasi (`src/utils/day-period.js`): pagi sampai Dzuhur 11.55, lalu siang.
- **Safe area reel.** Teks penting berada di antara 14% atas dan 20% bawah (y 269–1536). Kartu notifikasi besar berhenti di atas y = 1536. Kompas Kiblat dikecilkan sedikit agar dua chipnya muat sebaris di bawah huruf S, radar dinaikkan agar label paling bawah tetap di atas batas, dan kartu "Hari ini" kalender puasa berakhir di y ±1530.
- **Margin film.** Teks dan kartu film berada di dalam margin 5% kiri–kanan, kecuali pita topik Kajian yang memang berjalan melewati tepi. Label radar yang akan melewati margin pindah ke bawah titiknya. Teks tanpa latar tidak menimpa siluet kubah dan menara. Chip boleh berada di atas siluet karena punya latar sendiri.
- **Ponsel tanpa "pulau".** Mockup ponsel v3 memakai lubang kamera kecil di tepi atas, seperti ponsel Android, bukan pil lebar. Judul halaman aplikasi di tangkapan layar tidak tertutup, dan bilah status layar kunci sejajar dengan kamera.
- **Kontras.** Langit atas sengaja tetap terang di sore hari agar teks hijau gelap terbaca. Adegan Maghrib dan malam memakai teks terang.
