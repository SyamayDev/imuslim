// Senja & malam: berbuka (notifikasi + doa berbuka asli) → "Sudah sholat Maghrib?" sampai dicentang
// → panduan sorotan untuk pengguna baru → rekap 12 hal baru → penutup "iMuslim 3" + QR.
import { BellRing, BookOpenCheck, CheckCheck, CircleDot, CircleHelp, Compass, Flame as FlameIcon, Library, ListChecks, MapPin, MonitorPlay, MoonStar, ScanLine, Smartphone, SunMoon } from 'lucide-react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { Bloom, GoldDust, LightRays } from '../../components/Atmosphere.jsx';
import { Mark, Wordmark } from '../../components/Brand.jsx';
import { Rosette } from '../../components/Ornaments.jsx';
import { FadeText, KineticWords } from '../../components/UI.jsx';
import qr from '../../data/qr.json';
import v3 from '../../data/v3.json';
import rects from '../../data/v3-rects.json';
import { ease, prog, tw } from '../../lib/motion.js';
import { CUES_V3 } from '../timeline.js';
import { C, F, rgba } from '../../lib/theme.js';
import { clockAt, fmtClock } from '../sky.js';
import { bigNotifAt, useStage } from '../stage.js';
import { Three, THREE_ASPECT } from '../Three.jsx';
import { BigNotif, Chip, DropIn, LockScreen, Notif, PhoneV3, Shot, SpotRing, Title } from '../ui.jsx';

const phoneTime = (g) => fmtClock(clockAt(g)).replace('.', ':');
const item = (time) => v3.reminders.items.find((i) => i.time === time);

/* ------------------------------------------------------------ berbuka */
export function V3Maghrib({ from, theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, phoneW, phoneTop } = S;
  const g = from + frame;
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const n = item('18:09');
  const doa = prog(frame, 136, 158, ease.glide);
  const big = bigNotifAt(S);
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px) scale(${tw(frame, [140, len], [1, 1.025], ease.glide)})`, transformOrigin: '50% 40%' }}>
        <PhoneV3 width={phoneW} shine={tw(frame, [0, 140], [0.1, 0.6])}>
          {({ screenW, k }) => (
            <>
              <LockScreen k={k} screenW={screenW} time={phoneTime(g)} top="#2a2a55" bottom="#c8664f">
                <DropIn at={24} k={k}>
                  <Notif k={k} width={360 * k} title={n.title} body={n.body} when="18.09" />
                </DropIn>
              </LockScreen>
              {doa > 0 && <Shot src="m-doa-berbuka" screenW={screenW} style={{ opacity: doa }} />}
            </>
          )}
        </PhoneV3>
      </div>
      <BigNotif at={40} out={126} k={big.k} x={big.x} y={big.y} title={n.title} body={n.body} when="18.09" />
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Waktunya berbuka." sub="Pengingat tepat waktu — doanya pun siap dibaca." u={u} width={S.titleW} size={S.titleSize} />
      </div>
      {landscape ? (
        <div style={{ position: 'absolute', left: S.chipX, top: height * 0.84, display: 'flex', gap: 16 * u }}>
          <Chip icon={BellRing} text="Pengingat sahur & berbuka" theme={theme} start={150} u={u} />
        </div>
      ) : (
        <Chip icon={BellRing} text="Pengingat sahur & berbuka" theme={theme} start={150} u={u} style={{ position: 'absolute', left: 40 * u, top: phoneTop + phoneW * 1.5 }} />
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ sudah sholat? */
export function V3Sudah({ from, theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, phoneW, phoneTop } = S;
  const g = from + frame;
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const n = item('18:39');
  const app = prog(frame, 104, 126, ease.glide);
  const row = rects['hariini-maghrib-tall'].maghrib;
  const scroll = tw(frame, [110, 170], [row.y - 760, row.y - 430], ease.glide);
  const screenW = phoneW * 0.93;
  const k = screenW / 390;
  const bezel = phoneW * 0.035;
  const ringBox = { x: px + bezel + (row.x - 8) * k, y: phoneTop + bezel + (row.y - scroll - 6) * k, w: (row.w + 16) * k, h: (row.h + 12) * k };
  const check = prog(frame, CUES_V3.sudahCheck, CUES_V3.sudahCheck + 22, ease.land);
  const big = bigNotifAt(S);
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px)` }}>
        <PhoneV3 width={phoneW} shine={tw(frame, [0, len], [0.1, 0.9])}>
          {({ screenW: sw, k: kk }) => (
            <>
              <LockScreen k={kk} screenW={sw} time={phoneTime(g)} top="#131a37" bottom="#4a3360">
                <DropIn at={18} k={kk}>
                  <Notif k={kk} width={360 * kk} title={n.title} body={n.body} when="18.39" />
                </DropIn>
              </LockScreen>
              {app > 0 && <Shot src="m-hariini-maghrib-tall" scroll={scroll} screenW={sw} style={{ opacity: app }} />}
            </>
          )}
        </PhoneV3>
      </div>
      <BigNotif at={30} out={102} k={big.k} x={big.x} y={big.y} title={n.title} body={n.body} when="18.39" />
      {frame >= 160 && <SpotRing box={ringBox} appear={prog(frame, 160, 176)} u={u} start={160} />}
      {check > 0 && (
        <div style={{ position: 'absolute', left: ringBox.x + ringBox.w + 14 * u, top: ringBox.y + ringBox.h / 2 - 34 * u, width: 68 * u, height: 68 * u, borderRadius: '50%', background: '#0F5A44', border: `${3 * u}px solid ${C.goldLight}`, display: 'grid', placeItems: 'center', opacity: check, transform: `scale(${0.6 + 0.4 * check})` }}>
          <CheckCheck size={36 * u} color={C.ivoryWarm} strokeWidth={2.6} aria-hidden="true" />
        </div>
      )}
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="“Sudah sholat Maghrib?”" sub="Ditanyakan setelah waktu sholat — kecuali sudah Anda centang di Hari Ini." u={u} width={S.titleW} size={S.titleSize} />
      </div>
      {landscape && <Chip icon={ListChecks} text="Checklist ibadah harian" theme={theme} start={120} u={u} style={{ position: 'absolute', left: S.chipX, top: height * 0.84 }} />}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ panduan sorotan */
