// Subuh: notifikasi adzan (Android) yang langsung menyebut masjid terdekat → radar masjid dari
// data OpenStreetMap asli → kartu rekomendasi & rute di aplikasi.
import { Footprints, MapPin, ShieldCheck } from 'lucide-react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import v3 from '../../data/v3.json';
import rects from '../../data/v3-rects.json';
import { ease, prog, tw } from '../../lib/motion.js';
import { C, F, rgba } from '../../lib/theme.js';
import { clockAt, fmtClock } from '../sky.js';
import { bigNotifAt, useStage } from '../stage.js';
import { BigNotif, Chip, DropIn, LockScreen, Notif, PhoneV3, PopCard, SpotRing, Title } from '../ui.jsx';

const phoneTime = (g) => fmtClock(clockAt(g)).replace('.', ':');

/** Posisi kartu notifikasi adzan di layar (dipakai juga transisi sorotan ke radar). */
export function adzanCardBox(S) {
  const { width, phoneW, phoneTop, u, landscape } = S;
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const bezel = phoneW * 0.035;
  const screenW = phoneW * 0.93;
  const k = screenW / 390;
  return { x: px + bezel + (screenW - 360 * k) / 2 - 10 * u, y: phoneTop + bezel + 210 * k - 10 * u, w: 360 * k + 20 * u, h: 190 * k + 20 * u };
}

export function V3Adzan({ from, theme, time, part }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, u, landscape, phoneW, phoneTop } = S;
  const g = from + frame;
  const enter = prog(frame, 0, 34, ease.silk);
  const exit = prog(frame, 268, 288, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const big = bigNotifAt(S);
  // kartu besar berisi 4 baris isi: tinggi ≈ 186 px CSS
  const box = { x: big.x - 12 * u, y: big.y - 12 * u, w: 360 * big.k + 24 * u, h: 186 * big.k + 24 * u };
  const ring = prog(frame, 200, 220);
  // gelombang suara adzan: cincin lembut dari ponsel tiap 2 ketukan
  const waves = [54, 126, 198].map((st) => {
    const p = prog(frame, st, st + 70, ease.silk);
    return { p, on: frame >= st };
  });
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      {waves.map(({ p, on }, i) =>
        on ? (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: px + phoneW / 2 - (phoneW * 0.6 + p * phoneW * 0.9),
              top: phoneTop + phoneW * 0.45 - (phoneW * 0.6 + p * phoneW * 0.9),
              width: (phoneW * 0.6 + p * phoneW * 0.9) * 2,
              height: (phoneW * 0.6 + p * phoneW * 0.9) * 2,
              borderRadius: '50%',
              border: `${2 * u}px solid ${rgba(C.goldLight, 0.5 * (1 - p))}`,
            }}
          />
        ) : null,
      )}
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.5), transform: `translateY(${(1 - enter) * 300 * u}px)` }}>
        <PhoneV3 width={phoneW} shine={tw(frame, [0, 288], [0.1, 0.9])}>
          {({ screenW, k }) => (
            <LockScreen k={k} screenW={screenW} time={phoneTime(g)} top="#0a1430" bottom="#3a2c52">
              <DropIn at={30} k={k}>
                <Notif k={k} width={360 * k} title={v3.adzan.title} body={`${v3.adzan.body}\n${v3.adzan.mosqueLine}`} actions={v3.adzan.actions} highlight={frame >= 214 ? 1 : -1} />
              </DropIn>
            </LockScreen>
          )}
        </PhoneV3>
      </div>
      <BigNotif at={56} k={big.k} x={big.x} y={big.y} title={v3.adzan.title} body={`${v3.adzan.body}\n${v3.adzan.mosqueLine}`} actions={v3.adzan.actions} highlight={frame >= 214 ? 1 : -1} />
      <SpotRing box={box} appear={ring} u={u} start={200} />
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Adzan berbunyi, walau aplikasi ditutup." sub="Aplikasi Android · volume per waktu sholat · lengkap dengan masjid terdekat." u={u} width={S.titleW} size={S.titleSize} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ radar masjid */
const fmtM = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

