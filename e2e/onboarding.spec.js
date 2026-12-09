// Panduan singkat saat iMuslim pertama kali dibuka.
import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } }); // pengunjung baru

async function open(page, path) {
  await page.goto(path);
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
}

test.describe('Panduan pertama kali', () => {
  test('muncul sekali di beranda, bisa dijelajahi dengan keyboard, tidak muncul lagi', async ({ page }) => {
    await open(page, '');
    const dialog = page.getByRole('dialog', { name: 'Selamat datang di iMuslim' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('img', { name: 'Langkah 1 dari 5' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Lanjut' }).click();
    await expect(page.getByRole('dialog', { name: 'Al-Qur’an & streak tilawah' })).toBeVisible();
    await page.keyboard.press('Shift+Tab'); // dialog modal: fokus bergerak di dalam dialog, bukan ke halaman di belakangnya
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Kembali' })).toBeFocused();
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Lanjut' }).click();
    await expect(page.getByRole('dialog', { name: 'Cara berpindah fitur' })).toBeVisible();
    await page.getByRole('button', { name: 'Mulai' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.reload();
    await page.locator('html[data-ready]').waitFor({ state: 'attached' });
    await page.waitForTimeout(500);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('tautan yang dibagikan (mis. halaman doa) tidak tertutup panduan; Esc = lewati', async ({ page }) => {
    await open(page, 'kiblat/');
    await page.waitForTimeout(500);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('link', { name: 'Beranda' }).first().click();
    await expect(page.getByRole('dialog', { name: 'Selamat datang di iMuslim' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('imuslim:onboarding'))).toBe('{"done":true}');
  });

  test('bisa dibuka lagi dari Pengaturan', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('imuslim:onboarding', '{"done":true}'));
    await open(page, 'pengaturan/');
    await page.getByRole('button', { name: 'Lihat panduan singkat lagi' }).click();
    await expect(page.getByRole('dialog', { name: 'Selamat datang di iMuslim' })).toBeVisible();
  });
});
