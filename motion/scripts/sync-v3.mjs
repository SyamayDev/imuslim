// Data untuk video v3 ("Satu hari bersama iMuslim") → src/data/v3.json.
// Semua angka & teks dihitung dengan modul ASLI aplikasi (tidak diketik ulang), dari data asli:
//  - jadwal sholat Kota Bekasi Desember 2026: respons api.myquran.com (disimpan di src/data/raw/)
//  - tanggal Hijriah & hari puasa sunnah: src/utils/hijri.js, src/utils/fasting.js
//  - kiblat & deklinasi magnetik: src/utils/qibla.js, src/utils/wmm.js (WMM2025)
//  - masjid terdekat: fixture respons Overpass asli Bekasi (e2e/fixtures/masjid-bekasi.json) +
//    src/features/masjid/nearby.js (peringkat, jarak, teks notifikasi)
//  - teks pengingat "bawel": src/features/reminders/plan.js (perencana yang sama dengan aplikasi)
//  - angka fitur: README, src/data/kajian.js, API katalog buku (diperiksa langsung)
//   node scripts/sync-v3.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Jam pengingat memakai jam perangkat → hitung seperti perangkat di WIB.
process.env.TZ = 'Asia/Jakarta';
if (new Date('2026-12-24T12:00:00Z').getTimezoneOffset() !== -420) throw new Error('Zona waktu Asia/Jakarta tidak aktif');
const motion = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const app = resolve(motion, '..');
const imp = (p) => import(pathToFileURL(resolve(app, p)).href);
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));

const { toHijri, formatHijri } = await imp('src/utils/hijri.js');
const { fastingForDate, visibleItems, FASTING_TYPES } = await imp('src/utils/fasting.js');
const { qiblaBearing, distanceToKaaba, KAABA } = await imp('src/utils/qibla.js');
const { magneticDeclination } = await imp('src/utils/wmm.js');
const nearby = await imp('src/features/masjid/nearby.js');
const { planReminders, localInstant, streakTimes } = await imp('src/features/reminders/plan.js');
const { validateReminders, DEFAULT_REMINDERS, DEFAULT_FASTING } = await imp('src/app/stores.js');
const { CHANNELS, KAJIAN_CATEGORIES } = await imp('src/data/kajian.js');

const RAW = resolve(motion, 'src/data/raw');
await mkdir(RAW, { recursive: true });

// ---------- jadwal sholat (respons asli; diambil ulang bila tersedia) ----------
const JADWAL_FILE = resolve(RAW, 'jadwal-1221-2026-12.json');
let jadwal;
try {
  const res = await fetch('https://api.myquran.com/v2/sholat/jadwal/1221/2026/12', { signal: AbortSignal.timeout(20000) });
  jadwal = await res.json();
  if (!jadwal?.status || jadwal.data?.jadwal?.length !== 31) throw new Error('respons tidak lengkap');
  await writeFile(JADWAL_FILE, `${JSON.stringify(jadwal, null, 2)}\n`);
  console.log('jadwal: diambil langsung dari api.myquran.com');
} catch (e) {
  jadwal = await readJson(JADWAL_FILE);
  console.log(`jadwal: memakai rekaman ${JADWAL_FILE} (${e.message})`);
}
const DAY = '2026-12-24';
const day = jadwal.data.jadwal.find((d) => d.date === DAY);
const KEYS = ['imsak', 'subuh', 'terbit', 'dhuha', 'dzuhur', 'ashar', 'maghrib', 'isya'];
const LABEL = { imsak: 'Imsak', subuh: 'Subuh', terbit: 'Terbit', dhuha: 'Dhuha', dzuhur: 'Dzuhur', ashar: 'Ashar', maghrib: 'Maghrib', isya: 'Isya' };
const times = Object.fromEntries(KEYS.map((k) => [k, day[k]]));

// ---------- tanggal ----------
const hijri = toHijri(2026, 12, 24, 0);
const dayInfo = fastingForDate(DAY, { offset: 0, plan: {} });
const todayFasts = visibleItems(dayInfo, null).filter((i) => !i.blocked).map((i) => ({ type: i.type, label: FASTING_TYPES[i.type]?.label ?? i.label, short: FASTING_TYPES[i.type]?.short ?? i.label }));

