// Fitur ibadah baru: Quran Streak, Kalender Puasa, Pengingat, Kajian, Buku, Hari Ini, Tasbih, volume adzan.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const FEED = JSON.parse(readFileSync(new URL('./fixtures/kajian-feed.json', import.meta.url), 'utf8'));
const IH_CATALOG = JSON.parse(readFileSync(new URL('./fixtures/islamhouse-catalog.json', import.meta.url), 'utf8'));
// Rabu, 2 Desember 2026 pukul 08.00 WIB (Kamis 24 Des = 15 Rajab 1448 → Senin–Kamis + Ayyamul Bidh).
const NOW = new Date('2026-12-02T08:00:00+07:00');

async function open(page, path) {
  const res = await page.goto(path);
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
  return res;
}

/** Server iMuslim (push & kajian) ditiru agar tes tidak bergantung pada konfigurasi produksi. */
async function mockServer(page, { search = 'not-configured' } = {}) {
  await page.route('**/api/push/config/', (r) => r.fulfill({ json: { enabled: false, publicKey: null } }));
  await page.route('**/api/kajian/feed/', (r) => r.fulfill({ json: FEED }));
  await page.route('**/api/kajian/search/**', (r) =>
    search === 'not-configured'
      ? r.fulfill({ status: 503, json: { error: 'Pencarian YouTube belum dikonfigurasi di server iMuslim', code: 'not-configured' } })
      : r.fulfill({ json: { videos: FEED.videos.slice(0, 2).map((v) => ({ ...v, curated: true, duration: 1800 })) } }),
  );
  await page.route('https://i.ytimg.com/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route('https://www.youtube.com/iframe_api', (r) => r.abort());
}

test.describe('Quran Streak', () => {
  test('membuka halaman saja tidak dihitung; ayat yang terbaca tercatat & streak mulai', async ({ page }) => {
    await open(page, 'quran/112/');
    await expect(page.locator('#ayat-1 .arabic')).toBeVisible();
    // Langsung pergi: belum ada ayat yang tampil cukup lama.
    await page.getByRole('link', { name: 'Tilawah & Streak' }).first().click();
    await expect(page.locator('#streak-now')).toHaveText('0 hari');

    await open(page, 'quran/112/');
    await expect(page.locator('#ayat-4 .arabic')).toBeVisible();
    await page.locator('#ayat-1').scrollIntoViewIfNeeded(); // ayat harus benar-benar ada di layar
    await page.mouse.wheel(0, 40); // interaksi → waktu membaca aktif
    await page.waitForTimeout(4500); // > 2,5 detik waktu tampil minimum per ayat
    await page.getByRole('link', { name: 'Tilawah & Streak' }).first().click();
    await expect(page.locator('#streak-now')).toHaveText('1 hari');
    await expect(page.locator('.streak-stats')).toContainText(/Total ayat\s*[1-4]/);
    await expect(page.locator('.history__list')).toContainText('Al-Ikhlas');
    // Ganti target: histori tetap.
    await page.getByRole('button', { name: '1 halaman' }).click();
    await expect(page.locator('.goal__value')).toContainText('/ 1 halaman');
    await page.reload();
    await expect(page.locator('#streak-now')).toHaveText('1 hari');
    await expect(page.locator('.history__list')).toContainText('Al-Ikhlas');
  });
});

test.describe('Kalender Puasa', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: NOW });
  });

  test('jenis puasa, hari terlarang, niat bertahan, siklus Daud', async ({ page }) => {
    await open(page, 'puasa/?tanggal=2026-12-24');
    const panel = page.locator('.day-panel');
    await expect(panel).toContainText('Puasa Senin & Kamis');
    await expect(panel).toContainText('Puasa Ayyamul Bidh');
    await expect(panel).toContainText('15 Rajab 1448 H');
    await expect(panel.getByRole('link', { name: /HR\. Tirmidzi — tanggal 13, 14, dan 15/ })).toHaveAttribute('href', /\/hadits\/tirmidzi\/692\/?$/);
    await panel.getByRole('button', { name: 'Niatkan' }).click();
    await page.reload();
    await expect(page.locator('.day-panel').getByRole('button', { name: 'Niatkan' })).toHaveAttribute('aria-pressed', 'true');

    await open(page, 'puasa/?tanggal=2026-05-27');
    await expect(page.locator('.day-panel')).toContainText('Iduladha: dilarang berpuasa');

    await open(page, 'puasa/');
    await page.getByRole('button', { name: 'Mulai hari ini' }).click();
    await expect(page.getByText(/Hari puasa: 2 Des 2026, 4 Des 2026, 6 Des 2026/)).toBeVisible();
    await open(page, 'puasa/?tanggal=2026-12-04');
    await expect(page.locator('.day-panel')).toContainText('Puasa Nabi Daud');
    await open(page, 'puasa/?tanggal=2026-12-05');
    await expect(page.locator('.day-panel')).not.toContainText('Puasa Nabi Daud');
  });
});

