// Sore: kajian per topik → 365 buku dibaca langsung → kiblat presisi (utara sejati, WMM2025) →
// tasbih digital → kalender puasa sunnah (dihitung aplikasi). Semua angka dari src/data/v3.json.
import { BellRing, MonitorPlay, ShieldAlert, Smartphone } from 'lucide-react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Bloom } from '../../components/Atmosphere.jsx';
import v3 from '../../data/v3.json';
import { ease, lock, prog, tw } from '../../lib/motion.js';
import { C, F, rgba } from '../../lib/theme.js';
import { useStage } from '../stage.js';
import { Chip, CountUp, Notif, PhoneV3, Shot, SpotRing, Title } from '../ui.jsx';
import { themeOf } from '../World.jsx';

const fmtDeg = (v) => v.toFixed(1).replace('.', ',');

/* ------------------------------------------------------------ kajian */
function Pill({ text, t, u, active }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10 * u,
        padding: `${12 * u}px ${22 * u}px`,
        borderRadius: 999,
        background: active ? '#0F5A44' : t.card,
        border: `${1.5 * u}px solid ${active ? C.goldLight : t.cardBorder}`,
        fontFamily: F.ui,
        fontWeight: 700,
        fontSize: 27 * u,
        color: active ? C.ivoryWarm : t.ink,
        whiteSpace: 'nowrap',
        boxShadow: `0 ${10 * u}px ${22 * u}px -${12 * u}px ${t.lift}`,
      }}
    >
      {text}
    </span>
  );
}

