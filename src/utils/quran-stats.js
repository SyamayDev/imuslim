// Statistik kebiasaan membaca Al-Qur'an (Quran Streak). Data per hari lokal pengguna:
//   { date: 'YYYY-MM-DD', ayahs: ['2:255', …] (unik), sessions, seconds, surahs: [..], last }
// Satu ayat yang dibaca berkali-kali di hari yang sama hanya dihitung sekali; hari yang sama
// tidak pernah dihitung dua kali dalam streak.
import surahIndex from '../data/surah-index.json';
import mushaf from '../data/mushaf-pages.json';
import { addDays, daysBetween, ISO_RE } from './fasting.js';

const COUNTS = surahIndex.surahs.map((s) => s.ayahCount);
export const TOTAL_AYAHS = COUNTS.reduce((a, b) => a + b, 0); // 6.236
const OFFSETS = COUNTS.reduce((acc, n, i) => (acc.push(i === 0 ? 0 : acc[i - 1] + COUNTS[i - 1]), acc), []);

/** Indeks global ayat (0..6235). */
export function ayahIndex(surah, ayah) {
  return OFFSETS[surah - 1] + ayah - 1;
}

// Halaman mushaf Madinah: indeks global ayat pertama tiap halaman.
const PAGE_STARTS = mushaf.starts.map(([s, a]) => ayahIndex(s, a));
export const PAGE_COUNT = PAGE_STARTS.length; // 604

export function pageOf(surah, ayah) {
  const idx = ayahIndex(surah, ayah);
  let lo = 0;
  let hi = PAGE_STARTS.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (PAGE_STARTS[mid] <= idx) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

function pageSize(page) {
  const start = PAGE_STARTS[page - 1];
  const end = page < PAGE_COUNT ? PAGE_STARTS[page] : TOTAL_AYAHS;
  return end - start;
}

/** Halaman yang dibaca (pecahan): Σ (ayat terbaca di halaman / jumlah ayat halaman). */
export function pagesRead(ayahKeys) {
  const per = new Map();
  for (const key of ayahKeys) {
    const [s, a] = key.split(':').map(Number);
    const p = pageOf(s, a);
    per.set(p, (per.get(p) ?? 0) + 1);
  }
  let total = 0;
  for (const [p, n] of per) total += Math.min(1, n / pageSize(p));
  return total;
}

export const AYAH_KEY = /^(\d{1,3}):(\d{1,3})$/;
export function validAyahKey(key) {
  const m = AYAH_KEY.exec(key);
  if (!m) return false;
  const s = Number(m[1]);
  const a = Number(m[2]);
  return s >= 1 && s <= 114 && a >= 1 && a <= COUNTS[s - 1];
}

/** Validator catatan harian (dipakai koleksi IndexedDB). */
export function validateQuranDay(v, key) {
  if (!v || typeof v !== 'object' || !ISO_RE.test(key) || v.date !== key) return null;
  const ayahs = Array.isArray(v.ayahs) ? [...new Set(v.ayahs.filter((k) => typeof k === 'string' && validAyahKey(k)))].slice(0, TOTAL_AYAHS) : [];
  const num = (x, max) => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(max, Math.round(Number(x)))) : 0);
  const last = v.last && validAyahKey(`${v.last.surah}:${v.last.ayah}`) ? { surah: Number(v.last.surah), ayah: Number(v.last.ayah), at: num(v.last.at, 9e15) } : null;
  // Sesi dicatat sesaat sebelum ayatnya ditulis, jadi catatan berisi sesi saja tetap disimpan.
  if (!ayahs.length && !num(v.seconds, 86400) && !num(v.sessions, 500)) return null;
  return {
    date: key,
    ayahs,
    sessions: num(v.sessions, 500),
    seconds: num(v.seconds, 86400),
    surahs: [...new Set((Array.isArray(v.surahs) ? v.surahs : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 114))],
    last,
  };
}

