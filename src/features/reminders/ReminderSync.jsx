// Penjaga pengingat ibadah (dimuat hanya bila pengguna mengaktifkan pengingat).
// Menyusun daftar pengingat 7 hari ke depan (plan.js) lalu mengirimkannya lewat jalur yang
// tersedia — tanpa menggandakan notifikasi:
//  1. Aplikasi Android  → alarm native (AdzanAlarm.setReminders), berbunyi walau aplikasi ditutup.
//  2. Web/PWA + server push aktif → server iMuslim mengirim Web Push walau iMuslim ditutup.
//  3. Selain itu → notifikasi lokal hanya selama iMuslim terbuka (dijelaskan di halaman Pengingat).
import { useEffect, useMemo } from 'react';
import { prefsStore, reminderStore } from '../../app/stores.js';
import { useNow } from '../../hooks/useNow.js';
import { nativeApi } from '../../native/state.js';
import { useStore } from '../../utils/storage.js';
import { uploadReminders } from '../sholat/push.js';
import { pushWant, usePushStatus } from '../sholat/usePushSync.js';
import { planSignature } from './plan.js';
import { showLocalNotification } from './notify.js';
import { setReminderStatus } from './status.js';
import { useReminderPlan } from './useReminderPlan.js';

const SYNC_KEY = 'imuslim:rem-sync';
const FIRED_KEY = 'imuslim:rem-fired';
const RESYNC_MS = 6 * 3600000;
const LOCAL_WINDOW = 2 * 60000;

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* penyimpanan penuh/tidak tersedia */
  }
}

export default function ReminderSync() {
  const prefs = useStore(prefsStore);
  const rem = useStore(reminderStore);
  const now = useNow(60000);
  // Rencana dihitung mundur 2 menit agar pengingat yang baru lewat masih bisa ditampilkan lokal.
  const planned = useReminderPlan(now, { from: now == null ? null : now - LOCAL_WINDOW });
  const pushStatus = usePushStatus();
  const upcoming = useMemo(() => planned?.filter((i) => i.at > (now ?? 0)) ?? null, [planned, now]);
  const sig = upcoming ? planSignature(upcoming) : null;
  const want = pushWant(prefs, rem);
  const pushReady = !__NATIVE__ && Boolean(want?.reminders) && pushStatus.state === 'active';
  const channel = __NATIVE__ ? 'native' : pushReady ? 'push' : 'local';

  // Kirim daftar ke alarm native / server push bila berubah (atau tiap 6 jam).
  useEffect(() => {
    if (!upcoming || channel === 'local') return undefined;
    const t = setTimeout(async () => {
      const prev = readJson(SYNC_KEY, null);
      if (prev?.sig === sig && prev.channel === channel && Date.now() - prev.at < RESYNC_MS) {
        setReminderStatus({ state: 'active', channel, count: upcoming.length, at: prev.at });
        return;
      }
      setReminderStatus({ state: 'syncing', channel, count: upcoming.length });
      try {
        if (channel === 'native') await nativeApi()?.setReminders(upcoming);
        else await uploadReminders(upcoming);
        const at = Date.now();
        writeJson(SYNC_KEY, { sig, channel, at });
        setReminderStatus({ state: 'active', channel, count: upcoming.length, at });
      } catch (error) {
        setReminderStatus({ state: 'error', channel, error: error?.message || 'Pengingat gagal dipasang.' });
      }
    }, 1500);
    return () => clearTimeout(t);
  }, [sig, channel]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tanpa alarm native/server push: tampilkan pengingat yang jatuh tempo selama iMuslim terbuka.
  useEffect(() => {
    if (channel !== 'local' || !planned || now == null) return;
    setReminderStatus({ state: 'local', channel, count: upcoming?.length ?? 0 });
    const fired = new Set(readJson(FIRED_KEY, []));
    const due = planned.filter((i) => i.at <= now && now - i.at < LOCAL_WINDOW && !fired.has(i.id));
    if (!due.length) return;
    due.forEach((i) => fired.add(i.id));
    writeJson(FIRED_KEY, [...fired].slice(-200));
    due.forEach((i) => showLocalNotification(i));
  }, [channel, planned, now, upcoming?.length]);

  // Pengingat dimatikan (komponen dilepas) → kosongkan antrean alarm native.
  useEffect(
    () => () => {
      if (__NATIVE__ && !reminderStore.get().enabled) {
        nativeApi()?.setReminders([]);
        writeJson(SYNC_KEY, null);
      }
    },
    [],
  );

  return null;
}
