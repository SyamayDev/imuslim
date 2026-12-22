import { Car, Footprints, LocateFixed, Map as MapIcon, MapPin, Mosque, Navigation2, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { masjidStore, prefsStore } from '../app/stores.js';
import { PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { Medallion, Rosette } from '../components/ui/Ornament.jsx';
import { PlaceSearch } from '../components/ui/PlaceSearch.jsx';
import { EmptyState, ErrorState, LoadingBlock } from '../components/ui/Status.jsx';
import { SwitchRow } from '../components/ui/Switch.jsx';
import { refreshMasjidLocation } from '../features/masjid/location.js';
import { directionsUrl, embedUrl, formatDistance, KIND_LABEL, mapsSearchUrl, nearbySummary, osmDirectionsUrl, placeName, rankMosques, walkMinutes } from '../features/masjid/nearby.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useHydrated } from '../hooks/useHydrated.js';
import { useNow } from '../hooks/useNow.js';
import { useResource } from '../hooks/useResource.js';
import { cellOf, getNearbyMosques } from '../services/api/masjid.js';
import { relativeTimeFrom } from '../utils/format.js';
import { PRAYER_LABELS } from '../utils/prayer.js';
import { cardinalName } from '../utils/qibla.js';
import { useStore } from '../utils/storage.js';
import './masjid.css';
import './pengaturan.css';

const PAGE_SIZE = 10;
const GEO_ERRORS = {
  1: 'Izin lokasi ditolak. Izinkan lokasi untuk iMuslim di pengaturan browser/HP, atau ketik nama tempat di bawah.',
  2: 'Lokasi perangkat belum bisa ditemukan. Coba lagi (sebaiknya di luar ruangan), atau ketik nama tempat.',
  3: 'Menunggu lokasi terlalu lama. Coba lagi, atau ketik nama tempat.',
};
const FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'masjid', label: 'Masjid' },
  { id: 'musala', label: 'Musala' },
];

/** Lokasi perangkat — hanya diminta saat tombol ditekan, disimpan di perangkat ini saja. */
function useLocator() {
  const [geo, setGeo] = useState({ status: 'idle', message: '' });
  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo({ status: 'error', message: 'Browser ini tidak dapat membaca lokasi. Ketik nama tempat di bawah.' });
      return;
    }
    setGeo({ status: 'locating', message: 'Mencari lokasi Anda…' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        masjidStore.set((s) => ({ ...s, here: { lat: latitude, lon: longitude, label: 'Lokasi Anda', source: 'gps', at: Date.now() } }));
        setGeo({ status: 'done', message: '' });
      },
      (err) => setGeo({ status: 'error', message: GEO_ERRORS[err.code] ?? 'Lokasi tidak dapat diambil. Ketik nama tempat di bawah.' }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60 * 1000 },
    );
  };
  return { geo, locate };
}

function pickPlace(p) {
  masjidStore.set((s) => ({ ...s, here: { lat: p.lat, lon: p.lon, label: p.displayName || p.name, source: 'search', at: Date.now() } }));
}

function MasjidPlaceSearch({ autoFocus }) {
  return (
    <PlaceSearch
      id="cari-tempat-masjid"
      autoFocus={autoFocus}
      onPick={pickPlace}
      label="Nama tempat (kelurahan, jalan, atau kota)"
      placeholder="mis. Tebet, Jakarta"
      buttonLabel="Cari tempat"
      tooShort="Ketik minimal 3 huruf nama tempat."
      notFound="Tempat tidak ditemukan. Coba nama kelurahan, kecamatan, atau kota."
    />
  );
}

