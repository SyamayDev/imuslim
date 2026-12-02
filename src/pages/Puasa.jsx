import { Ban, Bell, CalendarCheck, CalendarPlus, Check, ChevronLeft, ChevronRight, MoonStar, Plus, ScrollText, Trash2, X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fastingStore, prefsStore, reminderStore } from '../app/stores.js';
import { PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { Skeleton } from '../components/ui/Status.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useNow } from '../hooks/useNow.js';
import { DAY_NAMES, formatLongDate, formatShortDate, localIso, MONTH_NAMES } from '../utils/format.js';
import { addDays, daysBetween, FASTING_ORDER, FASTING_TYPES, FORBIDDEN_REFS, fastingForDate, ISO_RE, isoOf, qadhaDone, syawalProgress, upcomingFasts, visibleItems } from '../utils/fasting.js';
import { formatHijri, HIJRI_MONTHS, hijriMethod, METHOD_LABEL, toHijri } from '../utils/hijri.js';
import { useStore } from '../utils/storage.js';
import './puasa.css';

const STATUS_LABEL = { plan: 'Diniatkan', done: 'Sudah berpuasa', skip: 'Tidak berpuasa' };

function setLog(iso, s, types) {
  fastingStore.set((f) => {
    const log = { ...f.log };
    if (!s) delete log[iso];
    else log[iso] = { s, t: types };
    return { ...f, log };
  });
}

export default function Puasa() {
  useDocumentMeta({
    title: 'Kalender Puasa Sunnah',
    description: 'Kalender puasa sunnah: Senin & Kamis, Ayyamul Bidh, puasa Nabi Daud, Arafah, Tasua & Asyura, enam hari Syawal, qadha, dan jadwal pribadi, lengkap dengan pengingat.',
    path: '/puasa',
  });
  const now = useNow(60000);
  const today = now == null ? null : localIso(new Date(now));
  return (
    <div className="page puasa">
      <PageHeader
        eyebrow="Ibadah"
        title="Kalender Puasa"
        description="Hari-hari puasa sunnah dihitung dari kalender Hijriah di perangkat Anda. Tandai puasa yang diniatkan atau sudah dijalankan; semua catatan tersimpan di perangkat ini."
        icon={MoonStar}
      />
      {today ? <FastingApp today={today} /> : <PuasaSkeleton />}
      <SourceNote>
        Tanggal Hijriah: {METHOD_LABEL[hijriMethod()]}, dihitung di perangkat — <strong>perkiraan</strong>. Penetapan resmi di Indonesia (sidang isbat Kementerian Agama) bisa berbeda ±1 hari, terutama untuk
        Arafah, Asyura, dan awal Syawal; sesuaikan di <Link to="/pengaturan">Pengaturan</Link>. Rujukan hadits menautkan ke teks lengkap dari sumber data hadits iMuslim (penomoran
        hadis-api-id). Informasi ini bukan fatwa; tanyakan hal fikih kepada guru atau ulama setempat.
      </SourceNote>
    </div>
  );
}

function PuasaSkeleton() {
  return (
    <div className="puasa-layout" aria-busy="true">
      <Skeleton height={420} radius={20} />
      <Skeleton height={420} radius={20} />
      <span className="visually-hidden" role="status">
        Memuat kalender puasa…
      </span>
    </div>
  );
}

function FastingApp({ today }) {
  const plan = useStore(fastingStore);
  const prefs = useStore(prefsStore);
  const rem = useStore(reminderStore);
  const offset = prefs.hijriOffset;
  const [params, setParams] = useSearchParams();
  const asked = params.get('tanggal');
  const selected = asked && ISO_RE.test(asked) ? asked : today;
  const [sy, sm] = selected.split('-').map(Number);
  const [cursor, setCursor] = useState({ y: sy, m: sm });
  const select = (iso) => setParams(iso === today ? {} : { tanggal: iso }, { replace: true });

  const upcoming = useMemo(() => upcomingFasts(today, { offset, plan, shown: plan.shown, days: 60, limit: 5 }), [today, offset, plan]);

  return (
    <>
      <div className="puasa-layout">
        <MonthGrid cursor={cursor} setCursor={setCursor} today={today} selected={selected} onSelect={select} plan={plan} offset={offset} />
        <aside className="puasa-side">
          <DayDetail iso={selected} today={today} plan={plan} offset={offset} />
          <section className="panel" aria-labelledby="next-fast">
            <h2 id="next-fast" className="panel__title">
              <CalendarCheck aria-hidden="true" /> Puasa berikutnya
            </h2>
            {upcoming.length === 0 ? (
              <p className="muted">Tidak ada hari puasa yang ditampilkan dalam 60 hari ke depan. Periksa jenis puasa yang Anda pilih di bawah.</p>
            ) : (
              <ul className="agenda">
                {upcoming.map((u) => (
                  <li key={u.iso}>
                    <button
                      type="button"
                      className="agenda__item"
                      onClick={() => {
                        const [y, m] = u.iso.split('-').map(Number);
                        setCursor({ y, m });
                        select(u.iso);
                      }}
                    >
                      <span className="agenda__when">{u.daysFromNow === 0 ? 'Hari ini' : u.daysFromNow === 1 ? 'Besok' : `${u.daysFromNow} hari lagi`}</span>
                      <span className="agenda__name">{u.items.map((i) => i.label).join(' · ')}</span>
                      <span className="agenda__date">
                        {formatLongDate(u.iso)} · {formatHijri(u.hijri)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="puasa-remind">
              <Bell aria-hidden="true" />
              {rem.enabled ? (
                <>
                  Pengingat puasa aktif. <Link to="/pengingat">Atur jam pengingat</Link>
                </>
              ) : (
                <>
                  Ingin diingatkan malam sebelumnya, saat sahur, dan saat berbuka? <Link to="/pengingat">Aktifkan pengingat</Link>
                </>
              )}
            </p>
          </section>
        </aside>
      </div>

      <div className="puasa-settings">
        <TypeSettings plan={plan} />
        <DaudSettings plan={plan} today={today} />
        <QadhaSettings plan={plan} today={today} />
        <CustomSettings plan={plan} />
        <SyawalNote plan={plan} today={today} offset={offset} />
      </div>
    </>
  );
}

function Marks({ items }) {
  return (
    <span className="fast-marks" aria-hidden="true">
      {items.slice(0, 4).map((it, i) => (
        <i key={i} className={`fast-dot fast-tone-${FASTING_TYPES[it.type]?.tone ?? 8} ${it.blocked ? 'is-blocked' : ''}`} />
      ))}
    </span>
  );
}

function MonthGrid({ cursor, setCursor, today, selected, onSelect, plan, offset }) {
  const move = (delta) =>
    setCursor(({ y, m }) => {
      const t = new Date(Date.UTC(y, m - 1 + delta, 1));
      return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 };
    });
  const cells = useMemo(() => {
    const first = new Date(Date.UTC(cursor.y, cursor.m - 1, 1)).getUTCDay();
    const count = new Date(Date.UTC(cursor.y, cursor.m, 0)).getUTCDate();
    const list = Array.from({ length: first }, () => null);
    for (let d = 1; d <= count; d++) {
      const info = fastingForDate(isoOf(cursor.y, cursor.m, d), { offset, plan });
      list.push({ d, ...info, shown: visibleItems(info, plan.shown) });
    }
    while (list.length < 42) list.push(null);
    return list;
  }, [cursor, offset, plan]);
  const days = cells.filter(Boolean);
  const a = days[0].hijri;
  const b = days[days.length - 1].hijri;
  const span = a.month === b.month ? `${HIJRI_MONTHS[a.month - 1]} ${a.year} H` : `${HIJRI_MONTHS[a.month - 1]} – ${HIJRI_MONTHS[b.month - 1]} ${b.year} H`;

  return (
    <section className="panel puasa-cal" aria-labelledby="puasa-cal-title">
      <div className="kal-head">
        <button type="button" className="icon-btn icon-btn--outline" onClick={() => move(-1)} aria-label="Bulan sebelumnya">
          <ChevronLeft />
        </button>
        <div className="kal-head__title">
          <h2 id="puasa-cal-title" aria-live="polite">
            {MONTH_NAMES[cursor.m - 1]} {cursor.y}
          </h2>
          <p>{span} · perkiraan</p>
        </div>
        <button type="button" className="icon-btn icon-btn--outline" onClick={() => move(1)} aria-label="Bulan berikutnya">
          <ChevronRight />
        </button>
      </div>
      <table className="kal-grid puasa-grid">
        <caption className="visually-hidden">
          Kalender puasa {MONTH_NAMES[cursor.m - 1]} {cursor.y}
        </caption>
        <thead>
          <tr>
            {DAY_NAMES.map((d) => (
              <th key={d} scope="col">
                <abbr title={d}>{d.slice(0, 3)}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 6 }, (_, row) => (
            <tr key={row}>
              {cells.slice(row * 7, row * 7 + 7).map((c, i) =>
                c ? (
                  <td key={c.iso}>
                    <button
                      type="button"
                      className={`kal-day ${c.iso === today ? 'is-today' : ''} ${c.iso === selected ? 'is-selected' : ''} ${c.forbidden ? 'is-forbidden' : ''} ${plan.log[c.iso]?.s === 'done' ? 'is-done' : ''}`}
                      aria-pressed={c.iso === selected}
                      aria-current={c.iso === today ? 'date' : undefined}
                      onClick={() => onSelect(c.iso)}
                    >
                      <span className="kal-day__g" aria-hidden="true">
                        {c.d}
                      </span>
                      <span className="kal-day__h" aria-hidden="true">
                        {c.hijri.day}
                      </span>
                      <span className="visually-hidden">
                        {formatLongDate(c.iso)}, {formatHijri(c.hijri)}
                        {c.forbidden ? `, ${c.forbidden}: dilarang berpuasa` : ''}
                        {c.shown.length ? `, ${c.shown.map((s) => s.label).join(', ')}` : ''}
                        {plan.log[c.iso] ? `, ${STATUS_LABEL[plan.log[c.iso].s]}` : ''}
                      </span>
                      {c.forbidden ? <Ban className="fast-ban" aria-hidden="true" /> : <Marks items={c.shown} />}
                      {plan.log[c.iso]?.s === 'done' && <Check className="fast-done" aria-hidden="true" />}
                    </button>
                  </td>
                ) : (
                  <td key={`e${row}-${i}`} aria-hidden="true" />
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="fast-legend" aria-label="Keterangan warna">
        {FASTING_ORDER.filter((t) => plan.shown[t] !== false || ['qadha', 'custom', 'daud'].includes(t)).map((t) => (
          <li key={t}>
            <i className={`fast-dot fast-tone-${FASTING_TYPES[t].tone}`} /> {FASTING_TYPES[t].short}
          </li>
        ))}
        <li>
          <Ban aria-hidden="true" className="fast-ban fast-ban--legend" /> Dilarang berpuasa
        </li>
        <li>
          <Check aria-hidden="true" className="fast-done fast-done--legend" /> Sudah berpuasa
        </li>
      </ul>
    </section>
  );
}

function RefLinks({ refs }) {
  if (!refs?.length) return null;
  return (
    <ul className="fast-refs">
      {refs.map((r) => (
        <li key={`${r.book}-${r.number}`}>
          <Link to={`/hadits/${r.book}/${r.number}`}>
            <ScrollText aria-hidden="true" /> {r.label} <span className="subtle">(no. {r.number})</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function DayDetail({ iso, today, plan, offset }) {
  const toast = useToast();
  const info = fastingForDate(iso, { offset, plan });
  const items = visibleItems(info, plan.shown);
  const active = items.filter((i) => !i.blocked);
  const entry = plan.log[iso];
  const diff = daysBetween(today, iso);
  const rel = diff === 0 ? 'Hari ini' : diff === 1 ? 'Besok' : diff === -1 ? 'Kemarin' : diff > 0 ? `${diff} hari lagi` : `${-diff} hari lalu`;
  const types = [...new Set(active.map((i) => i.type))];
  const mark = (s) => {
    const next = entry?.s === s ? null : s;
    setLog(iso, next, types.length ? types : ['custom']);
    if (next) toast.show(STATUS_LABEL[next], { type: 'info', duration: 1600 });
  };

  return (
    <section className="panel day-panel" aria-labelledby="puasa-day">
      <p className="eyebrow">{rel}</p>
      <h2 id="puasa-day" className="day-panel__title">
        {formatLongDate(iso)}
      </h2>
      <p className="day-panel__hijri">{formatHijri(info.hijri)} · perkiraan</p>

      {info.forbidden && (
        <div className="notice notice--warn" role="note">
          <Ban aria-hidden="true" />
          <div className="notice__body">
            <strong>{info.forbidden}: dilarang berpuasa.</strong> Jadwal puasa yang jatuh pada hari ini tidak dijalankan; siklus puasa Daud tetap berlanjut tanpa digeser.
            <RefLinks refs={FORBIDDEN_REFS} />
          </div>
        </div>
      )}
      {info.ramadan && <p className="notice notice--neutral">Bulan Ramadan: puasa wajib. Puasa sunnah dan qadha tidak ditampilkan pada bulan ini.</p>}

      {items.length === 0 && !info.forbidden && !info.ramadan && <p className="muted">Tidak ada puasa sunnah khusus pada tanggal ini.</p>}
      <ul className="fast-items">
        {items.map((it, i) => (
          <li key={`${it.type}-${i}`} className={`fast-item ${it.blocked ? 'is-blocked' : ''}`}>
            <i className={`fast-dot fast-tone-${FASTING_TYPES[it.type].tone}`} aria-hidden="true" />
            <div>
              <p className="fast-item__title">
                {it.label}
                {it.planned && <span className="badge badge--brand">Terjadwal</span>}
              </p>
              {it.note && <p className="fast-item__note">{it.note}</p>}
              <p className="fast-item__about">{FASTING_TYPES[it.type].about}</p>
              <RefLinks refs={FASTING_TYPES[it.type].refs} />
            </div>
          </li>
        ))}
      </ul>

      {!info.forbidden && (active.length > 0 || entry) && (
        <div className="fast-status" role="group" aria-label="Status puasa tanggal ini">
          {diff >= 0 && (
            <button type="button" className={`btn btn--sm ${entry?.s === 'plan' ? 'btn--primary' : ''}`} aria-pressed={entry?.s === 'plan'} onClick={() => mark('plan')}>
              <CalendarPlus aria-hidden="true" /> Niatkan
            </button>
          )}
          {diff <= 0 && (
            <button type="button" className={`btn btn--sm ${entry?.s === 'done' ? 'btn--primary' : ''}`} aria-pressed={entry?.s === 'done'} onClick={() => mark('done')}>
              <Check aria-hidden="true" /> Sudah berpuasa
            </button>
          )}
          <button type="button" className={`btn btn--sm ${entry?.s === 'skip' ? 'btn--soft' : ''}`} aria-pressed={entry?.s === 'skip'} onClick={() => mark('skip')}>
            <X aria-hidden="true" /> Tidak berpuasa
          </button>
        </div>
      )}
      {entry && <p className="subtle fast-status__note">Status: {STATUS_LABEL[entry.s]}. Tekan tombol yang sama untuk membatalkan.</p>}
    </section>
  );
}

function TypeSettings({ plan }) {
  const toggle = (t) => fastingStore.set((f) => ({ ...f, shown: { ...f.shown, [t]: f.shown[t] === false } }));
  return (
    <section className="panel" aria-labelledby="jenis-puasa">
      <h2 id="jenis-puasa" className="panel__title">
        Jenis puasa yang ditampilkan
      </h2>
      <p className="muted puasa-hint">Jenis yang dimatikan tidak muncul di kalender dan tidak diingatkan. Jadwal yang Anda buat sendiri selalu tampil.</p>
      <div className="chips">
        {['senin-kamis', 'ayyamul-bidh', 'arafah', 'asyura', 'syawal'].map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={plan.shown[t] !== false} onClick={() => toggle(t)}>
            <i className={`fast-dot fast-tone-${FASTING_TYPES[t].tone}`} aria-hidden="true" /> {FASTING_TYPES[t].short}
          </button>
        ))}
      </div>
    </section>
  );
}

function DaudSettings({ plan, today }) {
  const id = useId();
  const toast = useToast();
  return (
    <section className="panel" aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`} className="panel__title">
        <i className="fast-dot fast-tone-3" aria-hidden="true" /> Puasa Nabi Daud
      </h2>
      <p className="muted puasa-hint">{FASTING_TYPES.daud.about}</p>
      <div className="field">
        <label htmlFor={id} className="field__label">
          Tanggal mulai siklus
        </label>
        <div className="cluster">
          <input
            id={id}
            className="input"
            type="date"
            value={plan.daudStart ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              fastingStore.set((f) => ({ ...f, daudStart: ISO_RE.test(v) ? v : null }));
            }}
          />
          {!plan.daudStart && (
            <button type="button" className="btn btn--sm" onClick={() => fastingStore.set((f) => ({ ...f, daudStart: today }))}>
              Mulai hari ini
            </button>
          )}
          {plan.daudStart && (
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => {
                fastingStore.set((f) => ({ ...f, daudStart: null }));
                toast.show('Siklus puasa Daud dihentikan', { type: 'info' });
              }}
            >
              Hentikan siklus
            </button>
          )}
        </div>
        {plan.daudStart && (
          <p className="field__hint">
            Hari puasa: {formatShortDate(plan.daudStart)}, {formatShortDate(addDays(plan.daudStart, 2))}, {formatShortDate(addDays(plan.daudStart, 4))}, … Hari raya & Tasyrik dilewati tanpa menggeser siklus.
          </p>
        )}
      </div>
      <RefLinks refs={FASTING_TYPES.daud.refs} />
    </section>
  );
}

function QadhaSettings({ plan, today }) {
  const id = useId();
  const [date, setDate] = useState(today);
  const done = qadhaDone(plan.log);
  const upcoming = plan.qadhaDates.filter((d) => d >= today);
  return (
    <section className="panel" aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`} className="panel__title">
        <i className="fast-dot fast-tone-7" aria-hidden="true" /> Puasa qadha
      </h2>
      <p className="muted puasa-hint">{FASTING_TYPES.qadha.about}</p>
      <div className="qadha-row">
        <div className="field">
          <label htmlFor={`${id}-n`} className="field__label">
            Jumlah hari yang perlu diganti
          </label>
          <input id={`${id}-n`} className="input" type="number" inputMode="numeric" min="0" max="60" value={plan.qadhaTarget} onChange={(e) => fastingStore.set((f) => ({ ...f, qadhaTarget: Number(e.target.value) }))} />
        </div>
        <p className="qadha-progress" aria-live="polite">
          <strong className="tabular">{done}</strong> / {plan.qadhaTarget || '–'} hari sudah ditandai selesai
        </p>
      </div>
      {plan.qadhaTarget > 0 && (
        <div className="progress" aria-hidden="true">
          <i style={{ transform: `scaleX(${Math.min(1, done / plan.qadhaTarget)})` }} />
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-d`} className="field__label">
          Jadwalkan tanggal qadha
        </label>
        <div className="cluster">
          <input id={`${id}-d`} className="input" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
          <button
            type="button"
            className="btn btn--sm"
            disabled={!ISO_RE.test(date) || plan.qadhaDates.includes(date)}
            onClick={() => fastingStore.set((f) => ({ ...f, qadhaDates: [...f.qadhaDates, date] }))}
          >
            <Plus aria-hidden="true" /> Tambah
          </button>
        </div>
      </div>
      {upcoming.length > 0 && (
        <ul className="date-list" aria-label="Jadwal qadha">
          {upcoming.map((d) => (
            <li key={d}>
              {formatLongDate(d)}
              <button type="button" className="icon-btn icon-btn--sm" aria-label={`Hapus jadwal qadha ${formatLongDate(d)}`} onClick={() => fastingStore.set((f) => ({ ...f, qadhaDates: f.qadhaDates.filter((x) => x !== d) }))}>
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CustomSettings({ plan }) {
  const id = useId();
  const [name, setName] = useState('');
  const [weekdays, setWeekdays] = useState([]);
  const [error, setError] = useState('');
  const toast = useToast();
  const add = (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Beri nama jadwal, mis. "Puasa nazar".');
    if (!weekdays.length) return setError('Pilih minimal satu hari.');
    if (plan.custom.length >= 10) return setError('Maksimal 10 jadwal pribadi.');
    fastingStore.set((f) => ({ ...f, custom: [...f.custom, { id: `p-${Date.now().toString(36)}`, name: name.trim(), weekdays, dates: [] }] }));
    setName('');
    setWeekdays([]);
    setError('');
    toast.show('Jadwal puasa pribadi ditambahkan');
    return undefined;
  };
  return (
    <section className="panel" aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`} className="panel__title">
        <i className="fast-dot fast-tone-8" aria-hidden="true" /> Jadwal puasa pribadi
      </h2>
      <p className="muted puasa-hint">Untuk jadwal tetap yang Anda tentukan sendiri, misalnya puasa nazar setiap Rabu.</p>
      {plan.custom.length > 0 && (
        <ul className="date-list">
          {plan.custom.map((c) => (
            <li key={c.id}>
              <span>
                <strong>{c.name}</strong> · {c.weekdays.map((d) => DAY_NAMES[d]).join(', ')}
              </span>
              <button type="button" className="icon-btn icon-btn--sm" aria-label={`Hapus jadwal ${c.name}`} onClick={() => fastingStore.set((f) => ({ ...f, custom: f.custom.filter((x) => x.id !== c.id) }))}>
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="stack" noValidate>
        <div className="field">
          <label htmlFor={`${id}-n`} className="field__label">
            Nama jadwal
          </label>
          <input id={`${id}-n`} className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <fieldset className="weekday-pick">
          <legend className="field__label">Setiap hari</legend>
          {DAY_NAMES.map((d, i) => (
            <label key={d} className="chip">
              <input type="checkbox" checked={weekdays.includes(i)} onChange={(e) => setWeekdays((w) => (e.target.checked ? [...w, i].sort() : w.filter((x) => x !== i)))} /> {d.slice(0, 3)}
            </label>
          ))}
        </fieldset>
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
        <div>
          <button type="submit" className="btn btn--sm btn--primary">
            <Plus aria-hidden="true" /> Tambah jadwal
          </button>
        </div>
      </form>
    </section>
  );
}

function SyawalNote({ plan, today, offset }) {
  const [y, m, d] = today.split('-').map(Number);
  const h = toHijri(y, m, d, offset);
  if (h.month !== 10 || plan.shown.syawal === false) return null;
  const n = syawalProgress(plan.log, { offset, hijriYear: h.year });
  return (
    <section className="panel" aria-labelledby="syawal-t">
      <h2 id="syawal-t" className="panel__title">
        <i className="fast-dot fast-tone-6" aria-hidden="true" /> Enam hari Syawal {h.year} H
      </h2>
      <p>
        <strong className="tabular">{Math.min(n, 6)}</strong> dari 6 hari sudah ditandai selesai.
      </p>
      <RefLinks refs={FASTING_TYPES.syawal.refs} />
    </section>
  );
}
