// Perencana pengingat ibadah: SATU daftar notifikasi yang dipakai semua platform.
//  - Web/PWA: daftar dikirim ke server push (api/push/reminders) → notifikasi walau ditutup.
//  - Android: daftar dipasang ke alarm native (AdzanAlarm.setReminders).
//  - Saat iMuslim terbuka tanpa keduanya: ditampilkan oleh ReminderSync.
// Fungsi ini murni (tanpa akses browser) sehingga mudah diuji. Jam pengingat memakai jam
// perangkat; sahur & berbuka memakai jadwal sholat kota (myQuran) bila tersedia.
import { addDays, fastingForDate, visibleItems, FASTING_TYPES } from '../../utils/fasting.js';
import { instantOf } from '../../utils/prayer.js';

export const CATEGORIES = ['prayer', 'fasting', 'fasting_reminder', 'fasting_iftar', 'quran_streak', 'quran_target', 'dhikr', 'daily_reminder'];
export const HORIZON_DAYS = 7;
export const MAX_ITEMS = 60;
// Urutan prioritas saat batas harian tercapai (angka kecil = didahulukan).
const PRIORITY = { fasting: 0, fasting_iftar: 1, fasting_reminder: 2, quran_streak: 3, quran_target: 4, dhikr: 5, daily_reminder: 6 };

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Instan (ms) untuk tanggal ISO + "HH:MM" menurut jam perangkat. */
export function localInstant(iso, hhmm) {
  const [y, m, d] = iso.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
}

/** Apakah jam lokal instan berada di jam tenang (rentang boleh melewati tengah malam). */
export function inQuietHours(at, quiet) {
  if (!quiet?.on) return false;
  const d = new Date(at);
  const t = d.getHours() * 60 + d.getMinutes();
  const from = toMinutes(quiet.from);
  const to = toMinutes(quiet.to);
  if (from === to) return false;
  return from < to ? t >= from && t < to : t >= from || t < to;
}

const QURAN_MESSAGES = [
  ['Sudahkah kamu membaca Al-Qur’an hari ini?', 'Beberapa ayat pun berarti. Lanjutkan dari bacaan terakhirmu.'],
  ['Luangkan beberapa menit untuk tilawah', 'Luangkan beberapa menit untuk melanjutkan bacaanmu.'],
  ['Jangan lupa tilawah hari ini', 'Jangan lupa melanjutkan tilawah hari ini.'],
];

// Mode streak ketat (seperti aplikasi belajar bahasa): pengingat berulang sepanjang hari sampai ada
// bacaan tercatat, ditutup "kesempatan terakhir" 30 menit sebelum jam tenang. Begitu ada ayat yang
// terbaca hari itu, sisa pengingat hari itu dibatalkan (rencana disusun ulang dari histori bacaan).
export const STREAK_SLOTS = {
  ketat: ['07:00', '12:00', '17:00', '19:30'],
  'sangat-ketat': ['07:00', '10:00', '12:30', '15:00', '17:00', '18:30', '19:30', '20:30'],
};

const fmtMinutes = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Jam "kesempatan terakhir": 30 menit sebelum jam tenang dimulai, atau 22:30 tanpa jam tenang. */
export function lastCallTime(quiet) {
  if (!quiet?.on || quiet.from === quiet.to) return '22:30';
  return fmtMinutes((toMinutes(quiet.from) - 30 + 1440) % 1440);
}

/** Jam-jam pengingat tilawah untuk satu hari menurut mode. */
export function streakTimes(rem) {
  const base = STREAK_SLOTS[rem.quran.mode];
  if (!base) return [rem.quran.time];
  const last = lastCallTime(rem.quiet);
  return [...base.filter((t) => toMinutes(t) < toMinutes(last) - 20), last];
}

/**
 * Teks pengingat tilawah ke-`index` dari `total` hari itu. Makin larut makin mendesak, tetapi tanpa
 * menyalahkan. Panjang streak hanya disebut untuk hari ini (hari berikutnya belum diketahui).
 */
