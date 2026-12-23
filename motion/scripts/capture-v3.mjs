// Tangkapan layar UI asli iMuslim untuk video v3 ("Satu hari bersama iMuslim").
// Sama seperti capture-screens.mjs: build produksi aplikasi (../dist) dilayani seperti GitHub Pages.
//  - Jam peramban dibekukan ke waktu-waktu hari contoh: Kamis, 24 Desember 2026 (15 Rajab 1448 H).
//  - Data pengguna contoh (kota, streak, rencana puasa, lokasi masjid) hanya di localStorage/IndexedDB
//    peramban uji. Jadwal sholat, ayat, doa, katalog buku: data asli (respons API yang direkam).
//  - Gambar mini video YouTube diganti bidang polos netral: video tidak boleh menampilkan wajah/makhluk
//    bernyawa (memblokir permintaannya saja memunculkan ikon "gambar rusak" peramban).
//   node scripts/capture-v3.mjs            → semua
//   node scripts/capture-v3.mjs hari tour  → hanya nama yang memuat kata tsb.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const motion = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const app = resolve(motion, '..');
const out = resolve(motion, 'public/screens-v3');
const PORT = 4193;
const BASE = `http://localhost:${PORT}/imuslim`;
const only = process.argv.slice(2);

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const JADWAL = await readJson(resolve(motion, 'src/data/raw/jadwal-1221-2026-12.json'));
const MASJID = await readJson(resolve(app, 'e2e/fixtures/masjid-bekasi.json'));
const BUKU = await readJson(resolve(motion, 'src/data/raw/islamhouse-catalog.json'));
const KAJIAN = await readJson(resolve(app, 'e2e/fixtures/kajian-feed.json'));
const V3 = await readJson(resolve(motion, 'src/data/v3.json'));
// pengganti gambar mini YouTube: bidang polos senada permukaan kartu (16:9)
const THUMB = await sharp({ create: { width: 16, height: 9, channels: 3, background: '#e6decd' } }).png().toBuffer();

const DAY = '2026-12-24';
const at = (hhmm) => new Date(`${DAY}T${hhmm}:00+07:00`);
const HERE = V3.masjid.here;

/** Riwayat tilawah contoh: 12 hari berturut-turut sampai 23 Des (streak 12 di pagi hari 24 Des). */
function quranHistory({ readToday = false } = {}) {
  const days = {};
  let ayah = 1;
  for (let i = 12; i >= 1; i--) {
    const d = new Date(Date.UTC(2026, 11, 24 - i));
    const iso = d.toISOString().slice(0, 10);
    const n = 6 + ((i * 7) % 9);
    const keys = [];
    for (let k = 0; k < n; k++) keys.push(`18:${((ayah + k - 1) % 110) + 1}`);
    ayah += n;
    days[iso] = { date: iso, ayahs: keys, sessions: 1 + (i % 2), seconds: 300 + i * 37, surahs: [18], last: { surah: 18, ayah: 10, at: d.getTime() } };
  }
  if (readToday) days[DAY] = { date: DAY, ayahs: Array.from({ length: 11 }, (_, k) => `18:${10 + k}`), sessions: 1, seconds: 540, surahs: [18], last: { surah: 18, ayah: 20, at: at('14:40').getTime() } };
  return days;
}

/** Catatan puasa Desember: hari-hari sunnah yang sudah dijalankan + niat untuk 24 Des. */
const FASTING_LOG = {
  '2026-12-03': { s: 'done', t: ['senin-kamis'] },
  '2026-12-07': { s: 'done', t: ['senin-kamis'] },
  '2026-12-10': { s: 'done', t: ['senin-kamis'] },
  '2026-12-14': { s: 'done', t: ['senin-kamis'] },
  '2026-12-17': { s: 'done', t: ['senin-kamis'] },
  '2026-12-21': { s: 'done', t: ['senin-kamis'] },
  '2026-12-22': { s: 'done', t: ['ayyamul-bidh'] },
  '2026-12-23': { s: 'done', t: ['ayyamul-bidh'] },
  [DAY]: { s: 'plan', t: ['senin-kamis', 'ayyamul-bidh'] },
};

