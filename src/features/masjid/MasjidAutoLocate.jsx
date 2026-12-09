// Memasang pembaruan lokasi masjid saat iMuslim dibuka/kembali ke depan (lihat location.js).
import { useEffect } from 'react';
import { refreshMasjidLocation } from './location.js';

export default function MasjidAutoLocate() {
  useEffect(() => {
    const run = () => document.visibilityState === 'visible' && refreshMasjidLocation().catch(() => {});
    run();
    document.addEventListener('visibilitychange', run);
    return () => document.removeEventListener('visibilitychange', run);
  }, []);
  return null;
}
