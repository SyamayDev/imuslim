// Kajian: lewat API iMuslim (Vercel Functions, lihat api/kajian/*) karena feed YouTube tidak
// mengizinkan CORS dan kunci YouTube Data API tidak boleh ada di browser.
import { PUSH_API } from '../../app/site.js';
import { assert, cachedRequest, fetchJson, HOUR } from './client.js';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

export function mapVideo(v) {
  assert(v && VIDEO_ID.test(v.id) && CHANNEL_ID.test(v.channelId) && str(v.title, 200), 'Data video tidak valid');
  return {
    id: v.id,
    title: str(v.title, 200),
    channelId: v.channelId,
    channel: str(v.channel, 100),
    published: str(v.published, 40),
    description: str(v.description, 280),
    views: Number.isFinite(v.views) ? v.views : 0,
    duration: Number.isFinite(v.duration) ? v.duration : null,
    curated: v.curated === true,
  };
}

export function mapVideoList(json) {
  assert(json && Array.isArray(json.videos), 'Respons kajian tidak valid');
  const videos = [];
  for (const v of json.videos) {
    try {
      videos.push(mapVideo(v));
    } catch {
      /* lewati entri rusak */
    }
  }
  return { videos, failed: Array.isArray(json.failed) ? json.failed.filter((x) => CHANNEL_ID.test(x)) : [] };
}

/** Video terbaru dari kanal pilihan (feed resmi YouTube, tanpa kunci). */
export function getKajianFeed({ signal, force } = {}) {
  return cachedRequest({
    key: 'kajian:feed',
    ttl: HOUR,
    force,
    signal,
    load: (s) => fetchJson(`${PUSH_API}/kajian/feed/`, { signal: s, timeout: 20000, validate: mapVideoList }),
  });
}

/** Pencarian bebas (YouTube Data API v3 di server). error.code 'not-configured' bila kunci belum dipasang. */
export function searchKajian(q, { durasi = 'any', urutan = 'relevance', signal, force } = {}) {
  const params = new URLSearchParams({ q, durasi, urutan });
  return cachedRequest({
    key: `kajian:search:${q.toLowerCase()}|${durasi}|${urutan}`,
    ttl: 6 * HOUR,
    force,
    signal,
    load: (s) => fetchJson(`${PUSH_API}/kajian/search/?${params}`, { signal: s, timeout: 15000, validate: mapVideoList }),
  });
}