function demoState({ onboarding = { done: true, seen: ['quran', 'surah', 'sholat', 'masjid', 'tilawah', 'kiblat', 'pengingat'], pageTips: false }, masjid = true, nag = false, adzan = false } = {}) {
  return {
    // Adzan di peramban dimatikan: banner adzan + pemutar yang diblokir autoplay bukan bagian yang dibahas.
    'imuslim:prefs': { theme: 'system', cityId: '1221', cityName: 'Kota Bekasi', qari: '05', arabicScale: 1, showLatin: true, showTranslation: true, hijriOffset: 0, adzanEnabled: adzan, adzanNotify: adzan, imsakAlert: false, name: '', adzanVolume: { subuh: 1, dzuhur: 0.8, ashar: 0.8, maghrib: 1, isya: 0.7, imsak: 0.6 } },
    // Banner streak di dalam aplikasi hanya ditampilkan di bidikan yang membahasnya.
    ...(nag ? {} : { 'imuslim:streak-nag': String(Date.UTC(2027, 0, 1)) }),
    'imuslim:quran': { favorites: [1, 18, 36, 67], bookmarks: [{ surah: 2, ayah: 255, surahLatin: 'Al-Baqarah', savedAt: 1 }], lastRead: { surah: 18, ayah: 10, surahLatin: 'Al-Kahf', at: at('05:10').getTime() - 86400000 } },
    'imuslim:qibla': { lat: HERE.lat, lon: HERE.lon, label: 'Kota Bekasi', source: 'search' },
    'imuslim:masjid': masjid ? { here: { lat: HERE.lat, lon: HERE.lon, label: 'Lokasi Anda', source: 'search', at: at('04:00').getTime() }, radius: 3, notify: true, nearest: V3.masjid.nearest, others: V3.masjid.others } : { here: null, radius: 3, notify: true, nearest: null, others: [] },
    'imuslim:fasting': { log: FASTING_LOG },
    'imuslim:reminders': { enabled: true, quran: { on: true, mode: 'bawel', time: '19:30', days: [0, 1, 2, 3, 4, 5, 6], extra: { on: false, time: '21:30' } }, dhikr: { morning: { on: true, time: '06:30' }, evening: { on: true, time: '16:45' }, followUp: true }, prayer: { followUp: true, after: 30 } },
    'imuslim:onboarding': onboarding,
    'imuslim:migrated': '1',
  };
}

// [nama, path, jam, tema, opsi]
//  opsi: tall (px CSS, halaman panjang untuk digulir), scroll (px), state (override demoState),
//        readToday, done (checklist hari ini), wait (selektor), css, act(page), rects(page)
const scrollTo = (sel, offset = 90) => async (page) => {
  await page.locator(sel).first().evaluate((el, off) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off), offset);
  await page.waitForTimeout(600);
};
const ringRects = (page) =>
  page.evaluate(() => {
    const r = (sel) => {
      const b = document.querySelector(sel)?.getBoundingClientRect();
      return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null;
    };
    return { ring: r('.tour__ring'), card: r('.tour__card'), title: document.querySelector('.tour__card h2')?.textContent ?? null };
  });
