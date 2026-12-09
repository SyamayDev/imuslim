// Memperbarui "lokasi tersimpan" halaman Masjid secara diam-diam saat iMuslim dibuka/kembali
// ke depan — HANYA bila pengguna sebelumnya memakai "Gunakan lokasi saya" dan izin lokasi sudah
// diberikan (tidak pernah memunculkan dialog izin). Bila sudah berpindah ≥ 150 m, masjid terdekat
// untuk notifikasi adzan dihitung ulang; bila datanya gagal diambil, masjid lama dihapus agar
// notifikasi tidak menyebut masjid yang ternyata jauh.
import { masjidStore } from '../../app/stores.js';
import { getNearbyMosques } from '../../services/api/masjid.js';
import { MOVE_THRESHOLD_M, movedMeters, nearestSummary } from './nearby.js';

const MIN_INTERVAL = 10 * 60 * 1000;
let lastRun = 0;

async function permissionGranted() {
  if (__NATIVE__) {
    const { nativeLocationGranted } = await import('../../native/compass.js');
    return nativeLocationGranted();
  }
  try {
    return (await navigator.permissions?.query({ name: 'geolocation' }))?.state === 'granted';
  } catch {
    return false;
  }
}

function currentPosition() {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 20000, maximumAge: 2 * 60 * 1000 }),
  );
}

export async function refreshMasjidLocation({ force = false } = {}) {
  const state = masjidStore.get();
  if (!state.here || state.here.source !== 'gps' || !('geolocation' in navigator)) return 'skip';
  if (!force && Date.now() - lastRun < MIN_INTERVAL) return 'skip';
  lastRun = Date.now();
  if (!(await permissionGranted())) return 'no-permission';
  const pos = await currentPosition().catch(() => null);
  if (!pos) return 'unavailable';
  const here = { lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Lokasi Anda', source: 'gps', at: Date.now() };
  const moved = movedMeters(state.here, here);
  masjidStore.set((s) => ({ ...s, here }));
  if (moved < MOVE_THRESHOLD_M) return 'same';
  try {
    const { data } = await getNearbyMosques(here.lat, here.lon, { radius: state.radius });
    masjidStore.set((s) => ({ ...s, nearest: nearestSummary(data.mosques, here, s.radius) }));
    return 'moved';
  } catch {
    masjidStore.set((s) => ({ ...s, nearest: null }));
    return 'moved-no-data';
  }
}

