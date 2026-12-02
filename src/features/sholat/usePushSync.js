// Menjaga langganan push di server selalu sesuai pilihan pengguna (kota, adzan, imsak),
// plus status bersama untuk UI. Dipasang sekali di AppShell (lewat PrayerAlarm).
import { useEffect, useSyncExternalStore } from 'react';
import { reminderStore } from '../../app/stores.js';
import { useStore } from '../../utils/storage.js';
import { checkPushStatus, syncPush } from './push.js';

let status = { state: 'idle' };
const listeners = new Set();
const SERVER = { state: 'idle' };

export function setPushStatus(next) {
  status = next;
  listeners.forEach((l) => l());
}

export function usePushStatus() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => SERVER,
  );
}

/**
 * Pilihan pengguna → keinginan langganan (null = matikan).
 * Adzan/imsak butuh kota + "notifikasi walau ditutup"; pengingat ibadah (puasa, tilawah,
 * dzikir) cukup diaktifkan di halaman Pengingat — izin notifikasi diminta saat itu.
 */
export function pushWant(prefs, rem = reminderStore.get()) {
  const prayer = Boolean(prefs.adzanNotify && prefs.cityId && (prefs.adzanEnabled || prefs.imsakAlert));
  const reminders = Boolean(rem?.enabled);
  if (!prayer && !reminders) return null;
  return { cityId: prayer ? prefs.cityId : null, adzan: prayer && prefs.adzanEnabled, imsak: prayer && prefs.imsakAlert, reminders };
}

/** Sinkronkan sekarang (dipanggil juga langsung dari tombol pengaturan dengan force). */
export async function runPushSync(want, opts) {
  setPushStatus({ ...status, state: 'syncing' });
  try {
    const r = await syncPush(want, opts);
    setPushStatus(r);
    return r;
  } catch (error) {
    const r = { state: 'error', error: error?.message || 'Gagal menghubungi server notifikasi.' };
    setPushStatus(r);
    return r;
  }
}

let verified = false;
/**
 * Sekali per sesi: tanyakan ke server apakah langganan ini masih tersimpan. Bila hilang
 * (mis. dihapus karena ditolak layanan push), daftarkan ulang tanpa menunggu 6 jam.
 */
export async function verifyPush(want) {
  if (!want || verified) return;
  verified = true;
  const s = await checkPushStatus();
  if (!s) return;
  if (!s.subscribed) {
    await runPushSync(want, { force: true });
    return;
  }
  if (status.state === 'active') setPushStatus({ ...status, last: s.last ?? null });
}

export function usePushSync(prefs) {
  const rem = useStore(reminderStore);
  const want = pushWant(prefs, rem);
  const key = want ? JSON.stringify(want) : 'off';
  useEffect(() => {
    // Service worker hanya ada di build produksi web; aplikasi Android memakai alarm native.
    if (!import.meta.env.PROD || __NATIVE__) return undefined;
    const t = setTimeout(async () => {
      const want = key === 'off' ? null : JSON.parse(key);
      const r = await runPushSync(want);
      if (r.state === 'active') verifyPush(want);
    }, 1200);
    return () => clearTimeout(t);
  }, [key]);
}
