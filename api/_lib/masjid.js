// Masjid & musala terdekat dari data OpenStreetMap (ODbL), tanpa kunci API.
//  1. Overpass API (beberapa server cermin): semua titik amenity=place_of_worship + religion=muslim
//     dalam radius — paling lengkap, termasuk masjid yang namanya tidak memuat kata "masjid".
//  2. Cadangan bila semua server Overpass gagal: Photon (komoot), pencarian nama "masjid",
//     "musholla", dst. di dalam kotak wilayah. Hanya menemukan tempat yang namanya memuat kata itu,
//     jadi hasilnya ditandai `complete: false`.
// Privasi: klien hanya mengirim petak wilayah (koordinat dibulatkan 0,01° ≈ 1,1 km). Jarak persis
// dihitung di perangkat. Hasil per petak di-cache (masjid jarang berpindah) agar layanan OSM yang
// dikelola sukarelawan tidak dibebani permintaan berulang.
import { cached, rateLimit } from './cache.js';
import { HttpError } from './http.js';

const UA = 'iMuslim/2.2 (+https://imuslim-seven.vercel.app; masjid terdekat)';
export const OVERPASS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];
const PHOTON = 'https://photon.komoot.io/api/';
const PHOTON_TERMS = ['masjid', 'musholla', 'mushola', 'musala', 'surau', 'langgar'];
export const RADII = [3, 8]; // km
const MAX_RESULTS = 150;
const DEADLINE_MS = 22000;

export function masjidConfig(env = process.env) {
  return {
    redisUrl: env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '',
    redisToken: env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '',
  };
}

const round2 = (n) => Math.round(n * 100) / 100;

/** ?lat=&lon=&r= → petak (dibulatkan 0,01°) + radius yang diizinkan. */
export function validateMasjidParams(url) {
  const p = url.searchParams;
  const lat = Number(p.get('lat'));
  const lon = Number(p.get('lon'));
  if (!p.get('lat') || !p.get('lon') || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) {
    throw new HttpError(400, 'Koordinat tidak valid');
  }
  const r = Number(p.get('r') ?? 3);
  return { lat: round2(lat), lon: round2(lon), radius: RADII.includes(r) ? r : 3 };
}

// ---------- Pemetaan ----------
const MUSALA = /\b(mus[h]?all?a|mus[h]?ol+a|musal+a|surau|langgar)\b/i;
const MASJID = /\b(masjid|mesjid|mosque|jami'?)\b/i;
const ISLAMIC = new RegExp(`${MUSALA.source}|${MASJID.source}`, 'i');

/** 'masjid' | 'musala' | null (tidak diketahui dari data). */
export function kindOf(name, tags = {}) {
  const pow = String(tags.place_of_worship ?? '').toLowerCase();
  if (MUSALA.test(pow) || pow === 'prayer_room' || MUSALA.test(name ?? '')) return 'musala';
  if (MASJID.test(name ?? '') || tags.building === 'mosque' || pow === 'mosque') return 'masjid';
  return null;
}

const clean = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '');

function joinAddress(parts) {
  return [...new Set(parts.map((p) => clean(p, 80)).filter(Boolean))].join(', ').slice(0, 140);
}

function haversineM(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(a)));
}

const validPoint = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

/** Respons Overpass (out center tags) → daftar ringkas. Melempar bila bentuknya tidak dikenali. */
export function mapOverpass(json) {
  if (!json || !Array.isArray(json.elements)) throw new Error('Respons Overpass tidak valid');
  const out = [];
  for (const e of json.elements) {
    if (!e || !['node', 'way', 'relation'].includes(e.type) || !Number.isInteger(e.id)) continue;
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    const tags = e.tags ?? {};
    if (!validPoint(lat, lon) || tags.religion !== 'muslim') continue;
    const name = clean(tags.name || tags['name:id'] || '', 100);
    out.push({
      id: `${e.type[0]}${e.id}`,
      name,
      kind: kindOf(name, tags),
      lat: Math.round(lat * 1e6) / 1e6,
      lon: Math.round(lon * 1e6) / 1e6,
      address: clean(tags['addr:full'], 140) || joinAddress([[tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' '), tags['addr:suburb'], tags['addr:city']]),
    });
  }
  return out;
}

