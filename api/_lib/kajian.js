// Perpustakaan kajian di server.
//  - Feed kanal pilihan: feed Atom resmi YouTube (tanpa kunci API). Feed tidak mengirim header
//    CORS, karena itu diambil server lalu diteruskan dalam bentuk ringkas & tervalidasi.
//  - Pencarian bebas: YouTube Data API v3 (search.list + videos.list) memakai YOUTUBE_API_KEY yang
//    hanya ada di environment Vercel. Tanpa kunci, endpoint menjawab 503 "not-configured" dan
//    aplikasi menawarkan tautan pencarian YouTube.
// Hasil di-cache (Redis bila tersedia, memori instance, dan CDN Vercel) untuk menghemat kuota.
import { createHash } from 'node:crypto';
import { CHANNEL_IDS, CHANNELS } from '../../src/data/kajian.js';
import { HttpError } from './http.js';
import { redis } from './redis.js';

const FEED = 'https://www.youtube.com/feeds/videos.xml?channel_id=';
const API = 'https://www.googleapis.com/youtube/v3';
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;

export function kajianConfig(env = process.env) {
  return {
    youtubeKey: env.YOUTUBE_API_KEY || '',
    redisUrl: env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '',
    redisToken: env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '',
  };
}

// ---------- XML feed ----------
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export function decodeXml(s) {
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}
const tag = (xml, name) => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(xml);
  return m ? decodeXml(m[1].trim()) : '';
};
const attr = (xml, name, a) => {
  const m = new RegExp(`<${name}\\s[^>]*${a}="([^"]*)"`).exec(xml);
  return m ? decodeXml(m[1]) : '';
};

/** Feed Atom kanal → { channelId, channel, videos[] }. Melempar bila bentuknya tidak dikenali. */
export function parseFeed(xml, expectedChannel) {
  if (typeof xml !== 'string' || !xml.includes('<feed')) throw new Error('Feed bukan XML Atom');
  const head = xml.split('<entry>')[0];
  const channel = tag(head, 'title');
  const videos = [];
  for (const raw of xml.split('<entry>').slice(1)) {
    const entry = raw.split('</entry>')[0];
    const id = tag(entry, 'yt:videoId');
    const channelId = tag(entry, 'yt:channelId');
    const title = tag(entry, 'title');
    if (!VIDEO_ID.test(id) || !CHANNEL_ID.test(channelId) || !title) continue;
    if (expectedChannel && channelId !== expectedChannel) continue;
    const link = attr(entry, 'link', 'href');
    videos.push({
      id,
      title: title.slice(0, 200),
      channelId,
      channel: (tag(entry, 'name') || channel).slice(0, 100),
      published: tag(entry, 'published'),
      description: tag(entry, 'media:description').replace(/\s+/g, ' ').slice(0, 280),
      views: Number(attr(entry, 'media:statistics', 'views')) || 0,
      short: link.includes('/shorts/'),
      duration: null,
      source: 'feed',
    });
  }
  if (!channel && !videos.length) throw new Error('Feed kosong / tidak dikenali');
  return { channel, videos };
}

// ---------- Cache bertingkat ----------
const memory = new Map();
async function cached(key, ttlSec, load, c) {
  const hit = memory.get(key);
  if (hit && hit.exp > Date.now()) return hit.value;
  const useRedis = c.redisUrl && c.redisToken;
  if (useRedis) {
    try {
      const [raw] = await redis([['GET', key]], c);
      if (raw) {
        const value = JSON.parse(raw);
        memory.set(key, { value, exp: Date.now() + 60000 });
        return value;
      }
    } catch {
      /* Redis gangguan → lanjut ke sumber */
    }
  }
  const value = await load();
  memory.set(key, { value, exp: Date.now() + ttlSec * 1000 });
  if (useRedis) await redis([['SET', key, JSON.stringify(value), 'EX', ttlSec]], c).catch(() => {});
  return value;
}

async function fetchText(url, fetchImpl, timeout = 10000) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeout), headers: { 'User-Agent': 'iMuslim/2 (+https://imuslim-seven.vercel.app)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/** Video terbaru semua kanal pilihan (Shorts tidak disertakan), urut terbaru. */
export async function curatedFeed({ fetchImpl = fetch, c = kajianConfig(), channels = CHANNELS } = {}) {
  const settled = await Promise.allSettled(
    channels.map((ch) => cached(`kajian:feed:${ch.id}`, 3 * 3600, async () => parseFeed(await fetchText(FEED + ch.id, fetchImpl), ch.id), c)),
  );
  const videos = [];
  const failed = [];
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') videos.push(...r.value.videos.filter((v) => !v.short));
    else failed.push(channels[i].id);
  });
  if (!videos.length) throw new HttpError(502, 'Feed kanal kajian tidak dapat diambil saat ini');
  videos.sort((a, b) => b.published.localeCompare(a.published));
  return { videos, failed, fetchedAt: new Date().toISOString() };
}

