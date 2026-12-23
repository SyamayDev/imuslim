// Pagi & siang: Hari Ini (berganti mengikuti bagian hari) → streak tilawah pagi → pengingat
// "bawel" yang menumpuk sepanjang siang (teks asli perencana aplikasi) → satu ayat: streak terjaga,
// pengingat berhenti. Adegan baca Al-Qur'an tenang: tidak ada elemen di atas teks ayat.
import { BookOpen, CheckCheck, Moon, Sun, Sunrise, Sunset, Target } from 'lucide-react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import v3 from '../../data/v3.json';
import rects from '../../data/v3-rects.json';
import { ease, prog, tw } from '../../lib/motion.js';
import { CUES_V3 } from '../timeline.js';
import { C, F, rgba } from '../../lib/theme.js';
import { clockAt, fmtClock } from '../sky.js';
import { bigNotifAt, useStage } from '../stage.js';
import { BigNotif, Chip, DropIn, LockScreen, Notif, PhoneV3, PopCard, Shot, SpotRing, Title } from '../ui.jsx';
import { themeOf } from '../World.jsx';

const item = (time, cat) => v3.reminders.items.find((i) => i.time === time && (!cat || i.cat === cat));
const phoneTime = (g) => fmtClock(clockAt(g)).replace('.', ':');

/* ------------------------------------------------------------ api streak */
export function Flame({ size, value, label, u, appear = 1, theme = 'light' }) {
  const frame = useCurrentFrame();
  const t = themeOf(theme);
  const wob = Math.sin(frame * 0.21) * 0.035;
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 4 * u, opacity: appear, transform: `scale(${0.8 + 0.2 * appear})` }}>
      <div style={{ position: 'relative', width: size, height: size * 1.2 }}>
        <div style={{ position: 'absolute', inset: `-${size * 0.25}px`, borderRadius: '50%', background: `radial-gradient(circle at 50% 60%, ${rgba('#ffb347', 0.45)}, transparent 62%)` }} />
        <svg width={size} height={size * 1.2} viewBox="-60 -80 120 144" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <defs>
            <linearGradient id="flame-o" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#e0662e" />
              <stop offset="0.6" stopColor="#f6a23c" />
              <stop offset="1" stopColor="#ffd27a" />
            </linearGradient>
            <linearGradient id="flame-i" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#ffd98a" />
              <stop offset="1" stopColor="#fff6dc" />
            </linearGradient>
          </defs>
          <g transform={`scale(${1 + wob} ${1 - wob * 0.6}) translate(0 ${wob * 20})`}>
            <path d="M0 -78 C 26 -48 52 -20 46 14 C 41 44 20 60 0 60 C -20 60 -42 44 -46 16 C -50 -10 -30 -26 -20 -46 C -14 -30 -6 -24 2 -26 C 10 -40 6 -58 0 -78 Z" fill="url(#flame-o)" />
            <path d="M2 -18 C 18 0 26 14 22 32 C 19 46 10 52 0 52 C -12 52 -22 44 -24 30 C -26 16 -14 6 -8 -6 C -4 2 2 4 6 2 C 8 -6 6 -12 2 -18 Z" fill="url(#flame-i)" />
          </g>
        </svg>
      </div>
      {value != null && <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: size * 0.6, lineHeight: 1, color: t.ink, fontVariantNumeric: 'tabular-nums' }}>{value}</div>}
      {label && <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: size * 0.18, letterSpacing: '0.14em', textTransform: 'uppercase', color: t.eyebrow }}>{label}</div>}
    </div>
  );
}

/* ------------------------------------------------------------ Hari Ini */
const PERIODS = [
  ['m-hariini-pagi', 'Pagi', Sunrise],
  ['m-hariini-siang', 'Siang', Sun],
  ['m-hariini-sore', 'Petang', Sunset],
  ['m-hariini-malam', 'Malam', Moon],
];

