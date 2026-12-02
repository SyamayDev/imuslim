import { CircleDot, RotateCcw } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { addTasbih, worshipDays } from '../app/activity.js';
import { useCollection } from '../app/activity-db.js';
import { tasbihStore } from '../app/stores.js';
import { ArabicText, PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { SwitchRow } from '../components/ui/Switch.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useClientValue } from '../hooks/useHydrated.js';
import { useNow } from '../hooks/useNow.js';
import { addDays } from '../utils/fasting.js';
import { formatShortDate, localIso, number } from '../utils/format.js';
import { useStore } from '../utils/storage.js';
import './hari-ini.css';

const PHRASES = [
  { id: 'subhanallah', latin: 'Subhanallah', arab: 'سُبْحَانَ اللّٰهِ', meaning: 'Mahasuci Allah' },
  { id: 'alhamdulillah', latin: 'Alhamdulillah', arab: 'اَلْحَمْدُ لِلّٰهِ', meaning: 'Segala puji bagi Allah' },
  { id: 'allahuakbar', latin: 'Allahu akbar', arab: 'اَللّٰهُ أَكْبَرُ', meaning: 'Allah Mahabesar' },
  { id: 'lailahaillallah', latin: 'La ilaha illallah', arab: 'لَا إِلٰهَ إِلَّا اللّٰهُ', meaning: 'Tiada tuhan selain Allah' },
  { id: 'istighfar', latin: 'Astaghfirullah', arab: 'أَسْتَغْفِرُ اللّٰهَ', meaning: 'Aku memohon ampun kepada Allah' },
  { id: 'bebas', latin: 'Dzikir lainnya', arab: '', meaning: 'Hitungan bebas' },
];
const TARGETS = [33, 99, 100, 1000];
const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

export default function Tasbih() {
  useDocumentMeta({ title: 'Tasbih Digital', description: 'Penghitung dzikir digital dengan target, getaran opsional, dan riwayat harian yang tersimpan di perangkat.', path: '/tasbih' });
  const settings = useStore(tasbihStore);
  const days = useCollection(worshipDays);
  const now = useNow(60000);
  const today = now == null ? null : localIso(new Date(now));
  const vibrateOk = useClientValue(canVibrate, false);
  const [count, setCount] = useState(0);
  const pending = useRef({ phrase: settings.phrase, n: 0 });
  const targetId = useId();
  const phrase = PHRASES.find((p) => p.id === settings.phrase) ?? PHRASES[0];

  // Hitungan disimpan bertahap (bukan tiap ketukan) ke riwayat harian.
  const flush = () => {
    const p = pending.current;
    if (p.n > 0) {
      addTasbih(localIso(), p.phrase, p.n);
      pending.current = { phrase: p.phrase, n: 0 };
    }
  };
  useEffect(() => {
    const t = setInterval(flush, 4000);
    const onHide = () => flush();
    window.addEventListener('pagehide', onHide);
    return () => {
      clearInterval(t);
      window.removeEventListener('pagehide', onHide);
      flush();
    };
  }, []);

  const tap = () => {
    const next = count + 1;
    setCount(next);
    pending.current = { phrase: settings.phrase, n: pending.current.n + 1 };
    if (settings.vibrate && vibrateOk) navigator.vibrate(next % settings.target === 0 ? [80, 60, 80] : 12);
  };
  const choosePhrase = (id) => {
    flush();
    pending.current = { phrase: id, n: 0 };
    setCount(0);
    tasbihStore.set((s) => ({ ...s, phrase: id }));
  };
  const reset = () => {
    flush();
    setCount(0);
  };

  const round = count % settings.target;
  const rounds = Math.floor(count / settings.target);
  const ratio = count === 0 ? 0 : round === 0 ? 1 : round / settings.target;
  const todayTotals = (today && days.map.get(today)?.tasbih) || {};
  const week = today
    ? Array.from({ length: 7 }, (_, i) => {
        const d = addDays(today, -i);
        const t = days.map.get(d)?.tasbih ?? {};
        return { date: d, total: Object.values(t).reduce((a, b) => a + b, 0) };
      })
    : [];

  return (
    <div className="page">
      <PageHeader eyebrow="Dzikir" title="Tasbih Digital" description="Ketuk lingkaran (atau tekan spasi/Enter) untuk menghitung. Hitungan tersimpan otomatis ke riwayat hari ini di perangkat Anda." icon={CircleDot} />
      <div className="tasbih">
        <section className="panel tasbih-main" aria-labelledby="tasbih-phrase">
          <div className="chips" role="radiogroup" aria-label="Bacaan dzikir">
            {PHRASES.map((p) => (
              <button key={p.id} type="button" role="radio" className="chip" aria-checked={p.id === phrase.id} onClick={() => choosePhrase(p.id)}>
                {p.latin}
              </button>
            ))}
          </div>
          {phrase.arab && <ArabicText size="lg">{phrase.arab}</ArabicText>}
          <h2 id="tasbih-phrase" className="tasbih-phrase">
            {phrase.latin} · {phrase.meaning}
          </h2>
          {/* Nama aksesibel memuat teks yang terlihat: "<hitungan> ketuk untuk menghitung …". */}
          <button type="button" className="tasbih-counter" onClick={tap}>
            <svg className="tasbih-ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="48" className="tasbih-ring__track" />
              {/* Saat 0 tidak digambar: ujung garis bulat akan tampil sebagai titik emas. */}
              {ratio > 0 && <circle cx="50" cy="50" r="48" className="tasbih-ring__fill" style={{ strokeDasharray: `${ratio * 301.6} 301.6` }} />}
            </svg>
            <span className="tasbih-counter__value">{count}</span>{' '}
            <span className="tasbih-counter__hint">ketuk</span>
            <span className="visually-hidden"> untuk menghitung {phrase.latin}</span>
          </button>
          <p className="tasbih-meta" aria-live="polite">
            {count === 0 ? `Target ${settings.target} per putaran` : `Putaran ${rounds + (round ? 1 : 0)} · ${round || settings.target}/${settings.target}`}
            {count > 0 && round === 0 ? ' — target tercapai' : ''}
          </p>
          <button type="button" className="btn btn--sm" onClick={reset} disabled={count === 0}>
            <RotateCcw aria-hidden="true" /> Mulai dari nol
          </button>
        </section>

        <div className="stack">
          <section className="panel settings-section" aria-labelledby="tasbih-set">
            <h2 id="tasbih-set" className="settings-section__title">
              Pengaturan
            </h2>
            <div className="field">
              <label htmlFor={targetId} className="field__label">
                Target per putaran
              </label>
              <select id={targetId} className="select" value={TARGETS.includes(settings.target) ? settings.target : 'lain'} onChange={(e) => e.target.value !== 'lain' && tasbihStore.set((s) => ({ ...s, target: Number(e.target.value) }))}>
                {TARGETS.map((t) => (
                  <option key={t} value={t}>
                    {t}×
                  </option>
                ))}
                {!TARGETS.includes(settings.target) && <option value="lain">{settings.target}×</option>}
              </select>
            </div>
            <SwitchRow
              label="Getar saat menghitung"
              description={vibrateOk ? 'Getar singkat tiap ketukan dan getar ganda saat target tercapai.' : 'Perangkat/browser ini tidak mendukung getaran.'}
              checked={settings.vibrate && vibrateOk}
              disabled={!vibrateOk}
              onChange={(v) => tasbihStore.set((s) => ({ ...s, vibrate: v }))}
            />
          </section>

          <section className="panel settings-section" aria-labelledby="tasbih-hist">
            <h2 id="tasbih-hist" className="settings-section__title">
              Riwayat
            </h2>
            <p className="settings-section__desc">Hari ini:</p>
            {Object.keys(todayTotals).length === 0 ? (
              <p className="muted">Belum ada hitungan tersimpan hari ini.</p>
            ) : (
              <ul className="date-list">
                {Object.entries(todayTotals).map(([id, n]) => (
                  <li key={id}>
                    {PHRASES.find((p) => p.id === id)?.latin ?? id} <strong className="tabular">{number(n)}</strong>
                  </li>
                ))}
              </ul>
            )}
            {week.some((w) => w.total) && (
              <>
                <p className="settings-section__desc">7 hari terakhir:</p>
                <ul className="date-list">
                  {week.map((w) => (
                    <li key={w.date}>
                      {w.date === today ? 'Hari ini' : formatShortDate(w.date)} <span className="tabular">{number(w.total)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>
      <SourceNote>Tasbih digital hanya alat bantu menghitung. Riwayat tersimpan di perangkat ini dan ikut diekspor dari Pengaturan.</SourceNote>
    </div>
  );
}
