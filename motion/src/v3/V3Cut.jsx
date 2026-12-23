// Perakit video v3: dunia (langit jam-dunia) sekali di bawah, adegan di atasnya, lalu vignette +
// grain. Adegan menerima `from` (frame global awal segmen) & `theme` sebagai props.
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { FilmFinish } from '../components/Atmosphere.jsx';
import { V3Adzan, V3MasjidPhone, V3Radar } from './scenes/Subuh.jsx';
import { V3Baca, V3Bawel, V3HariIni, V3StreakPagi } from './scenes/Pagi.jsx';
import { V3Buku, V3Kajian, V3Kiblat, V3Puasa, V3Tasbih } from './scenes/Sore.jsx';
import { V3Finale, V3Maghrib, V3Recap, V3Sudah, V3Tour } from './scenes/Malam.jsx';
import { V3Dawn, V3Open } from './scenes/Open.jsx';
import { SEGMENTS } from './timeline.js';
import { World } from './World.jsx';
import { ease, prog } from '../lib/motion.js';

// Adegan yang bersambung langsung ke adegan berikutnya (tanpa gerak keluar bersama).
const CONTINUOUS = new Set(['V3Open', 'V3Recap', 'V3Finale']);

/** Gerak keluar bersama: geser pendek ke atas seperti swipe (opasitas diatur adegan). */
function Shell({ len, children }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const u = Math.min(width, height) / 1080;
  const exit = prog(frame, len - 20, len, ease.dive);
  return <AbsoluteFill style={{ transform: `translateY(${-exit * 70 * u}px) scale(${1 - exit * 0.02})` }}>{children}</AbsoluteFill>;
}

const SCENES = { V3Open, V3Dawn, V3Adzan, V3Radar, V3MasjidPhone, V3HariIni, V3StreakPagi, V3Bawel, V3Baca, V3Kajian, V3Buku, V3Kiblat, V3Tasbih, V3Puasa, V3Maghrib, V3Sudah, V3Tour, V3Recap, V3Finale };

export function V3Cut() {
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <World />
      {SEGMENTS.map((seg) => {
        const Scene = SCENES[seg.scene];
        return (
          <Sequence key={seg.scene} from={seg.from} durationInFrames={seg.dur} name={seg.scene}>
            {CONTINUOUS.has(seg.scene) ? (
              <Scene from={seg.from} len={seg.dur} theme={seg.theme} time={seg.time} part={seg.part} />
            ) : (
              <Shell len={seg.dur}>
                <Scene from={seg.from} len={seg.dur} theme={seg.theme} time={seg.time} part={seg.part} />
              </Shell>
            )}
          </Sequence>
        );
      })}
      <FilmFinish grain={0.045} vignette={0.5} />
    </AbsoluteFill>
  );
}