export function V3HariIni({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, u, landscape, phoneW, phoneTop } = S;
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const step = 72;
  const idx = Math.min(3, Math.floor(frame / step));
  const t = themeOf(theme);
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px)` }}>
        <PhoneV3 width={phoneW} shine={tw(frame, [0, len], [0.1, 0.9])}>
          {({ screenW }) =>
            PERIODS.map(([src], i) => {
              const o = i === 0 ? 1 : prog(frame, i * step - 4, i * step + 14, ease.glide);
              return o > 0 ? <Shot key={src} src={src} screenW={screenW} style={{ opacity: o }} /> : null;
            })
          }
        </PhoneV3>
      </div>
      <div style={{ position: 'absolute', left: landscape ? S.chipX : 36 * u, top: landscape ? S.chipY - 40 * u : phoneTop + 70 * u, display: 'grid', gap: 18 * u }}>
        {PERIODS.map(([src, label, Icon], i) => {
          const on = i === idx;
          const p = prog(frame, 12 + i * 8, 34 + i * 8, ease.land);
          return (
            <div
              key={src}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14 * u,
                padding: `${12 * u}px ${24 * u}px ${12 * u}px ${12 * u}px`,
                borderRadius: 999,
                background: on ? '#0F5A44' : t.card,
                border: `${1.5 * u}px solid ${on ? C.goldLight : t.cardBorder}`,
                boxShadow: on ? `0 0 0 ${4 * u}px ${rgba(C.goldLight, 0.35)}, 0 ${16 * u}px ${30 * u}px -${10 * u}px ${t.lift}` : `0 ${12 * u}px ${24 * u}px -${12 * u}px ${t.lift}`,
                opacity: p,
                transform: `translateX(${(1 - p) * -50 * u}px) scale(${on ? 1.06 : 1})`,
                transformOrigin: 'left center',
              }}
            >
              <div style={{ width: 50 * u, height: 50 * u, borderRadius: 999, display: 'grid', placeItems: 'center', background: on ? C.goldPale : rgba(C.gold, 0.18) }}>
                <Icon size={27 * u} strokeWidth={2.2} color={on ? C.ink : t.ink} aria-hidden="true" />
              </div>
              <span style={{ fontFamily: F.ui, fontWeight: 800, fontSize: 30 * u, color: on ? C.ivoryWarm : t.ink }}>{label}</span>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Hari Ini: yang penting, tepat waktunya." sub="Isinya berganti mengikuti bagian hari." u={u} width={S.titleW} size={S.titleSize} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ streak pagi */
export function V3StreakPagi({ from, theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, phoneW, phoneTop } = S;
  const g = from + frame;
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 - 60 * u : width / 2 - phoneW / 2 - 90 * u;
  const n = item('06:30', 'quran_streak');
  const app = prog(frame, 150, 172, ease.glide);
  const flame = prog(frame, 160, 190, ease.land);
  const big = bigNotifAt(S, { y: landscape ? undefined : phoneTop + 420 * u });
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px) rotate(${-2 * (1 - app)}deg)` }}>
        <PhoneV3 width={phoneW} shine={tw(frame, [0, len], [0.1, 0.9])}>
          {({ screenW, k }) => (
            <>
              <LockScreen k={k} screenW={screenW} time={phoneTime(g)} top="#f0d6a6" bottom="#f8eedb" dark={false}>
                <DropIn at={30} k={k}>
                  <Notif k={k} width={360 * k} title={n.title} body={n.body} dark={false} />
                </DropIn>
              </LockScreen>
              {app > 0 && <Shot src="m-tilawah-belum" screenW={screenW} style={{ opacity: app, transform: `scale(${1.04 - 0.04 * app})` }} />}
            </>
          )}
        </PhoneV3>
      </div>
      <div style={{ position: 'absolute', left: landscape ? S.cx + phoneW * 0.42 : width - 300 * u, top: landscape ? height * 0.3 : phoneTop + phoneW * 0.45, width: 260 * u, display: 'grid', justifyItems: 'center' }}>
        <Flame size={180 * u} value={12} label="hari streak" u={u} appear={flame} theme={theme} />
      </div>
      <BigNotif at={44} out={140} k={big.k} x={big.x} y={big.y} title={n.title} body={n.body} dark={false} when="06.30" />
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Streak tilawah, dijaga sepanjang hari." sub="Tercatat otomatis dari ayat yang benar-benar dibaca." u={u} width={S.titleW} size={S.titleSize} />
      </div>
      {landscape ? (
        <div style={{ position: 'absolute', left: S.chipX, top: S.chipY, display: 'grid', gap: 16 * u, justifyItems: 'start' }}>
          <Chip icon={BookOpen} text="Lanjut dari ayat terakhir" theme={theme} start={170} u={u} />
          <Chip icon={Target} text="Target harian & rencana khatam" theme={theme} start={196} u={u} />
        </div>
      ) : (
        <>
          <Chip icon={BookOpen} text="Lanjut dari ayat terakhir" theme={theme} start={170} u={u} style={{ position: 'absolute', left: 40 * u, top: phoneTop + phoneW * 1.3 }} />
          <Chip icon={Target} text="Target harian & rencana khatam" theme={theme} start={196} u={u} style={{ position: 'absolute', left: 40 * u, top: phoneTop + phoneW * 1.5 }} />
        </>
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ pengingat bawel */
const BAWEL = CUES_V3.bawel.notifs;
const BW = CUES_V3.bawel;
const BIG_AT = BAWEL.map((b) => b[3]).filter((x) => x != null);
const DZUHUR = v3.day.order.find(([, , k]) => k === 'dzuhur')[1];

export function V3Bawel({ theme, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, phoneW, phoneTop } = S;
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const appIn = prog(frame, BW.app, BW.app + 22, ease.glide);
  const big = bigNotifAt(S, { y: landscape ? undefined : phoneTop + 430 * u });
  const nag = rects['kajian-nag'].banner;
  const screenW = phoneW * 0.93;
  const k = screenW / 390;
  const bezel = phoneW * 0.035;
  const popIn = prog(frame, BW.settings, BW.settings + 26, ease.land);
  // jam yang tampil (eyebrow & layar kunci) = jam notifikasi terakhir: melompat bersama notifikasi
  // baru, tidak berputar cepat (angka yang berganti tiap frame tak terbaca dan terhitung kedipan
  // WCAG 2.3.1). Bagian hari mengikuti aturan aplikasi: pagi sampai Dzuhur, lalu siang.
  const shown = (BAWEL.findLast(([, , at]) => frame >= at) ?? BAWEL[0])[0];
  const shownPart = shown < DZUHUR ? 'Pagi' : 'Siang';
  const secondTitle = frame >= BW.app - 4;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 220 * u}px)` }}>
        <PhoneV3 width={phoneW} shine={tw(frame, [0, len], [0, 1])}>
          {({ screenW: sw, k: kk }) => (
            <>
              <LockScreen k={kk} screenW={sw} time={shown} top="#c9e0ea" bottom="#f7f0e2" dark={false}>
                {BAWEL.map(([tm, cat, at], i) => {
                  const it = item(tm, cat);
                  // tumpukan: yang terbaru di atas, yang lama turun & mengecil di belakang
                  const newer = BAWEL.filter(([, , a]) => frame >= a && a > at).length;
                  const y = newer * 62 * kk;
                  const wig = i === 4 ? Math.sin((frame - at) * 0.5) * Math.max(0, 1 - (frame - at - 22) / 30) * 2.2 : 0;
                  return (
                    <DropIn key={tm} at={at} k={kk} y={y}>
                      <div style={{ transform: `scale(${1 - newer * 0.045}) rotate(${wig}deg)`, transformOrigin: '50% 0%', opacity: 1 - newer * 0.16, zIndex: 10 - newer }}>
                        <Notif k={kk} width={360 * kk} title={it.title} body={it.body} dark={false} when={tm.replace(':', '.')} />
                      </div>
                    </DropIn>
                  );
                })}
              </LockScreen>
              {appIn > 0 && <Shot src="m-kajian-nag" screenW={sw} style={{ opacity: appIn }} />}
            </>
          )}
        </PhoneV3>
      </div>
      {BAWEL.filter((b) => b[3] != null).map(([tm, cat, , bigAt]) => {
        const it = item(tm, cat);
        const next = BIG_AT.find((x) => x > bigAt) ?? BW.app - 8;
        return <BigNotif key={tm} at={bigAt} out={next - 6} k={big.k} x={big.x} y={big.y} title={it.title} body={it.body} dark={false} when={tm.replace(':', '.')} />;
      })}
      {appIn > 0 && <SpotRing box={{ x: px + bezel + nag.x * k - 6 * u, y: phoneTop + bezel + nag.y * k - 6 * u, w: nag.w * k + 12 * u, h: nag.h * k + 12 * u }} appear={prog(frame, BW.ring, BW.ring + 16)} u={u} start={BW.ring} />}
      {popIn > 0 && (
        <div style={{ position: 'absolute', left: landscape ? width * 0.07 : width / 2 - (324 * 2.1 * u) / 2, top: landscape ? height * 0.58 : phoneTop + 520 * u, opacity: Math.min(1, popIn * 1.4), transform: `translateY(${(1 - popIn) * 30 * u}px) scale(${0.94 + 0.06 * popIn})` }}>
          <PopCard src="m-pengingat-bawel" rect={{ x: 33, y: 182, w: 324, h: 142 }} scale={(landscape ? 1.6 : 2.1) * u} u={u} />
        </div>
      )}
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        {!secondTitle ? (
          <Title theme={theme} time={shown.replace(':', '.')} part={shownPart} title="Pengingat yang (sedikit) bawel." sub="Mode Bawel: ±11× sehari — sampai Anda membaca." u={u} width={S.titleW} size={S.titleSize} out={BW.app - 22} />
        ) : (
          <div style={{ position: 'relative' }}>
            <Title theme={theme} time="14.30" part={part} title="Juga di dalam aplikasi — dan bisa diatur." sub="Bawel · Ketat · Sangat ketat · Sekali sehari" u={u} width={S.titleW} size={S.titleSize} start={BW.app} />
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ satu ayat: streak terjaga */
export function V3Baca({ theme, time, part, len }) {
  const frame = useCurrentFrame();
  const S = useStage();
  const { width, height, u, landscape, phoneW, phoneTop } = S;
  const enter = prog(frame, 0, 30, ease.silk);
  const exit = prog(frame, len - 20, len, ease.glide);
  const px = landscape ? S.cx - phoneW / 2 : width / 2 - phoneW / 2;
  const push = tw(frame, [0, len], [1, 1.03], ease.glide);
  const flame = prog(frame, 210, 236, ease.land);
  const t = themeOf(theme);
  // kartu ayat (px CSS layar) — bingkai emas tipis tanpa animasi di atas teks
  const ayahTop = 120;
  const plus = [96, 120, 144];
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: px, top: phoneTop, opacity: Math.min(1, enter * 1.4), transform: `translateY(${(1 - enter) * 160 * u}px) scale(${push})`, transformOrigin: '50% 40%' }}>
        <PhoneV3 width={phoneW} src="m-surah-kahf" shine={0}>
          {({ k }) => <div style={{ position: 'absolute', left: 14 * k, top: ayahTop * k, right: 14 * k, height: 590 * k, borderRadius: 20 * k, boxShadow: `0 0 0 ${2.5 * k}px ${rgba(C.gold, 0.85 * prog(frame, 50, 80))}` }} />}
        </PhoneV3>
      </div>
      {/* +1 ayat: di luar layar ponsel, tidak menutupi teks */}
      {plus.map((st, i) => {
        const p = prog(frame, st, st + 40, ease.silk);
        if (frame < st) return null;
        return (
          <div
            key={st}
            style={{
              position: 'absolute',
              left: landscape ? S.cx + phoneW * 0.56 : px + phoneW + 14 * u,
              top: phoneTop + phoneW * (0.62 + i * 0.12) - p * 40 * u,
              opacity: Math.min(1, p * 3) * (1 - prog(frame, st + 50, st + 70)),
              fontFamily: F.ui,
              fontWeight: 800,
              fontSize: 34 * u,
              color: '#0F5A44',
              whiteSpace: 'nowrap',
            }}
          >
            +1 ayat
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: landscape ? S.chipX : 40 * u, top: landscape ? S.chipY - 20 * u : phoneTop + phoneW * 1.62, opacity: prog(frame, 110, 136), display: 'flex', alignItems: 'center', gap: 14 * u, padding: `${14 * u}px ${24 * u}px`, borderRadius: 999, background: t.card, border: `${1.5 * u}px solid ${t.cardBorder}` }}>
        <CheckCheck size={30 * u} color="#0F5A44" strokeWidth={2.4} aria-hidden="true" />
        <span style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 29 * u, color: t.ink }}>Al-Kahf ayat 10 · tercatat</span>
      </div>
      {/* lanskap: di ruang antara chip dan ponsel — utuh di atas kubah & menara (tinggi blok ±390u) */}
      <div style={{ position: 'absolute', left: landscape ? width * 0.36 : width - 290 * u, top: landscape ? height * 0.44 : phoneTop + phoneW * 0.15, width: 260 * u, display: 'grid', justifyItems: 'center', gap: 8 * u, opacity: flame }}>
        <Flame size={170 * u} value={13} label="hari streak" u={u} appear={flame} theme={theme} />
        <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 24 * u, color: t.sub, textAlign: 'center' }}>Pengingat hari ini selesai</div>
      </div>
      <div style={{ position: 'absolute', left: S.titleX, top: S.titleY }}>
        <Title theme={theme} time={time} part={part} title="Cukup satu ayat." sub="Streak terjaga — pengingat tilawah hari itu pun berhenti." u={u} width={landscape ? S.titleW : S.titleW} size={S.titleSize} />
      </div>
    </AbsoluteFill>
  );
}
