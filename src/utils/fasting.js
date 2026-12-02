// Kalender puasa sunnah — dihitung lokal dari tanggal Masehi + kalender Hijriah iMuslim
// (Umm al-Qura + penyesuaian pengguna, lihat utils/hijri.js). Tanggal Hijriah adalah PERKIRAAN:
// penetapan resmi Indonesia (sidang isbat) bisa berbeda ±1 hari.
//
// Rujukan hadits memakai penomoran sumber data hadits iMuslim (hadis-api-id, dataset 9 kitab),
// diverifikasi dengan membaca teksnya pada 2 Desember 2026. Nomor bisa berbeda dengan edisi kitab
// lain. Teks hadits tidak dikutip di sini; aplikasi menautkan ke halaman hadits yang memuat
// teksnya langsung dari API.
import { toHijri } from './hijri.js';

const pad = (n) => String(n).padStart(2, '0');
export const isoOf = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
export const ISO_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function parseIso(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

/** Selisih hari kalender (UTC, tanpa pengaruh zona waktu). */
export function daysBetween(fromIso, toIso) {
  const a = parseIso(fromIso);
  const b = parseIso(toIso);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
}

export function addDays(iso, n) {
  const { y, m, d } = parseIso(iso);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return isoOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function weekdayOf(iso) {
  const { y, m, d } = parseIso(iso);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

const ref = (book, number, label) => ({ book, number, label });

/** Jenis puasa. `tone` dipakai untuk penanda visual (selalu disertai teks/ikon, bukan warna saja). */
export const FASTING_TYPES = {
  'senin-kamis': {
    label: 'Puasa Senin & Kamis',
    short: 'Senin–Kamis',
    tone: 1,
    about: 'Puasa sunnah setiap hari Senin dan Kamis. Hari Senin disebut sebagai hari kelahiran Nabi dan hari turunnya wahyu; pada Senin dan Kamis amalan dinaikkan kepada Allah.',
    refs: [ref('muslim', 1870, 'HR. Muslim — puasa hari Senin'), ref('tirmidzi', 678, 'HR. Tirmidzi — amalan dinaikkan pada Senin & Kamis')],
  },
  'ayyamul-bidh': {
    label: 'Puasa Ayyamul Bidh',
    short: 'Ayyamul Bidh',
    tone: 2,
    about: 'Puasa tiga hari setiap bulan Hijriah pada tanggal 13, 14, dan 15.',
    refs: [ref('tirmidzi', 692, 'HR. Tirmidzi — tanggal 13, 14, dan 15')],
  },
  daud: {
    label: 'Puasa Nabi Daud',
    short: 'Daud',
    tone: 3,
    about: 'Sehari berpuasa, sehari tidak. Siklus dihitung dari tanggal mulai yang Anda pilih dan tidak bergeser walau ada hari yang terlewat.',
    refs: [ref('muslim', 1862, 'HR. Muslim — puasa yang paling dicintai Allah')],
  },
  arafah: {
    label: 'Puasa Arafah',
    short: 'Arafah',
    tone: 4,
    about: 'Puasa pada 9 Zulhijah, sehari sebelum Iduladha.',
    refs: [ref('muslim', 1868, 'HR. Muslim — puasa Arafah & Asyura')],
  },
  asyura: {
    label: 'Puasa Tasua & Asyura',
    short: 'Asyura',
    tone: 5,
    about:
      'Puasa Asyura pada 10 Muharram, dengan anjuran berpuasa juga pada 9 Muharram (Tasua). Sebagian ulama juga menyebut tanggal 11 Muharram; riwayatnya tidak ditemukan di sumber data hadits iMuslim, jadi tanyakan kepada guru Anda.',
    refs: [ref('muslim', 1868, 'HR. Muslim — puasa Arafah & Asyura'), ref('muslim', 1811, 'HR. Muslim — berpuasa pada hari kesembilan')],
  },
  syawal: {
    label: 'Puasa Enam Hari Syawal',
    short: 'Syawal',
    tone: 6,
    about: 'Enam hari puasa di bulan Syawal setelah Ramadan, boleh berurutan atau terpisah, mulai 2 Syawal.',
    refs: [ref('muslim', 1876, 'HR. Muslim — enam hari di bulan Syawal')],
  },
  qadha: {
    label: 'Puasa Qadha',
    short: 'Qadha',
    tone: 7,
    about: 'Mengganti puasa Ramadan yang ditinggalkan. Tanggalnya Anda tentukan sendiri; iMuslim hanya mencatat jumlahnya.',
    refs: [],
  },
  custom: {
    label: 'Jadwal puasa pribadi',
    short: 'Pribadi',
    tone: 8,
    about: 'Jadwal yang Anda buat sendiri (mis. puasa nazar), berdasarkan tanggal atau hari tertentu.',
    refs: [],
  },
};
export const FASTING_ORDER = ['senin-kamis', 'ayyamul-bidh', 'daud', 'arafah', 'asyura', 'syawal', 'qadha', 'custom'];

export const FORBIDDEN_REFS = [ref('muslim', 1815, 'HR. Muslim — larangan puasa pada dua hari raya'), ref('muslim', 1820, 'HR. Muslim — hari Tasyrik')];

/** Hari yang dilarang berpuasa (berdasarkan tanggal Hijriah perkiraan). */
export function forbiddenReason(h) {
  if (h.month === 10 && h.day === 1) return 'Idulfitri';
  if (h.month === 12 && h.day === 10) return 'Iduladha';
  if (h.month === 12 && h.day >= 11 && h.day <= 13) return 'Hari Tasyrik';
  return null;
}

/**
 * Informasi puasa satu tanggal.
 * plan = isi fastingStore (daudStart, qadhaDates, custom). Mengembalikan:
 *  { iso, hijri, weekday, forbidden: string|null, ramadan: bool, items: [{ type, label, note? , planned }] }
 * Pada hari terlarang atau Ramadan, puasa sunnah tidak dianjurkan sehingga `items` sunnah kosong;
 * jadwal pribadi yang bertabrakan dengan hari terlarang ditandai `blocked`.
 */
export function fastingForDate(iso, { offset = 0, plan = {} } = {}) {
  const { y, m, d } = parseIso(iso);
  const hijri = toHijri(y, m, d, offset);
  const weekday = weekdayOf(iso);
  const forbidden = forbiddenReason(hijri);
  const ramadan = hijri.month === 9;
  const items = [];
  const push = (type, extra = {}) => items.push({ type, label: FASTING_TYPES[type].label, ...extra });

  if (!forbidden && !ramadan) {
    if (weekday === 1 || weekday === 4) push('senin-kamis', { note: weekday === 1 ? 'Senin' : 'Kamis' });
    if (hijri.day >= 13 && hijri.day <= 15) push('ayyamul-bidh', { note: `${hijri.day} Hijriah` });
    if (hijri.month === 12 && hijri.day === 9) push('arafah', { note: '9 Zulhijah' });
    if (hijri.month === 1 && hijri.day === 9) push('asyura', { note: 'Tasua · 9 Muharram' });
    if (hijri.month === 1 && hijri.day === 10) push('asyura', { note: 'Asyura · 10 Muharram' });
    if (hijri.month === 10 && hijri.day >= 2) push('syawal', { note: 'Pilih 6 hari di bulan Syawal' });
  }
  // Jadwal yang ditentukan pengguna (sudah pasti diniatkan → "planned").
  if (isDaudDay(iso, plan.daudStart)) {
    if (forbidden || ramadan) items.push({ type: 'daud', label: FASTING_TYPES.daud.label, blocked: true, note: forbidden ? `Tidak berpuasa: ${forbidden}` : 'Ramadan: puasa wajib' });
    else push('daud', { planned: true, note: 'Hari puasa dalam siklus' });
  }
  if (plan.qadhaDates?.includes(iso)) {
    if (forbidden || ramadan) items.push({ type: 'qadha', label: FASTING_TYPES.qadha.label, blocked: true, note: forbidden ? `Tidak boleh: ${forbidden}` : 'Qadha dilakukan di luar Ramadan' });
    else push('qadha', { planned: true });
  }
  for (const c of plan.custom ?? []) {
    if (c.dates?.includes(iso) || c.weekdays?.includes(weekday)) {
      if (forbidden) items.push({ type: 'custom', label: c.name, customId: c.id, blocked: true, note: `Tidak boleh: ${forbidden}` });
      else push('custom', { label: c.name, customId: c.id, planned: true });
    }
  }
  return { iso, hijri, weekday, forbidden, ramadan, items };
}

/** Siklus Nabi Daud: puasa di hari ke-0, 2, 4, … sejak tanggal mulai. Tidak pernah bergeser. */
export function isDaudDay(iso, startIso) {
  if (!startIso || !ISO_RE.test(startIso)) return false;
  const diff = daysBetween(startIso, iso);
  return diff >= 0 && diff % 2 === 0;
}

/** Jenis yang perlu ditampilkan (sesuai pilihan pengguna); jadwal pribadi selalu tampil. */
export function visibleItems(info, shown) {
  return info.items.filter((it) => it.planned || it.blocked || shown?.[it.type] !== false);
}

/** Hari puasa berikutnya (termasuk hari ini) dalam `days` hari ke depan. */
export function upcomingFasts(fromIso, { offset = 0, plan = {}, shown, days = 60, limit = 8 } = {}) {
  const out = [];
  for (let i = 0; i < days && out.length < limit; i++) {
    const iso = addDays(fromIso, i);
    const info = fastingForDate(iso, { offset, plan });
    const items = visibleItems(info, shown).filter((it) => !it.blocked);
    if (items.length) out.push({ ...info, items, daysFromNow: i });
  }
  return out;
}

/** Jumlah puasa Syawal yang sudah ditandai selesai pada tahun Hijriah tertentu. */
export function syawalProgress(log, { offset = 0, hijriYear }) {
  let n = 0;
  for (const [iso, entry] of Object.entries(log ?? {})) {
    if (entry?.s !== 'done' || !entry.t?.includes('syawal')) continue;
    const { y, m, d } = parseIso(iso);
    const h = toHijri(y, m, d, offset);
    if (h.month === 10 && h.year === hijriYear) n += 1;
  }
  return n;
}

/** Jumlah puasa qadha yang sudah ditandai selesai. */
export function qadhaDone(log) {
  return Object.values(log ?? {}).filter((e) => e?.s === 'done' && e.t?.includes('qadha')).length;
}