const tourTo = (title) => async (page) => {
  for (let i = 0; i < 12; i++) {
    const t = await page.locator('.tour__card h2').textContent();
    if (t.includes(title)) break;
    await page.locator('.tour__card .btn--primary').click();
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(900);
};
const TOUR = { state: { onboarding: { done: false, seen: [], pageTips: true } }, wait: '.tour__card.is-placed', rects: ringRects };

/**
 * Posisi elemen (px CSS, koordinat halaman = viewport + scrollY) untuk gulir & potongan kartu di
 * video. Nilai: selektor CSS atau { text, closest } (elemen terkecil yang memuat teks itu).
 */
const marks = (spec) => (page) =>
  page.evaluate((spec) => {
    const find = (m) => {
      if (typeof m === 'string') return document.querySelector(m);
      const all = [...document.querySelectorAll(m.tag ?? '*')].filter((el) => el.children.length === 0 && el.textContent.trim() === m.text);
      const el = all[0] ?? [...document.querySelectorAll('*')].find((x) => x.textContent.includes(m.text) && x.children.length < 3);
      return el && m.closest ? el.closest(m.closest) : el;
    };
    const out = {};
    for (const [k, m] of Object.entries(spec)) {
      const el = find(m);
      const b = el?.getBoundingClientRect();
      out[k] = b ? { x: Math.round(b.x), y: Math.round(b.y + window.scrollY), w: Math.round(b.width), h: Math.round(b.height) } : null;
    }
    return out;
  }, spec);

// [nama, path, jam, tema, opsi]
//  opsi: tall (px CSS, halaman panjang untuk digulir), scroll (px), state (override demoState),
//        readToday, done (checklist hari ini), wait (selektor), act(page), rects(page)
const SHOTS = [
  // Subuh
  ['home-dawn', '/', '04:00', 'dark', {}],
  ['sholat-dark', '/sholat/', '04:05', 'dark', {}],
  ['masjid-rekomendasi', '/masjid/?dari=adzan&waktu=subuh', '04:15', 'dark', { wait: '.masjid-recommend', act: scrollTo('.masjid-recommend', 80), rects: marks({ recommend: '.masjid-recommend' }) }],
  ['masjid-tall', '/masjid/?dari=adzan&waktu=subuh', '04:15', 'dark', { wait: '.masjid-recommend', tall: 2300, rects: marks({ recommend: '.masjid-recommend', list: '.mosque-list', first: '.mosque' }) }],
  // Pagi: Hari Ini berubah sesuai bagian hari
  ['hariini-pagi', '/hari-ini/', '06:35', 'light', { done: ['subuh'] }],
  ['hariini-siang', '/hari-ini/', '12:20', 'light', { done: ['subuh', 'dzikir-pagi', 'dzuhur'] }],
  ['hariini-sore', '/hari-ini/', '16:50', 'light', { done: ['subuh', 'dzikir-pagi', 'dzuhur', 'ashar'], readToday: true }],
  ['hariini-malam', '/hari-ini/', '20:15', 'dark', { done: ['subuh', 'dzikir-pagi', 'dzuhur', 'ashar', 'dzikir-petang', 'maghrib', 'isya'], readToday: true }],
  ['hariini-pagi-tall', '/hari-ini/', '06:35', 'light', { done: ['subuh'], tall: 2400, rects: marks({ hero: { text: 'Selamat pagi', closest: 'section' }, checklist: { text: 'Checklist ibadah', closest: 'section' } }) }],
  ['hariini-maghrib-tall', '/hari-ini/', '18:35', 'dark', { done: ['subuh', 'dzikir-pagi', 'dzuhur', 'ashar', 'dzikir-petang', 'maghrib'], readToday: true, tall: 2400, rects: marks({ checklist: { text: 'Checklist ibadah', closest: 'section' }, maghrib: { text: 'Sholat Maghrib', closest: 'label' }, puasa: { text: 'Puasa hari ini', closest: 'section' } }) }],
  // Tilawah & streak
  ['tilawah-belum', '/tilawah/', '06:40', 'light', { wait: '.streak-hero' }],
  ['tilawah-sudah', '/tilawah/', '14:45', 'light', { readToday: true, wait: '.streak-hero' }],
  ['tilawah-tall', '/tilawah/', '14:45', 'light', { readToday: true, wait: '.streak-hero', tall: 2300, rects: marks({ hero: '.streak-hero', goal: '.goal' }) }],
  ['surah-kahf', '/quran/18/?ayat=10', '14:35', 'light', { wait: '.ayah', rects: marks({ ayah: '.ayah.is-highlighted, .ayah.is-active' }) }],
  ['kajian-nag', '/kajian/', '12:40', 'light', { state: { nag: true }, rects: marks({ banner: '.global-banner--streak' }) }],
  ['pengingat-bawel', '/pengingat/', '09:00', 'light', { wait: '.streak-mode', act: scrollTo('.streak-mode', 160), rects: marks({ modes: '.streak-mode', bawel: '.streak-mode__option' }) }],
  // Belajar
  ['kajian', '/kajian/', '12:40', 'light', {}],
  ['kajian-tall', '/kajian/', '12:40', 'light', { tall: 2400 }],
  ['buku', '/buku/', '13:10', 'light', {}],
  ['buku-tall', '/buku/', '13:10', 'light', { tall: 2400 }],
  ['buku-baca', '/buku/baca/?id=2842377', '13:15', 'light', { wait: 'canvas', act: async (page) => page.waitForTimeout(2500) }],
  // Sore
  ['tasbih', '/tasbih/', '16:55', 'light', { readToday: true }],
  ['kiblat', '/kiblat/', '15:30', 'dark', { readToday: true, wait: '.compass-panel' }],
  ['kiblat-light', '/kiblat/', '15:30', 'light', { readToday: true, wait: '.compass-panel' }],
  ['puasa', '/puasa/', '17:40', 'light', { readToday: true }],
  ['puasa-tall', '/puasa/', '17:40', 'light', { readToday: true, tall: 2400, rects: marks({ calendar: { text: 'Desember 2026', closest: 'section' }, today: { text: 'Kamis, 24 Desember 2026', closest: 'section' } }) }],
  // Maghrib
  ['doa-berbuka', '/doa/equran/141/', '18:09', 'dark', { readToday: true }],
  // Malam: panduan sorotan (pengguna baru)
  ['tour', '/', '20:30', 'dark', { ...TOUR, act: tourTo('Waktu sholat') }],
  ['tour-menu', '/', '20:30', 'dark', { ...TOUR, act: tourTo('Tombol Menu') }],
  ['tour-help', '/', '20:30', 'dark', { ...TOUR, act: tourTo('Butuh petunjuk') }],
  ['tour-light', '/', '09:40', 'light', { ...TOUR, act: tourTo('Waktu sholat') }],
  ['home-night', '/', '20:30', 'dark', { readToday: true }],
];

const DESKTOP = [
  ['d-hariini', '/hari-ini/', '06:35', 'light', { done: ['subuh'] }],
  ['d-masjid', '/masjid/?dari=adzan&waktu=subuh', '04:15', 'dark', { wait: '.masjid-recommend' }],
  ['d-tilawah', '/tilawah/', '14:45', 'light', { readToday: true, wait: '.streak-hero' }],
  ['d-puasa', '/puasa/', '17:40', 'light', {}],
  ['d-buku', '/buku/', '13:10', 'light', {}],
  ['d-home-dark', '/', '20:15', 'dark', {}],
];

async function seed(ctx, { state, readToday, done }) {
  await ctx.addInitScript(
    ({ ls, days, worship }) => {
      for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      const req = indexedDB.open('imuslim-data', 1);
      req.onupgradeneeded = () => {
        for (const n of ['quranDays', 'worshipDays', 'history']) if (!req.result.objectStoreNames.contains(n)) req.result.createObjectStore(n);
      };
      req.onsuccess = () => {
        const db = req.result;
        const t = db.transaction(['quranDays', 'worshipDays'], 'readwrite');
        const q = t.objectStore('quranDays');
        q.clear();
        for (const [k, v] of Object.entries(days)) q.put(v, k);
        const w = t.objectStore('worshipDays');
        w.clear();
        for (const [k, v] of Object.entries(worship)) w.put(v, k);
        t.oncomplete = () => db.close();
      };
    },
    { ls: state, days: quranHistory({ readToday }), worship: done ? { [DAY]: { date: DAY, done, tasbih: {} } } : {} },
  );
}

async function routes(ctx) {
  await ctx.route('**/api.myquran.com/v2/sholat/jadwal/1221/2026/12**', (r) => r.fulfill({ json: JADWAL }));
  await ctx.route('**/api/masjid/terdekat/**', (r) => r.fulfill({ json: MASJID }));
  await ctx.route('**/api/buku/islamhouse/**', (r) => r.fulfill({ json: BUKU }));
  await ctx.route('**/api/kajian/feed/**', (r) => r.fulfill({ json: KAJIAN }));
  await ctx.route('**/api/kajian/search/**', (r) => r.fulfill({ status: 503, json: { error: 'tanpa kunci' } }));
  await ctx.route('**/api/push/config/**', (r) => r.fulfill({ json: { enabled: false, publicKey: null } }));
  // Tanpa gambar mini YouTube (wajah): diganti bidang polos. Pemutar tertanam tetap diblokir.
  await ctx.route(/i\.ytimg\.com|img\.youtube\.com|youtube(-nocookie)?\.com\/embed/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ contentType: 'image/png', body: THUMB }) : r.abort()));
}

