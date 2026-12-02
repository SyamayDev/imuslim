// @vitest-environment node
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { __clearKajianCache, curatedFeed, decodeXml, isoDuration, mapSearch, parseFeed, searchVideos, validateSearchParams } from './kajian.js';

// Feed asli kanal Pusat Studi Al-Quran, direkam 2 Desember 2026.
const FEED = readFileSync(new URL('../../src/test/fixtures/youtube-feed-psq.xml', import.meta.url), 'utf8');
const PSQ = 'UCdrvZwKNB9Ys37y2rhInSPA';
const noRedis = { youtubeKey: '', redisUrl: '', redisToken: '' };

beforeEach(() => __clearKajianCache());

describe('feed kanal kajian', () => {
  it('mengurai feed Atom asli YouTube', () => {
    const { channel, videos } = parseFeed(FEED, PSQ);
    expect(channel).toBe('Pusat Studi Al-Quran');
    expect(videos.length).toBe(15);
    for (const v of videos) {
      expect(v.id).toMatch(/^[\w-]{11}$/);
      expect(v.channelId).toBe(PSQ);
      expect(v.title.length).toBeGreaterThan(0);
      expect(Number.isNaN(Date.parse(v.published))).toBe(false);
      expect(v.views).toBeGreaterThanOrEqual(0);
    }
  });

  it('menolak feed rusak dan entri kanal lain', () => {
    expect(() => parseFeed('<html>bukan feed</html>')).toThrow();
    expect(parseFeed(FEED, 'UCO3muy2MWpMLBB21a_9DVpw').videos).toEqual([]);
  });

  it('entitas XML didekode tanpa membuka celah HTML', () => {
    expect(decodeXml('Tafsir &amp; Tadabbur &#39;A&#x27;')).toBe("Tafsir & Tadabbur 'A'");
    expect(decodeXml('&lt;b&gt;')).toBe('<b>');
  });

  it('kanal yang gagal tidak menggagalkan seluruh feed; semua gagal → 502', async () => {
    const fetchImpl = vi.fn(async (url) => (url.includes(PSQ) ? new Response(FEED, { status: 200 }) : new Response('x', { status: 500 })));
    const r = await curatedFeed({ fetchImpl, c: noRedis, channels: [{ id: PSQ }, { id: 'UCO3muy2MWpMLBB21a_9DVpw' }] });
    expect(r.videos.length).toBeGreaterThan(0);
    expect(r.failed).toEqual(['UCO3muy2MWpMLBB21a_9DVpw']);
    __clearKajianCache();
    await expect(curatedFeed({ fetchImpl: async () => new Response('', { status: 503 }), c: noRedis, channels: [{ id: PSQ }] })).rejects.toMatchObject({ status: 502 });
  });
});

describe('pencarian YouTube Data API', () => {
  it('validasi parameter', () => {
    expect(validateSearchParams(new URL('https://x/api?q=%20fiqih%20puasa%20&durasi=long&urutan=date'))).toEqual({ q: 'fiqih puasa', durasi: 'long', urutan: 'date' });
    expect(validateSearchParams(new URL('https://x/api?q=abc&durasi=evil'))).toMatchObject({ durasi: 'any', urutan: 'relevance' });
    expect(() => validateSearchParams(new URL('https://x/api?q=a'))).toThrow();
  });

  it('tanpa YOUTUBE_API_KEY → 503 not-configured (tanpa memanggil Google)', async () => {
    const fetchImpl = vi.fn();
    await expect(searchVideos({ q: 'fiqih', durasi: 'any', urutan: 'relevance' }, { fetchImpl, c: noRedis })).rejects.toMatchObject({ status: 503, code: 'not-configured' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('durasi ISO 8601', () => {
    expect(isoDuration('PT1H2M3S')).toBe(3723);
    expect(isoDuration('PT45M')).toBe(2700);
    expect(isoDuration('P1DT1S')).toBe(86401);
    expect(isoDuration('rusak')).toBeNull();
  });

  // Bentuk respons mengikuti dokumentasi resmi search.list/videos.list. Belum diuji dengan kunci
  // asli (tidak tersedia di lingkungan pengembangan) — lihat docs/AUDIT.md.
  const search = {
    items: [
      { id: { kind: 'youtube#video', videoId: 'abcdefghijk' }, snippet: { channelId: PSQ, channelTitle: 'Pusat Studi Al-Quran', title: 'Tafsir &quot;Al-Fatihah&quot;', publishedAt: '2026-11-01T00:00:00Z', description: 'x', liveBroadcastContent: 'none' } },
      { id: { kind: 'youtube#video', videoId: 'zyxwvutsrqp' }, snippet: { channelId: 'UCaaaaaaaaaaaaaaaaaaaaaa', channelTitle: 'Kanal lain', title: 'Kajian', publishedAt: '2026-11-02T00:00:00Z', liveBroadcastContent: 'none' } },
      { id: { kind: 'youtube#channel', channelId: PSQ }, snippet: { channelId: PSQ, title: 'kanal' } },
      { id: { kind: 'youtube#video', videoId: 'upcoming123' }, snippet: { channelId: PSQ, title: 'Segera', liveBroadcastContent: 'upcoming' } },
    ],
  };
  const details = { items: [{ id: 'abcdefghijk', contentDetails: { duration: 'PT32M10S' }, statistics: { viewCount: '1200' } }] };

  it('memetakan hasil: hanya video, menandai kanal pilihan, durasi & penayangan', () => {
    const list = mapSearch(search, details);
    expect(list.map((v) => v.id)).toEqual(['abcdefghijk', 'zyxwvutsrqp']);
    expect(list[0]).toMatchObject({ title: 'Tafsir "Al-Fatihah"', curated: true, duration: 1930, views: 1200 });
    expect(list[1]).toMatchObject({ curated: false, duration: null });
    expect(() => mapSearch({})).toThrow();
  });

  it('memanggil search lalu videos dengan kunci dari server, dan memakai cache', async () => {
    const fetchImpl = vi.fn(async (url) => new Response(JSON.stringify(url.includes('/search?') ? search : details), { status: 200 }));
    const c = { ...noRedis, youtubeKey: 'kunci-server' };
    const r = await searchVideos({ q: 'tafsir', durasi: 'long', urutan: 'relevance' }, { fetchImpl, c });
    expect(r.videos).toHaveLength(2);
    const first = new URL(fetchImpl.mock.calls[0][0]);
    expect(first.searchParams.get('key')).toBe('kunci-server');
    expect(first.searchParams.get('videoDuration')).toBe('long');
    expect(first.searchParams.get('safeSearch')).toBe('strict');
    await searchVideos({ q: 'TAFSIR', durasi: 'long', urutan: 'relevance' }, { fetchImpl, c });
    expect(fetchImpl).toHaveBeenCalledTimes(2); // permintaan kedua dari cache
  });

  it('kuota habis → 429 dengan pesan jujur', async () => {
    const fetchImpl = async () => new Response(JSON.stringify({ error: { errors: [{ reason: 'quotaExceeded' }] } }), { status: 403 });
    await expect(searchVideos({ q: 'sirah', durasi: 'any', urutan: 'relevance' }, { fetchImpl, c: { ...noRedis, youtubeKey: 'k' } })).rejects.toMatchObject({ status: 429 });
  });
});
