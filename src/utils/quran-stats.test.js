import { describe, expect, it } from 'vitest';
import { addAyahs, dailySeries, goalProgress, khatamPlan, pageOf, PAGE_COUNT, pagesRead, streakSummary, TOTAL_AYAHS, validAyahKey, validateQuranDay } from './quran-stats.js';

const day = (date, ayahs) => [date, { date, ayahs, sessions: 1, seconds: 60, surahs: [], last: null }];

describe('Quran streak', () => {
  it('data mushaf: 604 halaman, 6.236 ayat', () => {
    expect(PAGE_COUNT).toBe(604);
    expect(TOTAL_AYAHS).toBe(6236);
    expect(pageOf(1, 1)).toBe(1);
    expect(pageOf(2, 1)).toBe(2);
    expect(pageOf(2, 5)).toBe(2);
    expect(pageOf(2, 6)).toBe(3);
    expect(pageOf(114, 6)).toBe(604);
  });

  it('halaman dihitung pecahan dari ayat yang benar-benar dibaca', () => {
    expect(pagesRead(['1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7'])).toBe(1);
    expect(pagesRead(['2:1'])).toBeCloseTo(0.2, 5); // halaman 2 berisi 5 ayat
  });

  it('ayat yang sama di hari yang sama tidak dihitung dua kali', () => {
    let d = addAyahs(null, '2026-12-02', [{ surah: 1, ayah: 1 }, { surah: 1, ayah: 2 }]);
    d = addAyahs(d, '2026-12-02', [{ surah: 1, ayah: 2 }, { surah: 1, ayah: 3 }]);
    expect(d.ayahs).toEqual(['1:1', '1:2', '1:3']);
    expect(d.last).toMatchObject({ surah: 1, ayah: 3 });
    // Ayat tidak valid diabaikan.
    expect(addAyahs(null, '2026-12-02', [{ surah: 1, ayah: 8 }]).ayahs).toEqual([]);
  });

  it('streak saat ini, terpanjang, total hari', () => {
    const days = new Map([day('2026-11-20', ['1:1']), day('2026-11-21', ['1:2']), day('2026-11-22', ['1:3']), day('2026-11-30', ['1:4']), day('2026-12-01', ['1:5', '1:6'])]);
    // Hari ini (2 Des) belum membaca: streak 2 hari masih bisa dilanjutkan.
    expect(streakSummary(days, '2026-12-02')).toMatchObject({ current: 2, longest: 3, totalDays: 5, totalAyahs: 6, todayRead: false });
    days.set(...day('2026-12-02', ['2:1']));
    expect(streakSummary(days, '2026-12-02')).toMatchObject({ current: 3, longest: 3, todayRead: true });
    // Terputus dua hari → streak 0, histori tetap.
    expect(streakSummary(days, '2026-12-05')).toMatchObject({ current: 0, totalDays: 6 });
  });

  it('target harian ayat & halaman; mengganti target tidak mengubah histori', () => {
    const today = { ayahs: ['1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7'] };
    expect(goalProgress(today, { unit: 'ayat', amount: 5 })).toMatchObject({ done: 7, met: true, ratio: 1 });
    expect(goalProgress(today, { unit: 'halaman', amount: 2 })).toMatchObject({ done: 1, met: false, ratio: 0.5 });
  });

  it('rencana khatam', () => {
    expect(khatamPlan({ days: 30, start: '2026-12-01' }, '2026-12-01', 0)).toMatchObject({ perDay: Math.ceil(6236 / 30), daysLeft: 30, endDate: '2026-12-30' });
    expect(khatamPlan({ days: 30, start: '2026-12-01' }, '2026-12-11', 6236)).toMatchObject({ finished: true });
  });

  it('deret grafik & validasi data rusak', () => {
    const days = new Map([day('2026-12-01', ['1:1', '1:2'])]);
    expect(dailySeries(days, '2026-12-02', 3)).toEqual([
      { date: '2026-11-30', ayahs: 0 },
      { date: '2026-12-01', ayahs: 2 },
      { date: '2026-12-02', ayahs: 0 },
    ]);
    expect(validAyahKey('114:6')).toBe(true);
    expect(validAyahKey('114:7')).toBe(false);
    expect(validateQuranDay({ date: '2026-12-01', ayahs: ['1:1', 'x', '1:1'], sessions: -3 }, '2026-12-01')).toMatchObject({ ayahs: ['1:1'], sessions: 0 });
    expect(validateQuranDay({ date: '2026-12-02', ayahs: ['1:1'] }, '2026-12-01')).toBeNull();
    expect(validateQuranDay('rusak', '2026-12-01')).toBeNull();
  });
});