test.describe('Pengingat', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: NOW });
    await mockServer(page);
  });

  test('izin ditolak → pesan jelas & pengingat tetap mati', async ({ page, context }) => {
    await context.clearPermissions();
    await open(page, 'pengingat/');
    await page.evaluate(() => Object.defineProperty(Notification, 'permission', { get: () => 'denied' }));
    await page.evaluate(() => {
      Notification.requestPermission = async () => 'denied';
    });
    await page.getByRole('button', { name: 'Aktifkan pengingat' }).click();
    await expect(page.getByText(/Izin notifikasi ditolak/).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pengingat ibadah belum aktif' })).toBeVisible();
  });

  test('aktifkan → daftar pengingat berikutnya sesuai pilihan; notifikasi uji', async ({ page, context }) => {
    await context.grantPermissions(['notifications']);
    await open(page, 'pengingat/');
    await page.getByRole('button', { name: 'Aktifkan pengingat' }).click();
    await expect(page.getByRole('heading', { name: 'Pengingat ibadah aktif' })).toBeVisible();
    const list = page.locator('.remind-list');
    await expect(list).toContainText('Besok merupakan hari Kamis. Apakah kamu ingin melaksanakan puasa sunnah?');
    // Mode streak ketat (bawaan): berulang sampai membaca, ditutup "kesempatan terakhir" sebelum jam tenang.
    await expect(list).toContainText('Sudah tilawah hari ini?');
    await expect(list).toContainText('Kesempatan terakhir hari ini');
    // Server push mati → status jujur.
    await expect(page.getByRole('status').filter({ hasText: /Server notifikasi iMuslim belum aktif|selama iMuslim terbuka/ }).first()).toBeVisible();
    // Matikan pengingat tilawah → hilang dari daftar.
    await page.getByRole('switch', { name: "Pengingat membaca Al-Qur'an" }).uncheck();
    await expect(list).not.toContainText('Kesempatan terakhir hari ini');
    await page.getByRole('button', { name: 'Kirim notifikasi uji' }).click();
    await expect(page.getByText('Notifikasi uji ditampilkan.')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Pengingat ibadah aktif' })).toBeVisible();
  });
});

