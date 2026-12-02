import { ArrowRight, BookOpen, Check, CircleDot, HandHeart, ListChecks, MonitorPlay, MoonStar, Pencil, Plus, Sun, Sunrise, Sunset, SunMoon, Trash2, Utensils } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { quranDays, toggleWorship, worshipDays } from '../app/activity.js';
import { useCollection } from '../app/activity-db.js';
import { checklistStore, fastingStore, prefsStore, quranGoalStore, quranStore } from '../app/stores.js';
import { PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { Skeleton } from '../components/ui/Status.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { NextPrayerCard } from '../features/home/NextPrayerCard.jsx';
import { useTodayPrayer } from '../features/sholat/usePrayerTimes.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useNow } from '../hooks/useNow.js';
import { getSurahMeta } from '../services/api/quran.js';
import { addDays, fastingForDate, visibleItems } from '../utils/fasting.js';
import { formatLongDate, greeting, localIso } from '../utils/format.js';
import { formatHijri, toHijri } from '../utils/hijri.js';
import { periodOf } from '../utils/day-period.js';
import { goalProgress, streakSummary } from '../utils/quran-stats.js';
import { useStore } from '../utils/storage.js';
import './hari-ini.css';

const PERIODS = [
  { id: 'pagi', label: 'Pagi', icon: Sunrise },
  { id: 'siang', label: 'Siang', icon: Sun },
  { id: 'petang', label: 'Petang', icon: Sunset },
  { id: 'malam', label: 'Malam', icon: MoonStar },
];

export default function HariIni() {
  useDocumentMeta({
    title: 'Hari Ini — Teman Ibadah Harian',
    description: "Ringkasan ibadah hari ini: waktu sholat berikutnya, dzikir pagi & petang, puasa, target tilawah, kajian pilihan, dan checklist ibadah yang bisa disesuaikan.",
    path: '/hari-ini',
  });
  const prefs = useStore(prefsStore);
  const now = useNow(60000);
  const today = now == null ? null : localIso(new Date(now));
  return (
    <div className="page hari-ini">
      <PageHeader
        eyebrow="Teman ibadah"
        title="Hari Ini"
        description="Hal-hal yang relevan untuk saat ini saja — sisanya bisa dilihat lewat pilihan waktu di bawah."
        icon={SunMoon}
      />
      <section className="today-band" aria-label="Waktu sholat berikutnya">
        <div className="today-band__text">
          <p className={`today-band__greet ${today ? '' : 'is-pending'}`}>{today ? `${greeting(new Date(now).getHours())}${prefs.name ? `, ${prefs.name}` : ''}` : ''}</p>
          <p className={`today-band__date ${today ? '' : 'is-pending'}`}>{today ? `${formatLongDate(today)} · ${formatHijri(toHijri(...today.split('-').map(Number), prefs.hijriOffset))}` : ''}</p>
        </div>
        <NextPrayerCard cityId={prefs.cityId} cityName={prefs.cityName} />
      </section>
      {today ? <Companion today={today} now={now} prefs={prefs} /> : <CompanionSkeleton />}
      <SourceNote>
        Waktu sholat dari api.myquran.com (kota pilihan Anda); tanggal Hijriah & hari puasa dihitung di perangkat dan bersifat perkiraan. Tautan dzikir membuka doa dari sumber data
        iMuslim (myQuran & equran.id). Checklist dan catatan tilawah hanya tersimpan di perangkat ini.
      </SourceNote>
    </div>
  );
}

function CompanionSkeleton() {
  return (
    <div className="companion" aria-busy="true">
      <Skeleton height={44} radius={12} />
      <div className="companion__grid">
        <Skeleton height={180} radius={20} />
        <Skeleton height={180} radius={20} />
      </div>
      <span className="visually-hidden" role="status">
        Memuat ringkasan hari ini…
      </span>
    </div>
  );
}

function Companion({ today, now, prefs }) {
  const schedule = useTodayPrayer(prefs.cityId);
  const todayTimes = schedule.days.find((d) => d.date === today)?.times ?? null;
  const current = periodOf(now, todayTimes, schedule.tz, today);
  const [chosen, setChosen] = useState(null);
  const period = chosen ?? current;

  return (
    <div className="companion">
      <div className="segmented companion__tabs" role="tablist" aria-label="Bagian hari">
        {PERIODS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={period === id} onClick={() => setChosen(id === current ? null : id)}>
            <Icon aria-hidden="true" /> {label}
            {id === current && <span className="visually-hidden"> (sekarang)</span>}
            {id === current && <i className="companion__now" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className="companion__grid" role="tabpanel" aria-label={`Ibadah ${PERIODS.find((p) => p.id === period).label.toLowerCase()}`}>
        {period === 'pagi' && <DhikrCard kind="pagi" />}
        {period === 'petang' && <DhikrCard kind="petang" />}
        <FastingCard today={today} prefs={prefs} period={period} times={todayTimes} />
        {period !== 'siang' && <QuranCard today={today} period={period} />}
        {period === 'siang' && <KajianCard />}
        {period === 'malam' && <EveningReview today={today} />}
        {period === 'siang' && <QuranCard today={today} period={period} />}
      </div>
      <Checklist today={today} />
      <nav className="companion__links" aria-label="Fitur ibadah lain">
        {[
          ['/tasbih', 'Tasbih digital', CircleDot],
          ['/puasa', 'Kalender puasa', MoonStar],
          ['/tilawah', 'Tilawah & streak', BookOpen],
          ['/kajian', 'Kajian', MonitorPlay],
        ].map(([to, label, Icon]) => (
          <Link key={to} to={to} className="row-link">
            <Icon aria-hidden="true" /> {label} <ArrowRight aria-hidden="true" className="row-link__arrow" />
          </Link>
        ))}
      </nav>
    </div>
  );
}

function DhikrCard({ kind }) {
  const pagi = kind === 'pagi';
  return (
    <section className="panel comp-card" aria-labelledby={`dzikir-${kind}`}>
      <span className="comp-card__icon" aria-hidden="true">
        <HandHeart />
      </span>
      <h2 id={`dzikir-${kind}`} className="comp-card__title">
        Dzikir {kind}
      </h2>
      <p className="muted">{pagi ? 'Awali hari dengan dzikir dan doa pagi.' : 'Tutup hari dengan dzikir dan doa petang.'}</p>
      <ul className="comp-card__links">
        <li>
          <Link to={pagi ? '/doa/myquran/65' : '/doa/myquran/67'}>{pagi ? 'Doa Menyambut Datangnya Pagi' : 'Doa Menyambut Petang Hari'}</Link>
        </li>
        <li>
          <Link to="/doa/equran/204">Lafal dzikir & keutamaannya</Link>
        </li>
      </ul>
    </section>
  );
}

function FastingCard({ today, prefs, period, times }) {
  const plan = useStore(fastingStore);
  const toast = useToast();
  const target = period === 'malam' ? addDays(today, 1) : today;
  const info = fastingForDate(target, { offset: prefs.hijriOffset, plan });
  const items = visibleItems(info, plan.shown).filter((i) => !i.blocked);
  const entry = plan.log[target];
  if (!items.length && !info.forbidden) return null;
  const isToday = target === today;
  const types = [...new Set(items.map((i) => i.type))];
  const mark = (s) => {
    fastingStore.set((f) => ({ ...f, log: { ...f.log, [target]: { s, t: types } } }));
    toast.show(s === 'done' ? 'Ditandai sudah berpuasa' : s === 'plan' ? 'Puasa diniatkan' : 'Ditandai tidak berpuasa', { type: 'info', duration: 1600 });
  };
  return (
    <section className="panel comp-card" aria-labelledby="puasa-hari">
      <span className="comp-card__icon comp-card__icon--gold" aria-hidden="true">
        {period === 'petang' && isToday ? <Utensils /> : <MoonStar />}
      </span>
      <h2 id="puasa-hari" className="comp-card__title">
        {isToday ? 'Puasa hari ini' : 'Puasa besok'}
      </h2>
      {info.forbidden ? (
        <p>{info.forbidden}: tidak berpuasa.</p>
      ) : (
        <>
          <p>{items.map((i) => i.label).join(' · ')}</p>
          {isToday && period === 'petang' && times?.maghrib && entry?.s !== 'skip' && (
            <p className="comp-card__hint">
              Berbuka pukul <strong className="tabular">{times.maghrib}</strong>.{' '}
              <Link to="/doa/equran/141">Doa berbuka puasa</Link>
            </p>
          )}
          <div className="cluster comp-card__actions">
            {isToday ? (
              <>
                <button type="button" className={`btn btn--sm ${entry?.s === 'done' ? 'btn--primary' : ''}`} aria-pressed={entry?.s === 'done'} onClick={() => mark('done')}>
                  <Check aria-hidden="true" /> Saya berpuasa
                </button>
                <button type="button" className={`btn btn--sm ${entry?.s === 'skip' ? 'btn--soft' : ''}`} aria-pressed={entry?.s === 'skip'} onClick={() => mark('skip')}>
                  Tidak hari ini
                </button>
              </>
            ) : (
              <button type="button" className={`btn btn--sm ${entry?.s === 'plan' ? 'btn--primary' : ''}`} aria-pressed={entry?.s === 'plan'} onClick={() => mark('plan')}>
                Niatkan puasa besok
              </button>
            )}
            <Link to={`/puasa?tanggal=${target}`} className="btn btn--sm btn--ghost">
              Detail <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </>
      )}
    </section>
  );
}

function QuranCard({ today, period }) {
  const days = useCollection(quranDays);
  const goal = useStore(quranGoalStore);
  const quran = useStore(quranStore);
  if (!days.ready) return <Skeleton height={180} radius={20} />;
  const day = days.map.get(today);
  const progress = goalProgress(day, goal);
  const streak = streakSummary(days.map, today);
  const last = quran.lastRead;
  return (
    <section className="panel comp-card" aria-labelledby="tilawah-hari">
      <span className="comp-card__icon" aria-hidden="true">
        <BookOpen />
      </span>
      <h2 id="tilawah-hari" className="comp-card__title">
        Target tilawah
      </h2>
      <p>
        <strong className="tabular">{progress.done}</strong> / {progress.amount} {progress.unit} hari ini
        {streak.current > 0 ? ` · streak ${streak.current} hari` : ''}
      </p>
      <div className="progress" aria-hidden="true">
        <i style={{ transform: `scaleX(${progress.ratio})` }} />
      </div>
      <p className="comp-card__hint">{progress.met ? 'Target hari ini tercapai.' : period === 'malam' ? 'Masih ada waktu untuk beberapa ayat sebelum tidur.' : 'Luangkan beberapa menit untuk tilawah.'}</p>
      <div className="cluster comp-card__actions">
        <Link to={last ? `/quran/${last.surah}?ayat=${last.ayah}` : '/quran'} className="btn btn--sm btn--primary">
          {last ? `Lanjutkan ${getSurahMeta(last.surah)?.latin ?? ''} ${last.ayah}` : "Buka Al-Qur'an"}
        </Link>
        <Link to="/tilawah" className="btn btn--sm btn--ghost">
          Statistik <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function KajianCard() {
  return (
    <section className="panel comp-card" aria-labelledby="kajian-hari">
      <span className="comp-card__icon" aria-hidden="true">
        <MonitorPlay />
      </span>
      <h2 id="kajian-hari" className="comp-card__title">
        Kajian singkat
      </h2>
      <p className="muted">Manfaatkan waktu istirahat siang untuk satu kajian pendek dari kanal pilihan.</p>
      <div className="cluster comp-card__actions">
        <Link to="/kajian" className="btn btn--sm btn--primary">
          Kajian pilihan hari ini
        </Link>
      </div>
    </section>
  );
}

function EveningReview({ today }) {
  const list = useStore(checklistStore);
  const days = useCollection(worshipDays);
  const quran = useCollection(quranDays);
  if (!days.ready) return null;
  const done = days.map.get(today)?.done ?? [];
  const count = list.items.filter((i) => done.includes(i.id)).length;
  const read = (quran.map.get(today)?.ayahs?.length ?? 0) > 0;
  return (
    <section className="panel comp-card" aria-labelledby="evaluasi">
      <span className="comp-card__icon comp-card__icon--gold" aria-hidden="true">
        <ListChecks />
      </span>
      <h2 id="evaluasi" className="comp-card__title">
        Evaluasi hari ini
      </h2>
      <p>
        <strong className="tabular">{count}</strong> dari {list.items.length} amalan di checklist tercatat{read ? ', dan tilawah hari ini sudah tercatat' : ''}.
      </p>
      <p className="comp-card__hint">Catatan ini untuk muhasabah pribadi, bukan penilaian. Apa yang terlewat hari ini bisa diupayakan esok.</p>
    </section>
  );
}

function Checklist({ today }) {
  const list = useStore(checklistStore);
  const days = useCollection(worshipDays);
  const quran = useCollection(quranDays);
  const [editing, setEditing] = useState(false);
  const done = days.map.get(today)?.done ?? [];
  const read = (quran.map.get(today)?.ayahs?.length ?? 0) > 0;
  const count = list.items.filter((i) => done.includes(i.id)).length;
  return (
    <section className="panel checklist" aria-labelledby="checklist-title">
      <div className="checklist__head">
        <h2 id="checklist-title" className="panel__title">
          <ListChecks aria-hidden="true" /> Checklist ibadah
        </h2>
        <span className="subtle tabular">
          {count}/{list.items.length}
        </span>
        <button type="button" className="btn btn--sm btn--ghost" aria-expanded={editing} onClick={() => setEditing((v) => !v)}>
          <Pencil aria-hidden="true" /> {editing ? 'Selesai' : 'Atur'}
        </button>
      </div>
      {!days.ready ? (
        <Skeleton height={120} radius={12} />
      ) : (
        <ul className="checklist__list">
          {list.items.map((item) => (
            <li key={item.id}>
              <label className="check-row">
                <input type="checkbox" checked={done.includes(item.id)} onChange={() => toggleWorship(today, item.id)} />
                <span>{item.label}</span>
              </label>
              {editing && (
                <button type="button" className="icon-btn icon-btn--sm" aria-label={`Hapus ${item.label} dari checklist`} onClick={() => checklistStore.set((c) => ({ items: c.items.filter((x) => x.id !== item.id) }))}>
                  <Trash2 />
                </button>
              )}
            </li>
          ))}
          <li>
            <label className="check-row check-row--auto">
              <input type="checkbox" checked={read} readOnly disabled />
              <span>
                Tilawah Al-Qur'an <span className="subtle">(otomatis dari catatan bacaan)</span>
              </span>
            </label>
          </li>
        </ul>
      )}
      {editing && <AddItem />}
    </section>
  );
}

function AddItem() {
  const id = useId();
  const [label, setLabel] = useState('');
  const list = useStore(checklistStore);
  const slug = useMemo(
    () =>
      label
        .toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 30),
    [label],
  );
  const exists = list.items.some((i) => i.id === slug);
  return (
    <form
      className="checklist__add"
      onSubmit={(e) => {
        e.preventDefault();
        if (slug.length < 2 || exists || list.items.length >= 20) return;
        checklistStore.set((c) => ({ items: [...c.items, { id: slug, label: label.trim() }] }));
        setLabel('');
      }}
    >
      <label htmlFor={id} className="field__label">
        Tambah amalan
      </label>
      <div className="cluster">
        <input id={id} className="input" maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="mis. Sholat Dhuha" />
        <button type="submit" className="btn btn--sm" disabled={slug.length < 2 || exists || list.items.length >= 20}>
          <Plus aria-hidden="true" /> Tambah
        </button>
      </div>
      {exists && <p className="field__hint">Amalan ini sudah ada di checklist.</p>}
    </form>
  );
}
