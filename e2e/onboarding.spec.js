// Panduan sorotan: tur sambutan di beranda, tur per halaman, dan tombol "?".
import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } }); // pengunjung baru

async function open(page, path) {
  await page.goto(path);
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
}

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('imuslim:onboarding')));

test.describe('Panduan sorotan', () => {
  test('tur sambutan menyorot elemen nyata, bisa dijelajahi keyboard, tidak muncul lagi', async ({ page }) => {
    await open(page, '');
    const card = page.getByRole('dialog', { name: 'Selamat datang di iMuslim' });
    await expect(card).toBeVisible();
    await expect(page.locator('.tour__ring')).toHaveCount(0); // langkah pertama di tengah layar
    await card.getByRole('button', { name: 'Lanjut' }).click();

    // Langkah 2 menyorot kartu waktu sholat: lubang + cincin beranimasi tepat di sekitarnya.
    await expect(page.getByRole('dialog', { name: 'Waktu sholat berikutnya' })).toBeVisible();
    const ring = page.locator('.tour__ring');
    await expect(ring).toBeVisible();
    // Setelah gulir & animasi selesai, cincin mengelilingi elemen.
    await expect
      .poll(async () => {
        const [t, r] = [await page.locator('.next-prayer').boundingBox(), await ring.boundingBox()];
        return r.x <= t.x + 1 && r.y <= t.y + 1 && r.x + r.width >= t.x + t.width - 1 && r.y + r.height >= t.y + t.height - 1;
      })
      .toBe(true);

    // Halaman di belakang tidak bisa difokus; ←/→ berpindah langkah.
    expect(await page.locator('.app').evaluate((el) => el.inert)).toBe(true);
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('dialog', { name: 'Selamat datang di iMuslim' })).toBeVisible();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Lanjut' })).toBeFocused();

    // Sampai akhir (langkah yang elemennya tidak ada di layar ini dilewati otomatis).
    for (let i = 0; i < 12 && (await page.getByRole('button', { name: 'Selesai' }).count()) === 0; i++) {
      await page.getByRole('dialog').getByRole('button', { name: 'Lanjut' }).click();
    }
    await expect(page.getByRole('dialog', { name: 'Siap memulai' })).toBeVisible();
    await page.getByRole('button', { name: 'Selesai' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.locator('.app').evaluate((el) => el.inert)).toBe(false);
    expect((await stored(page)).done).toBe(true);
    await page.reload();
    await page.locator('html[data-ready]').waitFor({ state: 'attached' });
    await page.waitForTimeout(800);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('tautan yang dibagikan tidak tertutup panduan; Esc = lewati', async ({ page }) => {
    await open(page, 'kiblat/');
    await page.waitForTimeout(1500);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('link', { name: 'Beranda' }).first().click();
    await expect(page.getByRole('dialog', { name: 'Selamat datang di iMuslim' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect((await stored(page)).done).toBe(true);
  });

  test('tur halaman muncul sekali saat halaman pertama kali dibuka; tombol "?" memutarnya lagi', async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('imuslim:onboarding')) localStorage.setItem('imuslim:onboarding', '{"done":true}');
    });
    await open(page, 'quran/');
    await expect(page.getByRole('dialog', { name: 'Cari surah atau ayat' })).toBeVisible();
    await expect(page.locator('.tour__ring')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Tutup panduan' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect((await stored(page)).seen).toContain('quran');

    await page.reload();
    await page.locator('html[data-ready]').waitFor({ state: 'attached' });
    await page.waitForTimeout(1500);
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Tombol "?" (bilah atas di HP, panel samping di desktop).
    const help = page.locator('[data-tour="help"]').filter({ visible: true }).first();
    await help.click();
    await expect(page.getByRole('dialog', { name: 'Cari surah atau ayat' })).toBeVisible();
  });

  test('bisa dibuka lagi & tur halaman bisa dimatikan dari Pengaturan', async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('imuslim:onboarding')) localStorage.setItem('imuslim:onboarding', '{"done":true,"seen":["pengaturan"]}');
    });
    await open(page, 'pengaturan/');
    await page.getByRole('switch', { name: 'Panduan otomatis di tiap halaman' }).click();
    expect((await stored(page)).pageTips).toBe(false);
    await page.getByRole('button', { name: 'Lihat panduan singkat lagi' }).click();
    await expect(page.getByRole('dialog', { name: 'Selamat datang di iMuslim' })).toBeVisible();
  });
});
