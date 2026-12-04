// Cache bertingkat untuk respons pihak ketiga: memori instance → Redis (bila tersedia) → sumber.
// Dipakai kajian (feed/pencarian YouTube) dan masjid terdekat (OpenStreetMap).
import { redis } from './redis.js';

const memory = new Map();

/**
 * Ambil `key` dari cache, atau jalankan `load()` lalu simpan selama `ttlSec` detik
 * (atau `ttlOf(value)` detik bila masa simpan bergantung isi).
 * Redis yang gangguan tidak menggagalkan permintaan: langsung ke sumber.
 */
export async function cached(key, ttlSec, load, c, { ttlOf } = {}) {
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
  const ttl = ttlOf ? ttlOf(value) : ttlSec;
  memory.set(key, { value, exp: Date.now() + ttl * 1000 });
  if (useRedis) await redis([['SET', key, JSON.stringify(value), 'EX', ttl]], c).catch(() => {});
  return value;
}

/**
 * Batas sederhana per IP bila Redis tersedia (`limit` permintaan/menit per `scope`).
 * Tanpa Redis tidak dibatasi (CDN Vercel tetap menahan permintaan berulang).
 */
export async function rateLimit(request, scope, limit, c) {
  if (!c.redisUrl || !c.redisToken) return null;
  const ip = (request.headers.get('x-forwarded-for') || 'anon').split(',')[0].trim().slice(0, 64);
  const key = `${scope}:rl:${ip}`;
  try {
    const [n] = await redis([['INCR', key], ['EXPIRE', key, 60, 'NX']], c);
    return n > limit;
  } catch {
    return null;
  }
}

export function __clearCache() {
  memory.clear();
}
