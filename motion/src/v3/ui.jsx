// Komponen UI video v3: judul ber-jam, chip fitur, kartu notifikasi & layar kunci, ponsel dengan
// tangkapan layar asli (bisa digulir), kartu "pop-out", dan cincin sorotan (sama dengan panduan
// sorotan aplikasi: src/features/onboarding/tour.css).
import { Clock } from 'lucide-react';
import { Img, staticFile, useCurrentFrame } from 'remotion';
import { Mark } from '../components/Brand.jsx';
import { KineticWords, Phone } from '../components/UI.jsx';
import { ease, prog, tw } from '../lib/motion.js';
import { C, F, rgba } from '../lib/theme.js';
import { themeOf } from './World.jsx';

/** Tinggi (px CSS, lebar 390) tangkapan layar panjang; lainnya 844. */
export const TALL = {
  'm-masjid-tall': 2300,
  'm-hariini-pagi-tall': 2400,
  'm-hariini-maghrib-tall': 2400,
  'm-tilawah-tall': 2300,
  'm-kajian-tall': 2400,
  'm-buku-tall': 2400,
  'm-puasa-tall': 2400,
};
export const shotH = (src) => TALL[src] ?? 844;
export const v3src = (name) => staticFile(`screens-v3/${name}.png`);

/* ------------------------------------------------------------ judul */
/** Eyebrow jam ("04.14 · SUBUH") + judul kinetik + subjudul. */
export function Title({ theme = 'dark', time, part, eyebrow, title, sub, start = 4, size = 84, u, width, align = 'left', out = null, subStart }) {
  const frame = useCurrentFrame();
  const t = themeOf(theme);
  const p = prog(frame, start, start + 26);
  const o = out == null ? 0 : prog(frame, out, out + 16, ease.glide);
  return (
    <div style={{ width, display: 'grid', gap: 16 * u, opacity: 1 - o, transform: `translateY(${-o * 30 * u}px)`, justifyItems: align === 'center' ? 'center' : 'start', textAlign: align }}>
      {(time || eyebrow) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 * u, opacity: p, transform: `translateX(${(1 - p) * -18 * u}px)` }}>
          {time && <Clock size={26 * u} strokeWidth={2.4} color={t.eyebrow} aria-hidden="true" />}
          <span style={{ fontFamily: F.ui, fontWeight: 800, fontSize: 26 * u, letterSpacing: '0.14em', color: t.eyebrow, fontVariantNumeric: 'tabular-nums' }}>{time ?? ''}</span>
          {time && part && <span style={{ width: 7 * u, height: 7 * u, background: t.eyebrow, transform: 'rotate(45deg)' }} />}
          <span style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 24 * u, letterSpacing: '0.2em', textTransform: 'uppercase', color: t.eyebrow }}>{part ?? eyebrow}</span>
        </div>
      )}
      <KineticWords
        text={title}
        start={start + 4}
        stagger={4}
        align={align}
        wordStyle={{ fontFamily: F.display, fontWeight: 600, fontSize: size * u, lineHeight: 1.05, color: t.ink, letterSpacing: '-0.012em', textShadow: t.shadow }}
      />
      {sub && (
        <div style={{ opacity: prog(frame, subStart ?? start + 16, (subStart ?? start + 16) + 26), transform: `translateY(${(1 - prog(frame, subStart ?? start + 16, (subStart ?? start + 16) + 26)) * 14 * u}px)`, fontFamily: F.ui, fontWeight: 500, fontSize: 32 * u, lineHeight: 1.4, color: t.sub, maxWidth: width }}>
          {sub}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ chip */
export function Chip({ icon: Icon, text, theme = 'dark', start, end, u, from = 'left', style }) {
  const frame = useCurrentFrame();
  const t = themeOf(theme);
  const p = prog(frame, start, start + 24, ease.land);
  const out = end == null ? 0 : prog(frame, end - 16, end, ease.glide);
  const dir = from === 'left' ? -1 : from === 'right' ? 1 : 0;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 16 * u,
        padding: `${14 * u}px ${26 * u}px ${14 * u}px ${14 * u}px`,
        borderRadius: 999,
        background: t.card,
        border: `${1.5 * u}px solid ${t.cardBorder}`,
        boxShadow: `0 ${18 * u}px ${36 * u}px -${12 * u}px ${t.lift}`,
        opacity: Math.min(1, p * 1.3) * (1 - out),
        transform: `translateX(${(1 - p) * dir * 70 * u}px) translateY(${(dir === 0 ? (1 - p) * 30 : 0) * u - out * 24 * u}px)`,
        ...style,
      }}
    >
      <div style={{ flex: 'none', width: 56 * u, height: 56 * u, borderRadius: 999, display: 'grid', placeItems: 'center', background: t.chipIconBg }}>
        <Icon size={29 * u} strokeWidth={2.1} color={C.ink} aria-hidden="true" />
      </div>
      <span style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 30 * u, lineHeight: 1.25, color: t.ink }}>{text}</span>
    </div>
  );
}

