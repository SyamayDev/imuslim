// Seluruh data lokal pengguna iMuslim (namespace "imuslim:" agar tidak bentrok dengan
// proyek lain di origin syamaydev.github.io yang berbagi localStorage).
import { createStore, int, isObj, str } from '../utils/storage.js';
import { QARI, DEFAULT_QARI } from '../services/api/quran-constants.js';

const clampNum = (v, min, max, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export const DEFAULT_PREFS = {
  theme: 'system', // 'system' | 'light' | 'dark'
  arabicScale: 1, // 0.8 – 1.8
  showLatin: true,
  showTranslation: true,
  qari: DEFAULT_QARI,
  cityId: null,
  cityName: '',
  hijriOffset: 0, // −2..+2 hari
  adzanEnabled: false,
  adzanNotify: false,
  imsakAlert: false,
  name: '',
  // Volume adzan per waktu + pengumuman imsak, 0,1–1 (slider 10–100%, tidak bisa membisukan).
  adzanVolume: { subuh: 1, dzuhur: 1, ashar: 1, maghrib: 1, isya: 1, imsak: 1 },
};

export const VOLUME_KEYS = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya', 'imsak'];
export function validateVolume(v) {
  const out = {};
  for (const k of VOLUME_KEYS) out[k] = Math.round(clampNum(isObj(v) ? (v[k] ?? 1) : 1, 0.1, 1, 1) * 100) / 100;
  return out;
}

export function validatePrefs(v) {
  if (!isObj(v)) return DEFAULT_PREFS;
  return {
    theme: ['system', 'light', 'dark'].includes(v.theme) ? v.theme : DEFAULT_PREFS.theme,
    arabicScale: Math.round(clampNum(v.arabicScale, 0.8, 1.8, 1) * 20) / 20,
    showLatin: typeof v.showLatin === 'boolean' ? v.showLatin : true,
    showTranslation: typeof v.showTranslation === 'boolean' ? v.showTranslation : true,
    qari: QARI[v.qari] ? v.qari : DEFAULT_QARI,
    cityId: typeof v.cityId === 'string' && /^\d{4}$/.test(v.cityId) ? v.cityId : null,
    cityName: str(v.cityName, 80),
    hijriOffset: int(v.hijriOffset, -2, 2) ?? 0,
    adzanEnabled: v.adzanEnabled === true,
    adzanNotify: v.adzanNotify === true,
    imsakAlert: v.imsakAlert === true,
    name: str(v.name, 40).trim(),
    adzanVolume: validateVolume(v.adzanVolume),
  };
}

export const prefsStore = createStore('imuslim:prefs', { defaultValue: DEFAULT_PREFS, validate: validatePrefs });

// ---------- Al-Qur'an ----------
export const DEFAULT_QURAN = { favorites: [], bookmarks: [], lastRead: null };

const validRef = (r) => isObj(r) && int(r.surah, 1, 114) !== null && int(r.ayah, 1, 286) !== null;

export function validateQuran(v) {
  if (!isObj(v)) return DEFAULT_QURAN;
  const favorites = Array.isArray(v.favorites) ? [...new Set(v.favorites.map((n) => int(n, 1, 114)).filter((n) => n !== null))] : [];
  const bookmarks = Array.isArray(v.bookmarks)
    ? v.bookmarks
        .filter(validRef)
        .map((b) => ({ surah: b.surah, ayah: b.ayah, surahLatin: str(b.surahLatin, 60), savedAt: Number(b.savedAt) || 0 }))
        .slice(0, 500)
    : [];
  const lastRead = validRef(v.lastRead)
    ? { surah: v.lastRead.surah, ayah: v.lastRead.ayah, surahLatin: str(v.lastRead.surahLatin, 60), at: Number(v.lastRead.at) || 0 }
    : null;
  return { favorites, bookmarks, lastRead };
}

export const quranStore = createStore('imuslim:quran', { defaultValue: DEFAULT_QURAN, validate: validateQuran });

// ---------- Doa tersimpan ----------
export function validateSavedDoa(v) {
  if (!Array.isArray(v)) return [];
  return v
    .filter((d) => isObj(d) && ['equran', 'myquran'].includes(d.collection) && int(d.id, 1, 100000) !== null && str(d.title))
    .map((d) => ({
      collection: d.collection,
      id: d.id,
      title: str(d.title, 200),
      category: str(d.category, 120),
      arab: str(d.arab, 4000),
      translation: str(d.translation, 4000),
      savedAt: Number(d.savedAt) || 0,
    }))
    .slice(0, 500);
}
export const doaStore = createStore('imuslim:doa', { defaultValue: [], validate: validateSavedDoa });

// ---------- Hadits tersimpan ----------
export function validateSavedHadits(v) {
  if (!Array.isArray(v)) return [];
  return v
    .filter((h) => isObj(h) && /^[a-z-]{2,30}$/.test(String(h.book)) && int(h.number, 1, 100000) !== null)
    .map((h) => ({
      book: h.book,
      bookName: str(h.bookName, 60),
      number: h.number,
      title: str(h.title, 200),
      arab: str(h.arab, 12000),
      translation: str(h.translation, 12000),
      savedAt: Number(h.savedAt) || 0,
    }))
    .slice(0, 500);
}
export const haditsStore = createStore('imuslim:hadits', { defaultValue: [], validate: validateSavedHadits });

// ---------- Acara kalender ----------
const ISO = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export function validateEvents(v) {
  if (!isObj(v)) return {};
  const out = {};
  for (const [date, list] of Object.entries(v)) {
    if (!ISO.test(date) || !Array.isArray(list)) continue;
    const clean = list
      .filter((e) => isObj(e) && str(e.name).trim())
      .map((e) => ({
        id: str(e.id, 40) || `${date}-${Math.random().toString(36).slice(2, 8)}`,
        name: str(e.name, 80).trim(),
        time: HHMM.test(e.time) ? e.time : '',
      }))
      .slice(0, 20);
    if (clean.length) out[date] = clean;
  }
  return out;
}
export const eventsStore = createStore('imuslim:events', { defaultValue: {}, validate: validateEvents });

// ---------- Lokasi kiblat terakhir ----------
export function validateQiblaLocation(v) {
  if (!isObj(v)) return null;
  const lat = Number(v.lat);
  const lon = Number(v.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon, label: str(v.label, 160), source: ['gps', 'manual', 'search'].includes(v.source) ? v.source : 'manual' };
}
export const qiblaStore = createStore('imuslim:qibla', { defaultValue: null, validate: validateQiblaLocation });

// ---------- Masjid terdekat ----------
// Lokasi terakhir yang dipilih pengguna (dibulatkan ±11 m, hanya di perangkat) dan masjid
// terdekat darinya — dipakai halaman Masjid & ditampilkan di notifikasi adzan bila diizinkan.
export const DEFAULT_MASJID = { here: null, radius: 3, notify: true, nearest: null, others: [] };
const validPoint = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
const round4 = (n) => Math.round(n * 1e4) / 1e4;
/** Ringkasan satu masjid tersimpan ({ id, name, kind, lat, lon, distance }) atau null. */
function validMosque(n) {
  if (!isObj(n) || !/^[nwr]\d{1,15}$/.test(String(n.id)) || !validPoint(Number(n.lat), Number(n.lon))) return null;
  return {
    id: n.id,
    name: str(n.name, 100),
    kind: ['masjid', 'musala'].includes(n.kind) ? n.kind : null,
    lat: Number(n.lat),
    lon: Number(n.lon),
    distance: int(Math.round(Number(n.distance)), 0, 100000) ?? 0,
  };
}
export function validateMasjid(v) {
  if (!isObj(v)) return DEFAULT_MASJID;
  const h = isObj(v.here) ? v.here : null;
  const here =
    h && validPoint(Number(h.lat), Number(h.lon))
      ? { lat: round4(Number(h.lat)), lon: round4(Number(h.lon)), label: str(h.label, 160), source: h.source === 'search' ? 'search' : 'gps', at: int(h.at, 0, 9e15) ?? 0 }
      : null;
  const nearest = here ? validMosque(v.nearest) : null;
  // Dua alternatif berikutnya (untuk notifikasi & rekomendasi), hanya bila ada masjid terdekat.
  const others = nearest && Array.isArray(v.others) ? v.others.map(validMosque).filter((m) => m && m.id !== nearest.id).slice(0, 2) : [];
  return { here, radius: v.radius === 8 ? 8 : 3, notify: v.notify !== false, nearest, others };
}
export const masjidStore = createStore('imuslim:masjid', { defaultValue: DEFAULT_MASJID, validate: validateMasjid });


// ---------- Kalender puasa ----------
const FASTING_KEYS = ['senin-kamis', 'ayyamul-bidh', 'daud', 'arafah', 'asyura', 'syawal', 'qadha', 'custom'];
const isoList = (v, max) => (Array.isArray(v) ? [...new Set(v.filter((d) => typeof d === 'string' && ISO.test(d)))].sort().slice(-max) : []);
export const DEFAULT_FASTING = {
  shown: Object.fromEntries(FASTING_KEYS.map((k) => [k, true])),
  daudStart: null,
  qadhaTarget: 0,
  qadhaDates: [],
  custom: [],
  // Catatan per tanggal: { s: 'done' | 'skip' | 'plan', t: [jenis] } — dipangkas ke 800 tanggal terakhir.
  log: {},
};
export function validateFasting(v) {
  if (!isObj(v)) return DEFAULT_FASTING;
  const shown = Object.fromEntries(FASTING_KEYS.map((k) => [k, isObj(v.shown) && v.shown[k] === false ? false : true]));
  const custom = (Array.isArray(v.custom) ? v.custom : [])
    .filter((c) => isObj(c) && str(c.name).trim())
    .map((c) => ({
      id: str(c.id, 40) || `p-${Math.random().toString(36).slice(2, 8)}`,
      name: str(c.name, 40).trim(),
      weekdays: [...new Set((Array.isArray(c.weekdays) ? c.weekdays : []).map((n) => int(n, 0, 6)).filter((n) => n !== null))].sort(),
      dates: isoList(c.dates, 60),
    }))
    .slice(0, 10);
  const entries = isObj(v.log)
    ? Object.entries(v.log)
        .filter(([d, e]) => ISO.test(d) && isObj(e) && ['done', 'skip', 'plan'].includes(e.s))
        .map(([d, e]) => [d, { s: e.s, t: (Array.isArray(e.t) ? e.t : []).filter((t) => FASTING_KEYS.includes(t)).slice(0, 8) }])
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-800)
    : [];
  return {
    shown,
    daudStart: typeof v.daudStart === 'string' && ISO.test(v.daudStart) ? v.daudStart : null,
    qadhaTarget: int(v.qadhaTarget, 0, 60) ?? 0,
    qadhaDates: isoList(v.qadhaDates, 120),
    custom,
    log: Object.fromEntries(entries),
  };
}
export const fastingStore = createStore('imuslim:fasting', { defaultValue: DEFAULT_FASTING, validate: validateFasting });