export function streakText(index, total, streak, dayNum) {
  const s = streak > 0 ? streak : null;
  if (total === 1) {
    const [title, body] = QURAN_MESSAGES[dayNum % QURAN_MESSAGES.length];
    return s ? [title, `Streak ${s} hari menunggumu. ${body}`] : [title, body];
  }
  if (index === total - 1) {
    return ['Kesempatan terakhir hari ini', s ? `Baca beberapa ayat sekarang agar streak ${s} hari tidak terputus.` : 'Baca beberapa ayat sebelum hari berganti agar tilawah hari ini tercatat.'];
  }
  if (index === total - 2) {
    return s ? [`Streak ${s} hari belum aman`, `Streak ${s} hari akan terputus malam ini bila belum membaca. Cukup beberapa ayat.`] : ['Hari ini belum ada tilawah', 'Belum ada bacaan tercatat hari ini. Cukup beberapa ayat untuk menjaganya.'];
  }
  if (index === 0) {
    return s ? ['Jaga streak tilawahmu', `Streak ${s} hari menunggumu hari ini. Lanjutkan dari bacaan terakhirmu.`] : ['Mulai hari dengan tilawah', 'Beberapa ayat pagi ini sudah cukup untuk menjaga kebiasaan baik.'];
  }
  return [s ? `Streak ${s} hari masih menunggu` : 'Sudah tilawah hari ini?', 'Luangkan 5 menit untuk beberapa ayat. Pengingat berhenti setelah ada bacaan hari ini.'];
}

function eveText(info) {
  const types = info.items.map((i) => i.type);
  if (types.includes('arafah')) return ['Besok Hari Arafah', 'Besok 9 Zulhijah (perkiraan kalender). Jangan lupa puasa Arafah jika kamu berencana menjalankannya.'];
  if (types.includes('asyura')) {
    const name = info.hijri.day === 9 ? 'Tasua' : 'Asyura';
    return [`Besok hari ${name}`, `Besok ${info.hijri.day} Muharram (perkiraan kalender). Apakah kamu ingin berpuasa ${name}?`];
  }
  if (types.includes('ayyamul-bidh')) return ['Besok Ayyamul Bidh', `Besok memasuki tanggal ${info.hijri.day} Hijriah. Jangan lupa Ayyamul Bidh jika kamu berencana menjalankannya.`];
  if (types.includes('daud')) return ['Besok jadwal puasa Nabi Daud', 'Besok termasuk hari puasa dalam siklus puasa Daud-mu.'];
  if (types.includes('qadha')) return ['Besok jadwal puasa qadha', 'Besok kamu menjadwalkan puasa qadha. Semoga dimudahkan.'];
  if (types.includes('custom')) return ['Besok jadwal puasa pribadimu', `Besok: ${info.items.find((i) => i.type === 'custom').label}.`];
  if (types.includes('syawal')) return ['Puasa Syawal', 'Besok masih bulan Syawal. Ingin melanjutkan puasa enam hari Syawal?'];
  const day = info.weekday === 1 ? 'Senin' : 'Kamis';
  return [`Besok hari ${day}`, `Besok merupakan hari ${day}. Apakah kamu ingin melaksanakan puasa sunnah?`];
}

/**
 * @param ctx {
 *   now, rem (reminderStore), fasting (fastingStore), offset (penyesuaian Hijriah),
 *   prayerDay(iso) → { times: {imsak, subuh, maghrib}, tz } | null,
 *   quranToday: { date, read, goalMet, streak }
 * }
 * @returns [{ id, cat, at, title, body, url, tag }] urut waktu, maks. MAX_ITEMS.
 */