// Kalender Desember 2026: hari puasa sunnah tiap tanggal (dihitung aplikasi)
const month = [];
for (let d = 1; d <= 31; d++) {
  const iso = `2026-12-${String(d).padStart(2, '0')}`;
  const info = fastingForDate(iso, { offset: 0, plan: {} });
  const h = toHijri(2026, 12, d, 0);
  month.push({ day: d, iso, weekday: info.weekday, hijriDay: h.day, hijriMonth: h.month, types: visibleItems(info, null).filter((i) => !i.blocked).map((i) => i.type) });
}

// ---------- lokasi contoh & masjid ----------
const HERE = { lat: -6.244, lon: 107.001 };
const fixture = await readJson(resolve(app, 'e2e/fixtures/masjid-bekasi.json'));
const ranked = nearby.rankMosques(fixture.mosques, HERE).filter((m) => m.distance <= 3000);
const summary = nearby.nearbySummary(fixture.mosques, HERE, 3);
const state = { notify: true, here: HERE, ...summary };
const notif = nearby.mosqueForNotification(state);
const radar = ranked.slice(0, 14).map((m) => ({
  id: m.id,
  name: nearby.placeName(m),
  kind: m.kind,
  distance: m.distance,
  bearing: Math.round(m.bearing * 10) / 10,
  label: nearby.formatDistance(m.distance),
  walk: nearby.walkMinutes(m.distance),
}));

// ---------- kiblat ----------
const qDate = new Date(`${DAY}T15:30:00+07:00`);
const qibla = {
  bearing: Math.round(qiblaBearing(HERE.lat, HERE.lon) * 10) / 10,
  distanceKm: Math.round(distanceToKaaba(HERE.lat, HERE.lon)),
  declination: Math.round(magneticDeclination(HERE.lat, HERE.lon, qDate) * 10) / 10,
  kaaba: KAABA,
};

// ---------- pengingat "bawel" hari itu ----------
const rem = validateReminders({
  ...DEFAULT_REMINDERS,
  enabled: true,
  dhikr: { morning: { on: true, time: '06:30' }, evening: { on: true, time: '16:45' }, followUp: true },
});
const plan = planReminders({
  now: localInstant(DAY, '00:30'),
  rem,
  fasting: { ...DEFAULT_FASTING, log: { [DAY]: { s: 'plan', t: ['senin-kamis', 'ayyamul-bidh'] } } },
  prayerDay: (iso) => {
    const d = jadwal.data.jadwal.find((x) => x.date === iso);
    return d ? { times: Object.fromEntries(KEYS.map((k) => [k, d[k]])), tz: 'WIB' } : null;
  },
  quranToday: { date: DAY, read: false, goalMet: false, streak: 12, lastReadDate: '2026-12-23', lastRead: { surah: 18, ayah: 10, surahLatin: 'Al-Kahf' } },
  worshipToday: { date: DAY, done: [] },
  checklist: ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya', 'dzikir-pagi', 'dzikir-petang'],
});
const hhmm = (ms) => new Date(ms).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':');
const end = localInstant('2026-12-25', '00:00');
const reminders = plan.filter((i) => i.at < end).map((i) => ({ time: hhmm(i.at), cat: i.cat, title: i.title, body: i.body, url: i.url }));