// ---------- Pengingat ibadah (satu sistem untuk web, PWA, dan Android) ----------
const time = (v, fallback) => (typeof v === 'string' && HHMM.test(v) ? v : fallback);
const slot = (v, on, t) => ({ on: isObj(v) ? v.on === true : on, time: time(isObj(v) ? v.time : null, t) });
export const DEFAULT_REMINDERS = {
  enabled: false, // pengguna menekan "Aktifkan pengingat" (izin notifikasi diminta saat itu)
  fasting: { eve: { on: true, time: '20:30' }, sahur: { on: false, before: 45 }, iftar: { on: true }, mark: { on: false, time: '21:00' }, autoPlan: false },
  // mode: 'sekali' (satu pengingat di `time`) · 'ketat' / 'sangat-ketat' / 'bawel' (berulang sampai ada bacaan hari itu)
  quran: { on: true, mode: 'bawel', time: '19:30', days: [0, 1, 2, 3, 4, 5, 6], extra: { on: false, time: '21:30' } },
  // followUp: tanya lagi bila dzikir belum dicentang di Hari Ini.
  dhikr: { morning: { on: false, time: '06:30' }, evening: { on: false, time: '16:45' }, followUp: true },
  // "Sudah sholat …?" `after` menit setelah waktu masuk, sampai dicentang di Hari Ini (perlu kota jadwal sholat).
  prayer: { followUp: true, after: 30 },
  quiet: { on: true, from: '22:00', to: '04:00' },
  maxPerDay: 5,
};
export function validateReminders(v) {
  if (!isObj(v)) return DEFAULT_REMINDERS;
  const d = DEFAULT_REMINDERS;
  const f = isObj(v.fasting) ? v.fasting : {};
  const q = isObj(v.quran) ? v.quran : {};
  const z = isObj(v.dhikr) ? v.dhikr : {};
  const quiet = isObj(v.quiet) ? v.quiet : {};
  const pr = isObj(v.prayer) ? v.prayer : {};
  const days = Array.isArray(q.days) ? [...new Set(q.days.map((n) => int(n, 0, 6)).filter((n) => n !== null))].sort() : d.quran.days;
  return {
    enabled: v.enabled === true,
    fasting: {
      eve: slot(f.eve, d.fasting.eve.on, d.fasting.eve.time),
      sahur: { on: isObj(f.sahur) ? f.sahur.on === true : false, before: int(isObj(f.sahur) ? f.sahur.before : null, 10, 120) ?? 45 },
      iftar: { on: isObj(f.iftar) ? f.iftar.on !== false : true },
      mark: slot(f.mark, d.fasting.mark.on, d.fasting.mark.time),
      autoPlan: f.autoPlan === true,
    },
    quran: { on: q.on !== false, mode: ['sekali', 'ketat', 'sangat-ketat', 'bawel'].includes(q.mode) ? q.mode : 'bawel', time: time(q.time, d.quran.time), days, extra: slot(q.extra, false, d.quran.extra.time) },
    dhikr: { morning: slot(z.morning, false, d.dhikr.morning.time), evening: slot(z.evening, false, d.dhikr.evening.time), followUp: z.followUp !== false },
    prayer: { followUp: pr.followUp !== false, after: [15, 30, 45, 60].includes(pr.after) ? pr.after : 30 },
    quiet: { on: quiet.on !== false, from: time(quiet.from, '22:00'), to: time(quiet.to, '04:00') },
    maxPerDay: int(v.maxPerDay, 1, 8) ?? 5,
  };
}
export const reminderStore = createStore('imuslim:reminders', { defaultValue: DEFAULT_REMINDERS, validate: validateReminders });

