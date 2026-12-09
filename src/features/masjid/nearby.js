// Helper murni halaman Masjid Terdekat & notifikasi adzan: jarak, arah, label, dan tautan rute.
// Rute dibuka di Google Maps / OpenStreetMap lewat URL publik (tanpa kunci API).
import { number } from '../../utils/format.js';
import { bearingDeg, distanceKm } from '../../utils/geo.js';

/** Tambah jarak (meter, garis lurus) & arah dari `here`, urut terdekat. */
export function rankMosques(list, here) {
  return list
    .map((m) => ({ ...m, distance: Math.round(distanceKm(here.lat, here.lon, m.lat, m.lon) * 1000), bearing: bearingDeg(here.lat, here.lon, m.lat, m.lon) }))
    .sort((a, b) => a.distance - b.distance);
}

export function formatDistance(meters) {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${number(meters / 1000, 1)} km`;
}

/** Perkiraan waktu jalan kaki dari jarak garis lurus (±4,8 km/jam). Rute sebenarnya bisa lebih jauh. */
export function walkMinutes(meters) {
  return Math.max(1, Math.round(meters / 80));
}

export const KIND_LABEL = { masjid: 'Masjid', musala: 'Musala' };

export function placeName(m) {
  if (m.name) return m.name;
  return m.kind === 'musala' ? 'Musala tanpa nama' : m.kind === 'masjid' ? 'Masjid tanpa nama' : 'Tempat sholat tanpa nama';
}

export function directionsUrl(m, mode = 'walking') {
  return `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}&travelmode=${mode === 'driving' ? 'driving' : 'walking'}`;
}

export function osmDirectionsUrl(here, m) {
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${here.lat},${here.lon};${m.lat},${m.lon}`;
}

/** Peta OpenStreetMap (embed resmi) yang memuat posisi Anda & masjid, dengan penanda di masjid. */
export function embedUrl(here, m) {
  const pad = 0.002;
  const box = [Math.min(here.lon, m.lon) - pad, Math.min(here.lat, m.lat) - pad, Math.max(here.lon, m.lon) + pad, Math.max(here.lat, m.lat) + pad].map((n) => n.toFixed(5));
  return `https://www.openstreetmap.org/export/embed.html?bbox=${box.join(',')}&layer=mapnik&marker=${m.lat},${m.lon}`;
}

export function mapsSearchUrl(here) {
  return `https://www.google.com/maps/search/masjid/@${here.lat},${here.lon},16z`;
}

/**
 * Data ringkas untuk notifikasi adzan (service worker / alarm Android), atau null bila pengguna
 * mematikannya atau belum ada masjid terdekat. Teksnya menyebut "lokasi tersimpan" karena
 * notifikasi tidak membaca lokasi baru.
 */
export function mosqueForNotification(state) {
  const m = state?.notify ? state.nearest : null;
  if (!m) return null;
  return {
    line: `Masjid terdekat dari lokasi terakhir Anda: ${placeName(m)} (${formatDistance(m.distance)})`,
    url: directionsUrl(m),
    name: placeName(m),
  };
}

/** Masjid terdekat (dalam radius) dalam bentuk yang disimpan untuk notifikasi, atau null. */
export function nearestSummary(list, here, radiusKm) {
  const m = rankMosques(list, here).find((x) => x.distance <= radiusKm * 1000);
  return m ? { id: m.id, name: m.name, kind: m.kind, lat: m.lat, lon: m.lon, distance: m.distance } : null;
}

/** Perpindahan (meter) yang dianggap "sudah pindah tempat" → daftar & notifikasi dihitung ulang. */
export const MOVE_THRESHOLD_M = 150;

export function movedMeters(a, b) {
  return Math.round(distanceKm(a.lat, a.lon, b.lat, b.lon) * 1000);
}