export default function Masjid() {
  useDocumentMeta({
    title: 'Masjid Terdekat',
    description: 'Temukan masjid dan musala terdekat dari lokasi Anda, lengkap dengan jarak, arah, dan rute lewat Google Maps atau OpenStreetMap.',
    path: '/masjid',
  });
  const state = useStore(masjidStore);
  const locator = useLocator();
  const [params] = useSearchParams();
  const hydrated = useHydrated();
  const fromAdzan = hydrated && params.get('dari') === 'adzan';
  const prayer = PRAYER_LABELS[params.get('waktu')] ?? null;
  // Buka halaman → perbarui posisi bila izin lokasi sudah ada (tanpa dialog izin baru).
  useEffect(() => {
    refreshMasjidLocation({ force: true }).catch(() => {});
  }, []);
  // "Cari masjid terdekat" diketuk di notifikasi adzan & belum ada lokasi → langsung cari lokasi
  // (pengguna sudah meminta lewat tombol itu, jadi dialog izin lokasi wajar muncul sekarang).
  const autoLocated = useRef(false);
  useEffect(() => {
    if (!fromAdzan || params.get('cari') !== '1' || masjidStore.get().here || autoLocated.current) return;
    autoLocated.current = true;
    locator.locate();
  }, [fromAdzan]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page masjid">
      <PageHeader
        eyebrow="Ibadah"
        title="Masjid Terdekat"
        description="Masjid dan musala di sekitar Anda, diurutkan dari yang terdekat. Rute dibuka di aplikasi peta. Lokasi hanya diminta saat tombol ditekan."
        icon={Mosque}
      />
      {fromAdzan && state.here && (
        <div className="notice notice--neutral" role="status">
          <MapPin aria-hidden="true" />
          <div className="notice__body">
            Dibuka dari notifikasi adzan. Rekomendasi di bawah memakai lokasi terbaru bila izin lokasi aktif; bila tidak, tekan “Perbarui lokasi”.
          </div>
        </div>
      )}
      {state.here ? (
        <div className="masjid-layout">
          <div className="stack">
            <HereBar here={state.here} radius={state.radius} locator={locator} />
            <Results here={state.here} radius={state.radius} recommend={fromAdzan} prayer={prayer} />
          </div>
          <aside className="stack" aria-label="Pengaturan masjid terdekat">
            <NotifySettings state={state} />
            <AboutData />
          </aside>
        </div>
      ) : (
        <StartPanel locator={locator} />
      )}
      <SourceNote>
        Data masjid & musala: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL), diambil lewat
        Overpass API (cadangan: Photon/komoot). Pencarian nama tempat memakai Nominatim. Jarak & arah dihitung garis lurus di perangkat; rute sebenarnya dihitung aplikasi peta yang
        Anda buka.
      </SourceNote>
    </div>
  );
}

/** Belum ada lokasi: satu tombol besar; pencarian nama tempat sebagai alternatif. */
function StartPanel({ locator }) {
  const { geo, locate } = locator;
  const [wantSearch, setWantSearch] = useState(false);
  const searchOpen = wantSearch || geo.status === 'error';
  return (
    <section className="panel masjid-start" aria-labelledby="masjid-mulai">
      <span className="masjid-start__art" aria-hidden="true">
        <Rosette className="masjid-start__rosette" />
        <Medallion icon={Mosque} className="masjid-start__medallion" />
      </span>
      <h2 id="masjid-mulai" className="masjid-start__title">
        Masjid mana yang paling dekat?
      </h2>
      <p className="masjid-start__text">
        Tekan tombol di bawah. iMuslim hanya mengirim perkiraan wilayah (±1 km) untuk mengambil daftar masjid; jarak ke tiap masjid dihitung di perangkat Anda.
      </p>
      <button type="button" className="btn btn--primary btn--lg masjid-start__cta" onClick={locate} disabled={geo.status === 'locating'}>
        {geo.status === 'locating' ? <span className="spinner" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />} Gunakan lokasi saya
      </button>
      <p className={`location-status ${geo.status === 'error' ? 'is-error' : ''}`} role="status" aria-live="polite">
        {geo.message}
      </p>
      {searchOpen ? (
        <div className="masjid-start__search">
          <MasjidPlaceSearch autoFocus={wantSearch} />
        </div>
      ) : (
        <button type="button" className="link-btn" onClick={() => setWantSearch(true)}>
          Tidak bisa memakai lokasi? Ketik nama tempat
        </button>
      )}
    </section>
  );
}

