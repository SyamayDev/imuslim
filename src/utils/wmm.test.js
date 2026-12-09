import { describe, expect, it } from 'vitest';
import { decimalYear, geomagneticField, magneticDeclination } from './wmm.js';

// "Test Values for WMM2025", NOAA NCEI (ncei.noaa.gov/sites/default/files/2025-02/WMM2025testvalues.pdf).
// [tahun, tinggi km, lintang, bujur, X nT, Y nT, Z nT, I°, D°]
const OFFICIAL = [
  [2025.0, 0, 80, 0, 6521.6, 145.9, 54791.5, 83.21, 1.28],
  [2025.0, 0, 0, 120, 39677.8, -109.6, -10580.2, -14.93, -0.16],
  [2025.0, 0, -80, 240, 6117.5, 15751.9, -52022.5, -72, 68.78],
  [2025.0, 100, 80, 0, 6216, 92.4, 52598.8, 83.26, 0.85],
  [2025.0, 100, 0, 120, 37688.6, -96.2, -10152.1, -15.08, -0.15],
  [2025.0, 100, -80, 240, 5907.6, 14780.3, -49540.7, -72.19, 68.21],
  [2027.5, 0, 80, 0, 6500.8, 294.5, 54869.4, 83.24, 2.59],
  [2027.5, 0, 0, 120, 39701.6, -167.4, -10381.8, -14.65, -0.24],
  [2027.5, 0, -80, 240, 6200.7, 15730.3, -51783.7, -71.92, 68.49],
  [2027.5, 100, 80, 0, 6196.7, 233.8, 52670.5, 83.29, 2.16],
  [2027.5, 100, 0, 120, 37711.5, -148.7, -9969.8, -14.81, -0.23],
  [2027.5, 100, -80, 240, 5984, 14760.1, -49317.7, -72.1, 67.93],
];

describe('World Magnetic Model 2025', () => {
  it.each(OFFICIAL)('nilai uji resmi %s, %s km, %s°, %s°', (year, h, lat, lon, X, Y, Z, I, D) => {
    const f = geomagneticField(lat, lon, h, year);
    // Nilai resmi dibulatkan 0,1 nT dan 0,01°.
    expect(Math.abs(f.x - X)).toBeLessThan(0.2);
    expect(Math.abs(f.y - Y)).toBeLessThan(0.2);
    expect(Math.abs(f.z - Z)).toBeLessThan(0.2);
    expect(Math.abs(f.inclination - I)).toBeLessThan(0.011);
    expect(Math.abs(f.declination - D)).toBeLessThan(0.011);
  });

  it('tahun desimal dari tanggal UTC', () => {
    expect(decimalYear(new Date(Date.UTC(2025, 0, 1)))).toBe(2025);
    expect(decimalYear(new Date(Date.UTC(2027, 6, 2, 12)))).toBeCloseTo(2027.5, 2);
  });

  it('di luar masa berlaku model → null (tidak ditebak)', () => {
    expect(magneticDeclination(-6.2, 106.8, new Date(Date.UTC(2024, 5, 1)))).toBeNull();
    expect(magneticDeclination(-6.2, 106.8, new Date(Date.UTC(2030, 0, 2)))).toBeNull();
    expect(Math.abs(magneticDeclination(-6.2, 106.8, new Date(Date.UTC(2026, 11, 4))))).toBeLessThan(5);
  });
});
