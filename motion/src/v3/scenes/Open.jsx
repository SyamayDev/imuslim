// Pembuka v3: titik cahaya → bintang delapan → angka "3" (Fraunces asli) → hentakan emas →
// lockup iMuslim → "Apa saja yang baru?". Lalu "3" mengecil menjadi bintang fajar dan hari dimulai.
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Bloom, GoldDust, LightRays } from '../../components/Atmosphere.jsx';
import { Mark, Wordmark } from '../../components/Brand.jsx';
import { Rosette } from '../../components/Ornaments.jsx';
import { FadeText, KineticWords } from '../../components/UI.jsx';
import v3 from '../../data/v3.json';
import { ease, prog, tw } from '../../lib/motion.js';
import { C, F, rgba } from '../../lib/theme.js';
import { clockAt, fmtClock } from '../sky.js';
import { useStage } from '../stage.js';
import { Three, THREE_ASPECT } from '../Three.jsx';
import { Title } from '../ui.jsx';

/** Posisi bintang fajar (tujuan "3" mengecil & titik awal adegan berikut). */
export function dawnStar(width, height, landscape) {
  return landscape ? [width * 0.82, height * 0.2] : [width * 0.8, height * 0.255];
}

export function V3Open() {
  const frame = useCurrentFrame();
  const { width, height, u, landscape, safeTop } = useStage();
  const hit = 144;
  // titik cahaya sudah terlihat sejak frame 0 (detik pertama reel tidak gelap), lalu menjadi bintang
  const point = (0.6 + 0.4 * prog(frame, 0, 12)) * (1 - prog(frame, 12, 46));
  // bintang delapan tergambar, lalu garisnya "mengalir" menjadi angka 3: goresan bintang ditarik
  // dari pangkalnya sementara goresan angka 3 tergambar (tanpa bentuk antara yang kusut)
  const starDraw = prog(frame, 3, 58, ease.glide);
  const starRetract = prog(frame, 64, 104, ease.glide);
  const threeDraw = prog(frame, 70, 130, ease.glide);
  const fill = prog(frame, hit, hit + 10, ease.silk);
  const build = prog(frame, 96, hit, ease.dive);
  const burst = prog(frame, hit, hit + 60, ease.silk) * (1 - prog(frame, hit + 40, hit + 140, ease.glide));
  const glint = tw(frame, [hit + 2, hit + 56], [-0.2, 1.3], ease.glide);
  const exit = prog(frame, 250, 288, ease.glide);
  // ukuran & posisi angka
  const h3 = landscape ? height * 0.62 : height * 0.34;
  const w3 = h3 * THREE_ASPECT;
  const c3 = landscape ? [width * 0.67, height * 0.5] : [width * 0.5, height * 0.52];
  const [sx, sy] = dawnStar(width, height, landscape);
  const k = 1 - exit * 0.94;
  const cx = c3[0] + (sx - c3[0]) * exit;
  const cy = c3[1] + (sy - c3[1]) * exit;
  const lockOp = prog(frame, hit + 12, hit + 44) * (1 - prog(frame, 248, 270, ease.glide));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(60% 45% at ${(c3[0] / width) * 100}% ${(c3[1] / height) * 100}%, ${rgba(C.hero, 0.55 * (0.4 + build))}, transparent 70%)`, opacity: 1 - exit }} />
      <div style={{ opacity: (0.18 + 0.2 * build) * (1 - exit) }}>
        <Rosette cx={c3[0]} cy={c3[1]} R={h3 * 0.78} draw={prog(frame, 20, 150, ease.glide)} rotate={frame * 0.08} strokeWidth={1.4 * u} glow={0} dotted={false} />
      </div>
      <LightRays x={(c3[0] / width) * 100} y={(c3[1] / height) * 100} spread={60} intensity={(build * 0.5 + burst * 0.9) * (1 - exit)} />
      <GoldDust count={110} seed="v3open" rise={0.2} burst={burst * 1.3} burstX={c3[0] / width} burstY={c3[1] / height} opacity={0.9} />
      {/* titik cahaya pertama */}
      <div style={{ position: 'absolute', left: c3[0] - 60 * u, top: c3[1] - 60 * u, width: 120 * u, height: 120 * u, borderRadius: '50%', opacity: point, background: `radial-gradient(circle, #fff 0%, ${C.goldLight} 30%, transparent 70%)` }} />
      {/* angka 3 */}
      <div style={{ position: 'absolute', left: cx - (w3 * k) / 2, top: cy - (h3 * k) / 2, width: w3 * k, height: h3 * k, opacity: frame < 3 ? 0 : 1 - prog(frame, 276, 288) }}>
        <div style={{ transform: `scale(${k})`, transformOrigin: '0 0', width: w3, height: h3 }}>
          {starRetract < 1 && (
            <div style={{ position: 'absolute', inset: 0, transform: `rotate(${(1 - starDraw) * -30 + starRetract * 20}deg) scale(${1 - starRetract * 0.12})` }}>
              <Three height={h3} morph={0} draw={starDraw} retract={starRetract} fill={0} glow={(6 + build * 10) * u} strokeWidth={6} tip={prog(frame, 3, 9) * (1 - prog(frame, 50, 60))} id="v3openstar" />
            </div>
          )}
          <Three height={h3} morph={1} draw={threeDraw} fill={fill} depth={14} glint={glint} glow={(6 + build * 16 + burst * 20) * u} strokeWidth={6} tip={prog(frame, 70, 78) * (1 - prog(frame, 122, 132))} id="v3open3" />
        </div>
      </div>
      <Bloom x={(cx / width) * 100} y={(cy / height) * 100} size={18 + burst * 18 + exit * 6} intensity={0.15 + burst * 0.6 + exit * 0.5} />
      {/* lockup iMuslim + pertanyaan */}
      {landscape ? (
        <div style={{ position: 'absolute', left: width * 0.09, top: height * 0.3, display: 'grid', gap: 34 * u, opacity: lockOp }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 * u }}>
            <Mark size={118 * u} depth={5} glint={tw(frame, [hit + 20, hit + 70], [-0.2, 1.3], ease.glide)} glow={6 * u} id="v3o-mk" />
            <Wordmark height={100 * u} reveal={prog(frame, hit + 20, hit + 60)} depth={3} id="v3o-wm" />
          </div>
          <KineticWords text="Apa saja yang baru?" start={170} stagger={5} wordStyle={{ fontFamily: F.display, fontWeight: 600, fontSize: 70 * u, color: C.goldPale }} />
          <FadeText start={184} style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 30 * u, letterSpacing: '0.16em', textTransform: 'uppercase', color: rgba(C.ivoryWarm, 0.8) }}>
            iMuslim versi 3
          </FadeText>
        </div>
      ) : (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, top: safeTop + 10 * u, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22 * u, opacity: lockOp }}>
            <Mark size={104 * u} depth={5} glint={tw(frame, [hit + 20, hit + 70], [-0.2, 1.3], ease.glide)} glow={6 * u} id="v3o-mk" />
            <Wordmark height={88 * u} reveal={prog(frame, hit + 20, hit + 60)} depth={3} id="v3o-wm" />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: height * 0.715, display: 'grid', justifyItems: 'center', gap: 16 * u, opacity: 1 - prog(frame, 250, 272, ease.glide) }}>
            <KineticWords text="Apa saja yang baru?" start={170} stagger={5} align="center" wordStyle={{ fontFamily: F.display, fontWeight: 600, fontSize: 76 * u, color: C.goldPale }} />
            <FadeText start={184} style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 28 * u, letterSpacing: '0.2em', textTransform: 'uppercase', color: rgba(C.ivoryWarm, 0.8) }}>
              iMuslim versi 3
            </FadeText>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
}