/** Respons Photon (GeoJSON) → daftar ringkas; hanya tempat ibadah yang namanya jelas Islami. */
export function mapPhoton(json) {
  if (!json || !Array.isArray(json.features)) throw new Error('Respons Photon tidak valid');
  const out = [];
  for (const f of json.features) {
    const p = f?.properties ?? {};
    const [lon, lat] = f?.geometry?.coordinates ?? [];
    const type = String(p.osm_type ?? '').toLowerCase();
    if (!['n', 'w', 'r'].includes(type) || !Number.isInteger(p.osm_id) || !validPoint(lat, lon)) continue;
    if (p.osm_key !== 'amenity' || p.osm_value !== 'place_of_worship') continue;
    const name = clean(p.name, 100);
    if (!ISLAMIC.test(name)) continue;
    out.push({
      id: `${type}${p.osm_id}`,
      name,
      kind: kindOf(name),
      lat: Math.round(lat * 1e6) / 1e6,
      lon: Math.round(lon * 1e6) / 1e6,
      address: joinAddress([[p.street, p.housenumber].filter(Boolean).join(' '), p.district, p.city]),
    });
  }
  return out;
}

/** Gabungkan (tanpa duplikat), urutkan dari pusat petak, batasi jumlah & radius. */
export function nearestFirst(list, center, radiusKm) {
  const seen = new Set();
  return list
    .filter((m) => !seen.has(m.id) && seen.add(m.id))
    .map((m) => ({ m, d: haversineM(center.lat, center.lon, m.lat, m.lon) }))
    .filter((x) => x.d <= radiusKm * 1000 + 800) // + jarak pusat petak ke sudutnya
    .sort((a, b) => a.d - b.d)
    .slice(0, MAX_RESULTS)
    .map((x) => x.m);
}

// ---------- Sumber ----------
async function overpass({ lat, lon, radius }, fetchImpl, deadline) {
  const query = `[out:json][timeout:15];nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${radius * 1000 + 800},${lat},${lon});out center tags qt;`;
  const errors = [];
  for (const endpoint of OVERPASS) {
    const left = deadline - Date.now();
    if (left < 3000) break;
    try {
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        body: new URLSearchParams({ data: query }),
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(Math.min(10000, left)),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // Server yang sibuk/rusak kadang menjawab 200 berisi halaman HTML galat.
      const json = await res.json().catch(() => {
        throw new Error('bukan JSON');
      });
      return mapOverpass(json);
    } catch (error) {
      errors.push(`${new URL(endpoint).host}: ${error?.message ?? error}`);
    }
  }
  throw new Error(`Overpass gagal (${errors.join('; ')})`);
}

async function photon({ lat, lon, radius }, fetchImpl, deadline) {
  const dLat = (radius + 0.8) / 111.32;
  const dLon = dLat / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat].map((n) => n.toFixed(4)).join(',');
  const all = [];
  let ok = 0;
  for (const q of PHOTON_TERMS) {
    if (deadline - Date.now() < 2000) break;
    const url = `${PHOTON}?${new URLSearchParams({ q, lat, lon, limit: '50', bbox, osm_tag: 'amenity:place_of_worship' })}`;
    try {
      const res = await fetchImpl(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      all.push(...mapPhoton(await res.json()));
      ok += 1;
    } catch {
      /* satu kata kunci gagal tidak menggagalkan yang lain */
    }
  }
  if (!ok) throw new Error('Photon gagal');
  return all;
}

/** Masjid & musala di sekitar petak. Melempar HttpError 502 (code 'upstream') bila semua sumber gagal. */
export async function nearbyMosques(params, { fetchImpl = fetch, c = masjidConfig(), now = Date.now } = {}) {
  const { lat, lon, radius } = params;
  const key = `masjid:v1:${lat.toFixed(2)}:${lon.toFixed(2)}:${radius}`;
  return cached(
    key,
    30 * 86400,
    async () => {
      const deadline = now() + DEADLINE_MS;
      let source = 'overpass';
      let list;
      try {
        list = await overpass(params, fetchImpl, deadline);
      } catch (overpassError) {
        try {
          list = await photon(params, fetchImpl, deadline);
          source = 'photon';
        } catch {
          console.error('[masjid]', overpassError.message);
          const err = new HttpError(502, 'Data masjid dari OpenStreetMap sedang tidak dapat diambil. Coba lagi beberapa saat lagi.');
          err.code = 'upstream';
          throw err;
        }
      }
      return { mosques: nearestFirst(list, { lat, lon }, radius), source, complete: source === 'overpass', cell: { lat, lon }, radius, fetchedAt: new Date(now()).toISOString() };
    },
    c,
    // Data Overpass lengkap disimpan 30 hari; hasil cadangan Photon hanya 2 hari agar segera
    // diganti data lengkap saat Overpass pulih.
    { ttlOf: (v) => (v.complete ? 30 * 86400 : 2 * 86400) },
  );
}

export async function masjidRateLimit(request, c = masjidConfig()) {
  if (await rateLimit(request, 'masjid', 30, c)) throw new HttpError(429, 'Terlalu banyak permintaan, coba lagi sebentar');
}