/** Lokasi yang dipakai + radius + tombol perbarui/ganti. */
function HereBar({ here, radius, locator }) {
  const [changing, setChanging] = useState(false);
  const now = useNow(60000);
  const { geo, locate } = locator;
  return (
    <section className="panel masjid-here" aria-label="Lokasi pencarian">
      <div className="masjid-here__row">
        <p className="masjid-here__label">
          <MapPin aria-hidden="true" />
          <span>
            <strong>{here.source === 'gps' ? 'Lokasi Anda' : here.label}</strong>
            {now != null && here.at > 0 && <span className="masjid-here__when"> · diperbarui {relativeTimeFrom(here.at, now)}</span>}
          </span>
        </p>
        <div className="chips" role="radiogroup" aria-label="Radius pencarian">
          {[3, 8].map((r) => (
            <button key={r} type="button" role="radio" className="chip" aria-checked={radius === r} onClick={() => masjidStore.set((s) => ({ ...s, radius: r }))}>
              {r} km
            </button>
          ))}
        </div>
      </div>
      <div className="masjid-here__actions">
        <button type="button" className="btn btn--sm" onClick={locate} disabled={geo.status === 'locating'}>
          {geo.status === 'locating' ? <span className="spinner" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />} Perbarui lokasi
        </button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => setChanging((v) => !v)} aria-expanded={changing}>
          <Search aria-hidden="true" /> Ganti tempat
        </button>
      </div>
      {geo.message && (
        <p className={`location-status ${geo.status === 'error' ? 'is-error' : ''}`} role="status" aria-live="polite">
          {geo.message}
        </p>
      )}
      {(changing || geo.status === 'error') && <MasjidPlaceSearch autoFocus={changing} />}
    </section>
  );
}

function sameNearest(a, b) {
  return (a?.id ?? null) === (b?.id ?? null) && (a?.distance ?? null) === (b?.distance ?? null);
}

function Results({ here, radius, recommend, prayer }) {
  const cell = cellOf(here.lat, here.lon);
  const res = useResource(`masjid:${cell.lat},${cell.lon}:${radius}`, ({ signal, force }) => getNearbyMosques(here.lat, here.lon, { radius, signal, force }), {
    isEmpty: (d) => !d?.mosques?.length,
  });
  const [filter, setFilter] = useState('semua');
  const [shown, setShown] = useState(PAGE_SIZE);
  const [mapId, setMapId] = useState(null);

  // Server memberi daftar per petak; di sini disaring ke radius dari posisi persis Anda.
  const ranked = useMemo(() => (res.data ? rankMosques(res.data.mosques, here).filter((m) => m.distance <= radius * 1000) : []), [res.data, here, radius]);
  const nearest = ranked[0] ?? null;
  const settled = res.status === 'success' || res.status === 'empty';

  // Masjid terdekat + 2 alternatif disimpan untuk notifikasi adzan (hanya setelah data benar-benar dimuat).
  useEffect(() => {
    if (!settled) return;
    const next = nearbySummary(ranked, here, radius);
    const cur = masjidStore.get();
    if (!sameNearest(cur.nearest, next.nearest) || cur.others.map((m) => m.id).join() !== next.others.map((m) => m.id).join()) masjidStore.set((s) => ({ ...s, ...next }));
  }, [settled, ranked, here, radius]);

  if (res.status === 'loading' || res.status === 'idle') return <LoadingBlock label="Mencari masjid di sekitar…" rows={4} />;
  if (res.status === 'error') {
    return (
      <div className="panel">
        <ErrorState error={res.error} onRetry={res.reload} title="Data masjid belum bisa dimuat" />
        {res.error?.serverMessage && <p className="masjid-note">{res.error.serverMessage}</p>}
        <p className="masjid-note">
          Sementara itu Anda bisa{' '}
          <a href={mapsSearchUrl(here)} target="_blank" rel="noopener noreferrer">
            mencari “masjid” di Google Maps
          </a>
          .
        </p>
      </div>
    );
  }
  if (!ranked.length) {
    return (
      <div className="panel">
        <EmptyState
          title={`Belum ada masjid tercatat dalam ${radius} km`}
          text="Data berasal dari OpenStreetMap yang diisi sukarelawan, jadi masjid di sekitar Anda mungkin belum tercatat."
          action={
            <div className="masjid-empty__actions">
              {radius < 8 && (
                <button type="button" className="btn btn--primary" onClick={() => masjidStore.set((s) => ({ ...s, radius: 8 }))}>
                  Perluas ke 8 km
                </button>
              )}
              <a className="btn" href={mapsSearchUrl(here)} target="_blank" rel="noopener noreferrer">
                Cari di Google Maps
              </a>
            </div>
          }
        />
      </div>
    );
  }

  const count = (kind) => ranked.filter((m) => m.kind === kind).length;
  const list = filter === 'semua' ? ranked : ranked.filter((m) => m.kind === filter);

  return (
    <section className="masjid-results" aria-labelledby="masjid-hasil">
      <div className="masjid-results__head">
        <h2 id="masjid-hasil" className="masjid-results__title">
          {ranked.length} tempat sholat dalam {radius} km
        </h2>
        <div className="chips" role="radiogroup" aria-label="Jenis tempat">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              className="chip"
              aria-checked={filter === f.id}
              onClick={() => {
                setFilter(f.id);
                setShown(PAGE_SIZE);
              }}
            >
              {f.label} <span className="tabular">{f.id === 'semua' ? ranked.length : count(f.id)}</span>
            </button>
          ))}
        </div>
      </div>
      {recommend && <Recommendation best={ranked[0]} others={ranked.slice(1, 3)} prayer={prayer} />}
      {res.data?.complete === false && (
        <div className="notice notice--warn" role="status">
          <Search aria-hidden="true" />
          <div className="notice__body">
            <strong>Daftar sementara.</strong> Layanan data utama OpenStreetMap sedang sibuk, jadi yang tampil hanya tempat yang namanya memuat kata “masjid”, “musholla”, dan
            sejenisnya. Masjid tanpa kata itu di namanya mungkin belum muncul.
          </div>
        </div>
      )}
      {list.length === 0 ? (
        <p className="masjid-note">Tidak ada {filter} dalam {radius} km pada data ini.</p>
      ) : (
        <ol className="mosque-list">
          {list.slice(0, shown).map((m) => (
            <MosqueItem key={m.id} m={m} here={here} nearest={m.id === nearest?.id} mapOpen={mapId === m.id} onToggleMap={() => setMapId((id) => (id === m.id ? null : m.id))} />
          ))}
        </ol>
      )}
      {list.length > shown && (
        <button type="button" className="btn btn--block" onClick={() => setShown((n) => n + PAGE_SIZE)}>
          Tampilkan {Math.min(PAGE_SIZE, list.length - shown)} lagi
        </button>
      )}
    </section>
  );
}