export function V3Kajian({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, phoneW, phoneTop } = S;
  const t = themeOf(theme);
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const topics = v3.kajian.topics;
  const rows = landscape ? [topics.slice(0, 6), topics.slice(6)] : [topics.slice(0, 4), topics.slice(4, 8), topics.slice(8)];
  const bandY = landscape ? height * 0.56 : phoneTop + phoneW * 0.62;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px)` }}>
        <PhoneV3 width={phoneW} src="m-kajian" shine={tw(frame, [0, len], [0.1, 0.9])} />
      </div>
      {/* pita topik: berjalan pelan (≤ 1 px/frame), baris bergantian arah */}
      <div style={{ position: 'absolute', left: landscape ? 0 : 0, right: 0, top: bandY, display: 'grid', gap: 18 * u, opacity: prog(frame, 20, 50) }}>
        {rows.map((r, i) => {
          const dir = i % 2 ? 1 : -1;
          const x = dir * (frame * 0.9 * u) + (dir > 0 ? -200 * u : 60 * u);
          return (
            <div key={i} style={{ display: 'flex', gap: 14 * u, transform: `translateX(${x}px)`, paddingLeft: landscape ? width * 0.04 : (i * 90 + 30) * u }}>
              {[...r, ...r].map((tp, j) => (
                <Pill key={`${tp}-${j}`} text={tp} t={t} u={u} active={(Math.floor(frame / 36) + i * 3) % (r.length * 2) === j} />
              ))}
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Belajar di sela kesibukan." sub={`Kajian video dari ${v3.kajian.channels} kanal pilihan, dalam ${v3.kajian.topics.length} topik.`} u={u} width={S.titleW} size={S.titleSize} />
      </div>
      {landscape && (
        <div style={{ position: 'absolute', left: S.chipX, top: height * 0.4, display: 'grid', gap: 16 * u, justifyItems: 'start' }}>
          <Chip icon={MonitorPlay} text="Lanjutkan kajian terakhir" theme={theme} start={60} u={u} />
        </div>
      )}
      {!landscape && <Chip icon={MonitorPlay} text="Lanjutkan kajian terakhir" theme={theme} start={60} u={u} style={{ position: 'absolute', left: 40 * u, top: phoneTop + 40 * u }} />}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ buku */
const SPINE_COLORS = ['#0F5A44', '#F3E9D2', '#0A3F30', '#C3964A', '#14463a', '#ece1c8', '#2a3f22', '#8A6116'];

function Spine({ title, i, h, w, u }) {
  const bg = SPINE_COLORS[i % SPINE_COLORS.length];
  const light = ['#F3E9D2', '#ece1c8', '#C3964A'].includes(bg);
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: `${6 * u}px ${6 * u}px ${3 * u}px ${3 * u}px`, background: `linear-gradient(90deg, ${bg}, ${bg} 70%, rgba(0,0,0,.18))`, boxShadow: `inset 0 0 0 ${1.5 * u}px rgba(195,150,74,.55), 0 ${10 * u}px ${20 * u}px -${8 * u}px rgba(0,0,0,.45)`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 18 * u, height: 3 * u, background: rgba(C.goldLight, 0.8) }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 18 * u, height: 3 * u, background: rgba(C.goldLight, 0.8) }} />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: h - 70 * u,
          transform: 'translate(-50%, -50%) rotate(-90deg)',
          textAlign: 'center',
          fontFamily: F.display,
          fontWeight: 600,
          fontSize: 17 * u,
          lineHeight: 1.15,
          color: light ? '#16211D' : '#F6E3B4',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
        }}
      >
        {title}
      </div>
    </div>
  );
}

const SHELF = [2846946, 2842358, 2842377, 2843495, 2842320, 2843760, 2840939, 2840937, 2840840, 2840839, 2842873, 2841210, 2842367, 2840921];

export function V3Buku({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, phoneW, phoneTop } = S;
  const t = themeOf(theme);
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const titles = SHELF.map((id) => v3.buku.sample.find((b) => b.id === id)?.title).filter(Boolean);
  const reader = prog(frame, 150, 172, ease.glide);
  const spineH = 360 * u;
  const spineW = 62 * u;
  const shelfY = landscape ? height * 0.6 : phoneTop + 120 * u;
  const leftBooks = landscape ? titles.slice(0, 7) : titles.slice(0, 4);
  const rightBooks = landscape ? [] : titles.slice(4, 8);
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      {/* rak: buku di kiri & kanan ponsel */}
      <div style={{ position: 'absolute', left: landscape ? S.chipX : 20 * u, top: shelfY, display: 'flex', alignItems: 'flex-end', gap: 8 * u }}>
        {leftBooks.map((b, i) => {
          const p = prog(frame, 20 + i * 5, 44 + i * 5, ease.land);
          const pull = landscape && i === 2 ? prog(frame, 118, 150, ease.glide) : 0;
          return (
            <div key={b} style={{ opacity: p, transform: `translateY(${(1 - p) * 40 * u - pull * 50 * u}px) rotate(${i === leftBooks.length - 1 ? -6 : 0}deg)`, transformOrigin: '50% 100%' }}>
              <Spine title={b} i={i} h={spineH - (i % 3) * 22 * u} w={spineW} u={u} />
            </div>
          );
        })}
      </div>
      {!landscape && (
        <div style={{ position: 'absolute', right: 20 * u, top: shelfY, display: 'flex', alignItems: 'flex-end', gap: 8 * u }}>
          {rightBooks.map((b, i) => {
            const p = prog(frame, 30 + i * 5, 54 + i * 5, ease.land);
            return (
              <div key={b} style={{ opacity: p, transform: `translateY(${(1 - p) * 40 * u}px) rotate(${i === 0 ? 6 : 0}deg)`, transformOrigin: '50% 100%' }}>
                <Spine title={b} i={i + 4} h={spineH - ((i + 1) % 3) * 22 * u} w={spineW} u={u} />
              </div>
            );
          })}
        </div>
      )}
      <div style={{ position: 'absolute', left: landscape ? S.chipX : 0, right: landscape ? undefined : 0, top: landscape ? shelfY + spineH + 6 * u : shelfY + spineH + 4 * u, width: landscape ? 7 * (spineW + 8 * u) : undefined, height: 10 * u, borderRadius: 4 * u, background: `linear-gradient(180deg, ${C.gold}, ${C.goldDeep})`, opacity: prog(frame, 16, 40) }} />
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px)` }}>
        <PhoneV3 width={phoneW} shine={tw(frame, [0, len], [0.1, 0.9])}>
          {({ screenW }) => (
            <>
              <Shot src="m-buku" screenW={screenW} />
              {reader > 0 && <Shot src="m-buku-baca" screenW={screenW} style={{ opacity: reader }} />}
            </>
          )}
        </PhoneV3>
      </div>
      {/* angka besar */}
      <div style={{ position: 'absolute', left: landscape ? S.chipX : 0, right: landscape ? undefined : 0, top: landscape ? height * 0.455 : phoneTop + phoneW * 1.3, textAlign: landscape ? 'left' : 'center', opacity: prog(frame, 24, 44) }}>
        <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: 16 * u, padding: `${10 * u}px ${30 * u}px`, borderRadius: 28 * u, background: t.card, border: `${1.5 * u}px solid ${t.cardBorder}`, boxShadow: `0 ${16 * u}px ${30 * u}px -${12 * u}px ${t.lift}` }}>
          <CountUp to={v3.buku.total} start={30} dur={80} style={{ fontFamily: F.display, fontWeight: 600, fontSize: 96 * u, lineHeight: 1.1, color: t.ink }} />
          <span style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 28 * u, color: t.sub, maxWidth: 260 * u, lineHeight: 1.2 }}>buku berbahasa Indonesia</span>
        </div>
      </div>
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Perpustakaan di saku Anda." sub="Dibaca langsung di iMuslim · dari IslamHouse · halaman terakhir diingat." u={u} width={S.titleW} size={S.titleSize} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ kiblat */
function BigCompass({ size, angle, glow, decl }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <svg width={size} height={size} viewBox="-170 -170 340 340" style={{ overflow: 'visible', filter: `drop-shadow(0 ${size * 0.04}px ${size * 0.06}px rgba(20,30,26,.35))` }}>
      <circle r="160" fill="#08201a" stroke={C.goldLight} strokeWidth="2.4" />
      <circle r="150" fill="none" stroke={rgba(C.goldLight, 0.25)} strokeWidth="1" />
      <circle r="112" fill="none" stroke={rgba(C.goldLight, 0.18)} strokeWidth="1" strokeDasharray="3 6" />
      {ticks.map((t) => (
        <line key={t} x1="0" y1="-148" x2="0" y2={t % 30 === 0 ? -128 : -139} stroke={t % 30 === 0 ? C.goldPale : rgba(C.ivoryWarm, 0.45)} strokeWidth={t % 30 === 0 ? 2.6 : 1.2} transform={`rotate(${t})`} />
      ))}
      {[
        ['U', 0],
        ['T', 90],
        ['S', 180],
        ['B', 270],
      ].map(([l, d]) => (
        <text key={l} transform={`rotate(${d}) translate(0 -98) rotate(${-d})`} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight="800" fontSize="24" fill={l === 'U' ? '#ef9a84' : C.ivoryWarm}>
          {l}
        </text>
      ))}
      {/* utara sejati vs magnetik (deklinasi asli WMM2025, tidak dilebih-lebihkan) */}
      <line x1="0" y1="-166" x2="0" y2="-150" stroke="#ef9a84" strokeWidth="3" strokeLinecap="round" />
      <line x1="0" y1="-166" x2="0" y2="-150" stroke={C.mint} strokeWidth="2" strokeLinecap="round" transform={`rotate(${decl})`} strokeDasharray="3 2" />
      <g transform={`rotate(${angle})`} style={{ filter: glow ? `drop-shadow(0 0 ${glow}px ${C.goldLight})` : undefined }}>
        <line x1="0" y1="0" x2="0" y2="-118" stroke={C.mint} strokeWidth="6" strokeLinecap="round" />
        <g transform={`translate(0 -134) rotate(${-angle})`}>
          <rect x="-11" y="-11" width="22" height="22" rx="2.5" fill="#141513" stroke={C.goldLight} strokeWidth="1.6" />
          <rect x="-11" y="-5.5" width="22" height="3.4" fill={C.goldLight} />
        </g>
      </g>
      <circle r="9" fill={C.mint} stroke="#08201a" strokeWidth="3.5" />
    </svg>
  );
}

