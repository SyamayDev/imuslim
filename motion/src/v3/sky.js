// Langit sepanjang hari (fungsi murni dari menit-dalam-hari) untuk video v3.
// Warna dipilih untuk film (bukan data): bayangan zamrud tetap terasa di malam hari, siang terang
// bernuansa ivory seperti tema terang aplikasi, emas di sore & senja.
import { Easing, interpolate } from 'remotion';
import { mix } from '../lib/theme.js';
import { CLOCK } from './timeline.js';

const hm = (h, m = 0) => h * 60 + m;

// [menit, atas, tengah, bawah, bintang 0..1]
const KEYS = [
  [hm(0), '#03080a', '#061310', '#0a231c', 1],
  [hm(3, 30), '#03080b', '#071512', '#0c2a22', 1],
  [hm(4, 10), '#050b18', '#101a36', '#2a2a48', 0.85],
  [hm(4, 40), '#08122a', '#26284d', '#6e4c66', 0.6],
  [hm(5, 20), '#14264a', '#5d4f78', '#d58f86', 0.2],
  [hm(5, 50), '#2f5784', '#b98d97', '#f3c38f', 0],
  [hm(6, 30), '#6d9cc4', '#dcc9ad', '#f7e5bf', 0],
  [hm(8, 30), '#8bbbdc', '#d6e6e6', '#f6f0e2', 0],
  [hm(12, 0), '#79b6de', '#cbe6ee', '#f8f3e6', 0],
  // sore: langit atas sengaja tetap terang agar teks gelap terbaca (kontras ≥ 3:1 untuk teks besar)
  [hm(15, 0), '#a6c6dc', '#e7dfc8', '#f5e2b5', 0],
  [hm(16, 45), '#b9c6cf', '#efd0a4', '#f6cf92', 0],
  [hm(17, 40), '#d8bba4', '#eeb487', '#f4a865', 0],
  [hm(18, 9), '#2c2c57', '#a2516b', '#ef8a4f', 0.05],
  [hm(18, 40), '#131a37', '#3c2e57', '#7b4361', 0.4],
  [hm(19, 25), '#070e1c', '#0d1a28', '#1a2a36', 0.8],
  [hm(20, 30), '#040a0c', '#071512', '#0d3328', 1],
  [hm(24, 0), '#03080a', '#061310', '#0a231c', 1],
];

const SUNRISE = hm(5, 34); // jadwal Kota Bekasi 24-12-2026 (terbit)
const SUNSET = hm(18, 9); // maghrib

export function skyAt(min) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= min) i++;
  const [m0, a0, b0, c0, s0] = KEYS[i];
  const [m1, a1, b1, c1, s1] = KEYS[i + 1];
  const t = Easing.inOut(Easing.sin)(Math.max(0, Math.min(1, (min - m0) / (m1 - m0))));
  const top = mix(a0, a1, t);
  const mid = mix(b0, b1, t);
  const bottom = mix(c0, c1, t);
  const stars = s0 + (s1 - s0) * t;
  // matahari: busur dari terbit sampai maghrib
  const dayT = (min - SUNRISE) / (SUNSET - SUNRISE);
  const sunUp = interpolate(min, [SUNRISE - 30, SUNRISE + 10, SUNSET - 10, SUNSET + 14], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const sun = { t: dayT, x: 0.08 + 0.84 * dayT, y: 0.86 - Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI) * 0.62, amount: sunUp, warm: 1 - Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI) };
  // bulan purnama (15 Rajab): terbenam saat fajar, terbit selepas Maghrib — posisi di World.jsx
  const moonAmount = interpolate(min, [hm(5, 10), hm(5, 40), hm(18, 20), hm(18, 50)], [1, 0, 0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  // terang langit (0 gelap .. 1 siang) — untuk debu/partikel & kontras
  const light = interpolate(min, [hm(4, 40), hm(6, 10), hm(17, 30), hm(18, 40)], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  // cahaya cakrawala (fajar & senja)
  const glow = Math.max(
    interpolate(min, [hm(4, 20), hm(5, 30), hm(6, 30)], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(min, [hm(17, 10), hm(18, 5), hm(18, 50)], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
  );
  return { top, mid, bottom, stars, sun, moon: moonAmount, light, glow };
}

/** Menit-dalam-hari pada frame global (jam dunia). */
export function clockAt(frame) {
  return interpolate(
    frame,
    CLOCK.map(([f]) => f),
    CLOCK.map(([, m]) => m),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) },
  );
}

/** "HH.MM" gaya Indonesia. */
export function fmtClock(min) {
  const h = Math.floor(min / 60) % 24;
  const m = Math.floor(min % 60);
  return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
}