// ---------- YouTube Data API v3 ----------
/** "PT1H2M3S" → detik. */
export function isoDuration(s) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(s ?? ''));
  if (!m) return null;
  const [, d, h, min, sec] = m.map((x) => Number(x) || 0);
  return d * 86400 + h * 3600 + min * 60 + sec;
}

export function validateSearchParams(url) {
  const p = url.searchParams;
  const q = (p.get('q') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (q.length < 2) throw new HttpError(400, 'Kata kunci minimal 2 huruf');
  const durasi = ['any', 'short', 'medium', 'long'].includes(p.get('durasi')) ? p.get('durasi') : 'any';
  const urutan = ['relevance', 'date', 'viewCount'].includes(p.get('urutan')) ? p.get('urutan') : 'relevance';
  return { q, durasi, urutan };
}

/** Respons search.list + videos.list → daftar video ringkas. */
export function mapSearch(search, details) {
  if (!search || !Array.isArray(search.items)) throw new Error('Respons search.list tidak valid');
  const info = new Map((details?.items ?? []).map((v) => [v.id, v]));
  return search.items
    .filter((it) => it?.id?.kind === 'youtube#video' && VIDEO_ID.test(it.id.videoId) && it.snippet && CHANNEL_ID.test(it.snippet.channelId))
    .filter((it) => it.snippet.liveBroadcastContent !== 'upcoming')
    .map((it) => {
      const d = info.get(it.id.videoId);
      return {
        id: it.id.videoId,
        title: decodeXml(it.snippet.title).slice(0, 200),
        channelId: it.snippet.channelId,
        channel: decodeXml(it.snippet.channelTitle).slice(0, 100),
        published: it.snippet.publishedAt ?? '',
        description: decodeXml(it.snippet.description ?? '').slice(0, 280),
        views: Number(d?.statistics?.viewCount) || 0,
        duration: isoDuration(d?.contentDetails?.duration),
        short: false,
        curated: CHANNEL_IDS.has(it.snippet.channelId),
        source: 'search',
      };
    });
}

async function youtube(path, params, c, fetchImpl) {
  const url = `${API}/${path}?${new URLSearchParams({ ...params, key: c.youtubeKey })}`;
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(10000) });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const reason = body?.error?.errors?.[0]?.reason ?? '';
    if (res.status === 403 && /quota/i.test(reason)) throw new HttpError(429, 'Kuota pencarian YouTube harian iMuslim sudah habis. Coba lagi besok atau cari langsung di YouTube.');
    throw new HttpError(502, `YouTube menolak permintaan (HTTP ${res.status}${reason ? `, ${reason}` : ''})`);
  }
  return body;
}

export async function searchVideos({ q, durasi, urutan }, { fetchImpl = fetch, c = kajianConfig() } = {}) {
  if (!c.youtubeKey) {
    const err = new HttpError(503, 'Pencarian YouTube belum dikonfigurasi di server iMuslim');
    err.code = 'not-configured';
    throw err;
  }
  const key = `kajian:search:${createHash('sha256').update(`${q.toLowerCase()}|${durasi}|${urutan}`).digest('base64url').slice(0, 20)}`;
  return cached(
    key,
    6 * 3600,
    async () => {
      const search = await youtube(
        'search',
        { part: 'snippet', type: 'video', q, maxResults: '24', order: urutan, videoDuration: durasi, relevanceLanguage: 'id', regionCode: 'ID', safeSearch: 'strict', videoEmbeddable: 'true' },
        c,
        fetchImpl,
      );
      const ids = (search.items ?? []).map((i) => i?.id?.videoId).filter((id) => VIDEO_ID.test(id ?? ''));
      const details = ids.length ? await youtube('videos', { part: 'contentDetails,statistics', id: ids.join(',') }, c, fetchImpl) : { items: [] };
      return { videos: mapSearch(search, details), fetchedAt: new Date().toISOString() };
    },
    c,
  );
}

/** Batas sederhana per IP bila Redis tersedia (60 permintaan/menit). */
export async function kajianRateLimit(request, c = kajianConfig()) {
  if (!c.redisUrl || !c.redisToken) return;
  const ip = (request.headers.get('x-forwarded-for') || 'anon').split(',')[0].trim().slice(0, 64);
  try {
    const [n] = await redis([['INCR', `kajian:rl:${ip}`], ['EXPIRE', `kajian:rl:${ip}`, 60, 'NX']], c);
    if (n > 60) throw new HttpError(429, 'Terlalu banyak permintaan, coba lagi sebentar');
  } catch (error) {
    if (error instanceof HttpError) throw error;
  }
}

export function __clearKajianCache() {
  memory.clear();
}
