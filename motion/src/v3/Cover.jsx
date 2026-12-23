// Sampul reel v3 (1080×1920; isi penting di tengah 1080×1440 agar utuh di grid profil 3:4) dan
// thumbnail YouTube (1280×720). Langit fajar dari model langit yang sama dengan video.
import { AbsoluteFill } from 'remotion';
import { GoldDust, LightRays } from '../components/Atmosphere.jsx';
import { Mark, Wordmark } from '../components/Brand.jsx';
import { Lattice, Rosette } from '../components/Ornaments.jsx';
import { C, F, mix, rgba } from '../lib/theme.js';
import { skyAt } from './sky.js';
import { Three, THREE_ASPECT } from './Three.jsx';
import { PhoneV3 } from './ui.jsx';

const CHIPS = ['Adzan Android', 'Masjid terdekat', 'Streak tilawah', 'Pengingat bawel', '365 buku', 'Kiblat presisi'];

function DawnSky({ width, height, u, k = 1 }) {
  // fajar ±05.40: langit malam di atas, cahaya fajar di cakrawala
  const sky = skyAt(5 * 60 + 40);
  const silhouette = mix(mix(sky.bottom, '#04100b', 0.72), '#0b2a20', 0.2);
  const y = height;
  const base = 130 * u * k;
  const cx = width / 2;
  const s = u * k;
  const dome = (x, w, h) => `M${x - w / 2} ${y - base} C${x - w / 2} ${y - base - h} ${x + w / 2} ${y - base - h} ${x + w / 2} ${y - base} Z`;
  const minaret = (x, h, w) => `M${x - w / 2} ${y} V${y - h} L${x} ${y - h - 40 * s} L${x + w / 2} ${y - h} V${y} Z`;
  return (
    <>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, #040b10 0%, ${sky.top} 42%, ${sky.mid} 74%, ${sky.bottom} 100%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(80% 38% at 50% 100%, ${rgba('#ffb27a', 0.6)}, transparent 70%)` }} />
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        <path d={`M0 ${y - base} H${width} V${height} H0Z`} fill={silhouette} />
        <path d={dome(cx, 300 * s, 230 * s)} fill={silhouette} />
        <path d={dome(cx - 250 * s, 150 * s, 110 * s)} fill={silhouette} />
        <path d={dome(cx + 250 * s, 150 * s, 110 * s)} fill={silhouette} />
        <path d={minaret(cx - 430 * s, 380 * s, 36 * s)} fill={silhouette} />
        <path d={minaret(cx + 430 * s, 380 * s, 36 * s)} fill={silhouette} />
      </svg>
    </>
  );
}

export function V3Cover({ landscape = false }) {
  const width = landscape ? 1280 : 1080;
  const height = landscape ? 720 : 1920;
  const u = Math.min(width, height) / 1080;
  if (landscape) {
    const h3 = 500 * u;
    return (
      <AbsoluteFill style={{ background: C.night }}>
        <DawnSky width={width} height={height} u={u} k={0.55} />
        <Lattice progress={1} tile={150 * u} strokeWidth={1 * u} opacity={0.08} />
        <LightRays x={62} y={46} spread={60} intensity={0.55} />
        <GoldDust count={60} seed="thumb" rise={0} />
        <div style={{ position: 'absolute', left: 60 * u, top: 150 * u, display: 'grid', gap: 22 * u }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 * u }}>
            <Mark size={120 * u} depth={5} glint={0.55} glow={6 * u} id="th-mk" />
            <Wordmark height={104 * u} reveal={1} glint={0.5} depth={3} id="th-wm" />
          </div>
          <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 100 * u, lineHeight: 1.02, color: C.ivoryWarm, textShadow: '0 4px 30px rgba(0,0,0,.6)' }}>
            Apa yang baru
            <br />
            di iMuslim?
          </div>
          <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 34 * u, color: C.goldPale }}>Satu hari bersama iMuslim — dari Subuh sampai malam</div>
        </div>
        <div style={{ position: 'absolute', right: -40 * u, top: 90 * u, transform: 'rotate(8deg)' }}>
          <PhoneV3 width={270 * u} src="m-masjid-rekomendasi" />
        </div>
        <div style={{ position: 'absolute', left: width * 0.53, top: height / 2 - h3 / 2 - 10 * u }}>
          <Three height={h3} depth={14} glint={0.5} glow={16 * u} id="th-3" />
        </div>
      </AbsoluteFill>
    );
  }
  const h3 = 560 * u;
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <DawnSky width={width} height={height} u={u} />
      <Lattice progress={1} tile={150 * u} strokeWidth={1 * u} opacity={0.08} />
      <Rosette cx={width / 2} cy={height * 0.42} R={width * 0.55} draw={1} rotate={8} strokeWidth={1.4 * u} opacity={0.16} glow={0} dotted={false} core={0} />
      <LightRays x={50} y={42} spread={60} intensity={0.6} />
      <GoldDust count={80} seed="cover" rise={0} />
      {/* area tengah 1080×1440 (y 240–1680): semua isi penting */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 300 * u, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22 * u }}>
        <Mark size={112 * u} depth={5} glint={0.55} glow={6 * u} id="cv-mk" />
        <Wordmark height={96 * u} reveal={1} glint={0.5} depth={3} id="cv-wm" />
      </div>
      <div style={{ position: 'absolute', left: width / 2 - (h3 * THREE_ASPECT) / 2, top: 450 * u }}>
        <Three height={h3} depth={14} glint={0.5} glow={18 * u} id="cv-3" />
      </div>
      <div style={{ position: 'absolute', left: 70 * u, right: 70 * u, top: 1060 * u, textAlign: 'center', fontFamily: F.display, fontWeight: 600, fontSize: 96 * u, lineHeight: 1.03, color: C.ivoryWarm, textShadow: '0 4px 30px rgba(0,0,0,.55)' }}>
        Apa yang baru di iMuslim?
      </div>
      <div style={{ position: 'absolute', left: 60 * u, right: 60 * u, top: 1300 * u, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 * u }}>
        {CHIPS.map((c) => (
          <span key={c} style={{ padding: `${12 * u}px ${24 * u}px`, borderRadius: 999, background: rgba('#04100c', 0.78), border: `${1.5 * u}px solid ${rgba(C.goldLight, 0.6)}`, fontFamily: F.ui, fontWeight: 700, fontSize: 32 * u, color: C.ivoryWarm }}>
            {c}
          </span>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1540 * u, textAlign: 'center', fontFamily: F.ui, fontWeight: 700, fontSize: 30 * u, letterSpacing: '0.16em', textTransform: 'uppercase', color: C.goldPale }}>
        Satu hari bersama iMuslim
      </div>
    </AbsoluteFill>
  );
}

export const V3CoverPortrait = () => <V3Cover />;
export const V3Thumb = () => <V3Cover landscape />;
