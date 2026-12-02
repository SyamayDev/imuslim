import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, fastingForDate, forbiddenReason, isDaudDay, qadhaDone, syawalProgress, upcomingFasts, visibleItems } from './fasting.js';

const types = (info) => info.items.map((i) => i.type);

describe('kalender puasa', () => {
  it('Senin & Kamis menurut hari Masehi', () => {
    expect(types(fastingForDate('2026-12-24'))).toContain('senin-kamis'); // Kamis
    expect(fastingForDate('2026-12-24').items.find((i) => i.type === 'senin-kamis').note).toBe('Kamis');
    expect(types(fastingForDate('2026-12-02'))).not.toContain('senin-kamis'); // Rabu
  });

  it('Ayyamul Bidh tanggal 13–15 Hijriah (Umm al-Qura, dengan penyesuaian)', () => {
    expect(types(fastingForDate('2026-12-23'))).toContain('ayyamul-bidh'); // 14 Rajab
    expect(types(fastingForDate('2026-12-24'))).toContain('ayyamul-bidh'); // 15 Rajab
    expect(types(fastingForDate('2026-12-25'))).not.toContain('ayyamul-bidh'); // 16 Rajab
    // Penyesuaian −1 hari menggeser tanggal Hijriah: 25 Des menjadi 15 Rajab.
    expect(types(fastingForDate('2026-12-25', { offset: -1 }))).toContain('ayyamul-bidh');
  });

  it('Arafah, Tasua & Asyura', () => {
    expect(types(fastingForDate('2026-05-26'))).toContain('arafah'); // 9 Zulhijah 1447
    const asyura = fastingForDate('2026-06-25'); // 10 Muharram 1448
    expect(asyura.items.find((i) => i.type === 'asyura').note).toMatch(/^Asyura/);
    expect(fastingForDate('2026-06-24').items.find((i) => i.type === 'asyura').note).toMatch(/^Tasua/);
  });

  it('hari terlarang: dua hari raya & hari Tasyrik tidak menyarankan puasa sunnah', () => {
    expect(forbiddenReason({ month: 10, day: 1 })).toBe('Idulfitri');
    expect(forbiddenReason({ month: 12, day: 10 })).toBe('Iduladha');
    expect(forbiddenReason({ month: 12, day: 13 })).toBe('Hari Tasyrik');
    const tasyrik = fastingForDate('2026-05-30'); // 13 Zulhijah: Ayyamul Bidh bertabrakan dengan Tasyrik
    expect(tasyrik.forbidden).toBe('Hari Tasyrik');
    expect(tasyrik.items).toEqual([]);
    expect(fastingForDate('2026-03-20').forbidden).toBe('Idulfitri');
    expect(types(fastingForDate('2026-03-21'))).toContain('syawal'); // 2 Syawal
  });

  it('Ramadan tidak menampilkan puasa sunnah', () => {
    const r = fastingForDate('2026-03-05'); // Ramadan 1447, Kamis
    expect(r.ramadan).toBe(true);
    expect(types(r)).not.toContain('senin-kamis');
  });

  it('siklus Nabi Daud selang-seling dari tanggal mulai dan tidak bergeser', () => {
    const start = '2026-12-01';
    expect(isDaudDay('2026-12-01', start)).toBe(true);
    expect(isDaudDay('2026-12-02', start)).toBe(false);
    expect(isDaudDay('2026-12-03', start)).toBe(true);
    expect(isDaudDay('2026-11-29', start)).toBe(false); // sebelum mulai
    // Hari yang terlewat (ditandai "skip") tidak menggeser siklus.
    const plan = { daudStart: start, log: { '2026-12-03': { s: 'skip', t: ['daud'] } } };
    expect(types(fastingForDate('2026-12-05', { plan }))).toContain('daud');
    expect(types(fastingForDate('2027-01-30', { plan }))).toContain('daud'); // 60 hari kemudian
  });

  it('siklus Daud yang jatuh di hari raya ditandai terblokir, bukan digeser', () => {
    const plan = { daudStart: '2026-05-25' }; // 25 Mei + 2 = 27 Mei (Iduladha)
    const info = fastingForDate('2026-05-27', { plan });
    expect(info.items).toEqual([expect.objectContaining({ type: 'daud', blocked: true })]);
    expect(isDaudDay('2026-05-29', '2026-05-25')).toBe(true);
  });

  it('qadha & jadwal pribadi', () => {
    const plan = { qadhaDates: ['2026-12-02'], custom: [{ id: 'a', name: 'Nazar', weekdays: [3], dates: [] }] };
    const info = fastingForDate('2026-12-02', { plan });
    expect(info.items.map((i) => i.label)).toEqual(expect.arrayContaining(['Puasa Qadha', 'Nazar']));
    expect(info.items.every((i) => i.planned)).toBe(true);
    expect(qadhaDone({ '2026-11-01': { s: 'done', t: ['qadha'] }, '2026-11-02': { s: 'skip', t: ['qadha'] } })).toBe(1);
  });

  it('filter jenis yang disembunyikan & daftar puasa mendatang', () => {
    const info = fastingForDate('2026-12-24');
    expect(visibleItems(info, { 'senin-kamis': false }).map((i) => i.type)).toEqual(['ayyamul-bidh']);
    const list = upcomingFasts('2026-12-02', { limit: 3 });
    expect(list).toHaveLength(3);
    expect(list[0].iso >= '2026-12-02').toBe(true);
  });

  it('progres Syawal dihitung per tahun Hijriah', () => {
    const log = { '2026-03-21': { s: 'done', t: ['syawal'] }, '2026-03-22': { s: 'done', t: ['syawal'] }, '2026-03-23': { s: 'plan', t: ['syawal'] } };
    expect(syawalProgress(log, { hijriYear: 1447 })).toBe(2);
    expect(syawalProgress(log, { hijriYear: 1448 })).toBe(0);
  });

  it('aritmetika tanggal aman lintas bulan/tahun', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-02-27', '2026-03-01')).toBe(2);
  });
});
