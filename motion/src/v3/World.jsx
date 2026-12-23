// Lapisan "dunia" video v3: langit yang mengikuti jam dunia, matahari/bulan/bintang, siluet
// kubah & menara di cakrawala, kisi khatam, dan debu cahaya. Digambar SEKALI di bawah semua
// adegan (lihat V3Cut) sehingga langit mengalir tanpa putus di setiap potongan.
import { useMemo } from 'react';
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { GoldDust } from '../components/Atmosphere.jsx';
import { Lattice } from '../components/Ornaments.jsx';
import { C, mix, rgba } from '../lib/theme.js';
import { clockAt, skyAt } from './sky.js';
import { SKYLINE } from './timeline.js';

function Stars({ amount, width, height, u }) {
  const frame = useCurrentFrame();
  const stars = useMemo(
    () =>
      Array.from({ length: 150 }, (_, i) => ({
        x: random(`st-x-${i}`),
        y: random(`st-y-${i}`) ** 1.4 * 0.72,
        s: 0.8 + random(`st-s-${i}`) ** 3 * 2.6,
        ph: random(`st-p-${i}`) * Math.PI * 2,
      })),
    [],
  );
  if (amount <= 0.01) return null;
  return (
    <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
      {stars.map((s, i) => (
        // kelap-kelip sangat halus (±15%) — bukan kedipan
        <circle key={i} cx={s.x * width} cy={s.y * height} r={s.s * u} fill="#fff6dc" opacity={amount * (0.55 + 0.15 * Math.sin(frame * 0.03 + s.ph))} />
      ))}
    </svg>
  );
}

/**
 * Bulan purnama: Kamis 24 Desember 2026 = 15 Rajab 1448 H (Ayyamul Bidh), purnama pukul 08.28 WIB
 * (algoritma fase bulan Meeus). Matahari terbit di kiri (timur) dan terbenam di kanan (barat), maka
 * menjelang Subuh bulan berada di barat (kanan) dan perlahan turun, sedangkan selepas Maghrib bulan
 * terbit di timur (kiri) lalu naik. Posisinya dijaga di pita atas agar tidak menimpa teks & ponsel.
 */
