import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { describeError } from '../../services/api/errors.js';
import { searchPlace } from '../../services/api/misc.js';
import './place-search.css';

/**
 * Pencarian nama tempat lewat Nominatim (tanpa istilah koordinat). Dipakai saat lokasi perangkat
 * tidak bisa/ingin dipakai: arah kiblat (nama kota) dan masjid terdekat (nama kelurahan/jalan).
 * `onPick({ lat, lon, name, displayName })` dipanggil saat pengguna memilih salah satu hasil.
 */
export function PlaceSearch({
  onPick,
  autoFocus = false,
  label = 'Nama kota atau kabupaten',
  placeholder = 'mis. Medan',
  buttonLabel = 'Cari kota',
  tooShort = 'Ketik minimal 3 huruf nama kota.',
  notFound = 'Kota tidak ditemukan. Coba nama kota atau kabupaten lain.',
  id: idProp,
}) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState({ status: 'idle', results: [], message: '' });
  const inputRef = useRef(null);

  // Fokus otomatis hanya setelah pengguna sendiri memilih untuk mengetik nama tempat.
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const runSearch = async (e) => {
    e.preventDefault();
    if (query.trim().length < 3) {
      setSearch({ status: 'error', results: [], message: tooShort });
      return;
    }
    setSearch({ status: 'loading', results: [], message: 'Mencari…' });
    try {
      const results = await searchPlace(query.trim());
      setSearch({ status: 'done', results, message: results.length ? 'Pilih yang sesuai:' : notFound });
    } catch (err) {
      setSearch({ status: 'error', results: [], message: describeError(err) });
    }
  };

  return (
    <form onSubmit={runSearch} className="place-search" role="search">
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      <div className="place-search__row">
        <input ref={inputRef} id={id} className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} autoComplete="off" enterKeyHint="search" />
        <button type="submit" className="btn btn--primary" disabled={search.status === 'loading'} aria-label={buttonLabel}>
          {search.status === 'loading' ? <span className="spinner" aria-hidden="true" /> : <Search aria-hidden="true" />}
        </button>
      </div>
      {search.message && (
        <p className={`field__hint ${search.status === 'error' ? 'field__error' : ''}`} role="status">
          {search.message}
        </p>
      )}
      {search.results.length > 0 && (
        <ul className="place-results">
          {search.results.map((p) => (
            <li key={`${p.lat},${p.lon}`}>
              <button
                type="button"
                onClick={() => {
                  setSearch({ status: 'idle', results: [], message: '' });
                  onPick(p);
                }}
              >
                <strong>{p.name}</strong>
                <span>{p.displayName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