export function planReminders({ now, rem, fasting, offset = 0, prayerDay = () => null, quranToday = null }) {
  if (!rem?.enabled) return [];
  const items = [];
  const today = isoLocal(now);
  const add = (item) => {
    if (item.at <= now + 30000) return;
    if (item.cat !== 'fasting' && inQuietHours(item.at, rem.quiet)) return; // sahur sengaja dikecualikan
    items.push({ ...item, tag: item.tag ?? item.id });
  };
  const plan = fasting ?? {};
  const isPlanned = (info) => {
    const entry = plan.log?.[info.iso];
    const active = visibleItems(info, plan.shown).filter((i) => !i.blocked);
    if (!active.length) return false;
    if (entry?.s === 'skip') return false;
    return entry?.s === 'plan' || entry?.s === 'done' || active.some((i) => i.planned) || rem.fasting.autoPlan;
  };

  for (let i = 0; i <= HORIZON_DAYS; i++) {
    const date = addDays(today, i);
    const info = fastingForDate(date, { offset, plan });
    const active = visibleItems(info, plan.shown).filter((it) => !it.blocked);
    const planned = isPlanned(info);
    const pd = prayerDay(date);

    // Malam sebelumnya: tawarkan puasa besok.
    if (rem.fasting.eve.on) {
      const next = fastingForDate(addDays(date, 1), { offset, plan });
      const nextActive = { ...next, items: visibleItems(next, plan.shown).filter((it) => !it.blocked) };
      if (nextActive.items.length && plan.log?.[next.iso]?.s !== 'skip') {
        const [title, body] = eveText(nextActive);
        add({ id: `fasting_reminder:${date}:eve`, cat: 'fasting_reminder', at: localInstant(date, rem.fasting.eve.time), title, body, url: `puasa/?tanggal=${next.iso}` });
      }
    }
    if (planned && active.length) {
      const label = active.map((a) => FASTING_TYPES[a.type]?.short ?? a.label).join(', ');
      if (rem.fasting.sahur.on && pd?.times?.imsak) {
        const at = instantOf(date, pd.times.imsak, pd.tz) - rem.fasting.sahur.before * 60000;
        add({ id: `fasting:${date}:sahur`, cat: 'fasting', at, title: 'Waktunya sahur', body: `Imsak pukul ${pd.times.imsak}. Puasa hari ini: ${label}.`, url: `puasa/?tanggal=${date}` });
      }
      if (rem.fasting.iftar.on && pd?.times?.maghrib) {
        add({
          id: `fasting_iftar:${date}:maghrib`,
          cat: 'fasting_iftar',
          at: instantOf(date, pd.times.maghrib, pd.tz),
          title: 'Saatnya berbuka puasa',
          body: 'Saatnya berbuka puasa. Semoga ibadahmu hari ini membawa keberkahan.',
          url: 'doa/equran/141/',
        });
      }
      const entry = plan.log?.[date];
      if (rem.fasting.mark.on && entry?.s !== 'done' && entry?.s !== 'skip') {
        add({ id: `fasting_reminder:${date}:mark`, cat: 'fasting_reminder', at: localInstant(date, rem.fasting.mark.time), title: 'Tandai puasamu hari ini', body: `Sudah menjalankan ${label}? Catat di Kalender Puasa agar riwayatmu rapi.`, url: `puasa/?tanggal=${date}` });
      }
    }

    // Tilawah: hari ini dilewati bila sudah membaca / target tercapai.
    const weekday = new Date(localInstant(date, '12:00')).getDay();
    const isToday = date === today;
    if (rem.quran.on && rem.quran.days.includes(weekday) && !(isToday && quranToday?.read)) {
      const times = streakTimes(rem);
      times.forEach((t, n) => {
        const [title, body] = streakText(n, times.length, isToday ? (quranToday?.streak ?? 0) : 0, dayNumber(date));
        // Satu tag per hari: pengingat berikutnya menggantikan yang sebelumnya, tidak menumpuk.
        add({ id: n === 0 ? `quran_streak:${date}` : `quran_streak:${date}:s${n}`, tag: `quran_streak:${date}`, cat: 'quran_streak', at: localInstant(date, t), title, body, url: 'tilawah/' });
      });
    }
    if (rem.quran.extra.on && rem.quran.days.includes(weekday) && !(isToday && quranToday?.goalMet)) {
      add({ id: `quran_target:${date}`, cat: 'quran_target', at: localInstant(date, rem.quran.extra.time), title: 'Target tilawah hari ini', body: 'Target bacaan hari ini belum tercapai. Sedikit lagi, insyaAllah.', url: 'tilawah/' });
    }
    if (rem.dhikr.morning.on) {
      add({ id: `dhikr:${date}:pagi`, cat: 'dhikr', at: localInstant(date, rem.dhikr.morning.time), title: 'Dzikir pagi', body: 'Awali hari dengan dzikir dan doa pagi.', url: 'doa/myquran/65/' });
    }
    if (rem.dhikr.evening.on) {
      add({ id: `dhikr:${date}:petang`, cat: 'dhikr', at: localInstant(date, rem.dhikr.evening.time), title: 'Dzikir petang', body: 'Luangkan waktu untuk dzikir dan doa petang.', url: 'doa/myquran/67/' });
    }
  }

  // Batas per hari (menurut tanggal lokal notifikasi), dahulukan kategori penting.
  const byDay = new Map();
  for (const it of items) {
    const key = isoLocal(it.at);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(it);
  }
  // Pengingat streak mode ketat sengaja tidak dihitung dalam batas harian: pengguna memilihnya.
  const exempt = (it) => it.cat === 'quran_streak' && rem.quran.mode !== 'sekali';
  const kept = [];
  for (const list of byDay.values()) {
    list.sort((a, b) => PRIORITY[a.cat] - PRIORITY[b.cat] || a.at - b.at);
    kept.push(...list.filter(exempt), ...list.filter((it) => !exempt(it)).slice(0, rem.maxPerDay));
  }
  return kept.sort((a, b) => a.at - b.at).slice(0, MAX_ITEMS);
}

function isoLocal(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dayNumber(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/** Tanda tangan ringkas daftar (untuk menghindari unggah ulang yang sama). */
export function planSignature(items) {
  let h = 0x811c9dc5;
  for (const it of items) {
    for (const ch of `${it.id}|${it.at}|${it.title}|${it.body}`) {
      h ^= ch.charCodeAt(0);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  }
  return `${items.length}-${h.toString(16)}`;
}