// ---------- Target tilawah ----------
export const DEFAULT_QURAN_GOAL = { unit: 'ayat', amount: 10, khatam: null };
export function validateQuranGoal(v) {
  if (!isObj(v)) return DEFAULT_QURAN_GOAL;
  const unit = v.unit === 'halaman' ? 'halaman' : 'ayat';
  const amount = int(v.amount, 1, unit === 'halaman' ? 60 : 1000) ?? (unit === 'halaman' ? 1 : 10);
  const k = v.khatam;
  const khatam = isObj(k) && int(k.days, 7, 730) !== null && typeof k.start === 'string' && ISO.test(k.start) ? { days: k.days, start: k.start } : null;
  return { unit, amount, khatam };
}
export const quranGoalStore = createStore('imuslim:quran-goal', { defaultValue: DEFAULT_QURAN_GOAL, validate: validateQuranGoal });

// ---------- Kajian (favorit, minat, kajian terakhir) ----------
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const CH_ID = /^UC[A-Za-z0-9_-]{22}$/;
export function validateVideo(v) {
  if (!isObj(v) || !YT_ID.test(v.id) || !str(v.title).trim()) return null;
  return {
    id: v.id,
    title: str(v.title, 200).trim(),
    channel: str(v.channel, 100),
    channelId: CH_ID.test(v.channelId) ? v.channelId : '',
    published: str(v.published, 40),
    savedAt: Number(v.savedAt) || 0,
  };
}
export const DEFAULT_KAJIAN = { favorites: [], interests: [], last: null };
export function validateKajian(v) {
  if (!isObj(v)) return DEFAULT_KAJIAN;
  const favorites = (Array.isArray(v.favorites) ? v.favorites : []).map(validateVideo).filter(Boolean).slice(0, 200);
  const interests = [...new Set((Array.isArray(v.interests) ? v.interests : []).filter((x) => typeof x === 'string' && /^[a-z-]{2,30}$/.test(x)))].slice(0, 12);
  const last = validateVideo(v.last);
  return { favorites, interests, last: last ? { ...last, position: Math.max(0, Math.round(Number(v.last.position) || 0)), at: Number(v.last.at) || 0 } : null };
}
export const kajianStore = createStore('imuslim:kajian', { defaultValue: DEFAULT_KAJIAN, validate: validateKajian });

