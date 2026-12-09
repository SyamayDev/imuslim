// Panduan singkat saat iMuslim pertama kali dibuka (web, PWA, dan aplikasi Android). Lima langkah,
// bisa dilewati kapan saja, dan tidak muncul lagi setelah selesai/dilewati (bisa dibuka ulang dari
// Pengaturan). Dimuat hanya bila belum pernah dilihat.
import { BookOpen, Compass, Flame, LayoutGrid, MapPin, MonitorPlay, Mosque, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { onboardingStore } from '../../app/stores.js';
import { Mark } from '../../components/brand/Logo.jsx';
import { Dialog } from '../../components/ui/Dialog.jsx';
import './onboarding.css';

const STEPS = [
  {
    title: 'Selamat datang di iMuslim',
    text: 'Teman ibadah harian Anda dalam satu aplikasi.',
    points: [
      [BookOpen, 'Al-Qur’an, jadwal sholat, doa, hadits, dan lainnya.'],
      [ShieldCheck, 'Tanpa akun & iklan; data tersimpan di perangkat ini.'],
    ],
    brand: true,
  },
  {
    title: 'Al-Qur’an & streak tilawah',
    text: 'Ayat yang Anda baca tercatat otomatis.',
    points: [
      [BookOpen, 'Buka menu Qur’an, pilih surah, lalu baca seperti biasa.'],
      [Flame, 'Jaga streak: pengingat datang berulang sampai Anda membaca hari itu.'],
    ],
  },
  {
    title: 'Sholat, masjid & kiblat',
    text: 'Jadwal & adzan sesuai kota Anda.',
    points: [
      [Mosque, 'Masjid Terdekat: tekan “Gunakan lokasi saya”, lalu “Rute”.'],
      [Compass, 'Kiblat: letakkan ponsel mendatar saat memakai kompas.'],
    ],
  },
  {
    title: 'Belajar setiap hari',
    text: 'Tambah ilmu sedikit demi sedikit.',
    points: [
      [MonitorPlay, 'Kajian video dari kanal pilihan.'],
      [BookOpen, 'Ratusan buku Islam bisa dibaca langsung di iMuslim.'],
    ],
  },
  {
    title: 'Cara berpindah fitur',
    text: 'Fitur utama ada di bilah bawah atau samping.',
    points: [
      [LayoutGrid, 'Tombol Menu (pojok kanan bawah) membuka semua fitur.'],
      [MapPin, 'Mulai dengan memilih kota jadwal sholat Anda.'],
    ],
    actions: true,
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(true);
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  const finish = () => {
    setOpen(false);
    onboardingStore.set({ done: true });
  };

  return (
    <Dialog
      open={open}
      onClose={finish}
      title={s.title}
      className="onboarding"
      footer={
        <div className="onboarding__foot">
          <span className="onboarding__dots" aria-label={`Langkah ${step + 1} dari ${STEPS.length}`} role="img">
            {STEPS.map((_, i) => (
              <i key={i} className={i === step ? 'is-active' : ''} />
            ))}
          </span>
          <div className="onboarding__nav">
            {step > 0 ? (
              <button type="button" className="btn btn--ghost" onClick={() => setStep(step - 1)}>
                Kembali
              </button>
            ) : (
              <button type="button" className="btn btn--ghost" onClick={finish}>
                Lewati
              </button>
            )}
            <button type="button" className="btn btn--primary" onClick={() => (last ? finish() : setStep(step + 1))}>
              {last ? 'Mulai' : 'Lanjut'}
            </button>
          </div>
        </div>
      }
    >
      {s.brand && (
        <span className="onboarding__mark" aria-hidden="true">
          <Mark />
        </span>
      )}
      <p className="onboarding__text">{s.text}</p>
      <ul className="onboarding__points">
        {s.points.map(([Icon, text]) => (
          <li key={text}>
            <Icon aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      {s.actions && (
        <div className="onboarding__actions">
          <Link to="/sholat" className="btn btn--sm" onClick={finish}>
            Pilih kota jadwal sholat
          </Link>
          <Link to="/pengingat" className="btn btn--sm" onClick={finish}>
            Atur pengingat
          </Link>
        </div>
      )}
    </Dialog>
  );
}
