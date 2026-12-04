// Menyalin "masjid terdekat" ke Cache Storage agar service worker bisa menambahkannya ke
// notifikasi adzan (service worker tidak bisa membaca localStorage). Data dihapus dari cache
// saat pengguna mematikan pilihan ini, menghapus lokasi, atau menghapus seluruh data.
// Aplikasi Android memakai jalur native (lihat NativeBridge → AdzanAlarm.configure).
import { useEffect } from 'react';
import { masjidStore } from '../../app/stores.js';
import { useStore } from '../../utils/storage.js';
import { mosqueForNotification } from './nearby.js';

// Nama & alamat yang sama dibaca public/sw.js.
const LOCAL_CACHE = 'imuslim-local';
const MOSQUE_ENTRY = `${import.meta.env.BASE_URL}__local/masjid-terdekat.json`;

let chain = Promise.resolve();
function publish(info) {
  if (typeof caches === 'undefined') return;
  // Berurutan: perubahan cepat (mis. hydration lalu nilai sebenarnya) tidak saling mendahului.
  chain = chain
    .then(() => caches.open(LOCAL_CACHE))
    .then((cache) => (info ? cache.put(MOSQUE_ENTRY, new Response(JSON.stringify(info), { headers: { 'Content-Type': 'application/json' } })) : cache.delete(MOSQUE_ENTRY)))
    .catch(() => {});
}

export default function MasjidNotifySync() {
  const info = mosqueForNotification(useStore(masjidStore));
  const signature = info ? `${info.line}|${info.url}` : '';
  useEffect(() => {
    publish(signature ? mosqueForNotification(masjidStore.get()) : null);
  }, [signature]);
  return null;
}
