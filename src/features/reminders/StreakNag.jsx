// Pengingat "bawel" di dalam aplikasi: bila hari ini belum ada ayat terbaca, sebuah banner muncul di
// semua halaman (kecuali saat sedang membaca Qur'an / di halaman Tilawah) mulai siang hari, makin
// mendesak menjelang malam. "Nanti" hanya menunda 2 jam — persis gaya aplikasi belajar bahasa.
// Tampil bagi yang sudah punya riwayat bacaan atau menyalakan pengingat tilawah.
import { Flame, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { quranDays } from '../../app/activity.js';
import { useCollection } from '../../app/activity-db.js';
import { quranStore, reminderStore } from '../../app/stores.js';
import { useNow } from '../../hooks/useNow.js';
import { localIso } from '../../utils/format.js';
import { streakSummary } from '../../utils/quran-stats.js';
import { useStore } from '../../utils/storage.js';

const SNOOZE_KEY = 'imuslim:streak-nag';
const SNOOZE_MS = 2 * 3600000;
const START_HOUR = 12;

function readSnooze() {
  try {
    return Number(localStorage.getItem(SNOOZE_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Judul & ajakan menurut jam dan panjang streak. */
function nagText(hour, streak) {
  const left = 24 - hour;
  if (hour >= 21) return streak > 0 ? [`Darurat streak! ${streak} hari bisa hilang malam ini`, 'Satu ayat sekarang menyelamatkannya.'] : ['Hari hampir berakhir', 'Belum ada tilawah hari ini — satu ayat sebelum tidur?'];
  if (hour >= 17) return streak > 0 ? [`Streak ${streak} hari belum aman · tinggal ±${left} jam`, 'Cukup beberapa ayat.'] : [`Tinggal ±${left} jam hari ini`, 'Belum ada tilawah tercatat. Satu ayat saja cukup.'];
  return streak > 0 ? [`Streak ${streak} hari menunggumu`, 'Belum ada ayat terbaca hari ini.'] : ['Belum ada tilawah hari ini', 'Satu ayat saja sudah tercatat.'];
}

export function StreakNag() {
  const { pathname } = useLocation();
  const now = useNow(60000);
  const days = useCollection(quranDays);
  const rem = useStore(reminderStore);
  const lastRead = useStore(quranStore).lastRead;
  const [snooze, setSnooze] = useState(readSnooze);
  if (now == null || !days.ready) return null;
  const hour = new Date(now).getHours();
  if (hour < START_HOUR || now < snooze) return null;
  if (pathname.startsWith('/quran') || pathname.startsWith('/tilawah')) return null;
  if (!days.map.size && !(rem.enabled && rem.quran.on)) return null;
  const summary = streakSummary(days.map, localIso(new Date(now)));
  if (summary.todayRead) return null;

  const [title, text] = nagText(hour, summary.current);
  const to = lastRead ? `/quran/${lastRead.surah}?ayat=${lastRead.ayah}` : '/quran';
  const later = () => {
    const until = Date.now() + SNOOZE_MS;
    setSnooze(until);
    try {
      localStorage.setItem(SNOOZE_KEY, String(until));
    } catch {
      /* penyimpanan tidak tersedia: cukup untuk sesi ini */
    }
  };

  return (
    <div className={`global-banner global-banner--streak ${hour >= 21 ? 'is-urgent' : ''}`} role="status">
      <Flame aria-hidden="true" className="streak-nag__flame" width={20} height={20} />
      <span className="streak-nag__text">
        <strong>{title}</strong> <span>{text}</span>
      </span>
      <Link to={to} className="btn btn--sm btn--primary">
        Baca 1 ayat
      </Link>
      <button type="button" className="icon-btn icon-btn--sm" style={{ color: 'inherit' }} onClick={later} aria-label="Ingatkan lagi 2 jam lagi" title="Ingatkan lagi 2 jam lagi">
        <X />
      </button>
    </div>
  );
}
