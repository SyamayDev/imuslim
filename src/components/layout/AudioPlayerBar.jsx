import { Pause, Play, Repeat, Repeat1, SkipBack, SkipForward, Timer, X } from 'lucide-react';
import { currentTrack, useAudioControls, useAudioState } from '../../app/audio.jsx';

// Ulangi ayat: mati → 3× → terus → mati. Timer tidur: 15 → 30 → 60 menit → mati.
const NEXT_REPEAT = { off: '3', 3: 'loop', loop: 'off' };
const REPEAT_LABEL = { off: 'Ulangi ayat: mati. Tekan untuk mengulang 3 kali', 3: 'Ulangi ayat 3 kali. Tekan untuk mengulang terus', loop: 'Ulangi ayat terus. Tekan untuk mematikan' };
const SLEEP_STEPS = [15, 30, 60];
const nextSleep = (min) => (min ? (SLEEP_STEPS[SLEEP_STEPS.indexOf(min) + 1] ?? null) : SLEEP_STEPS[0]);
const clock = (ms) => new Date(ms).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

const fmt = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export function AudioPlayerBar() {
  const state = useAudioState();
  const controls = useAudioControls();
  const track = currentTrack(state);
  if (!state.queue || !track) return null;

  const playing = state.status === 'playing';
  const loading = state.status === 'loading';
  const pct = state.duration > 0 ? Math.min(100, (state.current / state.duration) * 100) : 0;
  const multi = state.queue.tracks.length > 1;
  const quran = state.queue.kind === 'quran';

  return (
    <section className={`player ${quran ? 'player--extra' : ''}`} aria-label="Pemutar audio">
      <button type="button" className="player__play" onClick={controls.toggle} aria-label={playing ? 'Jeda' : 'Putar'}>
        {loading ? <span className="spinner" aria-hidden="true" /> : playing ? <Pause /> : <Play />}
      </button>
      <div className="player__meta">
        <p className="player__title">{track.title}</p>
        <p className="player__sub">
          {state.status === 'error' ? (
            <span role="alert">{state.error}</span>
          ) : (
            <>
              <span>{state.error || track.subtitle}</span>
              <span className="tabular">
                <span className="visually-hidden">Posisi </span>
                {fmt(state.current)} / {fmt(state.duration)}
              </span>
            </>
          )}
        </p>
        <div className="player__bar">
          <i style={{ width: `${pct}%` }} />
          <input
            className="player__seek"
            type="range"
            min={0}
            max={Math.max(1, state.duration)}
            step={0.5}
            value={Math.min(state.current, state.duration || 0)}
            onChange={(e) => controls.seek(Number(e.target.value))}
            aria-label="Geser posisi audio"
            disabled={!state.duration}
          />
        </div>
      </div>
      <div className="player__actions">
        {multi && (
          <>
            <button type="button" className="icon-btn hide-xs" onClick={controls.prev} aria-label="Sebelumnya" disabled={state.index === 0 && state.current < 3}>
              <SkipBack />
            </button>
            <button type="button" className="icon-btn" onClick={controls.next} aria-label="Berikutnya" disabled={state.index >= state.queue.tracks.length - 1}>
              <SkipForward />
            </button>
          </>
        )}
        {quran && (
          <>
            <button
              type="button"
              className={`icon-btn ${state.repeat !== 'off' ? 'is-active' : ''}`}
              onClick={() => controls.setRepeat(NEXT_REPEAT[state.repeat])}
              aria-label={REPEAT_LABEL[state.repeat]}
              title={REPEAT_LABEL[state.repeat]}
            >
              {state.repeat === 'off' ? <Repeat /> : <Repeat1 />}
              {state.repeat === '3' && <span className="player__badge">3×</span>}
            </button>
            <button
              type="button"
              className={`icon-btn ${state.sleepAt ? 'is-active' : ''}`}
              onClick={() => controls.setSleep(nextSleep(state.sleepMin))}
              aria-label={state.sleepAt ? `Timer tidur ${state.sleepMin} menit, berhenti pukul ${clock(state.sleepAt)}. Tekan untuk mengubah` : 'Pasang timer tidur 15 menit'}
              title={state.sleepAt ? `Berhenti pukul ${clock(state.sleepAt)}` : 'Timer tidur'}
            >
              <Timer />
              {state.sleepAt && <span className="player__badge">{state.sleepMin}</span>}
            </button>
          </>
        )}
        <button type="button" className="icon-btn" onClick={controls.stop} aria-label="Hentikan dan tutup pemutar">
          <X />
        </button>
      </div>
    </section>
  );
}