const TOUR_STEPS = ['tour', 'tour-menu', 'tour-help'];

export function V3Tour({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, u, landscape, phoneW, phoneTop } = S;
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const screenW = phoneW * 0.93;
  const k = screenW / 390;
  const bezel = phoneW * 0.035;
  const STEP = CUES_V3.tourStep;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px)` }}>
        <PhoneV3 width={phoneW} shine={tw(frame, [0, len], [0.1, 0.9])}>
          {({ screenW: sw }) =>
            TOUR_STEPS.map((s, i) => {
              const o = i === 0 ? 1 : prog(frame, i * STEP - 6, i * STEP + 10, ease.glide);
              return o > 0 ? <Shot key={s} src={`m-${s}`} screenW={sw} style={{ opacity: o }} /> : null;
            })
          }
        </PhoneV3>
      </div>
      {TOUR_STEPS.map((s, i) => {
        const r = rects[s].ring;
        const ap = prog(frame, i * STEP + 8, i * STEP + 24) * (1 - (i < 2 ? prog(frame, (i + 1) * STEP - 8, (i + 1) * STEP + 4) : 0));
        if (ap <= 0) return null;
        const y = Math.max(r.y, 0);
        return <SpotRing key={s} box={{ x: px + bezel + r.x * k, y: phoneTop + bezel + y * k, w: r.w * k, h: (r.h - (y - r.y)) * k }} round={r.w < 120} appear={ap} u={u} start={i * STEP + 8} />;
      })}
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Baru pertama kali? Ada panduannya." sub="Bagian penting disorot satu per satu, di beranda & fitur utama." u={u} width={S.titleW} size={S.titleSize} />
      </div>
      {landscape ? (
        <div style={{ position: 'absolute', left: S.chipX, top: S.chipY, display: 'grid', gap: 16 * u, justifyItems: 'start' }}>
          <Chip icon={CircleHelp} text="Tombol “?” memutarnya lagi" theme={theme} start={60} u={u} />
          <Chip icon={ListChecks} text="Bisa dimatikan di Pengaturan" theme={theme} start={96} u={u} />
        </div>
      ) : (
        <Chip icon={CircleHelp} text="Tombol “?” memutarnya lagi" theme={theme} start={60} u={u} style={{ position: 'absolute', left: 40 * u, top: phoneTop + phoneW * 1.52 }} />
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ rekap 12 hal baru */
const RECAP = [
  [BellRing, 'Adzan Android'],
  [MapPin, 'Masjid terdekat'],
  [SunMoon, 'Hari Ini'],
  [FlameIcon, 'Streak tilawah'],
  [Smartphone, 'Pengingat bawel'],
  [MonitorPlay, 'Kajian'],
  [Library, '365 buku'],
  [Compass, 'Kiblat presisi'],
  [CircleDot, 'Tasbih digital'],
  [MoonStar, 'Kalender puasa'],
  [BookOpenCheck, '“Sudah sholat?”'],
  [CircleHelp, 'Panduan sorotan'],
];

export function V3Recap({ theme, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape } = S;
  const cols = landscape ? 4 : 3;
  const tileW = landscape ? 250 * u : 300 * u;
  const tileH = landscape ? 190 * u : 196 * u;
  const gap = 22 * u;
  const gridW = cols * tileW + (cols - 1) * gap;
  // lanskap: tepi kanan kisi sejajar margin kiri judul (judul dipatah "Satu hari. / Setiap hari.")
  const gx = landscape ? width - S.titleX - gridW : (width - gridW) / 2;
  const gy = landscape ? height * 0.2 : S.titleY + 300 * u;
  const gather = prog(frame, 222, 276, ease.dive);
  const center = landscape ? [gx + gridW / 2, height * 0.5] : [width / 2, height * 0.56];
  return (
    <AbsoluteFill style={{ opacity: 1 - prog(frame, len - 10, len) }}>
      {RECAP.map(([Icon, label], i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = gx + col * (tileW + gap);
        const y = gy + row * (tileH + gap);
        const p = prog(frame, CUES_V3.recapTile * (i + 1), CUES_V3.recapTile * (i + 1) + 22, ease.land);
        const tx = (center[0] - (x + tileW / 2)) * gather;
        const ty = (center[1] - (y + tileH / 2)) * gather;
        return (
          <div
            key={label}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: tileW,
              height: tileH,
              borderRadius: 26 * u,
              background: rgba('#04100c', 0.82),
              border: `${1.5 * u}px solid ${rgba(C.goldLight, 0.55)}`,
              display: 'grid',
              placeItems: 'center',
              alignContent: 'center',
              gap: 14 * u,
              opacity: p * (1 - gather * 0.9),
              transform: `translate(${tx}px, ${ty}px) scale(${(0.85 + 0.15 * p) * (1 - gather * 0.7)})`,
              boxShadow: `0 ${18 * u}px ${36 * u}px -${14 * u}px rgba(0,0,0,.7)`,
            }}
          >
            <div style={{ width: 78 * u, height: 78 * u, borderRadius: 999, display: 'grid', placeItems: 'center', background: `linear-gradient(145deg, ${C.goldPale}, ${C.gold})` }}>
              <Icon size={40 * u} strokeWidth={2} color={C.ink} aria-hidden="true" />
            </div>
            <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 27 * u, color: C.ivoryWarm, textAlign: 'center', lineHeight: 1.2, padding: `0 ${10 * u}px` }}>{label}</div>
          </div>
        );
      })}
      <Bloom x={(center[0] / width) * 100} y={(center[1] / height) * 100} size={10 + gather * 30} intensity={gather * 0.8} />
      <div style={{ position: 'absolute', left: S.titleX, top: landscape ? S.titleY : S.titleY + 4 * u, opacity: 1 - gather }}>
        <Title theme={theme} eyebrow="Yang baru di iMuslim 3" title="Satu hari. Setiap hari." u={u} width={landscape ? S.titleW * 0.62 : S.titleW} size={S.titleSize} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ penutup */
function QrCode({ size, u }) {
  const n = qr.size;
  const quiet = 4;
  const cell = size / (n + quiet * 2);
  const d = [];
  qr.rows.forEach((row, y) => {
    for (let x = 0; x < n; x++) if (row[x] === '1') d.push(`M${(x + quiet) * cell} ${(y + quiet) * cell}h${cell}v${cell}h${-cell}z`);
  });
  const logo = size * 0.2;
  return (
    <div style={{ position: 'relative', width: size, height: size, borderRadius: 28 * u, background: '#FFFDF7', boxShadow: `0 ${40 * u}px ${90 * u}px -${20 * u}px rgba(0,0,0,.8), 0 0 0 ${3 * u}px ${rgba(C.goldLight, 0.8)}` }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label={`Kode QR ke ${qr.url}`}>
        <path d={d.join('')} fill={C.ink} />
      </svg>
      <div style={{ position: 'absolute', left: (size - logo) / 2, top: (size - logo) / 2, width: logo, height: logo, borderRadius: logo * 0.24, background: '#FFFDF7', display: 'grid', placeItems: 'center', boxShadow: `0 0 0 ${cell * 0.4}px #FFFDF7` }}>
        <Img src={staticFile('brand/imuslim-mark.svg')} style={{ width: logo * 0.78, height: logo * 0.78 }} />
      </div>
    </div>
  );
}

