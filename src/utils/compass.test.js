import { describe, expect, it } from 'vitest';
import { createJumpDetector, readingFromEvent, readingFromNative, readingProblem, smoothHeading, unwrapRotation } from './compass.js';

/**
 * Arah bagian atas layar dari matriks rotasi W3C R = Rz(α)·Rx(β)·Ry(γ) (kerangka bumi: x timur,
 * y utara, z atas). Dipakai untuk membuktikan bahwa 360 − α benar selama |β| < 90° — dan salah 180°
 * bila ponsel dimiringkan melewati tegak.
 */
// Sumbu y perangkat tidak dipengaruhi γ, karena rotasi γ dilakukan terakhir pada sumbu y itu sendiri.
function topHeading(alpha, beta) {
  const r = Math.PI / 180;
  const [a, b] = [alpha * r, beta * r];
  const east = -Math.sin(a) * Math.cos(b);
  const north = Math.cos(a) * Math.cos(b);
  return ((Math.atan2(east, north) / r) % 360 + 360) % 360;
}

describe('pembacaan kompas', () => {
  it('event absolut: 360 − α = arah atas layar untuk kemiringan wajar', () => {
    for (const [alpha, beta, gamma] of [
      [0, 0, 0],
      [65, 20, -15],
      [295, -40, 30],
      [180, 44, 44],
    ]) {
      const r = readingFromEvent({ absolute: true, alpha, beta, gamma });
      expect(r.heading).toBeCloseTo(topHeading(alpha, beta), 6);
      expect(readingProblem(r)).toBeNull();
    }
  });

  it('melewati posisi tegak, rumus meleset 180° → ditandai "tilt", tidak dipakai', () => {
    const r = readingFromEvent({ absolute: true, alpha: 60, beta: 120, gamma: 0 });
    expect(Math.abs(((r.heading - topHeading(60, 120) + 540) % 360) - 180)).toBeCloseTo(180, 6);
    expect(readingProblem(r)).toBe('tilt');
    expect(readingProblem(readingFromEvent({ absolute: true, alpha: 60, beta: 10, gamma: 70 }))).toBe('tilt');
  });

  it('event relatif (bukan utara) ditolak; layar lanskap ditolak', () => {
    expect(readingFromEvent({ absolute: false, alpha: 90 })).toBeNull();
    expect(readingFromEvent({})).toBeNull();
    expect(readingProblem(readingFromEvent({ absolute: true, alpha: 0, beta: 0, gamma: 0 }), { screenAngle: 90 })).toBe('landscape');
  });

  it('iOS: heading magnetik + akurasi; belum terkalibrasi (−1) atau > 25° → "calibrate"', () => {
    expect(readingFromEvent({ webkitCompassHeading: 90, webkitCompassAccuracy: 10, beta: 5, gamma: 0 })).toMatchObject({ heading: 90, accuracy: 10, source: 'ios' });
    expect(readingProblem(readingFromEvent({ webkitCompassHeading: 90, webkitCompassAccuracy: 10, beta: 5, gamma: 0 }))).toBeNull();
    expect(readingProblem(readingFromEvent({ webkitCompassHeading: 90, webkitCompassAccuracy: -1, beta: 0, gamma: 0 }))).toBe('calibrate');
    expect(readingProblem(readingFromEvent({ webkitCompassHeading: 90, webkitCompassAccuracy: 40, beta: 0, gamma: 0 }))).toBe('calibrate');
  });

  it('Android native: status kalibrasi sistem rendah → "calibrate"', () => {
    const ok = readingFromNative({ heading: 300, accuracy: 8, status: 3, pitch: -10, roll: 5 });
    expect(readingProblem(ok)).toBeNull();
    expect(readingProblem(readingFromNative({ heading: 300, accuracy: -1, status: 1, pitch: 0, roll: 0 }))).toBe('calibrate');
    expect(readingProblem(readingFromNative({ heading: 300, accuracy: 40, status: 3, pitch: 0, roll: 0 }))).toBe('calibrate');
    expect(readingProblem(readingFromNative({ heading: 300, accuracy: 5, status: 3, pitch: -70, roll: 0 }))).toBe('tilt');
    expect(readingFromNative({ heading: Number.NaN })).toBeNull();
  });

  it('penghalusan & rotasi tampilan lewat 0° mengambil jalur terpendek', () => {
    expect(smoothHeading(350, 10, 0.5)).toBeCloseTo(0, 6);
    expect(smoothHeading(null, 42)).toBe(42);
    expect(unwrapRotation(-359, -1)).toBe(-361); // 1° → 359° visual: geser −2°, bukan +358°
    expect(unwrapRotation(10, 350)).toBe(-10);
  });

  it('lonjakan arah berulang (gangguan magnet) terdeteksi; putaran wajar tidak', () => {
    const smooth = createJumpDetector();
    let unstable = false;
    for (let i = 0; i < 40; i++) unstable = smooth(i * 3, i * 50);
    expect(unstable).toBe(false);
    const noisy = createJumpDetector();
    const seq = [10, 80, 15, 90, 20, 95];
    seq.forEach((h, i) => (unstable = noisy(h, i * 50)));
    expect(unstable).toBe(true);
  });
});
