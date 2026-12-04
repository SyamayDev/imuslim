import { Bell, BookOpen, CalendarDays, CircleDot, Clock, Compass, HandCoins, HandHeart, House, Info, Library, MonitorPlay, MoonStar, Mosque, ScrollText, Settings, SunMoon, TrendingUp } from 'lucide-react';

export const NAV = [
  { to: '/', label: 'Beranda', short: 'Beranda', icon: House, group: 'ibadah', end: true },
  { to: '/hari-ini', label: 'Hari Ini', short: 'Hari Ini', icon: SunMoon, group: 'ibadah' },
  { to: '/quran', label: "Al-Qur'an", short: "Qur'an", icon: BookOpen, group: 'ibadah' },
  { to: '/sholat', label: 'Jadwal Sholat', short: 'Sholat', icon: Clock, group: 'ibadah' },
  { to: '/masjid', label: 'Masjid Terdekat', short: 'Masjid', icon: Mosque, group: 'ibadah' },
  { to: '/doa', label: 'Doa & Dzikir', short: 'Doa', icon: HandHeart, group: 'ibadah' },
  { to: '/puasa', label: 'Kalender Puasa', short: 'Puasa', icon: MoonStar, group: 'ibadah' },
  { to: '/tilawah', label: 'Tilawah & Streak', short: 'Tilawah', icon: TrendingUp, group: 'ibadah' },
  { to: '/hadits', label: 'Hadits', short: 'Hadits', icon: ScrollText, group: 'belajar' },
  { to: '/kajian', label: 'Kajian', short: 'Kajian', icon: MonitorPlay, group: 'belajar' },
  { to: '/buku', label: 'Perpustakaan Buku', short: 'Buku', icon: Library, group: 'belajar' },
  { to: '/kalender', label: 'Kalender Hijriah', short: 'Kalender', icon: CalendarDays, group: 'alat' },
  { to: '/tasbih', label: 'Tasbih Digital', short: 'Tasbih', icon: CircleDot, group: 'alat' },
  { to: '/kiblat', label: 'Arah Kiblat', short: 'Kiblat', icon: Compass, group: 'alat' },
  { to: '/zakat', label: 'Kalkulator Zakat', short: 'Zakat', icon: HandCoins, group: 'alat' },
  { to: '/pengingat', label: 'Pengingat', short: 'Pengingat', icon: Bell, group: 'lainnya' },
  { to: '/pengaturan', label: 'Pengaturan', short: 'Pengaturan', icon: Settings, group: 'lainnya' },
  { to: '/tentang', label: 'Tentang & Sumber', short: 'Tentang', icon: Info, group: 'lainnya' },
];

export const NAV_GROUPS = [
  { id: 'ibadah', label: 'Ibadah' },
  { id: 'belajar', label: 'Belajar' },
  { id: 'alat', label: 'Alat' },
  { id: 'lainnya', label: 'Lainnya' },
];

// Navigasi bawah seluler: 4 fitur inti + tombol Menu.
export const BOTTOM_NAV = ['/', '/quran', '/sholat', '/doa'];

export function titleForPath(pathname) {
  const match = NAV.filter((n) => n.to !== '/').find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
  return match?.label ?? 'iMuslim';
}

/** Ikon fitur untuk sebuah path (dipakai medali kepala halaman). */
export function iconForPath(pathname) {
  const match = NAV.filter((n) => n.to !== '/').find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
  return match?.icon ?? null;
}
