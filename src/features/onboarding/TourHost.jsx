// Menjalankan panduan sorotan:
//  - tur sambutan otomatis saat beranda pertama kali dibuka;
//  - setelah itu, tur singkat tiap halaman (Qur'an, Sholat, Masjid, …) saat halaman itu pertama kali
//    dibuka — bisa dimatikan di Pengaturan;
//  - kapan saja lewat tombol "?" (HelpButton) di bilah atas/samping.
// Tautan yang dibagikan (pengunjung baru membuka /doa/… langsung) tidak tertutup tur halaman.
import { CircleHelp } from 'lucide-react';
import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { onboardingStore } from '../../app/stores.js';
import { useHydrated } from '../../hooks/useHydrated.js';
import { useStore } from '../../utils/storage.js';
import { endTour, startTour, TOURS, tourForPath, tourState } from './tours.js';

const Tour = lazy(() => import('./Tour.jsx'));

function useActiveTour() {
  return useSyncExternalStore(tourState.subscribe, tourState.get, () => null);
}

function markSeen(id) {
  onboardingStore.set((s) => (id === 'welcome' ? { ...s, done: true } : s.seen.includes(id) ? s : { ...s, seen: [...s.seen, id] }));
}

export function TourHost() {
  const { pathname } = useLocation();
  const hydrated = useHydrated();
  const ob = useStore(onboardingStore);
  const active = useActiveTour();
  const id = tourForPath(pathname);

  // Berpindah halaman menutup tur yang sedang berjalan (elemennya sudah tidak ada).
  useEffect(() => endTour(), [pathname]);

  useEffect(() => {
    if (!hydrated || !id || active) return undefined;
    const auto = id === 'welcome' ? !ob.done : ob.done && ob.pageTips && !ob.seen.includes(id);
    if (!auto) return undefined;
    // Beri waktu halaman & datanya tampil; tur menunggu elemennya sendiri bila masih dimuat.
    const t = setTimeout(() => startTour(id), id === 'welcome' ? 500 : 1100);
    return () => clearTimeout(t);
  }, [hydrated, id, active, ob]);

  // Dicatat sudah dilihat begitu dimulai: dilewati, ditutup, atau pindah halaman sama saja.
  useEffect(() => {
    if (active) markSeen(active);
  }, [active]);

  if (!active) return null;
  return (
    <Suspense fallback={null}>
      <Tour key={active} id={active} onClose={endTour} />
    </Suspense>
  );
}

/** Tombol "?" — memutar panduan halaman yang sedang dibuka (hanya bila halaman itu punya panduan). */
export function HelpButton({ className = 'icon-btn', withLabel = false, onClick }) {
  const { pathname } = useLocation();
  const id = tourForPath(pathname);
  if (!id) return null;
  const label = TOURS[id].label;
  return (
    <button
      type="button"
      className={className}
      data-tour="help"
      aria-label={withLabel ? undefined : label}
      title={label}
      onClick={() => {
        onClick?.();
        startTour(id);
      }}
    >
      <CircleHelp aria-hidden="true" />
      {withLabel && <span>Panduan halaman ini</span>}
    </button>
  );
}
