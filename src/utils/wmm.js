// World Magnetic Model 2025 (WMM2025, NOAA NCEI & BGS) — hanya yang dibutuhkan kompas kiblat:
// deklinasi magnetik, yaitu selisih utara magnetik (yang dibaca kompas ponsel) terhadap utara
// sejati (acuan arah kiblat). Koefisien & model berstatus domain publik; berlaku 2025.0–2030.0.
// Diverifikasi terhadap 12 nilai uji resmi WMM2025 (src/utils/wmm.test.js).

export const WMM_EPOCH = 2025.0;
export const WMM_VALID_UNTIL = 2030.0;

// Koefisien Gauss g/h (nT) dan perubahan tahunannya (nT/tahun), per derajat n = 1..12, orde m = 0..n.
const G = [
  [-29351.8, -1410.8],
  [-2556.6, 2951.1, 1649.3],
  [1361.0, -2404.1, 1243.8, 453.6],
  [895.0, 799.5, 55.7, -281.1, 12.1],
  [-233.2, 368.9, 187.2, -138.7, -142.0, 20.9],
  [64.4, 63.8, 76.9, -115.7, -40.9, 14.9, -60.7],
  [79.5, -77.0, -8.8, 59.3, 15.8, 2.5, -11.1, 14.2],
  [23.2, 10.8, -17.5, 2.0, -21.7, 16.9, 15.0, -16.8, 0.9],
  [4.6, 7.8, 3.0, -0.2, -2.5, -13.1, 2.4, 8.6, -8.7, -12.9],
  [-1.3, -6.4, 0.2, 2.0, -1.0, -0.6, -0.9, 1.5, 0.9, -2.7, -3.9],
  [2.9, -1.5, -2.5, 2.4, -0.6, -0.1, -0.6, -0.1, 1.1, -1.0, -0.2, 2.6],
  [-2.0, -0.2, 0.3, 1.2, -1.3, 0.6, 0.6, 0.5, -0.1, -0.4, -0.2, -1.3, -0.7],
];
const H = [
  [0, 4545.4],
  [0, -3133.6, -815.1],
  [0, -56.6, 237.5, -549.5],
  [0, 278.6, -133.9, 212.0, -375.6],
  [0, 45.4, 220.2, -122.9, 43.0, 106.1],
  [0, -18.4, 16.8, 48.8, -59.8, 10.9, 72.7],
  [0, -48.9, -14.4, -1.0, 23.4, -7.4, -25.1, -2.3],
  [0, 7.1, -12.6, 11.4, -9.7, 12.7, 0.7, -5.2, 3.9],
  [0, -24.8, 12.2, 8.3, -3.3, -5.2, 7.2, -0.6, 0.8, 10.0],
  [0, 3.3, 0.0, 2.4, 5.3, -9.1, 0.4, -4.2, -3.8, 0.9, -9.1],
  [0, 0.0, 2.9, -0.6, 0.2, 0.5, -0.3, -1.2, -1.7, -2.9, -1.8, -2.3],
  [0, -1.3, 0.7, 1.0, -1.4, 0.0, 0.6, -0.1, 0.8, 0.1, -1.0, 0.1, 0.2],
];
const GDOT = [
  [12.0, 9.7],
  [-11.6, -5.2, -8.0],
  [-1.3, -4.2, 0.4, -15.6],
  [-1.6, -2.4, -6.0, 5.6, -7.0],
  [0.6, 1.4, 0.0, 0.6, 2.2, 0.9],
  [-0.2, -0.4, 0.9, 1.2, -0.9, 0.3, 0.9],
  [0.0, -0.1, -0.1, 0.5, -0.1, -0.8, -0.8, 0.8],
  [-0.1, 0.2, 0.0, 0.5, -0.1, 0.3, 0.2, 0.0, 0.2],
  [0.0, -0.1, 0.1, 0.3, -0.3, 0.0, 0.3, -0.1, 0.1, -0.1],
  [0.1, 0.0, 0.1, 0.1, 0.0, -0.3, 0.0, -0.1, -0.1, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, -0.1, 0.0, 0.0, -0.1, -0.1, -0.1, -0.1],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.1, 0.0, 0.0, 0.0, -0.1, 0.0, -0.1],
];
const HDOT = [
  [0, -21.5],
  [0, -27.7, -12.1],
  [0, 4.0, -0.3, -4.1],
  [0, -1.1, 4.1, 1.6, -4.4],
  [0, -0.5, 2.2, 0.4, 1.7, 1.9],
  [0, 0.3, -1.6, -0.4, 0.9, 0.7, 0.9],
  [0, 0.6, 0.5, -0.8, 0.0, -1.0, 0.6, -0.2],
  [0, -0.2, 0.5, -0.4, 0.4, -0.5, -0.6, 0.3, 0.2],
  [0, -0.3, 0.3, -0.3, 0.3, 0.2, -0.1, -0.2, 0.4, 0.1],
  [0, 0.0, 0.0, -0.2, 0.1, -0.1, 0.1, 0.0, -0.1, 0.2, 0.0],
  [0, 0.0, 0.1, 0.0, 0.1, 0.0, 0.0, 0.1, 0.0, 0.0, 0.0, 0.0],
  [0, 0.0, 0.0, -0.1, 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, -0.1],
];
const N_MAX = 12;
const A_WGS84 = 6378.137; // km
const B_WGS84 = 6356.7523142; // km
const R_REF = 6371.2; // km, jari-jari acuan model
const RAD = Math.PI / 180;