export function V3Kiblat({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape } = S;
  const t = themeOf(theme);
  const q = v3.qibla;
  const enter = prog(frame, 0, 34, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  // potret: kompas & chip utuh di atas 20% area bawah reel (keterangan Instagram)
  const size = landscape ? height * 0.74 : width * 0.66;
  const c = landscape ? [S.cx, height * 0.55] : [width / 2, height * 0.615];
  const needle = q.bearing * lock(frame, 60, 60, { damping: 9, stiffness: 60 });
  const readout = q.bearing * prog(frame, 60, 120, ease.silk);
  const locked = prog(frame, 150, 170);
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: c[0] - size / 2, top: c[1] - size / 2, opacity: enter, transform: `scale(${0.9 + 0.1 * enter}) rotate(${(1 - enter) * -20}deg)` }}>
        <BigCompass size={size} angle={needle} glow={(4 + 10 * locked) * u} decl={q.declination} />
      </div>
      <Bloom x={(c[0] / width) * 100} y={(c[1] / height) * 100} size={16} intensity={0.25 * locked} />
      {/* keterangan utara */}
      <div style={{ position: 'absolute', left: c[0] - 320 * u, width: 300 * u, top: c[1] - size / 2 - 64 * u, textAlign: 'right', fontFamily: F.ui, fontWeight: 700, fontSize: 22 * u, color: t.sub, opacity: prog(frame, 40, 60) }}>
        utara sejati
      </div>
      <div style={{ position: 'absolute', left: c[0] + 20 * u, width: 340 * u, top: c[1] - size / 2 - 64 * u, fontFamily: F.ui, fontWeight: 700, fontSize: 22 * u, color: '#0F5A44', opacity: prog(frame, 50, 70) }}>
        magnetik (koreksi +{fmtDeg(q.declination)}°)
      </div>
      {/* angka arah */}
      <div style={{ position: 'absolute', left: landscape ? S.chipX : 0, right: landscape ? undefined : 0, top: landscape ? height * 0.47 : S.titleY + 316 * u, textAlign: landscape ? 'left' : 'center', opacity: prog(frame, 70, 96) }}>
        <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 96 * u, lineHeight: 1, color: t.ink, fontVariantNumeric: 'tabular-nums' }}>{fmtDeg(readout)}°</div>
        <div style={{ marginTop: 6 * u, fontFamily: F.ui, fontWeight: 700, fontSize: 28 * u, color: t.sub }}>
          ke arah barat laut · ± {q.distanceKm.toLocaleString('id-ID')} km ke Ka'bah
        </div>
      </div>
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Kiblat yang lebih presisi." sub="Kompas dikoreksi ke utara sejati (model WMM2025)." u={u} width={S.titleW} size={S.titleSize} />
      </div>
      {landscape ? (
        <div style={{ position: 'absolute', left: S.chipX, top: height * 0.7, display: 'grid', gap: 16 * u, justifyItems: 'start' }}>
          <Chip icon={Smartphone} text="Sensor kompas native di Android" theme={theme} start={120} u={u} />
          <Chip icon={ShieldAlert} text="Ada peringatan bila ponsel miring" theme={theme} start={150} u={u} />
        </div>
      ) : (
        // satu baris (diperkecil 0,86×) tepat di bawah huruf S kompas (huruf di radius 0,288·size)
        <div style={{ position: 'absolute', left: -120 * u, right: -120 * u, top: c[1] + size * 0.378, display: 'flex', justifyContent: 'center', gap: 16 * u, transform: 'scale(0.86)', transformOrigin: '50% 0' }}>
          <Chip icon={Smartphone} text="Sensor kompas native (Android)" theme={theme} start={120} u={u} />
          <Chip icon={ShieldAlert} text="Peringatan bila ponsel miring" theme={theme} start={150} u={u} from="right" />
        </div>
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ tasbih */
export function V3Tasbih({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape } = S;
  const t = themeOf(theme);
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const c = landscape ? [S.cx, height * 0.54] : [width / 2, height * 0.66];
  const R = landscape ? height * 0.33 : width * 0.36;
  const count = Math.min(33, Math.floor(tw(frame, [54, 240], [0, 33.99], ease.glide)));
  const done = prog(frame, 240, 262);
  const dz = v3.reminders.items.find((i) => i.time === '16:45');
  const notifIn = prog(frame, 8, 30, ease.land) * (1 - prog(frame, 112, 132, ease.glide));
  const k = (landscape ? 1.45 : 2.0) * u;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0, overflow: 'visible', opacity: enter }}>
        <circle cx={c[0]} cy={c[1]} r={R} fill="none" stroke={rgba(C.goldDeep, 0.35)} strokeWidth={2 * u} />
        {Array.from({ length: 33 }, (_, i) => {
          const a = (i / 33) * Math.PI * 2 - Math.PI / 2;
          const on = i < count;
          const cur = i === count - 1;
          return <circle key={i} cx={c[0] + R * Math.cos(a)} cy={c[1] + R * Math.sin(a)} r={(cur ? 21 : 16) * u} fill={on ? '#0F5A44' : '#f4ead4'} stroke={on ? C.goldLight : rgba(C.goldDeep, 0.6)} strokeWidth={(cur ? 4 : 2) * u} />;
        })}
        <circle cx={c[0]} cy={c[1] - R} r={10 * u} fill={C.goldLight} />
      </svg>
      <Bloom x={(c[0] / width) * 100} y={(c[1] / height) * 100} size={20} intensity={0.35 * done} />
      <div style={{ position: 'absolute', left: c[0] - R * 0.8, width: R * 1.6, top: c[1] - R * 0.62, display: 'grid', justifyItems: 'center', gap: 6 * u, opacity: enter }}>
        <div lang="ar" dir="rtl" style={{ fontFamily: F.arabic, fontSize: 64 * u, lineHeight: 1.6, color: t.ink, opacity: prog(frame, 20, 50) }}>
          سُبْحَانَ اللّٰهِ
        </div>
        <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 132 * u, lineHeight: 1, color: t.ink, fontVariantNumeric: 'tabular-nums' }}>{count}</div>
        <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 26 * u, color: t.sub }}>{done > 0.5 ? 'Target 33 tercapai' : 'Subhanallah · Mahasuci Allah'}</div>
      </div>
      {/* pengingat dzikir petang (16.45) */}
      <div style={{ position: 'absolute', left: landscape ? S.chipX : (width - 360 * k) / 2, top: landscape ? height * 0.46 : S.titleY + 320 * u, opacity: notifIn, transform: `translateY(${(1 - prog(frame, 8, 30, ease.land)) * -30 * u}px)` }}>
        <Notif k={k} width={360 * k} title={dz.title} body={dz.body} dark={false} when="16.45" />
      </div>
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Tasbih digital, hitungan tersimpan." sub="Target 33 · 99 · 100 · 1000 — riwayat 7 hari." u={u} width={S.titleW} size={S.titleSize} />
      </div>
      {landscape && <Chip icon={BellRing} text="Pengingat dzikir pagi & petang" theme={theme} start={150} u={u} style={{ position: 'absolute', left: S.chipX, top: height * 0.72 }} />}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ kalender puasa */
