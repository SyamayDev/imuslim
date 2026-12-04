// Arah kiblat dihitung lokal: bearing lingkaran besar (great-circle initial bearing)
// dari posisi pengguna ke Ka'bah, relatif terhadap utara sejati.

import { bearingDeg, distanceKm } from './geo.js';

export const KAABA = { lat: 21.422487, lon: 39.826206 };

export function isValidCoordinate(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

/** Bearing awal (derajat 0–360, searah jarum jam dari utara sejati). */
export function qiblaBearing(lat, lon) {
  return bearingDeg(lat, lon, KAABA.lat, KAABA.lon);
}

/** Jarak lingkaran besar (haversine) ke Ka'bah dalam km. */
export function distanceToKaaba(lat, lon) {
  return distanceKm(lat, lon, KAABA.lat, KAABA.lon);
}

const POINTS = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];
export function cardinalName(deg) {
  return POINTS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

/** Selisih sudut bertanda terkecil (−180..180). */
export function angleDiff(a, b) {
  return ((((a - b) % 360) + 540) % 360) - 180;
}

/**
 * Ambil heading kompas (derajat dari utara, searah jarum jam) dari event orientasi.
 * Mengembalikan null bila sensor tidak memberi arah absolut.
 */
export function headingFromEvent(event, screenAngle = 0) {
  if (typeof event?.webkitCompassHeading === 'number' && Number.isFinite(event.webkitCompassHeading)) {
    // iOS: sudah heading magnetik searah jarum jam.
    return (event.webkitCompassHeading + screenAngle + 360) % 360;
  }
  if (event?.absolute === true && typeof event.alpha === 'number' && Number.isFinite(event.alpha)) {
    // alpha berlawanan arah jarum jam; konversi ke heading searah jarum jam.
    return (360 - event.alpha + screenAngle + 360) % 360;
  }
  return null;
}