// ---------- Perpustakaan buku ----------
const OL_WORK = /^OL\d{1,10}W$/;
export function validateBook(v) {
  if (!isObj(v) || !OL_WORK.test(v.id) || !str(v.title).trim()) return null;
  return {
    id: v.id,
    title: str(v.title, 200).trim(),
    authors: (Array.isArray(v.authors) ? v.authors : []).filter((a) => typeof a === 'string').map((a) => a.slice(0, 80)).slice(0, 4),
    year: int(v.year, 0, 3000),
    cover: int(v.cover, 1, 1e10),
    access: ['public', 'borrowable', 'printdisabled', 'no_ebook'].includes(v.access) ? v.access : 'no_ebook',
    savedAt: Number(v.savedAt) || 0,
  };
}
export const DEFAULT_BOOKS = { favorites: [], wantToRead: [], interests: [] };
export function validateBooks(v) {
  if (!isObj(v)) return DEFAULT_BOOKS;
  const list = (x) => (Array.isArray(x) ? x : []).map(validateBook).filter(Boolean).slice(0, 300);
  const interests = [...new Set((Array.isArray(v.interests) ? v.interests : []).filter((x) => typeof x === 'string' && /^[a-z-]{2,30}$/.test(x)))].slice(0, 12);
  return { favorites: list(v.favorites), wantToRead: list(v.wantToRead), interests };
}
export const booksStore = createStore('imuslim:buku', { defaultValue: DEFAULT_BOOKS, validate: validateBooks });

