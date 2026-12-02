// Volume adzan per waktu sholat + pengumuman imsak (10–100%, tersimpan otomatis).
// Web: mengatur volume pemutar iMuslim saja (HTMLAudioElement.volume) — bukan volume perangkat,
// dan tidak bisa membuat suara terdengar bila perangkat/browser dibisukan.
// Android: diteruskan ke pemutar adzan native sebagai volume relatif terhadap volume alarm HP;
// iMuslim tidak mengubah volume sistem dan tetap mengikuti mode senyap/getar/Jangan Ganggu.
import { Pause, Play, Volume1, Volume2 } from 'lucide-react';
import { useId } from 'react';
import { useAudioControls, useAudioState } from '../../app/audio.jsx';
import { prefsStore, VOLUME_KEYS } from '../../app/stores.js';
import { useToast } from '../../components/ui/Toast.jsx';
import { nativeApi } from '../../native/state.js';
import { PRAYER_LABELS } from '../../utils/prayer.js';
import { ADZAN_AUDIO } from './adzan.js';

const LABEL = { ...PRAYER_LABELS, imsak: 'Pengumuman imsak' };
const srcFor = (key) => ADZAN_AUDIO[key] ?? ADZAN_AUDIO.default;

export function AdzanVolume({ prefs }) {
  const audio = useAudioControls();
  const state = useAudioState();
  const toast = useToast();
  const baseId = useId();
  const testing = state.queue?.kind === 'adzan' && state.queue.id.startsWith('preview-volume:') ? state.queue.id.split(':')[1] : null;

  const setVol = (key, pct) => {
    const v = Math.min(1, Math.max(0.1, pct / 100));
    prefsStore.set((p) => ({ ...p, adzanVolume: { ...p.adzanVolume, [key]: v } }));
    if (testing === key) audio.setVolume(v);
  };

  const test = async (key) => {
    if (__NATIVE__) {
      try {
        await nativeApi()?.test(3, key);
        toast.show(`Uji ${LABEL[key].toLowerCase()} berbunyi dalam 3 detik dengan volume ${Math.round(prefs.adzanVolume[key] * 100)}%.`, { duration: 4000 });
      } catch (error) {
        toast.show(error?.message || 'Uji suara gagal.', { type: 'error' });
      }
      return;
    }
    if (testing === key) return audio.stop();
    audio.playQueue({
      id: `preview-volume:${key}`,
      kind: 'adzan',
      title: 'Uji suara',
      tracks: [{ key, src: srcFor(key), title: `Uji ${LABEL[key]}`, subtitle: `Volume ${Math.round(prefs.adzanVolume[key] * 100)}%`, volume: prefs.adzanVolume[key] }],
    });
    return undefined;
  };

  return (
    <div className="adzan-volume" role="group" aria-labelledby={`${baseId}-t`}>
      <p id={`${baseId}-t`} className="field__label">
        <Volume2 aria-hidden="true" width={16} height={16} /> Volume adzan & imsak
      </p>
      <p className="field__hint">
        {__NATIVE__
          ? 'Relatif terhadap volume alarm HP. iMuslim tidak mengubah volume HP dan tetap mengikuti mode senyap, getar, dan Jangan Ganggu.'
          : 'Hanya mengatur volume pemutar adzan iMuslim, bukan volume perangkat. Notifikasi saat iMuslim ditutup memakai suara notifikasi bawaan perangkat.'}
      </p>
      <ul className="adzan-volume__list">
        {VOLUME_KEYS.map((key) => {
          const pct = Math.round((prefs.adzanVolume[key] ?? 1) * 100);
          const id = `${baseId}-${key}`;
          return (
            <li key={key} className="adzan-volume__row">
              <label htmlFor={id} className="adzan-volume__label">
                {LABEL[key]}
              </label>
              <Volume1 aria-hidden="true" className="adzan-volume__icon" />
              <input id={id} className="range" type="range" min="10" max="100" step="5" value={pct} onChange={(e) => setVol(key, Number(e.target.value))} aria-valuetext={`${pct} persen`} />
              <output htmlFor={id} className="adzan-volume__value tabular">
                {pct}%
              </output>
              <button type="button" className={`btn btn--sm ${testing === key ? 'btn--soft' : ''}`} onClick={() => test(key)} aria-pressed={__NATIVE__ ? undefined : testing === key} aria-label={`${testing === key ? 'Hentikan uji' : 'Uji suara'} ${LABEL[key]}`}>
                {testing === key ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />} Uji
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
