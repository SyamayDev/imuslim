// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reminderPayload, saveReminders, takeDue, validateItems } from './reminders.js';
import { subId, validateInput } from './subs.js';

const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/abc:XYZ';
const NOW = Date.parse('2026-12-02T01:00:00Z');
const item = (id, at, extra = {}) => ({ id, cat: 'quran_streak', at, title: 'Sudahkah kamu membaca Al-Qur’an hari ini?', body: 'Lanjutkan bacaanmu.', url: 'tilawah/', ...extra });

describe('validasi pengingat dari aplikasi', () => {
  it('menerima pengingat wajar dan membuang yang aneh', () => {
    const list = validateItems(
      [
        item('quran_streak:2026-12-02', NOW + 3600000),
        item('quran_streak:2026-12-02', NOW + 7200000), // duplikat ID
        item('prayer:x', NOW + 3600000, { cat: 'prayer' }), // kategori adzan diurus jadwal kota
        item('dhikr:2026-12-20:pagi', NOW + 20 * 86400000, { cat: 'dhikr' }), // > 9 hari
        item('dhikr:2026-12-03:pagi', NOW + 86400000, { cat: 'dhikr', url: 'https://evil.example/' }),
        item('fasting:lama', NOW - 3600000, { cat: 'fasting' }), // sudah lewat
      ],
      NOW,
    );
    expect(list.map((i) => i.id)).toEqual(['quran_streak:2026-12-02', 'dhikr:2026-12-03:pagi']);
    expect(list[1].url).toBe(''); // URL luar dibuang, tetap membuka beranda iMuslim
    expect(() => validateItems('x')).toThrow();
    expect(() => validateItems(Array.from({ length: 61 }, (_, i) => item(`quran_streak:${i}`, NOW + 1000)))).toThrow();
  });

  it('payload push memakai kategori sebagai type', () => {
    expect(reminderPayload(item('quran_streak:a', 5))).toMatchObject({ type: 'quran_streak', tag: 'quran_streak:a', url: 'tilawah/' });
    // Streak bertingkat: satu tag per hari → notifikasi berikutnya menggantikan, tidak menumpuk.
    expect(reminderPayload(item('quran_streak:2026-12-04:s3', 5)).tag).toBe('quran_streak:2026-12-04');
  });

  it('langganan pengingat saja boleh tanpa kota; adzan tetap butuh kota', () => {
    const base = { subscription: { endpoint: ENDPOINT, keys: { p256dh: 'BOr_abc', auth: 'a1B2' } } };
    expect(validateInput({ ...base, reminders: true })).toMatchObject({ cityId: null, reminders: true, adzan: false });
    expect(() => validateInput({ ...base, adzan: true })).toThrow();
  });
});

describe('antrean pengingat (Redis & QStash tiruan)', () => {
  let kv;
  let zset;
  let sets;
  let published;
  beforeEach(() => {
    kv = new Map();
    zset = new Map();
    sets = new Map();
    published = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init = {}) => {
        const u = String(url);
        if (u.startsWith('https://redis.test/pipeline')) {
          const out = JSON.parse(init.body).map(([cmd, key, ...args]) => {
            switch (cmd) {
              case 'GET':
                return kv.get(key) ?? null;
              case 'SET':
                if (args.includes('NX') && kv.has(key)) return null;
                kv.set(key, args[0]);
                return 'OK';
              case 'MGET':
                return [key, ...args].map((k) => kv.get(k) ?? null);
              case 'DEL':
                return [key, ...args].reduce((n, k) => n + (kv.delete(k) || sets.delete(k) ? 1 : 0), 0);
              case 'ZADD':
                zset.set(args[1], Number(args[0]));
                return 1;
              case 'ZREM':
                return [key, ...args].slice(1).reduce((n, m) => n + (zset.delete(m) ? 1 : 0), 0);
              case 'ZRANGEBYSCORE':
                return [...zset].filter(([, s]) => s <= Number(args[1])).sort((a, b) => a[1] - b[1]).map(([m]) => m);
              case 'SADD':
                if (!sets.has(key)) sets.set(key, new Set());
                args.forEach((a) => sets.get(key).add(a));
                return 1;
              case 'SMEMBERS':
                return [...(sets.get(key) ?? [])];
              default:
                return 1;
            }
          });
          return Response.json(out.map((result) => ({ result })));
        }
        if (u.startsWith('https://qstash.test/v2/batch')) {
          published.push(...JSON.parse(init.body));
          return Response.json([]);
        }
        throw new Error(`fetch tak terduga: ${u}`);
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  const c = { redisUrl: 'https://redis.test', redisToken: 't', qstashUrl: 'https://qstash.test', qstashToken: 'q', publicBase: 'https://imuslim-seven.vercel.app' };

  it('satu pesan QStash per menit unik, idempoten, dan daftar lama diganti', async () => {
    const at = Date.parse('2026-12-02T12:30:00Z');
    const r = await saveReminders(ENDPOINT, [item('quran_streak:a', at), item('dhikr:b', at + 20000, { cat: 'dhikr' }), item('quran_target:c', at + 3600000, { cat: 'quran_target' })], { now: NOW, c });
    expect(r).toEqual({ saved: 3, scheduled: 2 });
    expect(published.map((m) => m.headers['Upstash-Deduplication-Id'])).toEqual([`imuslim-rem-${at}`, `imuslim-rem-${at + 3600000}`]);
    expect(published[0].destination).toBe('https://imuslim-seven.vercel.app/api/push/remind/');
    // Unggah ulang dengan isi berbeda: item lama hilang, menit yang sudah dijadwalkan tidak dikirim lagi.
    await saveReminders(ENDPOINT, [item('quran_streak:a', at)], { now: NOW, c });
    expect(published).toHaveLength(2);
    expect([...zset.keys()]).toEqual([`${subId(ENDPOINT)}|quran_streak:a`]);
  });

  it('takeDue mengambil yang jatuh tempo sampai akhir menit lalu mengeluarkannya dari antrean', async () => {
    const at = Date.parse('2026-12-02T12:30:00Z');
    await saveReminders(ENDPOINT, [item('quran_streak:a', at + 15000), item('dhikr:b', at + 61000, { cat: 'dhikr' })], { now: NOW, c });
    const due = await takeDue(at, c);
    expect(due.map((d) => d.item.id)).toEqual(['quran_streak:a']);
    expect(due[0].subId).toBe(subId(ENDPOINT));
    expect(await takeDue(at, c)).toEqual([]);
    expect((await takeDue(at + 60000, c)).map((d) => d.item.id)).toEqual(['dhikr:b']);
  });
});