async function shoot(browser, [name, path, hhmm, theme, opt], kind) {
  const mobile = kind === 'm';
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: mobile ? 3 : 2,
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: theme,
    reducedMotion: 'reduce',
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    geolocation: { latitude: HERE.lat, longitude: HERE.lon },
    permissions: ['geolocation', 'notifications'],
  });
  await routes(ctx);
  const state = { ...demoState(opt.state ?? {}) };
  await seed(ctx, { state, readToday: opt.readToday, done: opt.done });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(at(hhmm));
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
  if (opt.wait) await page.locator(opt.wait).first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => console.log(`  ! ${name}: ${opt.wait} tidak muncul`));
  await page.waitForTimeout(1200);
  if (opt.act) await opt.act(page);
  // Banner streak "bawel" di dalam aplikasi muncul di beberapa jam: dibiarkan (memang fitur v3).
  let rects = null;
  if (opt.rects) rects = await opt.rects(page);
  const file = resolve(out, `${kind === 'd' ? '' : 'm-'}${name}.png`);
  if (opt.tall) {
    await page.evaluate(async (target) => {
      for (let s = 0; s < target; s += 400) {
        window.scrollTo(0, s);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, 0);
    }, opt.tall);
    await page.waitForTimeout(700);
    await page.addStyleTag({ content: '.bottom-nav{display:none !important}' });
    await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: 0, width: 390, height: opt.tall } });
  } else {
    if (opt.scroll) {
      await page.evaluate((y) => window.scrollTo(0, y), opt.scroll);
      await page.waitForTimeout(500);
    }
    await page.screenshot({ path: file });
  }
  console.log('  ✓', name, rects ? JSON.stringify(rects) : '');
  await ctx.close();
  return rects;
}

await mkdir(out, { recursive: true });
const server = spawn(process.execPath, [resolve(app, 'scripts/serve-dist.mjs'), String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));
const browser = await chromium.launch({ channel: 'chrome' });
const rectsOut = resolve(motion, 'src/data/v3-rects.json');
let rectsAll = {};
try {
  rectsAll = await readJson(rectsOut);
} catch {
  /* belum ada */
}
try {
  for (const shot of SHOTS) {
    if (only.length && !only.some((o) => shot[0].includes(o))) continue;
    const r = await shoot(browser, shot, 'm');
    if (r) rectsAll[shot[0]] = r;
  }
  for (const shot of DESKTOP) {
    if (only.length && !only.some((o) => shot[0].includes(o))) continue;
    await shoot(browser, shot, 'd');
  }
} finally {
  await browser.close();
  server.kill();
}
await writeFile(rectsOut, `${JSON.stringify(rectsAll, null, 2)}\n`);
