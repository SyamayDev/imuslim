import { beforeAll, describe, expect, it } from 'vitest';
import { __memoryOnlyForTests } from './activity-db.js';
import { history, quranDays, recordAyahs, recordSeconds, recordSession, addHistory, addTasbih, toggleWorship, worshipDays } from './activity.js';

beforeAll(() => __memoryOnlyForTests());

const NOW = new Date(2026, 11, 2, 20, 0).getTime(); // tanggal lokal 2026-12-02

describe('pencatatan aktivitas (IndexedDB → mode memori di tes)', () => {
  it('sesi, ayat, dan detik tersimpan di catatan hari yang sama tanpa duplikat', async () => {
    await recordSession(112, NOW);
    await recordAyahs([{ surah: 112, ayah: 1 }, { surah: 112, ayah: 2 }], NOW);
    await recordAyahs([{ surah: 112, ayah: 2 }], NOW + 1000);
    await recordSeconds(42, NOW);
    const day = quranDays.get().map.get('2026-12-02');
    expect(day).toMatchObject({ sessions: 1, seconds: 42, surahs: [112] });
    expect(day.ayahs).toEqual(['112:1', '112:2']);
  });

  it('checklist bisa dicentang & dibatalkan; tasbih dijumlahkan', async () => {
    await toggleWorship('2026-12-02', 'subuh');
    await addTasbih('2026-12-02', 'subhanallah', 33);
    await addTasbih('2026-12-02', 'subhanallah', 2);
    expect(worshipDays.get().map.get('2026-12-02')).toMatchObject({ done: ['subuh'], tasbih: { subhanallah: 35 } });
    await toggleWorship('2026-12-02', 'subuh');
    expect(worshipDays.get().map.get('2026-12-02').done).toEqual([]);
  });

  it('riwayat dibatasi 150 entri terbaru per jenis & data tidak valid ditolak', async () => {
    for (let i = 0; i < 155; i++) await addHistory('buku', { id: `OL${i + 1}W`, title: `Buku ${i}` }, 1000 + i);
    const books = [...history.get().map.values()].filter((h) => h.kind === 'buku');
    expect(books).toHaveLength(150);
    expect(books.some((h) => h.meta.id === 'OL1W')).toBe(false); // yang tertua dibuang
    await addHistory('kajian', { id: 'bukan-id', title: 'X' });
    expect([...history.get().map.keys()].some((k) => k.startsWith('kajian:'))).toBe(false);
  });
});