/** Dibuka dari notifikasi/banner adzan: langsung satu rekomendasi besar + dua alternatif. */
function Recommendation({ best, others, prayer }) {
  const name = placeName(best);
  return (
    <section className="panel masjid-recommend" aria-labelledby="masjid-rekomendasi">
      <p className="masjid-recommend__eyebrow">{prayer ? `Rekomendasi untuk sholat ${prayer}` : 'Rekomendasi masjid terdekat'}</p>
      <h2 id="masjid-rekomendasi" className="masjid-recommend__name">
        {name}
      </h2>
      <p className="masjid-recommend__meta">
        <strong className="tabular">{formatDistance(best.distance)}</strong> · ±{walkMinutes(best.distance)} menit jalan kaki · arah {cardinalName(best.bearing)}
      </p>
      <div className="masjid-recommend__actions">
        <a className="btn btn--primary" href={directionsUrl(best, 'walking')} target="_blank" rel="noopener noreferrer" aria-label={`Rute jalan kaki ke ${name} di Google Maps`}>
          <Footprints aria-hidden="true" /> Berangkat jalan kaki
        </a>
        <a className="btn" href={directionsUrl(best, 'driving')} target="_blank" rel="noopener noreferrer" aria-label={`Rute kendaraan ke ${name} di Google Maps`}>
          <Car aria-hidden="true" /> Kendaraan
        </a>
      </div>
      {others.length > 0 && (
        <ul className="masjid-recommend__alts" aria-label="Alternatif terdekat">
          {others.map((m) => (
            <li key={m.id}>
              <span>
                {placeName(m)} <span className="muted tabular">· {formatDistance(m.distance)}</span>
              </span>
              <a href={directionsUrl(m, 'walking')} target="_blank" rel="noopener noreferrer" aria-label={`Rute ke ${placeName(m)} di Google Maps`}>
                Rute
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MosqueItem({ m, here, nearest, mapOpen, onToggleMap }) {
  const name = placeName(m);
  const mapId = `peta-${m.id}`;
  return (
    <li className={`mosque ${nearest ? 'mosque--nearest' : ''}`}>
      <div className="mosque__head">
        <div className="mosque__title">
          <h3 className="mosque__name">
            {name}
            {nearest && <span className="badge badge--brand">Terdekat</span>}
          </h3>
          <p className="mosque__meta">{[KIND_LABEL[m.kind] ?? 'Tempat sholat', m.address].filter(Boolean).join(' · ')}</p>
        </div>
        <p className="mosque__dist">
          <strong className="tabular">{formatDistance(m.distance)}</strong>
          <span>± {walkMinutes(m.distance)} menit jalan</span>
        </p>
      </div>
      <p className="mosque__dir">
        <Navigation2 aria-hidden="true" style={{ transform: `rotate(${Math.round(m.bearing)}deg)` }} /> Arah {cardinalName(m.bearing)} (garis lurus)
      </p>
      <div className="mosque__actions">
        <a className="btn btn--primary btn--sm" href={directionsUrl(m, 'walking')} target="_blank" rel="noopener noreferrer" aria-label={`Rute jalan kaki ke ${name} di Google Maps`}>
          <Footprints aria-hidden="true" /> Rute jalan kaki
        </a>
        <a className="btn btn--sm" href={directionsUrl(m, 'driving')} target="_blank" rel="noopener noreferrer" aria-label={`Rute kendaraan ke ${name} di Google Maps`}>
          <Car aria-hidden="true" /> Kendaraan
        </a>
        <button type="button" className="btn btn--sm btn--ghost" onClick={onToggleMap} aria-expanded={mapOpen} aria-controls={mapId}>
          <MapIcon aria-hidden="true" /> {mapOpen ? 'Tutup peta' : 'Peta'}
        </button>
      </div>
      {mapOpen && (
        <div className="mosque__map" id={mapId}>
          <iframe title={`Peta lokasi ${name}`} src={embedUrl(here, m)} loading="lazy" />
          <a href={osmDirectionsUrl(here, m)} target="_blank" rel="noopener noreferrer">
            Rute jalan kaki di OpenStreetMap
          </a>
        </div>
      )}
    </li>
  );
}

function NotifySettings({ state }) {
  const prefs = useStore(prefsStore);
  const adzanOn = Boolean(prefs.cityId && (__NATIVE__ ? prefs.adzanEnabled : prefs.adzanNotify));
  const forget = () => masjidStore.set((s) => ({ ...s, here: null, nearest: null, others: [] }));
  return (
    <section className="panel settings-section" aria-labelledby="masjid-notif">
      <h2 id="masjid-notif" className="settings-section__title">
        Di notifikasi adzan
      </h2>
      <SwitchRow
        label="Tampilkan masjid terdekat"
        description="Notifikasi adzan (kecuali imsak) langsung merekomendasikan masjid terdekat — jarak, waktu jalan kaki, satu alternatif — dengan tombol “Rute ke masjid”. Lokasi diperbarui setiap kali iMuslim dibuka (bila izin lokasi aktif); bila sudah berpindah ≥ 150 m, masjidnya dihitung ulang."
        checked={state.notify}
        onChange={(v) => masjidStore.set((s) => ({ ...s, notify: v }))}
      />
      {state.notify && state.nearest && (
        <p className="settings-section__desc">
          Akan tampil: <strong>{placeName(state.nearest)}</strong> ({formatDistance(state.nearest.distance)}).
        </p>
      )}
      {!adzanOn && (
        <p className="settings-section__desc">
          Notifikasi adzan belum aktif. <Link to="/sholat">Aktifkan di Jadwal Sholat</Link>.
        </p>
      )}
      <div>
        <button type="button" className="btn btn--sm btn--ghost" onClick={forget}>
          <Trash2 aria-hidden="true" /> Hapus lokasi tersimpan
        </button>
      </div>
    </section>
  );
}

function AboutData() {
  return (
    <section className="panel settings-section" aria-labelledby="masjid-data">
      <h2 id="masjid-data" className="settings-section__title">
        Tentang data
      </h2>
      <ul className="masjid-about">
        <li>Daftar diambil dari OpenStreetMap, peta terbuka yang diisi sukarelawan. Masjid baru atau di daerah tertentu mungkin belum tercatat.</li>
        <li>Jarak & arah dihitung garis lurus. Waktu jalan kaki hanya perkiraan (±4,8 km/jam); rute jalan bisa lebih jauh.</li>
        <li>
          Ada masjid yang belum tercatat atau salah tempat? Anda bisa menambahkannya di{' '}
          <a href="https://www.openstreetmap.org" target="_blank" rel="noopener noreferrer">
            openstreetmap.org
          </a>
          .
        </li>
      </ul>
    </section>
  );
}