// ---------- Tasbih ----------
export const DEFAULT_TASBIH = { target: 33, vibrate: false, phrase: 'subhanallah' };
export function validateTasbih(v) {
  if (!isObj(v)) return DEFAULT_TASBIH;
  return {
    target: int(v.target, 1, 10000) ?? 33,
    vibrate: v.vibrate === true,
    phrase: ['subhanallah', 'alhamdulillah', 'allahuakbar', 'lailahaillallah', 'istighfar', 'bebas'].includes(v.phrase) ? v.phrase : 'subhanallah',
  };
}
export const tasbihStore = createStore('imuslim:tasbih', { defaultValue: DEFAULT_TASBIH, validate: validateTasbih });

// ---------- Checklist ibadah harian (daftar dapat disesuaikan) ----------
export const DEFAULT_CHECKLIST = {
  items: [
    { id: 'subuh', label: 'Sholat Subuh' },
    { id: 'dzuhur', label: 'Sholat Dzuhur' },
    { id: 'ashar', label: 'Sholat Ashar' },
    { id: 'maghrib', label: 'Sholat Maghrib' },
    { id: 'isya', label: 'Sholat Isya' },
    { id: 'dzikir-pagi', label: 'Dzikir pagi' },
    { id: 'dzikir-petang', label: 'Dzikir petang' },
    { id: 'sedekah', label: 'Sedekah' },
  ],
};
export function validateChecklist(v) {
  if (!isObj(v) || !Array.isArray(v.items)) return DEFAULT_CHECKLIST;
  const seen = new Set();
  const items = v.items
    .filter((i) => isObj(i) && /^[a-z0-9-]{2,40}$/.test(String(i.id)) && str(i.label).trim() && !seen.has(i.id) && seen.add(i.id))
    .map((i) => ({ id: i.id, label: str(i.label, 40).trim() }))
    .slice(0, 20);
  return { items };
}
export const checklistStore = createStore('imuslim:checklist', { defaultValue: DEFAULT_CHECKLIST, validate: validateChecklist });

// ---------- Buku yang sedang dibaca di iMuslim (IslamHouse) ----------
// Posisi halaman terakhir per buku (maks. 50 buku terakhir).
export function validateReading(v) {
  const list = isObj(v) && Array.isArray(v.books) ? v.books : [];
  const seen = new Set();
  const books = list
    .filter((b) => isObj(b) && Number.isInteger(b.id) && b.id > 0 && !seen.has(b.id) && seen.add(b.id) && str(b.title).trim() && typeof b.pdf === 'string' && b.pdf.startsWith('https://d1.islamhouse.com/'))
    .map((b) => ({
      id: b.id,
      title: str(b.title, 300).trim(),
      image: typeof b.image === 'string' && b.image.startsWith('https://d1.islamhouse.com/') ? b.image : '',
      pdf: b.pdf,
      page: int(b.page, 1, 100000) ?? 1,
      pages: int(b.pages, 0, 100000) ?? 0,
      at: Number(b.at) || 0,
    }))
    .sort((a, b) => b.at - a.at)
    .slice(0, 50);
  return { books };
}
export const readingStore = createStore('imuslim:baca', { defaultValue: { books: [] }, validate: validateReading });

// ---------- Panduan (tur sorotan) ----------
// done = tur sambutan di beranda sudah selesai/dilewati · seen = tur halaman yang sudah dilihat ·
// pageTips = tur halaman muncul otomatis saat halaman pertama kali dibuka.
export const DEFAULT_ONBOARDING = { done: false, seen: [], pageTips: true };
export function validateOnboarding(v) {
  if (!isObj(v)) return DEFAULT_ONBOARDING;
  const seen = Array.isArray(v.seen) ? [...new Set(v.seen.filter((id) => typeof id === 'string' && /^[a-z-]{2,30}$/.test(id)))].slice(0, 40) : [];
  return { done: v.done === true, seen, pageTips: v.pageTips !== false };
}
export const onboardingStore = createStore('imuslim:onboarding', { defaultValue: DEFAULT_ONBOARDING, validate: validateOnboarding });

export const ALL_STORES = [onboardingStore, readingStore, checklistStore,prefsStore, quranStore, doaStore, haditsStore, eventsStore, qiblaStore, masjidStore, fastingStore, reminderStore, quranGoalStore, kajianStore, booksStore, tasbihStore];
