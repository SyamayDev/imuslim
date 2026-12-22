import { describe, expect, it } from 'vitest';
import { DEFAULT_FASTING, DEFAULT_REMINDERS, validateReminders } from '../../app/stores.js';
import { quranMood } from './nag.js';
import { inQuietHours, lastCallTime, localInstant, planReminders, planSignature, streakText, streakTimes } from './plan.js';

const rem = (patch = {}) => validateReminders({ ...DEFAULT_REMINDERS, enabled: true, ...patch });
const prayerDay = () => ({ times: { imsak: '04:05', subuh: '04:15', maghrib: '17:55' }, tz: 'WIB' });

describe('perencana pengingat', () => {
  it('tidak menghasilkan apa pun sebelum pengguna mengaktifkan pengingat', () => {
    expect(planReminders({ now: localInstant('2026-12-02', '08:00'), rem: DEFAULT_REMINDERS, fasting: DEFAULT_FASTING })).toEqual([]);
  });

  it('malam sebelum Kamis menawarkan puasa sunnah (teks sesuai contoh)', () => {
    const items = planReminders({ now: localInstant('2026-12-02', '08:00'), rem: rem(), fasting: DEFAULT_FASTING, prayerDay });
    const eve = items.find((i) => i.id === 'fasting_reminder:2026-12-02:eve');
    expect(eve.body).toBe('Besok merupakan hari Kamis. Apakah kamu ingin melaksanakan puasa sunnah?');
    expect(eve.at).toBe(localInstant('2026-12-02', '20:30'));
    // Malam sebelum 14 Rajab (23 Des) → Ayyamul Bidh.
    const bidh = items.find((i) => i.id === 'fasting_reminder:2026-12-08:eve');
    expect(bidh).toBeUndefined(); // 9 Des bukan hari puasa
  });

  it('sahur & berbuka hanya untuk hari yang diniatkan; sahur tidak terkena jam tenang', () => {
    const fasting = { ...DEFAULT_FASTING, log: { '2026-12-03': { s: 'plan', t: ['senin-kamis'] } } };
    const items = planReminders({ now: localInstant('2026-12-02', '08:00'), rem: rem({ fasting: { ...DEFAULT_REMINDERS.fasting, sahur: { on: true, before: 45 } } }), fasting, prayerDay });
    const sahur = items.find((i) => i.id === 'fasting:2026-12-03:sahur');
    expect(sahur).toBeTruthy();
    expect(new Date(sahur.at).toISOString()).toBe('2026-12-02T20:20:00.000Z'); // 04:05 WIB − 45 menit
    expect(items.find((i) => i.id === 'fasting_iftar:2026-12-03:maghrib').body).toBe('Saatnya berbuka puasa. Semoga ibadahmu hari ini membawa keberkahan.');
    // Senin 7 Des tidak diniatkan → tanpa sahur/berbuka.
    expect(items.some((i) => i.id.startsWith('fasting_iftar:2026-12-07'))).toBe(false);
  });

  it('pengingat tilawah hari ini dilewati bila sudah membaca; hari berikutnya tetap', () => {
    const now = localInstant('2026-12-02', '08:00');
    const items = planReminders({ now, rem: rem(), fasting: DEFAULT_FASTING, quranToday: { date: '2026-12-02', read: true, goalMet: false } });
    expect(items.some((i) => i.id === 'quran_streak:2026-12-02')).toBe(false);
    expect(items.some((i) => i.id === 'quran_streak:2026-12-03')).toBe(true);
  });

  it('jam tenang, hari aktif, batas per hari, dan tanpa duplikat', () => {
    const r = rem({ quran: { on: true, mode: 'sekali', time: '23:00', days: [1, 3], extra: { on: false, time: '21:30' } }, maxPerDay: 1 });
    const items = planReminders({ now: localInstant('2026-12-02', '08:00'), rem: r, fasting: DEFAULT_FASTING });
    expect(items.some((i) => i.cat === 'quran_streak')).toBe(false); // 23:00 di jam tenang
    const perDay = {};
    for (const i of items) {
      const d = new Date(i.at).toDateString();
      perDay[d] = (perDay[d] ?? 0) + 1;
    }
    expect(Math.max(...Object.values(perDay))).toBe(1);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(inQuietHours(localInstant('2026-12-02', '02:00'), { on: true, from: '22:00', to: '04:00' })).toBe(true);
    expect(inQuietHours(localInstant('2026-12-02', '12:00'), { on: true, from: '22:00', to: '04:00' })).toBe(false);
  });

  it('streak mode ketat: 5× sehari sampai membaca, makin mendesak, tag sama, tidak terpotong batas harian', () => {
    const now = localInstant('2026-12-02', '06:00');
    const r = rem({ maxPerDay: 1, quran: { ...DEFAULT_REMINDERS.quran, mode: 'ketat' } });
    expect(streakTimes(r)).toEqual(['07:00', '12:00', '17:00', '19:30', '21:30']); // jam tenang 22:00 → terakhir 21:30
    const quranToday = { date: '2026-12-02', read: false, goalMet: false, streak: 12, lastReadDate: '2026-12-01' };
    const today = planReminders({ now, rem: r, fasting: DEFAULT_FASTING, quranToday }).filter((i) => i.cat === 'quran_streak' && i.id.includes('2026-12-02'));
    expect(today.map((i) => new Date(i.at).getHours())).toEqual([7, 12, 17, 19, 21]);
    expect(`${today[0].title} ${today[0].body}`).toMatch(/12 hari|hari ke-13/i);
    expect(`${today[3].title} ${today[3].body}`).toContain('12 hari'); // menjelang malam: streak disebut
    expect(`${today[4].title} ${today[4].body}`).toContain('12 hari'); // kesempatan terakhir
    expect(new Set(today.map((i) => i.tag))).toEqual(new Set(['quran_streak:2026-12-02']));
    expect(new Set(today.map((i) => i.id)).size).toBe(5);
    expect(today.every((i) => i.title.length <= 80 && i.body.length <= 200)).toBe(true);
    // Hari berikutnya dianggap streak sudah putus (rencana disusun ulang bila hari ini membaca).
    const tomorrow = planReminders({ now, rem: r, fasting: DEFAULT_FASTING, quranToday }).filter((i) => i.id.startsWith('quran_streak:2026-12-03'));
    expect(tomorrow).toHaveLength(5);
    expect(tomorrow.every((i) => !/12 hari/.test(i.title + i.body))).toBe(true);
  });

  it('mode bawel (bawaan): ±11× sehari, teks berganti, menyebut bacaan terakhir & membuka ayatnya', () => {
    const now = localInstant('2026-12-02', '06:00');
    const r = rem();
    expect(r.quran.mode).toBe('bawel');
    expect(streakTimes(r)).toHaveLength(11);
    const lastRead = { surah: 18, ayah: 23, surahLatin: 'Al-Kahf' };
    const items = planReminders({ now, rem: r, fasting: DEFAULT_FASTING, quranToday: { date: '2026-12-02', read: false, goalMet: false, streak: 4, lastReadDate: '2026-12-01', lastRead } });
    const today = items.filter((i) => i.id.startsWith('quran_streak:2026-12-02'));
    expect(today).toHaveLength(11);
    expect(new Set(today.map((i) => i.title)).size).toBeGreaterThanOrEqual(5);
    expect(today[0].url).toBe('quran/18/?ayat=23');
    expect(today.some((i) => i.body.includes('Al-Kahf ayat 23'))).toBe(true);
    expect(today.some((i) => /ke-\d+/.test(i.title + i.body))).toBe(true); // terang-terangan menghitung
    expect(items.every((i) => i.title.length <= 80 && i.body.length <= 200 && !('extra' in i) && !('prayer' in i))).toBe(true);
  });

  it('nada mengikuti keadaan: baru, menjaga, baru putus, kangen, lama', () => {
    expect(quranMood({ missed: null })).toBe('new');
    expect(quranMood({ streak: 5, missed: 0 })).toBe('protect');
    expect(quranMood({ missed: 1 })).toBe('broken');
    expect(quranMood({ missed: 3 })).toBe('miss');
    expect(quranMood({ missed: 9 })).toBe('long');
    const [t, b] = streakText(1, 1, { missed: 5, dayNum: 0 });
    expect(`${t} ${b}`).toContain('5 hari');
    const [t2] = streakText(1, 1, { missed: 1, dayNum: 0 });
    expect(t2).toMatch(/putus|bangkit|terlewat|lagi/i);
  });

  it('dzikir & "sudah sholat?": ditanya lagi sampai dicentang di Hari Ini', () => {
    const now = localInstant('2026-12-02', '05:00');
    const r = rem({ dhikr: { morning: { on: true, time: '06:30' }, evening: { on: true, time: '16:45' }, followUp: true }, maxPerDay: 8 });
    const pd = () => ({ times: { imsak: '04:05', subuh: '04:15', dzuhur: '11:50', ashar: '15:10', maghrib: '17:55', isya: '19:05' }, tz: 'WIB' });
    const checklist = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya', 'dzikir-pagi', 'dzikir-petang'];
    const base = { now, rem: r, fasting: DEFAULT_FASTING, prayerDay: pd, checklist };
    const all = planReminders({ ...base, worshipToday: { date: '2026-12-02', done: [] } });
    expect(all.find((i) => i.id === 'dhikr:2026-12-02:pagi:lagi').at).toBe(localInstant('2026-12-02', '08:30'));
    const dz = all.find((i) => i.id === 'daily_reminder:2026-12-02:dzuhur');
    expect(new Date(dz.at).toISOString()).toBe('2026-12-02T05:20:00.000Z'); // 11:50 WIB + 30 menit
    expect(dz.title).toContain('Dzuhur');
    expect(dz.url).toBe('hari-ini/');
    // Sudah dicentang → tidak ditanya lagi hari ini (besok tetap).
    const done = planReminders({ ...base, worshipToday: { date: '2026-12-02', done: ['dzuhur', 'dzikir-pagi'] } });
    expect(done.some((i) => i.id === 'daily_reminder:2026-12-02:dzuhur')).toBe(false);
    expect(done.some((i) => i.id.startsWith('dhikr:2026-12-02:pagi'))).toBe(false);
    expect(done.some((i) => i.id === 'daily_reminder:2026-12-03:dzuhur')).toBe(true);
    // Tidak ada di checklist → tidak bisa dicentang → tidak ditanyakan.
    const none = planReminders({ ...base, checklist: [] });
    expect(none.some((i) => i.cat === 'daily_reminder' || i.id.endsWith(':lagi'))).toBe(false);
  });

  it('daftar penuh: pengingat tambahan dari hari terjauh dibuang dulu, pengingat utama tetap 7 hari', () => {
    const now = localInstant('2026-12-02', '05:00');
    const pd = () => ({ times: { imsak: '04:05', subuh: '04:15', dzuhur: '11:50', ashar: '15:10', maghrib: '17:55', isya: '19:05' }, tz: 'WIB' });
    const items = planReminders({ now, rem: rem(), fasting: DEFAULT_FASTING, prayerDay: pd, checklist: ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'] });
    expect(items.length).toBeLessThanOrEqual(60);
    expect(items.some((i) => i.id === 'quran_streak:2026-12-08')).toBe(true); // pengingat pertama hari ke-7
    expect(items.some((i) => i.id === 'daily_reminder:2026-12-02:dzuhur')).toBe(true); // hari ini lengkap
  });

  it('streak: sudah membaca → sisa pengingat hari itu batal; jam tenang dihormati; mode sekali & sangat ketat', () => {
    const now = localInstant('2026-12-02', '13:00');
    const done = planReminders({ now, rem: rem(), fasting: DEFAULT_FASTING, quranToday: { date: '2026-12-02', read: true, goalMet: true, streak: 3 } });
    expect(done.some((i) => i.id.startsWith('quran_streak:2026-12-02'))).toBe(false);
    expect(lastCallTime({ on: true, from: '21:00', to: '05:00' })).toBe('20:30');
    expect(lastCallTime({ on: false, from: '22:00', to: '04:00' })).toBe('22:30');
    const ketat = { ...DEFAULT_REMINDERS.quran, mode: 'ketat' };
    expect(streakTimes(rem({ quran: ketat, quiet: { on: true, from: '21:00', to: '08:00' } }))).toEqual(['07:00', '12:00', '17:00', '19:30', '20:30']);
    const early = planReminders({ now: localInstant('2026-12-02', '06:00'), rem: rem({ quran: ketat, quiet: { on: true, from: '21:00', to: '08:00' } }), fasting: DEFAULT_FASTING }).filter((i) => i.id.startsWith('quran_streak:2026-12-02'));
    expect(early.map((i) => new Date(i.at).getHours())).toEqual([12, 17, 19, 20]); // 07:00 jatuh di jam tenang
    expect(streakTimes(rem({ quran: { ...DEFAULT_REMINDERS.quran, mode: 'sekali' } }))).toEqual(['19:30']);
    expect(streakTimes(rem({ quran: { ...DEFAULT_REMINDERS.quran, mode: 'sangat-ketat' } }))).toHaveLength(9);
  });

  it('tidak ada pengingat di masa lalu; tanda tangan berubah bila isi berubah', () => {
    const now = localInstant('2026-12-02', '21:00');
    const items = planReminders({ now, rem: rem(), fasting: DEFAULT_FASTING });
    expect(items.every((i) => i.at > now)).toBe(true);
    expect(planSignature(items)).not.toBe(planSignature(items.slice(1)));
  });
});