// ---------- kajian & buku ----------
const kajian = { channels: CHANNELS.length, topics: KAJIAN_CATEGORIES.map((t) => t.label) };
// Katalog buku lengkap dari API iMuslim (respons asli disimpan untuk tangkapan layar).
const BUKU_FILE = resolve(RAW, 'islamhouse-catalog.json');
let bukuTotal;
try {
  const res = await fetch('https://imuslim-seven.vercel.app/api/buku/islamhouse/', { signal: AbortSignal.timeout(25000) });
  const j = await res.json();
  if (!j.complete || !Array.isArray(j.books)) throw new Error('katalog tidak lengkap');
  await writeFile(BUKU_FILE, `${JSON.stringify(j)}
`);
  bukuTotal = j.books.length;
  console.log(`buku: ${bukuTotal} (API live, lengkap=${j.complete})`);
} catch (e) {
  bukuTotal = (await readJson(BUKU_FILE).catch(() => ({ books: new Array(365) }))).books.length;
  console.log(`buku: ${bukuTotal} dari rekaman (${e.message})`);
}
// Huruf kapital judul gaya Indonesia: kata tugas tetap kecil (kecuali kata pertama), sadar Unicode
// (ḥ, ṣ, …), tanpa kapital setelah apostrof; penanda bahasa "(ID)" dari katalog dibuang.
const SMALL = new Set(['dan', 'di', 'dari', 'ke', 'bagi', 'yang', 'untuk', 'dengan', 'serta', 'beserta', 'terkait', 'tentang', 'seputar', 'pada', 'atau', 'dalam', 'oleh']);
const titleCase = (s) =>
  s
    .replace(/`/g, '’')
    .replace(/\s*\(ID\)\s*$/i, '')
    .toLowerCase()
    .split(' ')
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.replace(/(^|[-(“"])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())))
    .join(' ');
// Rak di video: judul-judul umum & menenangkan, dipilih dari katalog lengkap (bukan judul polemik).
const SHELF_IDS = [2846946, 2842358, 2842377, 2843495, 2842320, 2843760, 2840939, 2840937, 2840840, 2840839, 2842873, 2841210, 2842367, 2840921];
const full = await readJson(BUKU_FILE);
const books = SHELF_IDS.map((id) => full.books.find((b) => b.id === id))
  .filter(Boolean)
  .map((b) => ({ id: b.id, title: titleCase(b.title.replace(/\s+/g, ' ').trim()).slice(0, 90) }));

const v3 = {
  generatedAt: new Date().toISOString(),
  version: '3',
  url: 'imuslim-seven.vercel.app',
  qrUrl: 'https://imuslim-seven.vercel.app/',
  day: {
    iso: DAY,
    label: 'Kamis, 24 Desember 2026',
    short: 'Kamis, 24 Des',
    hijri: formatHijri(hijri),
    city: 'Kota Bekasi',
    tz: 'WIB',
    times,
    order: KEYS.map((k) => [LABEL[k], times[k], k]),
    source: `api.myquran.com/v2/sholat/jadwal/1221/2026/12 (Kota Bekasi), diambil ${new Date().toISOString().slice(0, 10)}`,
  },
  fasting: { today: todayFasts, month, source: 'src/utils/fasting.js + src/utils/hijri.js (perkiraan Umm al-Qura)' },
  adzan: {
    // sama dengan android/.../Labels.java (title & body) + nearby.mosqueForNotification
    title: 'Waktu Subuh telah tiba',
    body: `${times.subuh} WIB · Kota Bekasi`,
    mosqueLine: notif.line,
    actions: ['Hentikan adzan', 'Rute ke masjid', 'Masjid lain'],
  },
  masjid: {
    here: HERE,
    hereNote: 'Titik contoh di Kota Bekasi; data masjid: respons Overpass/OpenStreetMap asli (fixture e2e)',
    total: fixture.mosques.length,
    inRadius: ranked.length,
    nearest: summary.nearest,
    others: summary.others,
    radar,
    source: `OpenStreetMap via Overpass, direkam ${fixture.fetchedAt}`,
  },
  qibla: { ...qibla, from: 'Kota Bekasi', source: 'src/utils/qibla.js + src/utils/wmm.js (WMM2025)' },
  reminders: { mode: 'bawel', times: streakTimes(rem), items: reminders, source: 'src/features/reminders/plan.js (streak 12 hari, bacaan terakhir Al-Kahf ayat 10)' },
  kajian: { ...kajian, source: 'src/data/kajian.js' },
  buku: { total: bukuTotal, sample: books, source: 'IslamHouse API v3 lewat api/buku/islamhouse (katalog lengkap; judul rak dipilih dari respons yang sama)' },
  tasbih: [
    ['Subhanallah', 'Mahasuci Allah'],
    ['Alhamdulillah', 'Segala puji bagi Allah'],
    ['Allahu akbar', 'Allah Mahabesar'],
  ],
  counts: { surah: 114, qari: 6, cities: 517, doa: 335, hadithBooks: 9, arbain: 42 },
};

await writeFile(resolve(motion, 'src/data/v3.json'), `${JSON.stringify(v3, null, 2)}\n`);
console.log(`v3.json: ${v3.day.label} · ${v3.day.hijri} · Subuh ${times.subuh} · Maghrib ${times.maghrib}`);
console.log(`  puasa hari ini: ${todayFasts.map((f) => f.label).join(' + ')}`);
console.log(`  masjid terdekat: ${notif.line.replace('\n', ' / ')}`);
console.log(`  kiblat ${qibla.bearing}° · ${qibla.distanceKm} km · deklinasi ${qibla.declination}°`);
console.log(`  pengingat hari itu: ${reminders.length} · kajian ${kajian.channels} kanal / ${kajian.topics?.length} topik`);
