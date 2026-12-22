// Masjid Terdekat: lokasi atas tindakan pengguna, data OSM lewat server iMuslim (ditiru dengan
// respons asli Bekasi, 3 Des 2026), rute Google Maps, dan data untuk notifikasi adzan.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const DATA = JSON.parse(readFileSync(new URL('./fixtures/masjid-bekasi.json', import.meta.url), 'utf8'));
// ±15 m dari Masjid Agung Al-Barkah, Bekasi.
const HERE = { latitude: -6.24095, longitude: 106.99965 };

async function open(page, path) {
  await page.goto(path);
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
}

async function mosqueCacheEntry(page) {
  return page.evaluate(async () => {
    const cache = await caches.open('imuslim-local');
    const key = (await cache.keys()).find((r) => r.url.endsWith('/__local/masjid-terdekat.json'));
    return key ? (await cache.match(key)).json() : null;
  });
}

test.describe('Masjid Terdekat', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/push/config/', (r) => r.fulfill({ json: { enabled: false, publicKey: null } }));
    await page.route('https://www.openstreetmap.org/export/embed.html**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>peta</title>' }));
  });

  test('lokasi hanya setelah tombol; server menerima petak (bukan posisi persis); rute & penyimpanan', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation(HERE);
    const requests = [];
    await page.route('**/api/masjid/terdekat/**', (r) => {
      requests.push(new URL(r.request().url()).searchParams);
      return r.fulfill({ json: DATA });
    });
    await open(page, 'masjid/');
    await expect(page.getByRole('heading', { name: 'Masjid mana yang paling dekat?' })).toBeVisible();
    expect(requests).toHaveLength(0); // tidak ada permintaan sebelum tombol ditekan

    await page.getByRole('button', { name: 'Gunakan lokasi saya' }).click();
    const first = page.locator('.mosque').first();
    await expect(first).toContainText('Masjid Agung Al-Barkah');
    await expect(first).toContainText('Terdekat');
    expect(requests[0].get('lat')).toBe('-6.24');
    expect(requests[0].get('lon')).toBe('107.00');
    expect(requests[0].get('r')).toBe('3');

    const route = first.getByRole('link', { name: /Rute jalan kaki ke Masjid Agung Al-Barkah/ });
    await expect(route).toHaveAttribute('href', 'https://www.google.com/maps/dir/?api=1&destination=-6.240813,106.999575&travelmode=walking');
    await expect(route).toHaveAttribute('target', '_blank');

    // Peta OSM hanya dimuat saat diminta.
    await expect(page.locator('.mosque__map iframe')).toHaveCount(0);
    await first.getByRole('button', { name: 'Peta' }).click();
    await expect(first.locator('iframe')).toHaveAttribute('src', /openstreetmap\.org\/export\/embed\.html\?bbox=.*marker=-6\.240813,106\.999575/);

    // Saring jenis tempat.
    await page.getByRole('radio', { name: /^Musala/ }).click();
    await expect(page.locator('.mosque').first()).toContainText('Musala');

    // Masjid terdekat siap untuk notifikasi adzan (service worker membaca Cache Storage).
    await expect(page.getByText('Akan tampil:')).toContainText('Masjid Agung Al-Barkah');
    await expect.poll(() => mosqueCacheEntry(page)).toMatchObject({ name: 'Masjid Agung Al-Barkah', url: expect.stringContaining('destination=-6.240813,106.999575') });

    // Bertahan setelah refresh tanpa meminta lokasi lagi.
    await page.reload();
    await expect(page.locator('.mosque').first()).toContainText('Masjid Agung Al-Barkah');

    // Dimatikan → dihapus dari cache notifikasi.
    await page.getByRole('switch', { name: 'Tampilkan masjid terdekat' }).click();
    await expect.poll(() => mosqueCacheEntry(page)).toBeNull();

    // Hapus lokasi → kembali ke layar awal.
    await page.getByRole('button', { name: 'Hapus lokasi tersimpan' }).click();
    await expect(page.getByRole('button', { name: 'Gunakan lokasi saya' })).toBeVisible();
  });

  test('dari notifikasi adzan: langsung cari lokasi & tampilkan rekomendasi masjid + alternatif', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation(HERE);
    await page.route('**/api/masjid/terdekat/**', (r) => r.fulfill({ json: DATA }));
    // Tombol "Cari masjid terdekat" di notifikasi: belum ada lokasi tersimpan → lokasi dicari otomatis.
    await open(page, 'masjid/?dari=adzan&cari=1&waktu=dzuhur');
    const card = page.getByRole('region', { name: 'Masjid Agung Al-Barkah' });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Rekomendasi untuk sholat Dzuhur');
    await expect(card).toContainText(/menit jalan kaki/);
    await expect(card.getByRole('link', { name: /Rute jalan kaki ke Masjid Agung Al-Barkah/ })).toHaveAttribute('href', /destination=-6\.240813,106\.999575/);
    await expect(card.getByRole('list', { name: 'Alternatif terdekat' }).getByRole('listitem')).toHaveCount(2);
    // Teks notifikasi berikutnya: rekomendasi + alternatif.
    await expect.poll(async () => (await mosqueCacheEntry(page))?.line ?? '').toMatch(/^Masjid terdekat: Masjid Agung Al-Barkah · \d+ m, ±\d+ menit jalan kaki\nAlternatif: /);
  });

  test('izin lokasi ditolak → pesan jelas & pencarian nama tempat', async ({ page, context }) => {
    await context.clearPermissions();
    await page.route('**/api/masjid/terdekat/**', (r) => r.fulfill({ json: DATA }));
    await open(page, 'masjid/');
    await page.evaluate(() => {
      navigator.geolocation.getCurrentPosition = (_ok, fail) => fail({ code: 1, message: 'denied' });
    });
    await page.getByRole('button', { name: 'Gunakan lokasi saya' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Izin lokasi ditolak' })).toBeVisible();
    await expect(page.getByLabel('Nama tempat (kelurahan, jalan, atau kota)')).toBeVisible();
  });

  test('semua sumber data gagal → error jujur, coba lagi, dan tautan Google Maps', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation(HERE);
    let fail = true;
    await page.route('**/api/masjid/terdekat/**', (r) =>
      fail ? r.fulfill({ status: 502, json: { error: 'Data masjid dari OpenStreetMap sedang tidak dapat diambil. Coba lagi beberapa saat lagi.', code: 'upstream' } }) : r.fulfill({ json: DATA }),
    );
    await open(page, 'masjid/');
    await page.getByRole('button', { name: 'Gunakan lokasi saya' }).click();
    await expect(page.getByText('Data masjid belum bisa dimuat')).toBeVisible();
    await expect(page.getByText('Data masjid dari OpenStreetMap sedang tidak dapat diambil')).toBeVisible();
    await expect(page.getByRole('link', { name: 'mencari “masjid” di Google Maps' })).toHaveAttribute('href', /google\.com\/maps\/search\/masjid/);
    await expect(page.locator('.mosque')).toHaveCount(0); // tidak ada data karangan
    fail = false;
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await expect(page.locator('.mosque').first()).toContainText('Masjid Agung Al-Barkah');
  });

  test('data cadangan (Photon) ditandai sebagai daftar sementara', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation(HERE);
    await page.route('**/api/masjid/terdekat/**', (r) => r.fulfill({ json: { ...DATA, source: 'photon', complete: false } }));
    await open(page, 'masjid/');
    await page.getByRole('button', { name: 'Gunakan lokasi saya' }).click();
    await expect(page.getByText('Daftar sementara.')).toBeVisible();
  });
});
