// Masjid & musala terdekat lewat API iMuslim (api/masjid/terdekat), yang mengambil data
// OpenStreetMap dari Overpass (cadangan: Photon). Yang dikirim hanya petak wilayah — koordinat
// dibulatkan 0,01° (±1,1 km); jarak persis ke tiap masjid dihitung di perangkat.
import { PUSH_API } from '../../app/site.js';
import { assert, cachedRequest, DAY, fetchJson } from './client.js';

const ID = /^[nwr]\d{1,15}$/;
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const validPoint = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

export const cellOf = (lat, lon) => ({ lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 });

export function mapMosqueList(json) {
  assert(json && Array.isArray(json.mosques), 'Respons data masjid tidak valid');
  const mosques = [];
  for (const m of json.mosques) {
    if (!m || !ID.test(m.id) || !validPoint(m.lat, m.lon)) continue;
    mosques.push({ id: m.id, name: str(m.name, 100), kind: ['masjid', 'musala'].includes(m.kind) ? m.kind : null, lat: m.lat, lon: m.lon, address: str(m.address, 140) });
  }
  return { mosques, source: json.source === 'photon' ? 'photon' : 'overpass', complete: json.complete === true, radius: json.radius === 8 ? 8 : 3 };
}

/** Masjid di sekitar (lat, lon) dalam radius 3 atau 8 km. */
export function getNearbyMosques(lat, lon, { radius = 3, signal, force } = {}) {
  const cell = cellOf(lat, lon);
  const params = new URLSearchParams({ lat: cell.lat.toFixed(2), lon: cell.lon.toFixed(2), r: String(radius) });
  return cachedRequest({
    key: `masjid:${params}`,
    ttl: 3 * DAY,
    force,
    signal,
    load: (s) => fetchJson(`${PUSH_API}/masjid/terdekat/?${params}`, { signal: s, timeout: 30000, validate: mapMosqueList }),
  });
}