/** Tambahkan ayat terbaca ke catatan hari itu (idempoten untuk ayat yang sama). */
export function addAyahs(day, date, refs, { at = Date.now() } = {}) {
  const base = day ?? { date, ayahs: [], sessions: 0, seconds: 0, surahs: [], last: null };
  const set = new Set(base.ayahs);
  const surahs = new Set(base.surahs);
  let last = base.last;
  for (const { surah, ayah } of refs) {
    const key = `${surah}:${ayah}`;
    if (!validAyahKey(key)) continue;
    set.add(key);
    surahs.add(surah);
    last = { surah, ayah, at };
  }
  return { ...base, ayahs: [...set], surahs: [...surahs], last };
}

// ---------- Target harian ----------
export const GOAL_PRESETS = [
  { id: 'ayat-5', unit: 'ayat', amount: 5, label: '5 ayat' },
  { id: 'ayat-10', unit: 'ayat', amount: 10, label: '10 ayat' },
  { id: 'halaman-1', unit: 'halaman', amount: 1, label: '1 halaman' },
  { id: 'halaman-2', unit: 'halaman', amount: 2, label: '2 halaman' },
  { id: 'halaman-5', unit: 'halaman', amount: 5, label: '5 halaman' },
];

/** Capaian target untuk satu hari: { done, amount, unit, ratio, met }. */
export function goalProgress(day, goal) {
  const unit = goal?.unit === 'halaman' ? 'halaman' : 'ayat';
  const amount = Math.max(1, Number(goal?.amount) || 5);
  const ayahs = day?.ayahs ?? [];
  const done = unit === 'halaman' ? Math.round(pagesRead(ayahs) * 10) / 10 : ayahs.length;
  const ratio = Math.min(1, done / amount);
  return { done, amount, unit, ratio, met: done >= amount };
}

/** Target khatam: jumlah ayat per hari agar selesai dalam N hari dari tanggal mulai. */
export function khatamPlan(plan, today, readSinceStart) {
  if (!plan?.days || !ISO_RE.test(plan.start ?? '')) return null;
  const elapsed = Math.max(0, daysBetween(plan.start, today));
  const left = Math.max(1, plan.days - elapsed);
  const remaining = Math.max(0, TOTAL_AYAHS - readSinceStart);
  return { daysLeft: left, remaining, perDay: Math.ceil(remaining / left), finished: remaining === 0, endDate: addDays(plan.start, plan.days - 1) };
}

/**
 * Ringkasan streak dari Map(date → catatan).
 * Streak saat ini tetap utuh bila hari ini belum membaca tetapi kemarin sudah (masih bisa
 * dilanjutkan hari ini) — `todayRead` memberi tahu UI apakah hari ini sudah tercatat.
 */
export function streakSummary(days, today) {
  const read = (iso) => (days.get(iso)?.ayahs?.length ?? 0) > 0;
  const dates = [...days.keys()].filter((d) => read(d) && d <= today).sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of dates) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const todayRead = read(today);
  let current = 0;
  let cursor = todayRead ? today : addDays(today, -1);
  while (read(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  let totalAyahs = 0;
  let totalSeconds = 0;
  for (const d of dates) {
    totalAyahs += days.get(d).ayahs.length;
    totalSeconds += days.get(d).seconds ?? 0;
  }
  return { current, longest, totalDays: dates.length, totalAyahs, totalSeconds, todayRead, lastDate: dates[dates.length - 1] ?? null };
}

/** Deret harian untuk grafik: [{ date, ayahs }] sepanjang `length` hari sampai hari ini. */
export function dailySeries(days, today, length) {
  return Array.from({ length }, (_, i) => {
    const date = addDays(today, i - length + 1);
    return { date, ayahs: days.get(date)?.ayahs?.length ?? 0 };
  });
}

/** Ayat unik yang dibaca sejak tanggal tertentu (untuk rencana khatam). */
export function uniqueAyahsSince(days, startIso) {
  const set = new Set();
  for (const [d, v] of days) if (d >= startIso) v.ayahs.forEach((k) => set.add(k));
  return set.size;
}