function Moon({ min, amount, width, height, u, landscape }) {
  if (amount <= 0.01) return null;
  const dusk = min > 12 * 60;
  // [x, y awal, y akhir] sebagai pecahan layar
  const [x, y0, y1] = landscape ? (dusk ? [0.535, 0.14, 0.09] : [0.92, 0.085, 0.12]) : dusk ? [0.12, 0.115, 0.09] : [0.86, 0.075, 0.1];
  const span = dusk ? [18 * 60 + 20, 20 * 60] : [3 * 60 + 20, 5 * 60 + 40];
  const t = interpolate(min, span, [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
  const R = (landscape ? 36 : 38) * u;
  const cx = x * width;
  const cy = (y0 + (y1 - y0) * t) * height;
  return (
    <svg width={R * 8} height={R * 8} viewBox="-4 -4 8 8" style={{ position: 'absolute', left: cx - R * 4, top: cy - R * 4, opacity: amount, overflow: 'visible' }}>
      <defs>
        <radialGradient id="v3-moon-halo">
          <stop offset="0.25" stopColor={C.goldPale} stopOpacity="0.2" />
          <stop offset="0.5" stopColor={C.goldPale} stopOpacity="0.06" />
          <stop offset="1" stopColor={C.goldPale} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="v3-moon-disc" cx="0.45" cy="0.42" r="0.62">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset="0.7" stopColor="#f5ecd3" />
          <stop offset="1" stopColor="#e0d0a8" />
        </radialGradient>
      </defs>
      <circle r="4" fill="url(#v3-moon-halo)" />
      <circle r="1" fill="url(#v3-moon-disc)" />
      {/* bercak maria samar, sengaja tidak simetris */}
      <g fill="#b3a078" opacity="0.2">
        <ellipse cx="-0.46" cy="0.02" rx="0.24" ry="0.4" transform="rotate(14 -0.46 0.02)" />
        <ellipse cx="-0.18" cy="-0.42" rx="0.26" ry="0.17" />
        <ellipse cx="0.2" cy="-0.16" rx="0.2" ry="0.15" />
        <ellipse cx="0.36" cy="0.12" rx="0.17" ry="0.13" />
        <ellipse cx="0.66" cy="-0.28" rx="0.09" ry="0.08" />
        <ellipse cx="-0.12" cy="0.5" rx="0.15" ry="0.09" />
      </g>
    </svg>
  );
}

/** Siluet kubah & menara (tanpa makhluk bernyawa). amount 0..1 menaik dari bawah. */
function Skyline({ width, height, color, amount, u, landscape }) {
  if (amount <= 0.01) return null;
  const s = (landscape ? 0.8 : 1) * u;
  const y = height + (1 - amount) * 260 * s;
  const cx = width * 0.5;
  const base = 150 * s;
  const dome = (x, w, h) => `M${x - w / 2} ${y - base} C${x - w / 2} ${y - base - h} ${x + w / 2} ${y - base - h} ${x + w / 2} ${y - base} Z`;
  const minaret = (x, h, w) => `M${x - w / 2} ${y} V${y - h} L${x} ${y - h - 40 * s} L${x + w / 2} ${y - h} V${y} Z`;
  const spread = landscape ? 1.7 : 1;
  // puncak kubah: Bézier kubik dengan kedua titik kendali setinggi h memuncak di 0,75·h (bukan h);
  // tiang alem berpangkal di sana (sedikit masuk ke kubah agar tak ada celah)
  const apex = y - base - 0.75 * 250 * s;
  return (
    <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
      <path d={`M0 ${y - base} H${width} V${height} H0Z`} fill={color} />
      <path d={dome(cx, 320 * s, 250 * s)} fill={color} />
      <rect x={cx - 3 * s} y={apex - 64 * s} width={6 * s} height={68 * s} fill={color} />
      <path d={dome(cx - 270 * s * spread, 160 * s, 120 * s)} fill={color} />
      <path d={dome(cx + 270 * s * spread, 160 * s, 120 * s)} fill={color} />
      <path d={minaret(cx - 460 * s * spread, 420 * s, 38 * s)} fill={color} />
      <path d={minaret(cx + 460 * s * spread, 420 * s, 38 * s)} fill={color} />
      {landscape && (
        <>
          <path d={dome(cx - 760 * s, 220 * s, 150 * s)} fill={color} />
          <path d={dome(cx + 760 * s, 220 * s, 150 * s)} fill={color} />
        </>
      )}
    </svg>
  );
}

export function World() {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const u = Math.min(width, height) / 1080;
  const landscape = width > height * 1.2;
  const min = clockAt(frame);
  const sky = skyAt(min);
  const skyline = interpolate(frame, SKYLINE.map(([f]) => f), SKYLINE.map(([, v]) => v), { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const sunR = 92 * u;
  const sx = sky.sun.x * width;
  const sy = sky.sun.y * height;
  const sunCore = mix('#fff7e2', '#ffb36b', Math.min(1, sky.sun.warm * 1.2));
  const night = 1 - sky.light;
  const silhouette = mix(mix(sky.bottom, '#04100b', 0.72), '#0b2a20', 0.25 * sky.light);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 56%, ${sky.bottom} 100%)` }} />
      {/* cahaya cakrawala fajar/senja */}
      <AbsoluteFill style={{ background: `radial-gradient(90% 45% at 50% 100%, ${rgba('#ffb27a', 0.55 * sky.glow)}, transparent 70%)` }} />
      <Stars amount={sky.stars} width={width} height={height} u={u} />
      <Moon min={min} amount={sky.moon} width={width} height={height} u={u} landscape={landscape} />
      {/* matahari */}
      {sky.sun.amount > 0.01 && (
        <>
          <div
            style={{
              position: 'absolute',
              left: sx - sunR * 4,
              top: sy - sunR * 4,
              width: sunR * 8,
              height: sunR * 8,
              borderRadius: '50%',
              opacity: sky.sun.amount * 0.9,
              background: `radial-gradient(circle, ${rgba('#fff2cf', 0.5)} 0%, ${rgba('#ffd89a', 0.18)} 30%, transparent 62%)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: sx - sunR,
              top: sy - sunR,
              width: sunR * 2,
              height: sunR * 2,
              borderRadius: '50%',
              opacity: sky.sun.amount,
              background: `radial-gradient(circle, #fffdf3 0%, ${sunCore} 55%, ${rgba(sunCore, 0)} 72%)`,
            }}
          />
        </>
      )}
      <Lattice progress={1} tile={170 * u} strokeWidth={1 * u} opacity={0.05 + 0.05 * night} stroke={sky.light > 0.5 ? C.goldDeep : C.gold} />
      <Skyline width={width} height={height} color={silhouette} amount={skyline} u={u} landscape={landscape} />
      <GoldDust count={70} seed="world" rise={0.14} opacity={0.25 + 0.6 * night} />
    </AbsoluteFill>
  );
}

/** Token warna per tema adegan. */
export function themeOf(theme) {
  if (theme === 'light') {
    return {
      dark: false,
      ink: '#0A3F30',
      body: '#2c3a34',
      sub: '#4a5852',
      eyebrow: '#6b4a0f',
      accent: '#0F5A44',
      card: rgba('#FFFDF8', 0.94),
      cardBorder: rgba(C.gold, 0.5),
      chipIconBg: `linear-gradient(145deg, ${C.goldPale}, ${C.gold})`,
      shadow: '0 2px 18px rgba(255,250,235,.9)',
      lift: 'rgba(40,52,46,.28)',
    };
  }
  return {
    dark: true,
    ink: C.ivoryWarm,
    body: rgba(C.ivoryWarm, 0.92),
    sub: rgba(C.ivoryWarm, 0.8),
    eyebrow: C.goldLight,
    accent: C.goldPale,
    card: rgba('#04100c', 0.9),
    cardBorder: rgba(C.goldLight, 0.55),
    chipIconBg: `linear-gradient(145deg, ${C.goldPale}, ${C.gold})`,
    shadow: '0 4px 24px rgba(0,0,0,.55)',
    lift: 'rgba(0,0,0,.7)',
  };
}
