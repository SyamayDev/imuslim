import { ArrowRight, Bell, BookOpen, CalendarRange, Clock3, Flame, Target, TrendingUp, Trophy } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { quranDays } from '../app/activity.js';
import { useCollection } from '../app/activity-db.js';
import { quranGoalStore, quranStore, reminderStore } from '../app/stores.js';
import { PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { Skeleton } from '../components/ui/Status.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useNow } from '../hooks/useNow.js';
import { getSurahMeta } from '../services/api/quran.js';
import { addDays, weekdayOf } from '../utils/fasting.js';
import { DAY_NAMES, formatLongDate, formatShortDate, localIso, MONTH_NAMES, number } from '../utils/format.js';
import { dailySeries, GOAL_PRESETS, goalProgress, khatamPlan, pagesRead, streakSummary, TOTAL_AYAHS, uniqueAyahsSince } from '../utils/quran-stats.js';
import { useStore } from '../utils/storage.js';
import './tilawah.css';

export default function Tilawah() {
  useDocumentMeta({
    title: "Tilawah & Quran Streak",
    description: "Bangun kebiasaan membaca Al-Qur'an: streak harian, target ayat atau halaman, grafik mingguan & bulanan, kalender aktivitas, dan rencana khatam. Data tersimpan di perangkat.",
    path: '/tilawah',
  });
  const now = useNow(60000);
  const days = useCollection(quranDays);
  const today = now == null ? null : localIso(new Date(now));
  return (
    <div className="page tilawah">
      <PageHeader
        eyebrow="Kebiasaan membaca"
        title="Tilawah & Streak"
        description="Konsisten sedikit demi sedikit. Ayat tercatat saat benar-benar Anda baca atau dengarkan di halaman surah, bukan saat halaman dibuka."
        icon={TrendingUp}
      />
      {today && days.ready ? <TilawahApp today={today} days={days.map} /> : <TilawahSkeleton />}
      <SourceNote>
        Cara menghitung: ayat tercatat bila minimal 60% bagiannya tampil di layar selama waktu yang sebanding dengan panjangnya (2,5–15 detik) saat tab aktif, bila murattal ayat
        itu selesai diputar, atau bila Anda menandainya “terakhir dibaca”. Satu ayat dihitung sekali per hari, memakai tanggal di perangkat Anda. Waktu membaca adalah perkiraan.
        Halaman mengikuti mushaf Madinah 604 halaman (data api.alquran.cloud). Semua catatan hanya tersimpan di perangkat ini dan ikut diekspor dari Pengaturan.
      </SourceNote>
    </div>
  );
}

function TilawahSkeleton() {
  return (
    <div className="tilawah-grid" aria-busy="true">
      <Skeleton height={190} radius={20} />
      <Skeleton height={190} radius={20} />
      <Skeleton height={260} radius={20} />
      <span className="visually-hidden" role="status">
        Memuat catatan tilawah…
      </span>
    </div>
  );
}

function TilawahApp({ today, days }) {
  const goal = useStore(quranGoalStore);
  const quran = useStore(quranStore);
  const rem = useStore(reminderStore);
  const summary = useMemo(() => streakSummary(days, today), [days, today]);
  const todayDay = days.get(today);
  const progress = goalProgress(todayDay, goal);
  const week = useMemo(() => dailySeries(days, today, 7), [days, today]);
  const month = useMemo(() => dailySeries(days, today, 30), [days, today]);
  const minutes = Math.round(summary.totalSeconds / 60);
  const last = quran.lastRead;
  const lastMeta = last ? getSurahMeta(last.surah) : null;

  return (
    <>
      <div className="tilawah-grid">
        <section className="panel streak-hero" aria-labelledby="streak-now">
          <div className="streak-hero__main">
            <span className="streak-hero__icon" aria-hidden="true">
              <Flame />
            </span>
            <div>
              <p className="eyebrow">Streak saat ini</p>
              <h2 id="streak-now" className="streak-hero__value">
                <span className="tabular">{summary.current}</span> hari
              </h2>
              <p className="streak-hero__msg">
                {summary.todayRead
                  ? 'Bacaan hari ini sudah tercatat. Semoga istiqamah.'
                  : summary.current > 0
                    ? 'Belum ada bacaan hari ini. Lanjutkan beberapa ayat untuk menjaga streak.'
                    : summary.totalDays > 0
                      ? 'Setiap hari adalah kesempatan baru. Mulai lagi dengan beberapa ayat hari ini.'
                      : 'Mulai dengan beberapa ayat hari ini. Setiap ayat berarti.'}
              </p>
            </div>
          </div>
          <dl className="streak-stats">
            <div>
              <dt>
                <Trophy aria-hidden="true" /> Terpanjang
              </dt>
              <dd className="tabular">{summary.longest} hari</dd>
            </div>
            <div>
              <dt>
                <CalendarRange aria-hidden="true" /> Total hari
              </dt>
              <dd className="tabular">{summary.totalDays}</dd>
            </div>
            <div>
              <dt>
                <BookOpen aria-hidden="true" /> Total ayat
              </dt>
              <dd className="tabular">{number(summary.totalAyahs)}</dd>
            </div>
            <div>
              <dt>
                <Clock3 aria-hidden="true" /> Waktu baca
              </dt>
              <dd className="tabular" title="Perkiraan waktu membaca aktif">±{minutes < 60 ? `${minutes} mnt` : `${Math.floor(minutes / 60)} j ${minutes % 60} mnt`}</dd>
            </div>
          </dl>
          <div className="cluster streak-hero__actions">
            <Link to={last ? `/quran/${last.surah}?ayat=${last.ayah}` : '/quran'} className="btn btn--primary">
              <BookOpen aria-hidden="true" /> {last ? `Lanjutkan ${lastMeta?.latin ?? `surah ${last.surah}`} ayat ${last.ayah}` : 'Mulai membaca'}
            </Link>
            <Link to="/pengingat" className="btn">
              <Bell aria-hidden="true" /> {rem.enabled && rem.quran.on ? `Pengingat ${rem.quran.time}` : 'Atur pengingat'}
            </Link>
          </div>
        </section>

        <GoalCard goal={goal} progress={progress} todayDay={todayDay} />
      </div>

      <div className="tilawah-grid tilawah-grid--charts">
        <BarChart id="minggu" title="7 hari terakhir" series={week} today={today} labelOf={(d) => DAY_NAMES[weekdayOf(d)].slice(0, 3)} goal={goal.unit === 'ayat' ? goal.amount : null} />
        <BarChart id="bulan" title="30 hari terakhir" series={month} today={today} labelOf={(d, i) => (i % 5 === 4 || i === 0 ? String(Number(d.slice(8))) : '')} goal={goal.unit === 'ayat' ? goal.amount : null} compact />
      </div>

      <div className="tilawah-grid">
        <ActivityCalendar days={days} today={today} />
        <KhatamCard goal={goal} days={days} today={today} />
      </div>

      <History days={days} today={today} goal={goal} />
    </>
  );
}

function GoalCard({ goal, progress, todayDay }) {
  const id = useId();
  const [custom, setCustom] = useState(goal.unit === 'ayat' && !GOAL_PRESETS.some((p) => p.unit === 'ayat' && p.amount === goal.amount) ? String(goal.amount) : '');
  const activePreset = GOAL_PRESETS.find((p) => p.unit === goal.unit && p.amount === goal.amount)?.id ?? 'custom';
  const pct = Math.round(progress.ratio * 100);
  const pages = todayDay ? pagesRead(todayDay.ayahs) : 0;
  return (
    <section className="panel goal" aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`} className="panel__title">
        <Target aria-hidden="true" /> Target harian
      </h2>
      <div className="goal__ring" role="img" aria-label={`Capaian hari ini ${progress.done} dari ${progress.amount} ${progress.unit}, ${pct} persen`}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" className="goal__track" />
          <circle cx="60" cy="60" r="52" className="goal__fill" style={{ strokeDasharray: `${progress.ratio * 326.7} 326.7` }} />
        </svg>
        <span className="goal__value">
          <strong className="tabular">{progress.done}</strong>
          <span>
            / {progress.amount} {progress.unit}
          </span>
        </span>
      </div>
      <p className="goal__status" role="status">
        {progress.met ? 'Target hari ini tercapai. Alhamdulillah.' : `${pct}% dari target hari ini.`}
        {todayDay ? ` Hari ini: ${todayDay.ayahs.length} ayat ≈ ${number(pages, 1)} halaman.` : ''}
      </p>
      <div className="chips" role="group" aria-label="Pilih target">
        {GOAL_PRESETS.map((p) => (
          <button key={p.id} type="button" className="chip" aria-pressed={activePreset === p.id} onClick={() => quranGoalStore.set((g) => ({ ...g, unit: p.unit, amount: p.amount }))}>
            {p.label}
          </button>
        ))}
      </div>
      <form
        className="goal__custom"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Math.round(Number(custom));
          if (n >= 1 && n <= 1000) quranGoalStore.set((g) => ({ ...g, unit: 'ayat', amount: n }));
        }}
      >
        <label htmlFor={`${id}-c`} className="field__label">
          Target khusus (ayat per hari)
        </label>
        <div className="cluster">
          <input id={`${id}-c`} className="input" type="number" inputMode="numeric" min="1" max="1000" value={custom} onChange={(e) => setCustom(e.target.value)} />
          <button type="submit" className="btn btn--sm" disabled={!(Number(custom) >= 1 && Number(custom) <= 1000)}>
            Simpan
          </button>
        </div>
        <p className="field__hint">Target bisa diubah kapan saja; histori bacaan tidak berubah.</p>
      </form>
    </section>
  );
}

/** Grafik batang satu seri (ayat per hari) dengan tooltip per batang & tampilan tabel. */
function BarChart({ id, title, series, today, labelOf, goal, compact = false }) {
  const max = Math.max(goal ?? 0, ...series.map((s) => s.ayahs), 1);
  const total = series.reduce((n, s) => n + s.ayahs, 0);
  const activeDays = series.filter((s) => s.ayahs > 0).length;
  return (
    <section className="panel chart" aria-labelledby={`chart-${id}`}>
      <div className="chart__head">
        <h2 id={`chart-${id}`} className="panel__title">
          {title}
        </h2>
        <p className="chart__sum">
          <strong className="tabular">{number(total)}</strong> ayat · {activeDays} hari membaca
        </p>
      </div>
      <div className={`bars ${compact ? 'bars--compact' : ''}`} role="list" aria-label={`Ayat per hari, ${title}`}>
        {goal && (
          <span className="bars__goal" style={{ bottom: `${(goal / max) * 100}%` }} aria-hidden="true">
            <span>target {goal}</span>
          </span>
        )}
        {series.map((s, i) => (
          <div key={s.date} className={`bar ${s.date === today ? 'is-today' : ''}`} role="listitem" tabIndex={0} aria-label={`${formatLongDate(s.date)}: ${s.ayahs} ayat`}>
            <span className="bar__fill" style={{ height: `${s.ayahs ? Math.max(4, (s.ayahs / max) * 100) : 0}%` }} />
            <span className="bar__tip" aria-hidden="true">
              <strong>{s.ayahs} ayat</strong>
              {formatShortDate(s.date)}
            </span>
            <span className="bar__label" aria-hidden="true">
              {labelOf(s.date, i)}
            </span>
          </div>
        ))}
      </div>
      <details className="chart__table">
        <summary>Lihat sebagai tabel</summary>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Tanggal</th>
              <th scope="col">Ayat</th>
            </tr>
          </thead>
          <tbody>
            {series.map((s) => (
              <tr key={s.date}>
                <td>{formatLongDate(s.date)}</td>
                <td className="tabular">{s.ayahs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

const LEVELS = ['Tidak membaca', '1–4 ayat', '5–19 ayat', '20–49 ayat', '≥ 50 ayat'];
const levelOf = (n) => (n === 0 ? 0 : n < 5 ? 1 : n < 20 ? 2 : n < 50 ? 3 : 4);

function ActivityCalendar({ days, today }) {
  const [ty, tm] = today.split('-').map(Number);
  const [cursor, setCursor] = useState({ y: ty, m: tm });
  const move = (delta) =>
    setCursor(({ y, m }) => {
      const t = new Date(Date.UTC(y, m - 1 + delta, 1));
      return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 };
    });
  const first = new Date(Date.UTC(cursor.y, cursor.m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(cursor.y, cursor.m, 0)).getUTCDate();
  const cells = [...Array.from({ length: first }, () => null), ...Array.from({ length: count }, (_, i) => `${cursor.y}-${String(cursor.m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`)];
  const isCurrent = cursor.y === ty && cursor.m === tm;
  return (
    <section className="panel heat" aria-labelledby="heat-title">
      <div className="heat__head">
        <button type="button" className="icon-btn icon-btn--outline icon-btn--sm" onClick={() => move(-1)} aria-label="Bulan sebelumnya">
          <ArrowRight style={{ transform: 'scaleX(-1)' }} />
        </button>
        <h2 id="heat-title" className="panel__title">
          Kalender aktivitas · {MONTH_NAMES[cursor.m - 1]} {cursor.y}
        </h2>
        <button type="button" className="icon-btn icon-btn--outline icon-btn--sm" onClick={() => move(1)} disabled={isCurrent} aria-label="Bulan berikutnya">
          <ArrowRight />
        </button>
      </div>
      <ol className="heat__grid" aria-label={`Aktivitas membaca ${MONTH_NAMES[cursor.m - 1]} ${cursor.y}`}>
        {DAY_NAMES.map((d) => (
          <li key={d} className="heat__dow" aria-hidden="true">
            {d.slice(0, 1)}
          </li>
        ))}
        {cells.map((iso, i) => {
          if (!iso) return <li key={`e${i}`} aria-hidden="true" />;
          const n = days.get(iso)?.ayahs?.length ?? 0;
          const future = iso > today;
          return (
            <li key={iso} className={`heat__cell heat--${future ? 'future' : levelOf(n)} ${iso === today ? 'is-today' : ''}`} title={future ? undefined : `${formatShortDate(iso)}: ${n} ayat`}>
              <span className="visually-hidden">{future ? `${formatLongDate(iso)}: belum terjadi` : `${formatLongDate(iso)}: ${n} ayat`}</span>
            </li>
          );
        })}
      </ol>
      <ul className="heat__legend" aria-label="Keterangan intensitas">
        {LEVELS.map((l, i) => (
          <li key={l}>
            <i className={`heat__cell heat--${i}`} aria-hidden="true" /> {l}
          </li>
        ))}
      </ul>
    </section>
  );
}

function KhatamCard({ goal, days, today }) {
  const id = useId();
  const [choice, setChoice] = useState('30');
  const [customDays, setCustomDays] = useState('');
  const plan = goal.khatam;
  const read = plan ? uniqueAyahsSince(days, plan.start) : 0;
  const info = plan ? khatamPlan(plan, today, read) : null;
  const start = (n) => quranGoalStore.set((g) => ({ ...g, khatam: { days: n, start: today } }));
  const daysValue = choice === 'custom' ? Math.round(Number(customDays)) : Number(choice);
  return (
    <section className="panel khatam" aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`} className="panel__title">
        <CalendarRange aria-hidden="true" /> Rencana khatam
      </h2>
      {info ? (
        <>
          <p className="khatam__line">
            {info.finished ? (
              <strong>Seluruh 6.236 ayat sudah tercatat sejak rencana dimulai. Alhamdulillah, khatam.</strong>
            ) : (
              <>
                Baca sekitar <strong className="tabular">{info.perDay} ayat per hari</strong> untuk khatam pada {formatLongDate(info.endDate)} ({info.daysLeft} hari lagi).
              </>
            )}
          </p>
          <div className="progress" aria-hidden="true">
            <i style={{ transform: `scaleX(${read / TOTAL_AYAHS})` }} />
          </div>
          <p className="subtle khatam__meta">
            {number(read)} dari 6.236 ayat unik dibaca sejak {formatShortDate(plan.start)} ({number((read / TOTAL_AYAHS) * 100, 1)}%). Target harian di atas tidak berubah otomatis.
          </p>
          <div className="cluster">
            <button type="button" className="btn btn--sm" onClick={() => quranGoalStore.set((g) => ({ ...g, unit: 'ayat', amount: Math.min(1000, Math.max(1, info.perDay)) }))}>
              Jadikan target harian
            </button>
            <button type="button" className="btn btn--sm" onClick={() => quranGoalStore.set((g) => ({ ...g, khatam: null }))}>
              Hentikan rencana
            </button>
          </div>
        </>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (daysValue >= 7 && daysValue <= 730) start(daysValue);
          }}
        >
          <p className="muted">Tentukan berapa lama Anda ingin mengkhatamkan Al-Qur'an. iMuslim menghitung jumlah ayat per hari dari ayat yang benar-benar tercatat.</p>
          <div className="chips" role="radiogroup" aria-label="Lama khatam">
            {[
              ['30', '30 hari'],
              ['60', '60 hari'],
              ['custom', 'Lainnya'],
            ].map(([v, l]) => (
              <label key={v} className="chip">
                <input type="radio" name={`${id}-k`} value={v} checked={choice === v} onChange={() => setChoice(v)} /> {l}
              </label>
            ))}
          </div>
          {choice === 'custom' && (
            <div className="field">
              <label htmlFor={`${id}-d`} className="field__label">
                Jumlah hari (7–730)
              </label>
              <input id={`${id}-d`} className="input" type="number" inputMode="numeric" min="7" max="730" value={customDays} onChange={(e) => setCustomDays(e.target.value)} />
            </div>
          )}
          <p className="field__hint">{daysValue >= 7 && daysValue <= 730 ? `≈ ${Math.ceil(TOTAL_AYAHS / daysValue)} ayat per hari, mulai hari ini.` : 'Isi antara 7 dan 730 hari.'}</p>
          <div>
            <button type="submit" className="btn btn--sm btn--primary" disabled={!(daysValue >= 7 && daysValue <= 730)}>
              Mulai rencana
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function History({ days, today, goal }) {
  const list = [...days.values()].filter((d) => d.date <= today && d.ayahs.length).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  return (
    <section className="panel history" aria-labelledby="riwayat-tilawah">
      <h2 id="riwayat-tilawah" className="panel__title">
        Riwayat membaca
      </h2>
      {list.length === 0 ? (
        <p className="muted">Belum ada catatan. Buka surah mana pun dan baca beberapa ayat; catatannya muncul di sini.</p>
      ) : (
        <ul className="history__list">
          {list.map((d) => {
            const g = goalProgress(d, goal);
            const names = d.surahs.map((s) => getSurahMeta(s)?.latin ?? `Surah ${s}`);
            return (
              <li key={d.date} className="history__item">
                <span className="history__date">{d.date === today ? 'Hari ini' : d.date === addDays(today, -1) ? 'Kemarin' : formatShortDate(d.date)}</span>
                <span className="history__main">
                  <strong className="tabular">{d.ayahs.length} ayat</strong> · {names.slice(0, 3).join(', ')}
                  {names.length > 3 ? ` +${names.length - 3}` : ''}
                </span>
                <span className="history__meta subtle">
                  {d.sessions} sesi · ±{Math.max(1, Math.round(d.seconds / 60))} menit {g.met ? '· target tercapai' : ''}
                </span>
                {d.last && (
                  <Link to={`/quran/${d.last.surah}?ayat=${d.last.ayah}`} className="history__link" aria-label={`Buka ${getSurahMeta(d.last.surah)?.latin ?? ''} ayat ${d.last.ayah}`}>
                    <ArrowRight aria-hidden="true" />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
