// Buku Islam berbahasa Indonesia dari IslamHouse.com lewat API iMuslim (api/buku/islamhouse).
// PDF-nya dibaca langsung dari d1.islamhouse.com oleh pembaca di halaman /buku/baca.
import { PUSH_API } from '../../app/site.js';
import { assert, cachedRequest, fetchJson, HOUR } from './client.js';

const FILE_HOST = 'https://d1.islamhouse.com/';
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

export function mapCatalog(json) {
  assert(json && Array.isArray(json.books), 'Respons katalog buku tidak valid');
  const books = [];
  for (const b of json.books) {
    if (!b || !Number.isInteger(b.id) || !str(b.title, 300) || typeof b.pdf !== 'string' || !b.pdf.startsWith(FILE_HOST)) continue;
    books.push({ id: b.id, title: str(b.title, 300), image: typeof b.image === 'string' && b.image.startsWith(FILE_HOST) ? b.image : '', pdf: b.pdf, size: str(b.size, 20), added: Number.isFinite(b.added) ? b.added : null });
  }
  return { books, complete: json.complete !== false };
}

export function getIslamhouseCatalog({ signal, force } = {}) {
  return cachedRequest({
    key: 'buku:islamhouse',
    ttl: 12 * HOUR,
    force,
    signal,
    load: (s) => fetchJson(`${PUSH_API}/buku/islamhouse/`, { signal: s, timeout: 30000, validate: mapCatalog }),
  });
}

export const islamhouseUrl = (id) => `https://islamhouse.com/id/books/${id}/`;