const TYPE_COLOR = { 'senin-kamis': '#3f7fc9', 'ayyamul-bidh': '#e0873a' };
const DONE = new Set([3, 7, 10, 14, 17, 21, 22, 23]);
const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function V3Puasa({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape } = S;
  const t = themeOf(theme);
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const cardW = landscape ? height * 0.78 : width - 120 * u;
  const cellW = (cardW - 60 * u) / 7;
  // potret: kartu "Hari ini" di bawah kalender berakhir di atas y = 0,8H (safe area reel)
  const cellH = cellW * (landscape ? 0.92 : 0.74);
  const cardX = landscape ? S.cx - cardW / 2 : 60 * u;
  const cardY = landscape ? height * 0.12 : S.phoneTop - 40 * u;
  const first = v3.fasting.month[0].weekday; // 0 = Minggu
  const today = 24;
  const ti = today - 1 + first;
  const rowsN = Math.ceil((first + 31) / 7);
  const cardH = 52 * u + 104 * u + 34 * u + rowsN * cellH + 44 * u;
  const todayBox = { x: cardX + 30 * u + (ti % 7) * cellW, y: cardY + 26 * u + 104 * u + 34 * u + Math.floor(ti / 7) * cellH, w: cellW, h: cellH };
  const detail = prog(frame, 120, 146, ease.land);
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: cardX, top: cardY, width: cardW, padding: `${26 * u}px ${30 * u}px`, borderRadius: 34 * u, background: t.card, border: `${1.5 * u}px solid ${t.cardBorder}`, boxShadow: `0 ${30 * u}px ${60 * u}px -${24 * u}px ${t.lift}`, opacity: enter, transform: `translateY(${(1 - enter) * 60 * u}px)` }}>
        <div style={{ textAlign: 'center', fontFamily: F.display, fontWeight: 600, fontSize: 46 * u, color: t.ink }}>Desember 2026</div>
        <div style={{ textAlign: 'center', fontFamily: F.ui, fontWeight: 700, fontSize: 22 * u, color: t.eyebrow, marginBottom: 10 * u }}>Jumadilakhir – Rajab 1448 H · perkiraan</div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, ${cellW}px)` }}>
          {DAYS.map((d) => (
            <div key={d} style={{ textAlign: 'center', fontFamily: F.ui, fontWeight: 700, fontSize: 20 * u, color: t.sub, height: 34 * u }}>
              {d}
            </div>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <div key={`b${i}`} />
          ))}
          {v3.fasting.month.map((d, i) => {
            const p = prog(frame, 10 + i * 1.6, 30 + i * 1.6);
            const isToday = d.day === today;
            return (
              <div key={d.iso} style={{ height: cellH, display: 'grid', placeItems: 'center', opacity: p }}>
                <div style={{ width: cellW * 0.86, height: cellH * 0.86, borderRadius: 14 * u, display: 'grid', placeItems: 'center', alignContent: 'center', gap: 2 * u, background: isToday ? '#0F5A44' : 'transparent' }}>
                  <div style={{ fontFamily: F.ui, fontWeight: 800, fontSize: 28 * u, color: isToday ? C.ivoryWarm : t.ink, lineHeight: 1 }}>
                    {d.day}
                    {DONE.has(d.day) && <span style={{ fontSize: 18 * u, color: '#0F5A44', marginLeft: 2 * u }}>✓</span>}
                  </div>
                  <div style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 14 * u, color: isToday ? C.goldPale : t.sub, lineHeight: 1 }}>{d.hijriDay}</div>
                  <div style={{ display: 'flex', gap: 4 * u, height: 9 * u }}>
                    {d.types.map((ty) => (
                      <span key={ty} style={{ width: 9 * u, height: 9 * u, borderRadius: '50%', background: TYPE_COLOR[ty] ?? C.gold }} />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 22 * u, justifyContent: 'center', marginTop: 12 * u, fontFamily: F.ui, fontWeight: 600, fontSize: 20 * u, color: t.sub }}>
          {Object.entries(TYPE_COLOR).map(([k, col]) => (
            <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 * u }}>
              <span style={{ width: 12 * u, height: 12 * u, borderRadius: '50%', background: col }} />
              {k === 'senin-kamis' ? 'Senin–Kamis' : 'Ayyamul Bidh'}
            </span>
          ))}
          <span>✓ sudah berpuasa</span>
        </div>
      </div>
      <SpotRing box={{ x: todayBox.x - 4 * u, y: todayBox.y - 4 * u, w: todayBox.w + 8 * u, h: todayBox.h + 8 * u }} appear={prog(frame, 100, 118)} u={u} start={100} />
      {/* detail hari ini */}
      <div
        style={{
          position: 'absolute',
          left: landscape ? S.chipX : 60 * u,
          right: landscape ? undefined : 60 * u,
          width: landscape ? S.titleW * 0.9 : undefined,
          top: landscape ? height * 0.5 : cardY + cardH + 22 * u,
          padding: `${22 * u}px ${28 * u}px`,
          borderRadius: 26 * u,
          background: '#0F5A44',
          color: C.ivoryWarm,
          boxShadow: `0 ${24 * u}px ${44 * u}px -${18 * u}px ${t.lift}`,
          opacity: detail,
          transform: `translateY(${(1 - detail) * 30 * u}px)`,
        }}
      >
        <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 21 * u, letterSpacing: '0.14em', textTransform: 'uppercase', color: C.goldPale }}>Hari ini · {v3.day.hijri}</div>
        <div style={{ marginTop: 6 * u, fontFamily: F.display, fontWeight: 600, fontSize: 38 * u, lineHeight: 1.15 }}>{v3.fasting.today.map((f) => f.label).join(' + ')}</div>
        <div style={{ marginTop: 8 * u, fontFamily: F.ui, fontWeight: 600, fontSize: 25 * u, color: rgba(C.ivoryWarm, 0.85) }}>Berbuka pukul {v3.day.times.maghrib.replace(':', '.')} · pengingat sahur & berbuka</div>
      </div>
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Puasa sunnah, terencana." sub="Senin–Kamis, Ayyamul Bidh, Daud, Arafah, Syawal, hingga qadha." u={u} width={S.titleW} size={S.titleSize} />
      </div>
    </AbsoluteFill>
  );
}