/* ------------------------------------------------------------ ponsel */
/** Halaman (panjang) yang bisa digulir di dalam layar ponsel. scroll dalam px CSS. */
export function Shot({ src, scroll = 0, screenW, style }) {
  const k = screenW / 390;
  return <Img src={v3src(src)} style={{ position: 'absolute', left: 0, top: -scroll * k, width: screenW, height: shotH(src) * k, ...style }} />;
}

/**
 * Ponsel dengan tangkapan layar asli (src) atau isi bebas (children). status: warna bilah status
 * (untuk halaman panjang yang digulir — isi tidak tampil di balik kamera/notch).
 */
export function PhoneV3({ src, scroll = 0, width, shine = 0, children, style, status = null }) {
  const screenW = width * 0.93;
  const k = screenW / 390;
  return (
    <Phone width={width} shine={shine} style={style} camera="hole">
      {src && <Shot src={src} scroll={scroll} screenW={screenW} />}
      {typeof children === 'function' ? children({ screenW, k }) : children}
      {status && <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 40 * k, background: status, boxShadow: `0 ${2 * k}px ${6 * k}px rgba(0,0,0,.12)` }} />}
    </Phone>
  );
}

/** Potongan persegi dari tangkapan layar asli, diperbesar seragam (bukan digambar ulang). */
export function PopCard({ src, rect, scale, u, radius = 24, glow = true }) {
  return (
    <div
      style={{
        position: 'relative',
        width: rect.w * scale,
        height: rect.h * scale,
        overflow: 'hidden',
        borderRadius: radius * u,
        background: C.ivory,
        boxShadow: `0 ${40 * u}px ${80 * u}px -${20 * u}px rgba(0,0,0,.6)${glow ? `, 0 0 0 ${2 * u}px ${rgba(C.goldLight, 0.8)}` : ''}`,
      }}
    >
      <Img src={v3src(src)} style={{ position: 'absolute', left: -rect.x * scale, top: -rect.y * scale, width: 390 * scale, height: shotH(src) * scale }} />
    </div>
  );
}

/* ------------------------------------------------------------ notifikasi */
/**
 * Kartu notifikasi bergaya ponsel Android (tanpa merek pihak lain). Teksnya diambil dari aplikasi
 * (src/data/v3.json: perencana pengingat, Labels.java, nearby.js). k = skala px CSS → px video.
 */
