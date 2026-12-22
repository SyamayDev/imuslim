import { Bell, BellOff, BellRing, BookOpen, Clock, HandHeart, Moon, MoonStar, Mosque, Send, Smartphone } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { prefsStore, reminderStore } from '../app/stores.js';
import { PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { SwitchRow } from '../components/ui/Switch.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { showLocalNotification } from '../features/reminders/notify.js';
import { streakTimes } from '../features/reminders/plan.js';
import { useReminderStatus } from '../features/reminders/status.js';
import { useReminderPlan } from '../features/reminders/useReminderPlan.js';
import { isIosBrowserTab, pushSupported, sendTestPush } from '../features/sholat/push.js';
import { pushWant, runPushSync, usePushStatus } from '../features/sholat/usePushSync.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useClientValue } from '../hooks/useHydrated.js';
import { useNow } from '../hooks/useNow.js';
import { nativeApi, useNativeState } from '../native/state.js';
import { DAY_NAMES, formatDateTime } from '../utils/format.js';
import { useStore } from '../utils/storage.js';
import './pengaturan.css';

const STREAK_MODES = [
  { id: 'bawel', label: 'Bawel', desc: 'Seperti aplikasi belajar bahasa: hampir tiap 1–2 jam, teksnya berganti & makin mendesak, sampai Anda membaca:' },
  { id: 'ketat', label: 'Ketat', desc: 'Berulang sampai Anda membaca:' },
  { id: 'sangat-ketat', label: 'Sangat ketat', desc: 'Lebih sering, sampai Anda membaca:' },
  { id: 'sekali', label: 'Sekali sehari', desc: 'Satu pengingat pada jam pilihan Anda.' },
];

const CAT_LABEL = {
  fasting: 'Sahur',
  fasting_reminder: 'Puasa',
  fasting_iftar: 'Berbuka',
  quran_streak: 'Tilawah',
  quran_target: 'Target tilawah',
  dhikr: 'Dzikir',
  daily_reminder: 'Sholat',
};
const permissionOf = () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
const iosTab = () => isIosBrowserTab();
const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

const formatClock = (ms) => new Intl.DateTimeFormat('id-ID', { timeStyle: 'short' }).format(new Date(ms));

/** Pratinjau: pengingat tilawah berulang di hari yang sama diringkas jadi satu baris. */
function previewRows(plan) {
  const rows = [];
  const byTag = new Map();
  for (const it of plan) {
    const group = it.cat === 'quran_streak' ? byTag.get(it.tag) : null;
    if (group) {
      group.more += 1;
      group.lastAt = it.at;
    } else {
      const row = { ...it, more: 0, lastAt: it.at };
      if (it.cat === 'quran_streak') byTag.set(it.tag, row);
      rows.push(row);
    }
  }
  return rows;
}

function set(patch) {
  reminderStore.set((r) => ({ ...r, ...patch }));
}
function setIn(section, patch) {
  reminderStore.set((r) => ({ ...r, [section]: { ...r[section], ...patch } }));
}

function TimeField({ label, value, onChange, disabled }) {
  const id = useId();
  return (
    <div className="time-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="input" type="time" value={value} disabled={disabled} onChange={(e) => /^\d{2}:\d{2}$/.test(e.target.value) && onChange(e.target.value)} />
    </div>
  );
}

export default function Pengingat() {
  useDocumentMeta({
    title: 'Pengingat & Notifikasi',
    description: 'Atur pengingat puasa (malam sebelumnya, sahur, berbuka), tilawah harian, target bacaan, dan dzikir pagi-petang, lengkap dengan jam tenang. Berjalan di web, PWA, dan aplikasi Android.',
    path: '/pengingat',
  });
  const rem = useStore(reminderStore);
  const prefs = useStore(prefsStore);
  const toast = useToast();
  const now = useNow(60000);
  const permission = useClientValue(permissionOf, 'default');
  const [perm, setPerm] = useState(null);
  const currentPerm = perm ?? permission;
  const supported = useClientValue(pushSupported, false);
  const ios = useClientValue(iosTab, false);
  const installed = useClientValue(standalone, false);
  const pushStatus = usePushStatus();
  const status = useReminderStatus();
  const native = useNativeState();
  const plan = useReminderPlan(now);
  const [busy, setBusy] = useState(false);

  const enable = async () => {
    setBusy(true);
    try {
      if (__NATIVE__) {
        const after = await nativeApi()?.requestNotifications().catch(() => null);
        if (after && !after.notifications) {
          toast.show('Izin notifikasi ditolak. Pengingat tidak bisa tampil sampai diizinkan dari pengaturan HP.', { type: 'error', duration: 6000 });
          return;
        }
      } else {
        if (typeof Notification === 'undefined') {
          toast.show('Browser ini tidak mendukung notifikasi.', { type: 'error' });
          return;
        }
        let p = Notification.permission;
        if (p === 'default') p = await Notification.requestPermission();
        setPerm(p);
        if (p !== 'granted') {
          toast.show('Izin notifikasi ditolak. Aktifkan dari pengaturan situs browser bila ingin memakai pengingat.', { type: 'error', duration: 6000 });
          return;
        }
      }
      set({ enabled: true });
      if (!__NATIVE__ && supported && !ios && import.meta.env.PROD) {
        const r = await runPushSync(pushWant(prefs, { ...rem, enabled: true }), { force: true });
        if (r.state === 'active') toast.show('Pengingat aktif, juga saat iMuslim ditutup.');
        else if (r.state === 'server-off') toast.show('Pengingat aktif selama iMuslim terbuka. Server notifikasi belum aktif.', { type: 'info', duration: 5000 });
        else if (r.state === 'error') toast.show(`Pengingat aktif saat iMuslim terbuka; server gagal dihubungi: ${r.error}`, { type: 'error', duration: 6000 });
      } else toast.show('Pengingat diaktifkan');
    } finally {
      setBusy(false);
    }
  };
  const disable = () => {
    set({ enabled: false });
    if (!__NATIVE__ && import.meta.env.PROD) runPushSync(pushWant(prefs, { ...rem, enabled: false }));
    toast.show('Pengingat ibadah dimatikan', { type: 'info' });
  };

  const test = async () => {
    const item = { id: 'daily_reminder:uji', cat: 'daily_reminder', title: 'Uji pengingat iMuslim', body: 'Pengingat ibadah akan tampil seperti ini.', url: 'pengingat/' };
    if (__NATIVE__) {
      try {
        await nativeApi()?.testReminder?.(item);
        toast.show('Notifikasi uji dikirim.');
      } catch (error) {
        toast.show(error?.message || 'Notifikasi uji gagal.', { type: 'error' });
      }
      return;
    }
    if (pushStatus.state === 'active') {
      try {
        await sendTestPush();
        toast.show('Notifikasi uji dikirim lewat server. Coba juga dengan iMuslim ditutup.');
        return;
      } catch {
        /* jatuh ke notifikasi lokal */
      }
    }
    const ok = await showLocalNotification(item);
    toast.show(ok ? 'Notifikasi uji ditampilkan.' : 'Notifikasi tidak dapat ditampilkan. Periksa izin notifikasi.', { type: ok ? 'success' : 'error' });
  };

  const delivery = deliveryText({ rem, status, pushStatus, supported, ios, installed, permission: currentPerm, native });
  const upcoming = previewRows(plan ?? []).slice(0, 8);
  const noCity = !prefs.cityId;

  return (
    <div className="page settings pengingat">
      <PageHeader
        eyebrow="Pengaturan"
        title="Pengingat & Notifikasi"
        description="Satu tempat untuk pengingat puasa, tilawah, dan dzikir. Izin notifikasi baru diminta saat Anda menekan tombol aktifkan. Adzan & imsak diatur di halaman Jadwal Sholat."
        icon={Bell}
      />

      <section className="panel settings-section remind-status" aria-labelledby="status-title">
        <h2 id="status-title" className="settings-section__title">
          {rem.enabled ? <BellRing aria-hidden="true" /> : <BellOff aria-hidden="true" />} {rem.enabled ? 'Pengingat ibadah aktif' : 'Pengingat ibadah belum aktif'}
        </h2>
        <div className={`push-status push-status--${delivery.tone}`} role="status">
          <span>{delivery.text}</span>
        </div>
        <ul className="remind-platform">
          <li>
            <Smartphone aria-hidden="true" />
            <span>
              {__NATIVE__
                ? 'Aplikasi Android: pengingat dipasang sebagai alarm di perangkat, tetap muncul walau iMuslim ditutup (mengikuti izin & mode Jangan Ganggu).'
                : installed
                  ? 'Versi web terpasang (PWA): notifikasi saat ditutup lewat Web Push bila server aktif; suaranya suara notifikasi perangkat.'
                  : 'Browser: notifikasi saat ditutup lewat Web Push bila server aktif dan browser tetap berjalan di latar; selain itu hanya selama iMuslim terbuka.'}
            </span>
          </li>
        </ul>
        <div className="cluster">
          {rem.enabled ? (
            <>
              <button type="button" className="btn btn--sm" onClick={test}>
                <Send aria-hidden="true" /> Kirim notifikasi uji
              </button>
              <button type="button" className="btn btn--sm" onClick={disable}>
                <BellOff aria-hidden="true" /> Matikan pengingat
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--primary" onClick={enable} disabled={busy || (!__NATIVE__ && currentPerm === 'unsupported')} aria-busy={busy}>
              <Bell aria-hidden="true" /> Aktifkan pengingat
            </button>
          )}
        </div>
        {!__NATIVE__ && currentPerm === 'denied' && (
          <p className="notice notice--warn" style={{ marginTop: 12 }}>
            Izin notifikasi untuk situs ini diblokir. Buka pengaturan situs di browser (ikon gembok di bilah alamat) → Notifikasi → Izinkan, lalu muat ulang halaman.
          </p>
        )}
        {ios && <p className="notice notice--neutral" style={{ marginTop: 12 }}>Di iPhone/iPad, notifikasi web hanya tersedia setelah iMuslim ditambahkan ke Layar Utama (iOS 16.4+), lalu dibuka dari ikon tersebut.</p>}
      </section>

      <div className="settings-grid">
        <section className="panel settings-section" aria-labelledby="r-puasa">
          <h2 id="r-puasa" className="settings-section__title">
            <MoonStar aria-hidden="true" /> Puasa
          </h2>
          <p className="settings-section__desc">
            Jenis puasa yang diingatkan mengikuti pilihan di <Link to="/puasa">Kalender Puasa</Link>.
          </p>
          <SwitchRow label="Malam sebelum hari puasa sunnah" description="Mis. “Besok merupakan hari Kamis. Apakah kamu ingin melaksanakan puasa sunnah?”" checked={rem.fasting.eve.on} onChange={(v) => setIn('fasting', { eve: { ...rem.fasting.eve, on: v } })} />
          <TimeField label="Jam" value={rem.fasting.eve.time} disabled={!rem.fasting.eve.on} onChange={(t) => setIn('fasting', { eve: { ...rem.fasting.eve, time: t } })} />
          <SwitchRow
            label="Sahur (sebelum imsak)"
            description={noCity ? 'Butuh kota di Jadwal Sholat (waktu imsak dari myQuran).' : `Imsak mengikuti jadwal ${prefs.cityName}.`}
            checked={rem.fasting.sahur.on}
            disabled={noCity}
            onChange={(v) => setIn('fasting', { sahur: { ...rem.fasting.sahur, on: v } })}
          />
          <div className="time-field">
            <label htmlFor="sahur-before">Berapa menit sebelum imsak</label>
            <select id="sahur-before" className="select" value={rem.fasting.sahur.before} disabled={!rem.fasting.sahur.on || noCity} onChange={(e) => setIn('fasting', { sahur: { ...rem.fasting.sahur, before: Number(e.target.value) } })}>
              {[15, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>
                  {m} menit
                </option>
              ))}
            </select>
          </div>
          <SwitchRow label="Waktu berbuka (Maghrib)" description={noCity ? 'Butuh kota di Jadwal Sholat.' : '“Saatnya berbuka puasa. Semoga ibadahmu hari ini membawa keberkahan.”'} checked={rem.fasting.iftar.on} disabled={noCity} onChange={(v) => setIn('fasting', { iftar: { on: v } })} />
          <SwitchRow label="Tanyakan puasa yang belum ditandai" description="Malam hari pada hari puasa yang diniatkan, bila belum Anda tandai." checked={rem.fasting.mark.on} onChange={(v) => setIn('fasting', { mark: { ...rem.fasting.mark, on: v } })} />
          <TimeField label="Jam" value={rem.fasting.mark.time} disabled={!rem.fasting.mark.on} onChange={(t) => setIn('fasting', { mark: { ...rem.fasting.mark, time: t } })} />
          <SwitchRow
            label="Anggap saya berpuasa di semua hari puasa sunnah yang dipilih"
            description="Bila mati, sahur & berbuka hanya diingatkan untuk hari yang Anda “Niatkan” atau jadwal Daud/qadha/pribadi."
            checked={rem.fasting.autoPlan}
            onChange={(v) => setIn('fasting', { autoPlan: v })}
          />
        </section>

        <section className="panel settings-section" aria-labelledby="r-quran">
          <h2 id="r-quran" className="settings-section__title">
            <BookOpen aria-hidden="true" /> Tilawah
          </h2>
          <SwitchRow label="Pengingat membaca Al-Qur'an" description="Hanya bila hari itu belum ada bacaan tercatat; berhenti begitu Anda membaca." checked={rem.quran.on} onChange={(v) => setIn('quran', { on: v })} />
          <fieldset className="streak-mode" disabled={!rem.quran.on}>
            <legend className="field__label">Seberapa sering diingatkan</legend>
            {STREAK_MODES.map((m) => (
              <label key={m.id} className={`streak-mode__option ${rem.quran.mode === m.id ? 'is-active' : ''}`}>
                <input type="radio" name="streak-mode" value={m.id} checked={rem.quran.mode === m.id} onChange={() => setIn('quran', { mode: m.id })} />
                <span>
                  <strong>{m.label}</strong>
                  <span>{m.id === 'sekali' ? m.desc : `${m.desc} ${streakTimes({ ...rem, quran: { ...rem.quran, mode: m.id } }).join(' · ')}`}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {rem.quran.mode === 'sekali' && <TimeField label="Jam" value={rem.quran.time} disabled={!rem.quran.on} onChange={(t) => setIn('quran', { time: t })} />}
          <fieldset className="weekday-pick" disabled={!rem.quran.on && !rem.quran.extra.on}>
            <legend className="field__label">Hari aktif</legend>
            {DAY_NAMES.map((d, i) => (
              <label key={d} className="chip">
                <input
                  type="checkbox"
                  checked={rem.quran.days.includes(i)}
                  onChange={(e) => setIn('quran', { days: e.target.checked ? [...rem.quran.days, i].sort() : rem.quran.days.filter((x) => x !== i) })}
                />{' '}
                {d.slice(0, 3)}
              </label>
            ))}
          </fieldset>
          <SwitchRow label="Pengingat tambahan bila target belum tercapai" description="Sekali lagi di malam hari, hanya bila target harian belum terpenuhi." checked={rem.quran.extra.on} onChange={(v) => setIn('quran', { extra: { ...rem.quran.extra, on: v } })} />
          <TimeField label="Jam" value={rem.quran.extra.time} disabled={!rem.quran.extra.on} onChange={(t) => setIn('quran', { extra: { ...rem.quran.extra, time: t } })} />
          <p className="settings-section__desc">
            Target harian diatur di <Link to="/tilawah">Tilawah & Streak</Link>.
          </p>
        </section>

        <section className="panel settings-section" aria-labelledby="r-dzikir">
          <h2 id="r-dzikir" className="settings-section__title">
            <HandHeart aria-hidden="true" /> Dzikir
          </h2>
          <SwitchRow label="Dzikir pagi" description="Membuka “Doa Menyambut Datangnya Pagi” (myQuran)." checked={rem.dhikr.morning.on} onChange={(v) => setIn('dhikr', { morning: { ...rem.dhikr.morning, on: v } })} />
          <TimeField label="Jam" value={rem.dhikr.morning.time} disabled={!rem.dhikr.morning.on} onChange={(t) => setIn('dhikr', { morning: { ...rem.dhikr.morning, time: t } })} />
          <SwitchRow label="Dzikir petang" description="Membuka “Doa Menyambut Petang Hari” (myQuran)." checked={rem.dhikr.evening.on} onChange={(v) => setIn('dhikr', { evening: { ...rem.dhikr.evening, on: v } })} />
          <TimeField label="Jam" value={rem.dhikr.evening.time} disabled={!rem.dhikr.evening.on} onChange={(t) => setIn('dhikr', { evening: { ...rem.dhikr.evening, time: t } })} />
          <SwitchRow
            label="Tanya lagi bila belum dicentang"
            description="Sekali lagi (pagi +2 jam, petang +1,5 jam) bila “Dzikir pagi/petang” belum dicentang di Hari Ini."
            checked={rem.dhikr.followUp}
            disabled={!rem.dhikr.morning.on && !rem.dhikr.evening.on}
            onChange={(v) => setIn('dhikr', { followUp: v })}
          />
        </section>

        <section className="panel settings-section" aria-labelledby="r-sholat">
          <h2 id="r-sholat" className="settings-section__title">
            <Mosque aria-hidden="true" /> Sudah sholat?
          </h2>
          <SwitchRow
            label="Tanyakan setelah waktu sholat"
            description="Beberapa menit setelah waktu sholat masuk, iMuslim bertanya “Sudah sholat?” — kecuali Anda sudah mencentangnya di checklist Hari Ini."
            checked={rem.prayer.followUp}
            onChange={(v) => setIn('prayer', { followUp: v })}
          />
          <div className="time-field">
            <label htmlFor="prayer-after">Ditanyakan setelah</label>
            <select id="prayer-after" className="select" value={rem.prayer.after} disabled={!rem.prayer.followUp} onChange={(e) => setIn('prayer', { after: Number(e.target.value) })}>
              {[15, 30, 45, 60].map((n) => (
                <option key={n} value={n}>
                  {n} menit
                </option>
              ))}
            </select>
          </div>
          {!prefs.cityId && (
            <p className="settings-section__desc">
              Perlu kota jadwal sholat. <Link to="/sholat">Pilih kota</Link>.
            </p>
          )}
        </section>

        <section className="panel settings-section" aria-labelledby="r-tenang">
          <h2 id="r-tenang" className="settings-section__title">
            <Moon aria-hidden="true" /> Jam tenang & frekuensi
          </h2>
          <SwitchRow label="Jam tenang" description="Tidak ada pengingat di rentang ini, kecuali pengingat sahur yang Anda nyalakan." checked={rem.quiet.on} onChange={(v) => setIn('quiet', { on: v })} />
          <div className="cluster">
            <TimeField label="Mulai" value={rem.quiet.from} disabled={!rem.quiet.on} onChange={(t) => setIn('quiet', { from: t })} />
            <TimeField label="Selesai" value={rem.quiet.to} disabled={!rem.quiet.on} onChange={(t) => setIn('quiet', { to: t })} />
          </div>
          <div className="time-field">
            <label htmlFor="max-per-day">Paling banyak per hari</label>
            <select id="max-per-day" className="select" value={rem.maxPerDay} onChange={(e) => set({ maxPerDay: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n} pengingat
                </option>
              ))}
            </select>
          </div>
          <p className="settings-section__desc">Bila lebih banyak, pengingat puasa didahulukan, lalu tilawah, lalu dzikir. Adzan, pengingat tilawah berulang, dan “Sudah sholat?” tidak termasuk hitungan ini.</p>
        </section>
      </div>

      <section className="panel settings-section" aria-labelledby="r-next">
        <h2 id="r-next" className="settings-section__title">
          <Clock aria-hidden="true" /> Pengingat berikutnya
        </h2>
        {!rem.enabled ? (
          <p className="muted">Aktifkan pengingat untuk melihat jadwalnya di sini.</p>
        ) : plan == null ? (
          <p className="muted">Menyusun jadwal…</p>
        ) : upcoming.length === 0 ? (
          <p className="muted">Tidak ada pengingat dalam 7 hari ke depan dengan pengaturan saat ini.</p>
        ) : (
          <ul className="remind-list">
            {upcoming.map((i) => (
              <li key={i.id}>
                <span className="badge">{CAT_LABEL[i.cat] ?? i.cat}</span>
                <span className="remind-list__when tabular">{formatDateTime(i.at)}</span>
                <span className="remind-list__text">
                  <strong>{i.title}</strong> — {i.body}
                  {i.more > 0 && (
                    <span className="remind-list__more">
                      {' '}
                      +{i.more} pengingat tilawah lagi hari itu (s.d. {formatClock(i.lastAt)}) dengan teks berbeda, berhenti begitu Anda membaca.
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <SourceNote>
        Pengingat disusun di perangkat Anda untuk 7 hari ke depan dan diperbarui setiap kali iMuslim dibuka. Untuk Web Push, server iMuslim hanya menyimpan alamat langganan
        browser serta judul, isi, dan waktu tiap pengingat — dihapus saat pengingat dimatikan. Browser tidak bisa memutar adzan penuh saat ditutup; aplikasi Android bisa. Hari puasa
        memakai kalender Hijriah perkiraan.
      </SourceNote>
    </div>
  );
}

function deliveryText({ rem, status, pushStatus, supported, ios, installed, permission, native }) {
  if (!rem.enabled) return { tone: 'muted', text: 'Tekan “Aktifkan pengingat”. iMuslim akan meminta izin notifikasi sekali, lalu menyusun pengingat sesuai pilihan di bawah.' };
  if (__NATIVE__) {
    if (native.status && !native.status.notifications) return { tone: 'warn', text: 'Izin notifikasi aplikasi belum diberikan. Izinkan dari pengaturan HP agar pengingat bisa tampil.' };
    if (status.state === 'active') return { tone: 'ok', text: `${status.count} pengingat terpasang sebagai alarm di perangkat (diperbarui ${formatDateTime(status.at)}).` };
    if (status.state === 'error') return { tone: 'error', text: `Pengingat gagal dipasang: ${status.error}` };
    return { tone: 'muted', text: 'Memasang pengingat di perangkat…' };
  }
  if (permission === 'denied') return { tone: 'error', text: 'Izin notifikasi ditolak di browser ini, jadi pengingat tidak bisa tampil.' };
  if (status.state === 'active' && status.channel === 'push') return { tone: 'ok', text: `${status.count} pengingat terjadwal di server iMuslim — tetap dikirim walau iMuslim ditutup (diperbarui ${formatDateTime(status.at)}).` };
  if (status.state === 'error') return { tone: 'error', text: `Gagal mengirim jadwal ke server: ${status.error}. Pengingat tetap tampil selama iMuslim terbuka.` };
  if (ios) return { tone: 'warn', text: 'Di iPhone/iPad, pasang iMuslim ke Layar Utama agar notifikasi bisa dikirim. Saat ini pengingat hanya tampil selama iMuslim terbuka.' };
  if (!supported) return { tone: 'warn', text: 'Browser ini tidak mendukung notifikasi saat ditutup. Pengingat tampil selama iMuslim terbuka.' };
  if (pushStatus.state === 'server-off') return { tone: 'warn', text: 'Server notifikasi iMuslim belum aktif. Pengingat tampil selama iMuslim terbuka.' };
  if (pushStatus.state === 'syncing' || pushStatus.state === 'idle' || status.state === 'syncing') return { tone: 'muted', text: 'Menyambungkan ke server notifikasi…' };
  if (!import.meta.env.PROD) return { tone: 'muted', text: 'Mode pengembangan: Web Push tidak aktif; pengingat tampil selama halaman terbuka.' };
  return { tone: 'warn', text: `Pengingat tampil selama iMuslim terbuka${installed ? '' : ' di browser ini'}.` };
}

