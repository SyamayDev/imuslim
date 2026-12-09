import { describe, expect, it } from 'vitest';
import { DEFAULT_FASTING, DEFAULT_REMINDERS, validateReminders } from '../../app/stores.js';
import { inQuietHours, lastCallTime, localInstant, planReminders, planSignature, streakTimes } from './plan.js';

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

  it('streak mode ketat (bawaan): 5× sehari sampai membaca, makin mendesak, tag sama, tidak terpotong batas harian', () => {
    const now = localInstant('2026-12-02', '06:00');
    const r = rem({ maxPerDay: 1 });
    expect(r.quran.mode).toBe('ketat');
    expect(streakTimes(r)).toEqual(['07:00', '12:00', '17:00', '19:30', '21:30']); // jam tenang 22:00 → terakhir 21:30
    const today = planReminders({ now, rem: r, fasting: DEFAULT_FASTING, quranToday: { date: '2026-12-02', read: false, goalMet: false, streak: 12 } }).filter((i) => i.cat === 'quran_streak' && i.id.includes('2026-12-02'));
    expect(today.map((i) => new Date(i.at).getHours())).toEqual([7, 12, 17, 19, 21]);
    expect(today[0].body).toContain('Streak 12 hari');
    expect(today[3].title).toBe('Streak 12 hari belum aman');
    expect(today[4].title).toBe('Kesempatan terakhir hari ini');
    expect(new Set(today.map((i) => i.tag))).toEqual(new Set(['quran_streak:2026-12-02']));
    expect(new Set(today.map((i) => i.id)).size).toBe(5);
    // Hari berikutnya: panjang streak belum diketahui → teks umum, tanpa angka.
    const tomorrow = planReminders({ now, rem: r, fasting: DEFAULT_FASTING, quranToday: { date: '2026-12-02', read: false, goalMet: false, streak: 12 } }).filter((i) => i.id.startsWith('quran_streak:2026-12-03'));
    expect(tomorrow).toHaveLength(5);
    expect(tomorrow.every((i) => !/d+ hari/.test(i.body))).toBe(true);
  });

  it('streak: sudah membaca → sisa pengingat hari itu batal; jam tenang dihormati; mode sekali & sangat ketat', () => {
    const now = localInstant('2026-12-02', '13:00');
    const done = planReminders({ now, rem: rem(), fasting: DEFAULT_FASTING, quranToday: { date: '2026-12-02', read: true, goalMet: true, streak: 3 } });
    expect(done.some((i) => i.id.startsWith('quran_streak:2026-12-02'))).toBe(false);
    expect(lastCallTime({ on: true, from: '21:00', to: '05:00' })).toBe('20:30');
    expect(lastCallTime({ on: false, from: '22:00', to: '04:00' })).toBe('22:30');
    expect(streakTimes(rem({ quiet: { on: true, from: '21:00', to: '08:00' } }))).toEqual(['07:00', '12:00', '17:00', '19:30', '20:30']);
    const early = planReminders({ now: localInstant('2026-12-02', '06:00'), rem: rem({ quiet: { on: true, from: '21:00', to: '08:00' } }), fasting: DEFAULT_FASTING }).filter((i) => i.id.startsWith('quran_streak:2026-12-02'));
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