export function V3Radar({ theme, time, part }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape } = S;
  // potret: label paling bawah tetap di atas 20% area bawah reel (keterangan Instagram)
  const c = landscape ? [width * 0.71, height * 0.56] : [width * 0.5, height * 0.635];
  const R = landscape ? height * 0.36 : width * 0.37;
  const REV = 90; // satu putaran sapuan = 1,5 dtk
  const MAXD = 800;
  const appear = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, 268, 288, ease.glide);
  const sweep = ((frame - 6) / REV) * 360;
  const pts = v3.masjid.radar.filter((m) => m.distance <= MAXD);
  const pos = (m) => {
    const a = (m.bearing * Math.PI) / 180;
    const r = (m.distance / MAXD) * R;
    return [c[0] + r * Math.sin(a), c[1] - r * Math.cos(a)];
  };
  const near = pts[0];
  const [nx, ny] = pos(near);
  const route = prog(frame, 138, 184, ease.glide);
  const labelled = pts.filter((m) => !/tanpa nama/.test(m.name)).slice(0, 5);
  const seenAt = (m) => 6 + ((((m.bearing % 360) + 360) % 360) / 360) * REV;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0, overflow: 'visible', opacity: appear }}>
        <defs>
          <radialGradient id="radar-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#0d2c24" stopOpacity="0.9" />
            <stop offset="1" stopColor="#050f12" stopOpacity="0.75" />
          </radialGradient>
        </defs>
        <circle cx={c[0]} cy={c[1]} r={R * 1.04} fill="url(#radar-bg)" stroke={rgba(C.goldLight, 0.6)} strokeWidth={2 * u} />
        {[200, 400, 600, 800].map((d, i) => (
          <g key={d} opacity={prog(frame, 6 + i * 6, 30 + i * 6)}>
            <circle cx={c[0]} cy={c[1]} r={(d / MAXD) * R} fill="none" stroke={rgba(C.goldLight, i === 3 ? 0.4 : 0.22)} strokeWidth={1.2 * u} strokeDasharray={i === 3 ? undefined : `${4 * u} ${8 * u}`} />
            <text x={c[0] + 8 * u} y={c[1] - (d / MAXD) * R - 8 * u} fontFamily={F.ui} fontWeight="600" fontSize={20 * u} fill={rgba(C.ivoryWarm, 0.6)}>
              {d} m
            </text>
          </g>
        ))}
        <line x1={c[0] - R} x2={c[0] + R} y1={c[1]} y2={c[1]} stroke={rgba(C.goldLight, 0.12)} strokeWidth={1 * u} />
        <line x1={c[0]} x2={c[0]} y1={c[1] - R} y2={c[1] + R} stroke={rgba(C.goldLight, 0.12)} strokeWidth={1 * u} />
        <text x={c[0]} y={c[1] - R * 1.04 - 14 * u} textAnchor="middle" fontFamily={F.ui} fontWeight="800" fontSize={26 * u} fill="#e9937d">
          U
        </text>
        {/* sapuan radar: baji lembut yang berputar (tanpa kedipan) */}
        <g transform={`rotate(${sweep} ${c[0]} ${c[1]})`} opacity={0.9 * (1 - prog(frame, 110, 150))}>
          {Array.from({ length: 14 }, (_, i) => {
            const a0 = (-i * 3 * Math.PI) / 180;
            const a1 = (-(i + 1) * 3 * Math.PI) / 180;
            return <path key={i} d={`M${c[0]} ${c[1]} L${c[0] + R * Math.sin(a0)} ${c[1] - R * Math.cos(a0)} A${R} ${R} 0 0 0 ${c[0] + R * Math.sin(a1)} ${c[1] - R * Math.cos(a1)}Z`} fill={rgba(C.goldLight, 0.16 * (1 - i / 14))} />;
          })}
        </g>
        {/* rute garis lurus ke masjid terdekat */}
        {route > 0 && (
          <line x1={c[0]} y1={c[1]} x2={c[0] + (nx - c[0]) * route} y2={c[1] + (ny - c[1]) * route} stroke={C.goldPale} strokeWidth={5 * u} strokeLinecap="round" strokeDasharray={`${2 * u} ${12 * u}`} strokeDashoffset={-frame * 1.5 * u} style={{ filter: `drop-shadow(0 0 ${6 * u}px ${C.goldLight})` }} />
        )}
        {pts.map((m, i) => {
          const [x, y] = pos(m);
          const p = prog(frame, seenAt(m), seenAt(m) + 16, ease.land);
          const isNear = i === 0;
          return (
            <g key={m.id} opacity={p}>
              <circle cx={x} cy={y} r={(isNear ? 20 : m.kind === 'musala' ? 11 : 14) * u * (0.6 + 0.4 * p)} fill={isNear ? C.goldPale : m.kind === 'musala' ? rgba(C.ivoryWarm, 0.8) : C.goldLight} stroke="#06120d" strokeWidth={3 * u} />
            </g>
          );
        })}
        {/* Anda */}
        <circle cx={c[0]} cy={c[1]} r={(26 + 8 * Math.sin(frame * 0.07)) * u} fill={rgba(C.mint, 0.18)} />
        <circle cx={c[0]} cy={c[1]} r={12 * u} fill={C.mint} stroke="#fff" strokeWidth={3 * u} />
      </svg>
      {/* label 4 tempat terdekat */}
      {labelled.map((m, i) => {
        const [x, y] = pos(m);
        const p = prog(frame, seenAt(m) + 4, seenAt(m) + 22);
        const right = x >= c[0];
        const short = m.name.replace(/^Masjid /, '').replace(/^Musholla /, '');
        // label di samping titik; bila akan melewati margin aman tepi bingkai, pindah ke bawah titik
        // (rata tengah). Lebar perkiraan ±0,53 em per huruf (huruf UI 27u).
        const estW = 0.53 * 27 * u * short.length;
        const margin = landscape ? width * 0.05 : 48 * u;
        const below = right ? x + 22 * u + estW > width - margin : x - 22 * u - estW < margin;
        const boxW = estW * 1.3;
        return (
          <div
            key={m.id}
            style={{
              position: 'absolute',
              left: below ? x - boxW / 2 : right ? x + 22 * u : undefined,
              right: below || right ? undefined : width - x + 22 * u,
              width: below ? boxW : undefined,
              top: below ? y + 16 * u : y - 26 * u,
              opacity: p * (i === 0 ? 1 - prog(frame, 124, 134) : 1),
              fontFamily: F.ui,
              fontWeight: 700,
              fontSize: 27 * u,
              color: rgba(C.ivoryWarm, 0.92),
              textAlign: below ? 'center' : right ? 'left' : 'right',
              whiteSpace: 'nowrap',
              textShadow: '0 2px 10px rgba(0,0,0,.8)',
            }}
          >
            {short}
            <div style={{ fontWeight: 700, fontSize: 24 * u, color: C.goldPale }}>{fmtM(m.distance)}</div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: c[0] - 40 * u, top: c[1] + 24 * u, width: 80 * u, textAlign: 'center', fontFamily: F.ui, fontWeight: 800, fontSize: 22 * u, color: C.mint, opacity: appear }}>Anda</div>
      {/* masjid terdekat disorot */}
      <SpotRing box={{ x: nx - 46 * u, y: ny - 46 * u, w: 92 * u, h: 92 * u }} round appear={prog(frame, 120, 136)} u={u} start={120} />
      <div
        style={{
          position: 'absolute',
          left: landscape ? nx - 470 * u : Math.max(40 * u, nx - 500 * u),
          top: ny - 200 * u,
          width: 460 * u,
          padding: `${18 * u}px ${22 * u}px`,
          borderRadius: 22 * u,
          background: rgba('#04100c', 0.92),
          border: `${1.5 * u}px solid ${rgba(C.goldLight, 0.7)}`,
          boxShadow: `0 ${20 * u}px ${40 * u}px -${12 * u}px rgba(0,0,0,.7)`,
          opacity: prog(frame, 150, 174),
          transform: `translateY(${(1 - prog(frame, 150, 174, ease.land)) * 20 * u}px)`,
        }}
      >
        <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 20 * u, letterSpacing: '0.16em', textTransform: 'uppercase', color: C.goldLight }}>Terdekat</div>
        <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 36 * u, color: C.ivoryWarm, lineHeight: 1.15 }}>{near.name}</div>
        <div style={{ marginTop: 6 * u, fontFamily: F.ui, fontWeight: 600, fontSize: 25 * u, color: C.goldPale }}>
          {near.label} · ±{near.walk} menit jalan kaki
        </div>
      </div>
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Masjid terdekat, langsung dari notifikasi." sub="Contoh di Kota Bekasi · data OpenStreetMap · jarak & arah dihitung di perangkat." u={u} width={S.titleW} size={S.titleSize} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ kartu rekomendasi di aplikasi */
export function V3MasjidPhone({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, phoneW, phoneTop } = S;
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const rec = rects['masjid-tall'].recommend;
  const scroll = tw(frame, [20, len - 10], [rec.y - 70, rec.y + 150], ease.glide);
  const pop = prog(frame, 144, 172, ease.land);
  // lanskap: kartu "keluar" dari tepi kiri ponsel, di bawah subjudul (tidak menimpa teks)
  const popScale = (landscape ? 1.2 : 1.34) * u;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px) rotateY(${landscape ? -8 : 0}deg)` }}>
        <PhoneV3 width={phoneW} src="m-masjid-tall" scroll={scroll} shine={tw(frame, [0, len], [0.2, 1])} status="#0f1613" />
      </div>
      {pop > 0.001 && (
        <div
          style={{
            position: 'absolute',
            left: landscape ? S.cx - phoneW / 2 - (rec.w * popScale) / 2 : width / 2 - (rec.w * popScale) / 2,
            top: landscape ? height * 0.42 : phoneTop + 390 * u,
            // cepat pekat: kartu menimpa ponsel, jadi jangan lama tembus pandang (dobel gambar)
            opacity: Math.min(1, pop * 2.5),
            transform: `translateY(${(1 - pop) * 40 * u}px) scale(${0.92 + 0.08 * pop})`,
          }}
        >
          <PopCard src="m-masjid-tall" rect={rec} scale={popScale} u={u} />
        </div>
      )}
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Ke masjid, rutenya siap." sub="Rute jalan kaki atau kendaraan dibuka di aplikasi peta." u={u} width={S.titleW} size={S.titleSize} />
      </div>
      {landscape ? (
        <div style={{ position: 'absolute', left: S.chipX, top: S.chipY, display: 'grid', gap: 16 * u, justifyItems: 'start' }}>
          <Chip icon={Footprints} text="Rute jalan kaki & kendaraan" theme={theme} start={36} u={u} />
          <Chip icon={MapPin} text="Ditambah 2 alternatif terdekat" theme={theme} start={72} u={u} />
          <Chip icon={ShieldCheck} text="Lokasi hanya bila Anda izinkan" theme={theme} start={108} u={u} />
        </div>
      ) : (
        <>
          <Chip icon={Footprints} text="Rute jalan kaki & kendaraan" theme={theme} start={36} u={u} style={{ position: 'absolute', left: 40 * u, top: phoneTop + 60 * u }} />
          <Chip icon={MapPin} text="Ditambah 2 alternatif terdekat" theme={theme} start={72} u={u} from="right" style={{ position: 'absolute', right: 40 * u, top: phoneTop + 190 * u }} />
        </>
      )}
    </AbsoluteFill>
  );
}