function Lockup({ u, scale = 1, glint, id, align = 'center' }) {
  const h3 = 150 * u * scale;
  // glint: satu nilai untuk ketiganya, atau [tanda, wordmark, angka 3] agar kilau berjalan berurutan
  const [gm, gw, g3] = Array.isArray(glint) ? glint : [glint, glint, glint];
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: align, gap: 26 * u * scale }}>
      <Mark size={130 * u * scale} depth={6} glint={gm} glow={8 * u} id={`${id}-mk`} />
      <Wordmark height={104 * u * scale} reveal={1} glint={gw} depth={4} id={`${id}-wm`} />
      <div style={{ width: h3 * THREE_ASPECT * 0.86, height: h3, marginLeft: 4 * u * scale, marginTop: -10 * u * scale }}>
        <Three height={h3} depth={10} glint={g3} glow={8 * u} id={`${id}-3`} />
      </div>
    </div>
  );
}

export function V3Finale({ len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, safeTop } = S;
  const hit = 1 - prog(frame, 0, 60, ease.silk);
  const move = prog(frame, 150, 204, ease.glide);
  const qrIn = prog(frame, 168, 196, ease.silk);
  const fadeOut = prog(frame, len - 30, len, ease.glide);
  const glint = tw(frame, [10, 64], [-0.2, 1.3], ease.glide);
  // kadens akhir: denyut cahaya di akor F, lalu kilau berjalan tanda → wordmark → "3" tepat pada
  // tiga nada motif C–F–A (satu ketukan setelah akor, tiap seperdelapan = 18 frame) beserta belnya
  const cad = CUES_V3.V3Finale.cadence;
  const noteGlint = (k) => (frame >= cad + 32 + k * 18 ? tw(frame, [cad + 32 + k * 18, cad + 72 + k * 18], [-0.2, 1.3], ease.glide) : glint);
  const pulse = prog(frame, cad, cad + 12, ease.silk) * (1 - prog(frame, cad + 12, cad + 110, ease.glide));
  const qrSize = landscape ? 470 * u : 500 * u;
  // lanskap: kolom kiri (0,065W–0,56W, pusat COL) berisi lockup + tagline + info, kolom kanan QR.
  // Lockup bergeser dari tengah ke pusat kolom kiri sambil mengecil — sudah lewat dari area QR
  // sebelum QR cukup terlihat (QR memudar masuk 168–196).
  const COL = 0.3125;
  const lockTop = landscape ? tw(frame, [150, 204], [height * 0.38, height * 0.3], ease.glide) : tw(frame, [150, 204], [height * 0.36, safeTop + 10 * u], ease.glide);
  const lockLeft = landscape ? tw(frame, [150, 204], [0, -width * (1 - 2 * COL)], ease.glide) : 0;
  const scale = (landscape ? 1.15 - move * 0.33 : 1.2 - move * 0.56) * (1 + 0.05 * hit);
  // pusat cahaya ikut lockup di lanskap, agar denyut kadens akhir jatuh di belakangnya
  const lightX = landscape ? 50 + (COL * 100 - 50) * move : 50;
  const lightY = landscape ? 40 - 4 * move : 40;
  return (
    <AbsoluteFill style={{ opacity: 1 - fadeOut }}>
      <AbsoluteFill style={{ background: `radial-gradient(70% 55% at 50% 42%, ${rgba(C.hero, 0.6)}, transparent 75%)` }} />
      <Rosette cx={width / 2} cy={height * 0.44} R={Math.min(width, height) * 0.62} draw={1} rotate={frame * 0.05} strokeWidth={1.4 * u} opacity={0.14} glow={0} dotted={false} core={0} />
      <LightRays x={lightX} y={lightY} spread={70} intensity={0.3 + 0.6 * hit + 0.25 * pulse} />
      <GoldDust count={90} seed="v3fin" rise={0.18} burst={hit * 0.6 + pulse * 0.25} burstX={lightX / 100} burstY={lightY / 100} />
      <Bloom x={lightX} y={lightY} size={20 + hit * 16 + pulse * 8} intensity={0.25 + hit * 0.6 + pulse * 0.3} />
      <div style={{ position: 'absolute', left: lockLeft, right: 0, top: lockTop, display: 'grid', justifyItems: 'center', gap: 22 * u }}>
        <Lockup u={u} scale={scale} glint={[noteGlint(0), noteGlint(1), noteGlint(2)]} id="fin" />
        {/* potret: tagline hilang sebelum QR cukup terlihat (QR menimpa tempatnya); lanskap: tetap,
            mengecil bersama lockup */}
        <div style={{ opacity: landscape ? 1 : 1 - prog(frame, 150, 172, ease.glide) }}>
          <KineticWords text="Teman ibadah harian." start={24} stagger={5} align="center" wordStyle={{ fontFamily: F.display, fontWeight: 600, fontSize: 64 * u * (landscape ? 1 - move * 0.287 : 1), color: C.goldPale }} />
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: landscape ? width * 0.5 : 0,
          right: 0,
          top: landscape ? height * 0.19 : height * 0.3,
          display: 'grid',
          justifyItems: 'center',
          gap: 26 * u,
          opacity: qrIn,
        }}
      >
        <QrCode size={qrSize} u={u} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 * u, fontFamily: F.ui, fontWeight: 700, fontSize: 32 * u, color: C.goldPale }}>
          <ScanLine size={36 * u} strokeWidth={2.2} color={C.goldLight} aria-hidden="true" />
          Pindai untuk membuka iMuslim
        </div>
        <div style={{ padding: `${14 * u}px ${34 * u}px`, borderRadius: 999, border: `${2 * u}px solid ${rgba(C.goldLight, 0.7)}`, background: rgba('#03100b', 0.6), fontFamily: F.ui, fontWeight: 800, fontSize: 40 * u, color: C.ivoryWarm }}>{v3.url}</div>
      </div>
      <div style={{ position: 'absolute', left: landscape ? width * 0.065 : 0, right: landscape ? width * (1 - 2 * COL + 0.065) : 0, top: landscape ? height * 0.53 : height * 0.7, display: 'grid', justifyItems: 'center', gap: 12 * u, opacity: qrIn }}>
        <FadeText start={214} style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 30 * u, color: C.ivoryWarm, textAlign: 'center' }}>
          Web · bisa dipasang · aplikasi Android
        </FadeText>
        <FadeText start={232} style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 27 * u, color: rgba(C.ivoryWarm, 0.82), textAlign: 'center' }}>
          Gratis · tanpa akun · tanpa iklan
        </FadeText>
        <FadeText start={262} style={{ marginTop: 6 * u, fontFamily: F.ui, fontWeight: 500, fontSize: 20 * u, color: rgba(C.ivoryWarm, 0.6), textAlign: 'center', maxWidth: landscape ? width * 0.49 : width * 0.86 }}>
          Sumber data: equran.id · api.myquran.com · hadis-api-id · OpenStreetMap · IslamHouse
        </FadeText>
      </div>
    </AbsoluteFill>
  );
}
