// Pembacaan kompas yang aman untuk arah kiblat. Prinsipnya: lebih baik mengatakan "belum dapat
// dipercaya" daripada menunjuk arah yang salah.
//  - Satu sumber per perangkat (event absolut ATAU heading iOS ATAU sensor native), tidak dicampur.
//  - Arah hanya dipakai bila ponsel tegak (portrait) & cukup mendatar: di luar itu rumus orientasi
//    bisa meleset jauh (hingga 180° saat ponsel dimiringkan melewati posisi tegak).
//  - Status kalibrasi dari sistem (iOS/Android) dan lonjakan arah mendadak (gangguan logam/magnet)
//    membuat arah ditandai tidak dapat dipercaya.
//  - Utara magnetik dikoreksi ke utara sejati dengan deklinasi WMM2025.
import { angleDiff } from './qibla.js';

/** Kemiringan maksimum dari posisi datar (derajat) agar arah masih dapat dipercaya. */
export const MAX_TILT = 45;
/** Akurasi arah (derajat) yang masih diterima bila sensor melaporkannya. */
export const MAX_ACCURACY = 25;

export const norm = (deg) => ((deg % 360) + 360) % 360;

/**
 * Event DeviceOrientation → { heading (magnetik, arah atas layar), accuracy, beta, gamma, source }
 * atau null bila event tidak memberi arah absolut.
 */
export function readingFromEvent(e) {
  if (typeof e?.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading)) {
    // iOS: heading magnetik bagian atas perangkat. webkitCompassAccuracy < 0 = belum terkalibrasi.
    const acc = Number(e.webkitCompassAccuracy);
    return { heading: norm(e.webkitCompassHeading), accuracy: Number.isFinite(acc) ? acc : null, beta: e.beta, gamma: e.gamma, source: 'ios' };
  }
  if (e?.absolute === true && typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
    // Konvensi W3C (Z-X'-Y''): arah bagian atas layar = −alpha, berlaku selama |beta| < 90°.
    return { heading: norm(360 - e.alpha), accuracy: null, beta: e.beta, gamma: e.gamma, source: 'absolute' };
  }
  return null;
}

/** Data sensor native Android (plugin Compass) → bentuk pembacaan yang sama. */
export function readingFromNative(d) {
  if (!d || !Number.isFinite(d.heading)) return null;
  const acc = Number(d.accuracy);
  const status = Number(d.status);
  return {
    heading: norm(d.heading),
    accuracy: Number.isFinite(acc) && acc >= 0 ? acc : null,
    // Android: 0 tidak dapat diandalkan · 1 rendah · 2 sedang · 3 tinggi.
    status: Number.isInteger(status) ? status : null,
    beta: d.pitch,
    gamma: d.roll,
    source: 'native',
  };
}

/**
 * Masalah yang membuat arah tidak dapat dipercaya, atau null bila aman:
 * 'landscape' · 'tilt' · 'calibrate'.
 */
export function readingProblem(r, { screenAngle = 0 } = {}) {
  if (r.source !== 'native' && norm(screenAngle) !== 0) return 'landscape';
  const beta = Number(r.beta);
  const gamma = Number(r.gamma);
  if ((Number.isFinite(beta) && Math.abs(beta) > MAX_TILT) || (Number.isFinite(gamma) && Math.abs(gamma) > MAX_TILT)) return 'tilt';
  if (r.source === 'ios' && (r.accuracy == null || r.accuracy < 0 || r.accuracy > MAX_ACCURACY)) return 'calibrate';
  if (r.source === 'native' && ((r.status != null && r.status <= 1) || (r.accuracy != null && r.accuracy > MAX_ACCURACY))) return 'calibrate';
  return null;
}

/** Penghalusan sudut melingkar (tidak rusak saat melewati 0°/360°). */
export function smoothHeading(prev, next, factor = 0.25) {
  if (prev == null) return next;
  return norm(prev + angleDiff(next, prev) * factor);
}

/** Rotasi tampilan kontinu: berubah lewat jalur terpendek (359° → 1° = +2°, bukan −358°). */
export function unwrapRotation(prevRotation, target) {
  return prevRotation + angleDiff(target, norm(prevRotation));
}

/**
 * Detektor gangguan: arah mentah yang melompat > `jump`° antarpembacaan beruntun lebih dari
 * `limit` kali dalam `windowMs` → tandai tidak stabil (logam, magnet, casing bermagnet).
 */
export function createJumpDetector({ jump = 35, limit = 3, windowMs = 2000 } = {}) {
  let prev = null;
  let jumps = [];
  return (heading, now) => {
    if (prev != null && Math.abs(angleDiff(heading, prev)) > jump) jumps.push(now);
    prev = heading;
    jumps = jumps.filter((t) => now - t < windowMs);
    return jumps.length >= limit;
  };
}