/** Bintang fajar yang berdenyut lembut (titik akhir angka 3). */
function MorningStar({ x, y, u, op = 1 }) {
  const frame = useCurrentFrame();
  const s = 1 + 0.06 * Math.sin(frame * 0.08);
  return (
    <div style={{ position: 'absolute', left: x - 70 * u, top: y - 70 * u, width: 140 * u, height: 140 * u, opacity: op, transform: `scale(${s})` }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle, #fffef6 0%, ${C.goldPale} 12%, ${rgba(C.goldLight, 0.35)} 30%, transparent 66%)` }} />
      <svg width={140 * u} height={140 * u} viewBox="-70 -70 140 140" style={{ position: 'absolute', inset: 0 }}>
        <path d="M0 -60 L5 -5 L60 0 L5 5 L0 60 L-5 5 L-60 0 L-5 -5Z" fill="#fffaf0" opacity="0.7" />
      </svg>
    </div>
  );
}

export function V3Dawn({ from }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape } = S;
  const [sx, sy] = dawnStar(width, height, landscape);
  const g = from + frame;
  const exit = prog(frame, 252, 284, ease.glide);
  const times = v3.day.order.filter(([, , k]) => ['imsak', 'subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'].includes(k));
  const trackW = landscape ? width * 0.5 : width - 160 * u;
  const trackX = landscape ? width * 0.065 : 80 * u;
  // lanskap: garis hari & labelnya di atas siluet kubah dan ujung menara (siluet penuh di adegan ini)
  const trackY = landscape ? height * 0.65 : height * 0.69;
  const toMin = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const span = [toMin('03:30'), toMin('20:00')];
  const xOf = (t) => trackX + ((toMin(t) - span[0]) / (span[1] - span[0])) * trackW;
  const now = clockAt(g);
  const nowX = trackX + ((now - span[0]) / (span[1] - span[0])) * trackW;
  const clockSize = landscape ? 210 : 230;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <MorningStar x={sx} y={sy} u={u} op={prog(frame, 0, 6)} />
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY, width: S.titleW }}>
        <Title theme="dark" eyebrow="Kamis · 24 Desember 2026" title="Satu hari bersama iMuslim." sub={`${v3.day.hijri} · jadwal sholat asli Kota Bekasi`} start={12} size={landscape ? 84 : 86} u={u} width={S.titleW} />
      </div>
      {/* jam besar */}
      <div style={{ position: 'absolute', left: landscape ? width * 0.58 : 0, right: landscape ? width * 0.04 : 0, top: landscape ? height * 0.34 : height * 0.43, textAlign: 'center', opacity: prog(frame, 40, 70) }}>
        <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: clockSize * u, lineHeight: 1, color: C.ivoryWarm, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', textShadow: `0 0 ${40 * u}px ${rgba(C.goldLight, 0.35)}` }}>{fmtClock(now)}</div>
        <div style={{ marginTop: 10 * u, fontFamily: F.ui, fontWeight: 700, fontSize: 28 * u, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.goldLight }}>menjelang Subuh</div>
      </div>
      {/* garis hari: waktu sholat asli */}
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <line x1={trackX} x2={trackX + trackW * prog(frame, 60, 120, ease.glide)} y1={trackY} y2={trackY} stroke={rgba(C.goldLight, 0.55)} strokeWidth={2 * u} strokeLinecap="round" />
        <circle cx={nowX} cy={trackY} r={9 * u} fill="#fff6dc" opacity={prog(frame, 70, 90)} style={{ filter: `drop-shadow(0 0 ${10 * u}px ${C.goldLight})` }} />
      </svg>
      {times.map(([name, t], i) => {
        const p = prog(frame, 80 + i * 10, 104 + i * 10, ease.land);
        const up = i % 2 === 0;
        return (
          <div key={name} style={{ position: 'absolute', left: xOf(t) - 80 * u, width: 160 * u, top: trackY + (up ? -88 * u : 18 * u), textAlign: 'center', opacity: p, transform: `translateY(${(1 - p) * (up ? 12 : -12) * u}px)` }}>
            {!up && <div style={{ width: 2 * u, height: 14 * u, margin: '0 auto', marginTop: -18 * u, background: rgba(C.goldLight, 0.7) }} />}
            <div style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 24 * u, color: rgba(C.ivoryWarm, 0.82) }}>{name}</div>
            <div style={{ fontFamily: F.ui, fontWeight: 800, fontSize: 30 * u, color: C.goldPale, fontVariantNumeric: 'tabular-nums' }}>{t.replace(':', '.')}</div>
            {up && <div style={{ width: 2 * u, height: 14 * u, margin: '4px auto 0', background: rgba(C.goldLight, 0.7) }} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
