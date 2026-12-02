// Koleksi histori di IndexedDB (lihat activity-db.js) + fungsi pencatatannya.
import { createCollection } from './activity-db.js';
import { validateBook, validateVideo } from './stores.js';
import { addAyahs, validateQuranDay } from '../utils/quran-stats.js';
import { ISO_RE } from '../utils/fasting.js';
import { localIso } from '../utils/format.js';

// ---------- Aktivitas tilawah per hari ----------
export const quranDays = createCollection('quranDays', { validate: validateQuranDay });

/** Catat ayat yang benar-benar dibaca (tidak menggandakan ayat yang sama di hari yang sama). */
export function recordAyahs(refs, now = Date.now()) {
  if (!refs.length) return Promise.resolve(null);
  const date = localIso(new Date(now));
  return quranDays.update(date, (day) => addAyahs(day, date, refs, { at: now }));
}

/** Tambah satu sesi membaca (dipanggil sekali per sesi oleh pelacak bacaan). */
export function recordSession(surah, now = Date.now()) {
  const date = localIso(new Date(now));
  return quranDays.update(date, (day) => {
    const base = day ?? { date, ayahs: [], sessions: 0, seconds: 0, surahs: [], last: null };
    return { ...base, sessions: base.sessions + 1, surahs: [...new Set([...base.surahs, surah])] };
  });
}

/** Tambah detik membaca aktif (perkiraan: halaman terlihat & ada ayat di layar). */
export function recordSeconds(seconds, now = Date.now()) {
  const s = Math.max(0, Math.min(600, Math.round(seconds)));
  if (!s) return Promise.resolve(null);
  const date = localIso(new Date(now));
  return quranDays.update(date, (day) => (day ? { ...day, seconds: Math.min(86400, day.seconds + s) } : null));
}

// ---------- Checklist ibadah harian ----------
export function validateWorshipDay(v, key) {
  if (!v || typeof v !== 'object' || !ISO_RE.test(key)) return null;
  const done = [...new Set((Array.isArray(v.done) ? v.done : []).filter((x) => typeof x === 'string' && /^[a-z0-9-]{2,40}$/.test(x)))].slice(0, 40);
  const tasbih = {};
  if (v.tasbih && typeof v.tasbih === 'object') {
    for (const [k, n] of Object.entries(v.tasbih)) if (/^[a-z]{2,20}$/.test(k) && Number.isInteger(n) && n > 0) tasbih[k] = Math.min(n, 100000);
  }
  if (!done.length && !Object.keys(tasbih).length) return null;
  return { date: key, done, tasbih };
}
export const worshipDays = createCollection('worshipDays', { validate: validateWorshipDay });

export function toggleWorship(date, id) {
  return worshipDays.update(date, (day) => {
    const base = day ?? { date, done: [], tasbih: {} };
    const done = base.done.includes(id) ? base.done.filter((x) => x !== id) : [...base.done, id];
    return { ...base, done };
  });
}

export function addTasbih(date, phrase, amount) {
  return worshipDays.update(date, (day) => {
    const base = day ?? { date, done: [], tasbih: {} };
    return { ...base, tasbih: { ...base.tasbih, [phrase]: (base.tasbih[phrase] ?? 0) + amount } };
  });
}

// ---------- Riwayat kajian & buku ----------
const HISTORY_LIMIT = 150;
export function validateHistory(v, key) {
  if (!v || typeof v !== 'object') return null;
  const [kind, id] = String(key).split(':');
  const meta = kind === 'kajian' ? validateVideo(v.meta) : kind === 'buku' ? validateBook(v.meta) : null;
  if (!meta || meta.id !== id || !Number.isFinite(v.at)) return null;
  return { kind, meta, at: v.at, count: Math.max(1, Math.min(9999, Number(v.count) || 1)) };
}
export const history = createCollection('history', {
  validate: validateHistory,
  // Simpan paling banyak 150 entri terbaru per jenis.
  prune(entries) {
    const removed = [];
    for (const kind of ['kajian', 'buku']) {
      const mine = entries.filter(([, v]) => v.kind === kind).sort((a, b) => b[1].at - a[1].at);
      removed.push(...mine.slice(HISTORY_LIMIT).map(([k]) => k));
    }
    return removed;
  },
});

export function addHistory(kind, meta, now = Date.now()) {
  return history.update(`${kind}:${meta.id}`, (prev) => ({ kind, meta, at: now, count: (prev?.count ?? 0) + 1 }));
}

/** Semua koleksi IndexedDB (dipakai ekspor/impor/hapus di Pengaturan). */
export const ALL_COLLECTIONS = [quranDays, worshipDays, history];