export function Notif({ k, title, body, actions = [], when = 'sekarang', dark = true, width, highlight = -1, style }) {
  const bg = dark ? 'rgba(34,42,38,.94)' : 'rgba(252,251,247,.97)';
  const ink = dark ? '#f1ece0' : '#17201c';
  const sub = dark ? 'rgba(241,236,224,.78)' : 'rgba(23,32,28,.72)';
  const act = dark ? '#8fd9b8' : '#0F5A44';
  return (
    <div style={{ width, borderRadius: 22 * k, background: bg, padding: `${13 * k}px ${15 * k}px ${actions.length ? 6 * k : 14 * k}px`, boxShadow: `0 ${10 * k}px ${26 * k}px -${8 * k}px rgba(0,0,0,.5)`, ...style }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 * k }}>
        <div style={{ width: 19 * k, height: 19 * k, borderRadius: 6 * k, background: '#0F5A44', display: 'grid', placeItems: 'center' }}>
          <Mark size={15 * k} id={`nm-${Math.round(k * 100)}`} />
        </div>
        <span style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 11.5 * k, color: sub }}>iMuslim · {when}</span>
      </div>
      <div style={{ marginTop: 7 * k, fontFamily: F.ui, fontWeight: 700, fontSize: 14.5 * k, lineHeight: 1.3, color: ink }}>{title}</div>
      <div style={{ marginTop: 3 * k, fontFamily: F.ui, fontWeight: 500, fontSize: 12.6 * k, lineHeight: 1.42, color: sub, whiteSpace: 'pre-line' }}>{body}</div>
      {actions.length > 0 && (
        <div style={{ display: 'flex', gap: 4 * k, marginTop: 6 * k, flexWrap: 'wrap' }}>
          {actions.map((a, i) => (
            <span
              key={a}
              style={{
                fontFamily: F.ui,
                fontWeight: 700,
                fontSize: 12.3 * k,
                color: act,
                padding: `${7 * k}px ${9 * k}px`,
                borderRadius: 999,
                background: i === highlight ? rgba(dark ? '#8fd9b8' : '#0F5A44', 0.16) : 'transparent',
              }}
            >
              {a}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Layar kunci: wallpaper, jam besar, tanggal; notifikasi ditaruh oleh pemanggil (children). */
export function LockScreen({ k, screenW, time, date = 'Kamis, 24 Desember', top = '#0b1630', bottom = '#3a2f55', dark = true, dim = 0, children }) {
  const ink = dark ? '#f5f1e6' : '#16211d';
  return (
    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${top}, ${bottom})`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, opacity: dark ? 0.07 : 0.06, backgroundImage: `url(${staticFile('brand/imuslim-mark.svg')})`, backgroundSize: `${90 * k}px`, backgroundRepeat: 'space' }} />
      {/* bilah status sejajar lubang kamera (pusat ±12 px CSS dari tepi atas) */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 5 * k, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: `0 ${30 * k}px`, fontFamily: F.ui, fontWeight: 600, fontSize: 12.5 * k, lineHeight: `${15 * k}px`, color: rgba(ink, 0.85) }}>
        <span>{time}</span>
        <span style={{ display: 'flex', gap: 5 * k, alignItems: 'center' }}>
          <span style={{ width: 15 * k, height: 9 * k, borderRadius: 2 * k, border: `${1.2 * k}px solid ${rgba(ink, 0.8)}` }} />
        </span>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 70 * k, textAlign: 'center', color: ink }}>
        <div style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 15 * k, opacity: 0.85 }}>{date}</div>
        <div style={{ fontFamily: F.ui, fontWeight: 300, fontSize: 84 * k, lineHeight: 1.05, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>{time}</div>
      </div>
      <div style={{ position: 'absolute', left: (screenW - 360 * k) / 2, top: 210 * k, width: 360 * k }}>{children}</div>
      {dim > 0 && <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: dim }} />}
    </div>
  );
}

/**
 * Notifikasi versi besar yang "terangkat" dari layar ponsel agar terbaca di video (isi sama
 * persis dengan kartu kecil di layar). at: muncul · out: mulai pergi. k besar ≈ 2,4 (potret).
 */
export function BigNotif({ at, out = null, k, x, y, title, body, actions = [], dark = true, when = 'sekarang', highlight = -1 }) {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = prog(frame, at, at + 26, ease.land);
  const o = out == null ? 0 : prog(frame, out, out + 18, ease.glide);
  if (o >= 1) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: Math.min(1, p * 1.5) * (1 - o), transform: `translateY(${(1 - p) * -60 * k + o * 40 * k}px) scale(${0.86 + 0.14 * p - o * 0.04})`, transformOrigin: '50% 0%' }}>
      <div style={{ borderRadius: 24 * k, boxShadow: `0 ${30 * k}px ${60 * k}px -${20 * k}px rgba(0,0,0,.6), 0 0 0 ${1.2 * k}px ${rgba(C.goldLight, 0.55)}` }}>
        <Notif k={k} width={360 * k} title={title} body={body} actions={actions} dark={dark} when={when} highlight={highlight} />
      </div>
    </div>
  );
}

/** Notifikasi yang meluncur turun (spring ringan) lalu menetap; offset = posisi tumpukan. */
export function DropIn({ at, k, children, y = 0, out = null }) {
  const frame = useCurrentFrame();
  const p = prog(frame, at, at + 22, ease.land);
  const o = out == null ? 0 : prog(frame, out, out + 16, ease.glide);
  if (frame < at) return null;
  return <div style={{ position: 'absolute', left: 0, right: 0, top: y, opacity: Math.min(1, p * 1.6) * (1 - o), transform: `translateY(${(1 - p) * -40 * k + o * -30 * k}px) scale(${0.96 + 0.04 * p})` }}>{children}</div>;
}

/* ------------------------------------------------------------ cincin sorotan */
/**
 * Cincin sorotan seperti panduan aplikasi: garis emas, dua riak yang mengembang (2 dtk, selisih
 * 1 dtk), garis putus-putus yang berputar (9 dtk), dan komet putih (2,6 dtk). Frame-based.
 * box: { x, y, w, h } px video. round: lingkaran untuk elemen kecil. appear 0..1.
 */
export function SpotRing({ box, round = false, appear = 1, u, start = 0, dim = 0, width, height }) {
  const frame = useCurrentFrame() - start;
  if (appear <= 0.001) return null;
  const sec = frame / 60;
  const ripple = (delay) => {
    const p = ((sec - delay) % 2 + 2) % 2 / 2;
    const s = 1 + (round ? 0.4 : 0.06) * ease.silk(p);
    return { transform: `scale(${s})`, opacity: (sec - delay < 0 ? 0 : 0.9 * (1 - p)) * appear };
  };
  const r = round ? Math.max(box.w, box.h) / 2 : 16 * u;
  const dashOff = -((sec / 9) % 1) * 100;
  const cometOff = -((sec / 2.6) % 1) * 100;
  const pad = 2 * u;
  const shape = (cls) =>
    round ? (
      <circle cx={box.w / 2} cy={box.h / 2} r={Math.max(1, box.w / 2 - pad)} pathLength="100" {...cls} />
    ) : (
      <rect x={pad} y={pad} width={Math.max(1, box.w - pad * 2)} height={Math.max(1, box.h - pad * 2)} rx={14 * u} pathLength="100" {...cls} />
    );
  return (
    <>
      {dim > 0 && width && (
        <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: r, boxShadow: `0 0 0 ${Math.max(width, height) * 2}px rgba(8,15,12,${0.66 * dim})` }} />
      )}
      <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: r, border: `${2 * u}px solid ${C.gold}`, opacity: appear, boxShadow: '0 0 0 1px rgba(0,0,0,.2)' }}>
        {[0, 1].map((d) => (
          <span key={d} style={{ position: 'absolute', inset: -2 * u, border: `${2 * u}px solid #f3d48f`, borderRadius: 'inherit', ...ripple(d) }} />
        ))}
        <svg width={box.w} height={box.h} viewBox={`0 0 ${box.w} ${box.h}`} style={{ position: 'absolute', inset: -2 * u, overflow: 'visible' }}>
          {shape({ fill: 'none', stroke: '#f3d48f', strokeWidth: 2 * u, strokeDasharray: '2 4', strokeDashoffset: dashOff, opacity: 0.85, strokeLinecap: 'round' })}
          {shape({ fill: 'none', stroke: '#fff', strokeWidth: 4 * u, strokeDasharray: '9 91', strokeDashoffset: cometOff, strokeLinecap: 'round', style: { filter: `drop-shadow(0 0 ${4 * u}px #f3d48f)` } })}
        </svg>
      </div>
    </>
  );
}

/** Angka yang menghitung naik (bulat) dengan pemisah ribuan Indonesia. */
export function CountUp({ to, start, dur, style }) {
  const frame = useCurrentFrame();
  const n = Math.round(tw(frame, [start, start + dur], [0, to], ease.silk));
  return <span style={{ fontVariantNumeric: 'tabular-nums', ...style }}>{n.toLocaleString('id-ID')}</span>;
}