test.describe('Kajian', () => {
  test.beforeEach(async ({ page }) => mockServer(page));

  test('kanal pilihan, pencarian tanpa kunci server → hasil kanal pilihan + tautan YouTube, favorit', async ({ page }) => {
    await open(page, 'kajian/');
    await expect(page.getByRole('heading', { name: 'Kajian pilihan hari ini' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Terbaru dari kanal pilihan' })).toBeVisible();
    await page.getByRole('group', { name: 'Kategori kajian' }).getByRole('button', { name: "Tafsir Al-Qur'an" }).click();
    await expect(page.getByText('Pencarian YouTube belum diaktifkan di server iMuslim.')).toBeVisible();
    await expect(page.getByRole('link', { name: /langsung di YouTube/ }).first()).toHaveAttribute('href', /youtube\.com\/results\?search_query=/);
    const first = page.locator('.vcard').first();
    await first.getByRole('button', { name: 'Simpan ke favorit' }).click();
    await page.getByRole('tab', { name: /Favorit/ }).click();
    await expect(page.locator('.vcard')).toHaveCount(1);
  });

  test('pemutar YouTube gagal dimuat → pesan jujur & tautan YouTube; kajian terakhir bisa dilanjutkan', async ({ page }) => {
    await open(page, 'kajian/');
    await page.locator('.vcard__thumb').first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('alert')).toContainText('Pemutar YouTube tidak dapat dimuat');
    await expect(dialog.getByRole('link', { name: /Buka di YouTube/ })).toHaveAttribute('href', /youtube\.com\/watch\?v=/);
    await dialog.getByRole('button', { name: 'Tutup' }).click();
    await page.getByRole('tab', { name: /Riwayat/ }).click();
    await expect(page.locator('.vcard')).toHaveCount(1);
  });

  test('pencarian dengan server aktif menampilkan durasi & lencana kanal pilihan', async ({ page }) => {
    await page.unroute('**/api/kajian/search/**');
    await mockServer(page, { search: 'ok' });
    await open(page, 'kajian/?q=tafsir');
    await expect(page.locator('.vcard')).toHaveCount(2);
    await expect(page.locator('.vcard__dur').first()).toHaveText('30:00');
    await expect(page.getByLabel('Kanal pilihan iMuslim').first()).toBeVisible();
  });
});

test.describe('Perpustakaan buku', () => {
  test('kategori → kartu dengan label ketersediaan → detail → favorit (Open Library sungguhan)', async ({ page }) => {
    await open(page, 'buku/?tab=jelajah');
    await page.getByRole('group', { name: 'Kategori buku' }).getByRole('button', { name: 'Panduan sholat' }).click();
    const card = page.locator('.bcard').first();
    await expect(card).toBeVisible({ timeout: 30000 });
    await expect(card.locator('.access')).toHaveText(/Bisa dibaca penuh|Pinjam digital|Khusus disabilitas cetak|Info katalog saja/);
    await card.locator('.bcard__title button').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('link', { name: /di Open Library/ })).toHaveAttribute('href', /openlibrary\.org\/works\/OL\d+W/);
    await dialog.getByRole('button', { name: 'Favorit' }).click();
    await dialog.getByRole('button', { name: 'Tutup' }).click();
    await page.getByRole('tab', { name: /Favorit/ }).click();
    await expect(page.locator('.bcard')).toHaveCount(1);
  });

  test('IslamHouse: rak buku → dibaca langsung di iMuslim (PDF asli via PDF.js) → posisi halaman diingat', async ({ page }) => {
    test.setTimeout(120000);
    await page.route('**/api/buku/islamhouse/', (r) => r.fulfill({ json: IH_CATALOG }));
    await open(page, 'buku/');
    await expect(page.getByRole('tab', { name: 'Baca di iMuslim' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { name: `${IH_CATALOG.books.length} buku bisa dibaca di iMuslim` })).toBeVisible();
    await page.getByRole('searchbox', { name: 'Cari judul buku' }).fill('masjid nabawi');
    const book = IH_CATALOG.books[0];
    await page.locator('.shelf__book').first().click();
    await expect(page).toHaveURL((url) => url.pathname.endsWith('/buku/baca/') && url.searchParams.get('id') === String(book.id));
    // PDF diambil langsung dari d1.islamhouse.com lalu dirender ke kanvas.
    const canvas = page.locator('canvas.reader__canvas');
    await expect(canvas).toBeVisible({ timeout: 90000 });
    await expect(canvas).toHaveAttribute('aria-label', /^Halaman 1 dari \d+/);
    await expect.poll(() => canvas.evaluate((c) => c.width > 200 && c.height > 200), { timeout: 30000 }).toBe(true);
    await page.getByRole('button', { name: 'Berikutnya', exact: true }).click();
    await expect(canvas).toHaveAttribute('aria-label', /^Halaman 2 dari/);
    await expect(page.getByRole('link', { name: 'Unduh PDF' })).toHaveAttribute('href', book.pdf);
    await page.reload();
    await expect(page.locator('canvas.reader__canvas')).toHaveAttribute('aria-label', /^Halaman 2 dari/, { timeout: 90000 });
    await page.getByRole('link', { name: 'Perpustakaan' }).first().click();
    await expect(page.getByRole('heading', { name: 'Lanjutkan membaca' })).toBeVisible();
    await expect(page.locator('.shelf--continue')).toContainText('Halaman 2 dari');
  });

  test('Open Library gagal → error jelas dengan tombol coba lagi', async ({ page }) => {
    await page.route('https://openlibrary.org/**', (r) => r.fulfill({ status: 503, body: 'down' }));
    await open(page, 'buku/?tab=jelajah&q=fiqih');
    await expect(page.getByRole('alert')).toContainText('Katalog buku belum bisa dimuat');
    await expect(page.getByRole('button', { name: 'Coba lagi' })).toBeVisible();
  });
});

test.describe('Hari Ini, Tasbih, volume adzan, ekspor data', () => {
  test('checklist ibadah bertahan setelah refresh; bagian hari bisa dipilih', async ({ page }) => {
    await page.clock.install({ time: NOW });
    await open(page, 'hari-ini/');
    await page.getByRole('tab', { name: /Pagi/ }).click();
    await expect(page.getByRole('heading', { name: 'Dzikir pagi' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Doa Menyambut Datangnya Pagi' })).toHaveAttribute('href', /\/doa\/myquran\/65\/?$/);
    await page.getByRole('checkbox', { name: 'Sholat Subuh' }).check();
    await page.reload();
    await expect(page.getByRole('checkbox', { name: 'Sholat Subuh' })).toBeChecked();
    // Rabu pagi bukan hari puasa → tidak ada kartu puasa; malam hari menawarkan puasa Kamis besok.
    await expect(page.getByRole('heading', { name: 'Puasa hari ini' })).toHaveCount(0);
    await page.getByRole('tab', { name: /Malam/ }).click();
    await expect(page.getByRole('heading', { name: 'Puasa besok' })).toBeVisible();
    await expect(page.locator('.comp-card').filter({ hasText: 'Puasa besok' })).toContainText('Puasa Senin & Kamis');
  });

  test('tasbih menghitung, menyimpan riwayat hari ini', async ({ page }) => {
    await open(page, 'tasbih/');
    const counter = page.getByRole('button', { name: /ketuk untuk menghitung Subhanallah/ });
    for (let i = 0; i < 5; i++) await counter.click();
    await expect(page.locator('.tasbih-counter__value')).toHaveText('5');
    await page.getByRole('button', { name: 'Mulai dari nol' }).click(); // menyimpan hitungan
    await expect(page.locator('.date-list').first()).toContainText(/Subhanallah\s*5/);
  });

  test('volume adzan per waktu tersimpan & uji suara memakai pemutar iMuslim', async ({ page }) => {
    await open(page, 'sholat/');
    const slider = page.getByRole('slider', { name: 'Subuh' });
    await slider.fill('50');
    await expect(page.locator('.adzan-volume__value').first()).toHaveText('50%');
    await page.reload();
    await expect(page.getByRole('slider', { name: 'Subuh' })).toHaveValue('50');
    await page.getByRole('button', { name: 'Uji suara Subuh' }).click();
    await expect(page.getByRole('region', { name: 'Pemutar audio' })).toContainText('Uji Subuh');
    const slider10 = await page.getByRole('slider', { name: 'Isya' }).getAttribute('min');
    expect(slider10).toBe('10'); // tidak ada pilihan bisu
  });

  test('ekspor data menyertakan histori IndexedDB baru', async ({ page }) => {
    await open(page, 'tasbih/');
    await page.getByRole('button', { name: /ketuk untuk menghitung/ }).click();
    await page.getByRole('button', { name: 'Mulai dari nol' }).click();
    await expect(page.locator('.date-list').first()).toContainText(/Subhanallah\s*1/); // sudah tersimpan
    await open(page, 'pengaturan/');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Ekspor' }).click()]);
    const json = JSON.parse(readFileSync(await download.path(), 'utf8'));
    expect(json.version).toBe(2);
    expect(Object.keys(json.collections)).toEqual(expect.arrayContaining(['quranDays', 'worshipDays', 'history']));
    expect(json.collections.worshipDays.length).toBe(1);
    expect(Object.keys(json.data)).toEqual(expect.arrayContaining(['imuslim:fasting', 'imuslim:reminders', 'imuslim:quran-goal', 'imuslim:kajian', 'imuslim:buku']));
  });
});

test.describe('Pemutar murattal', () => {
  test('ulangi ayat (mati → 3× → terus) & timer tidur 15/30/60 menit; tidak ada di audio adzan', async ({ page }) => {
    await open(page, 'quran/112/');
    await page.getByRole('button', { name: 'Putar mulai ayat 1' }).click();
    const player = page.getByRole('region', { name: 'Pemutar audio' });
    await player.getByRole('button', { name: /Ulangi ayat: mati/ }).click();
    await expect(player.getByRole('button', { name: /Ulangi ayat 3 kali/ })).toBeVisible();
    await player.getByRole('button', { name: /Ulangi ayat 3 kali/ }).click();
    await expect(player.getByRole('button', { name: /Ulangi ayat terus/ })).toBeVisible();
    await player.getByRole('button', { name: 'Pasang timer tidur 15 menit' }).click();
    await expect(player.getByRole('button', { name: /Timer tidur 15 menit, berhenti pukul/ })).toBeVisible();
    await player.getByRole('button', { name: /Timer tidur 15 menit/ }).click();
    await expect(player.getByRole('button', { name: /Timer tidur 30 menit/ })).toBeVisible();
    await player.getByRole('button', { name: 'Hentikan dan tutup pemutar' }).click();
    await expect(player).toHaveCount(0);

    await open(page, 'sholat/');
    await page.getByRole('button', { name: 'Uji suara Subuh' }).click();
    await expect(page.getByRole('region', { name: 'Pemutar audio' }).getByRole('button', { name: /timer tidur/i })).toHaveCount(0);
  });
});