/** Tanggal → tahun desimal (UTC), mis. 1 Juli 2027 ≈ 2027,5. */
export function decimalYear(date = new Date()) {
  const y = date.getUTCFullYear();
  const start = Date.UTC(y, 0, 1);
  return y + (date.getTime() - start) / (Date.UTC(y + 1, 0, 1) - start);
}

/**
 * Komponen medan magnet bumi di titik geodetik (lintang/bujur WGS84, tinggi km di atas elipsoid).
 * Mengembalikan { x, y, z, h, f } dalam nT dan { declination, inclination } dalam derajat
 * (deklinasi positif = utara magnetik di timur utara sejati).
 */
export function geomagneticField(lat, lon, heightKm = 0, year = decimalYear()) {
  const t = year - WMM_EPOCH;
  // Geodetik → geosentris sferis.
  const phi = lat * RAD;
  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);
  const e2 = 1 - (B_WGS84 * B_WGS84) / (A_WGS84 * A_WGS84);
  const rc = A_WGS84 / Math.sqrt(1 - e2 * sinPhi * sinPhi); // jari-jari kelengkungan vertikal utama
  const p = (rc + heightKm) * cosPhi;
  const zc = (rc * (1 - e2) + heightKm) * sinPhi;
  const r = Math.hypot(p, zc);
  const phiC = Math.asin(zc / r); // lintang geosentris
  const lambda = lon * RAD;

  // Fungsi Legendre terasosiasi semi-ternormalisasi Schmidt P(n,m) & turunannya terhadap
  // kolintang θ, dengan cos θ = sin φ', sin θ = cos φ'.
  const ct = Math.sin(phiC);
  const st = Math.cos(phiC);
  const P = Array.from({ length: N_MAX + 1 }, () => new Float64Array(N_MAX + 1));
  const dP = Array.from({ length: N_MAX + 1 }, () => new Float64Array(N_MAX + 1));
  P[0][0] = 1;
  P[1][0] = ct;
  dP[1][0] = -st;
  P[1][1] = st;
  dP[1][1] = ct;
  for (let n = 2; n <= N_MAX; n++) {
    const k = Math.sqrt((2 * n - 1) / (2 * n));
    P[n][n] = k * st * P[n - 1][n - 1];
    dP[n][n] = k * (st * dP[n - 1][n - 1] + ct * P[n - 1][n - 1]);
  }
  for (let m = 0; m <= N_MAX; m++) {
    for (let n = Math.max(m + 1, 2); n <= N_MAX; n++) {
      const a = Math.sqrt(n * n - m * m);
      const b = Math.sqrt((n - 1) * (n - 1) - m * m);
      P[n][m] = ((2 * n - 1) * ct * P[n - 1][m] - b * P[n - 2][m]) / a;
      dP[n][m] = ((2 * n - 1) * (ct * dP[n - 1][m] - st * P[n - 1][m]) - b * dP[n - 2][m]) / a;
    }
  }

  // Penjumlahan harmonik sferis → komponen geosentris (utara X', timur Y', bawah Z').
  let xs = 0;
  let ys = 0;
  let zs = 0;
  const ratio = R_REF / r;
  let rn = ratio * ratio; // (a/r)^(n+2) dimulai dari n = 0
  for (let n = 1; n <= N_MAX; n++) {
    rn *= ratio;
    for (let m = 0; m <= n; m++) {
      const g = G[n - 1][m] + t * GDOT[n - 1][m];
      const h = H[n - 1][m] + t * HDOT[n - 1][m];
      const cm = Math.cos(m * lambda);
      const sm = Math.sin(m * lambda);
      xs += rn * (g * cm + h * sm) * dP[n][m];
      ys += rn * m * (g * sm - h * cm) * P[n][m];
      zs -= rn * (n + 1) * (g * cm + h * sm) * P[n][m];
    }
  }
  // Laporan WMM: X' = −Σ … dP/dφ'. Karena θ = 90° − φ', dP/dφ' = −dP/dθ → X' = Σ … dP/dθ.
  const xPrime = xs;
  const yPrime = st > 1e-12 ? ys / st : 0;
  const zPrime = zs;

  // Putar dari kerangka geosentris ke geodetik.
  const d = phiC - phi;
  const x = xPrime * Math.cos(d) - zPrime * Math.sin(d);
  const z = xPrime * Math.sin(d) + zPrime * Math.cos(d);
  const y = yPrime;
  const h = Math.hypot(x, y);
  return { x, y, z, h, f: Math.hypot(h, z), declination: Math.atan2(y, x) / RAD, inclination: Math.atan2(z, h) / RAD };
}

/**
 * Deklinasi magnetik (derajat) untuk koreksi kompas: arah sejati = arah magnetik + deklinasi.
 * null bila tanggal di luar masa berlaku model (koreksi tidak diterapkan, bukan ditebak).
 */
export function magneticDeclination(lat, lon, date = new Date()) {
  const year = decimalYear(date);
  if (year < WMM_EPOCH || year >= WMM_VALID_UNTIL) return null;
  return geomagneticField(lat, lon, 0, year).declination;
}
