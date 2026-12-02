// Perpustakaan buku: Open Library (openlibrary.org), dipanggil langsung dari browser.
// Diuji 2 Desember 2026: /search.json & /works/{id}.json → 200, CORS "*", tanpa kunci.
// Google Books API (pilihan pertama di rancangan) TIDAK dipakai: tanpa kunci, kuotanya 0
// (HTTP 429 "Queries per day", quota_limit_value 0) — lihat docs/AUDIT.md.
//
// Ketersediaan dibaca dari field `ebook_access` Open Library apa adanya; iMuslim tidak pernah
// menyebut buku "gratis" bila Open Library hanya punya data katalog.
import { assert, cachedRequest, DAY, fetchJson, HOUR } from './client.js';

const BASE = 'https://openlibrary.org';
const FIELDS = 'key,title,subtitle,author_name,first_publish_year,publisher,language,cover_i,ebook_access,subject,edition_count,number_of_pages_median';
const WORK = /^\/works\/(OL\d{1,10}W)$/;
export const PAGE_SIZE = 24;

export const ACCESS = {
  public: { label: 'Bisa dibaca penuh', desc: 'Open Library menandai buku ini domain publik / boleh dibaca penuh secara legal.', tone: 'ok' },
  borrowable: { label: 'Pinjam digital', desc: 'Dapat dipinjam sementara lewat Open Library (Internet Archive), perlu akun gratis. Bukan unduhan bebas.', tone: 'info' },
  printdisabled: { label: 'Khusus disabilitas cetak', desc: 'Hanya untuk pengguna dengan disabilitas cetak yang terverifikasi.', tone: 'muted' },
  no_ebook: { label: 'Info katalog saja', desc: 'Open Library hanya punya data katalog; isi buku tidak tersedia di sana.', tone: 'muted' },
};

export const LANGUAGES = [
  { id: 'ind', label: 'Bahasa Indonesia' },
  { id: 'ara', label: 'Bahasa Arab' },
  { id: 'eng', label: 'Bahasa Inggris' },
  { id: 'all', label: 'Semua bahasa' },
];
const LANG_LABEL = { ind: 'Indonesia', ara: 'Arab', eng: 'Inggris', msa: 'Melayu', may: 'Melayu', jav: 'Jawa', sun: 'Sunda', urd: 'Urdu', per: 'Persia', tur: 'Turki', fre: 'Prancis' };
export const languageLabel = (code) => LANG_LABEL[code] ?? code;

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const strList = (v, n, max) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, n)).slice(0, max) : []);

export function mapDoc(d) {
  const m = WORK.exec(d?.key ?? '');
  assert(m && str(d.title, 300), 'Data buku tidak valid');
  return {
    id: m[1],
    title: str(d.title, 200),
    subtitle: str(d.subtitle, 200),
    authors: strList(d.author_name, 80, 4),
    year: Number.isInteger(d.first_publish_year) ? d.first_publish_year : null,
    publishers: strList(d.publisher, 80, 3),
    languages: strList(d.language, 8, 6),
    cover: Number.isInteger(d.cover_i) && d.cover_i > 0 ? d.cover_i : null,
    access: ACCESS[d.ebook_access] ? d.ebook_access : 'no_ebook',
    subjects: strList(d.subject, 60, 6),
    editions: Number.isInteger(d.edition_count) ? d.edition_count : null,
    pages: Number.isInteger(d.number_of_pages_median) ? d.number_of_pages_median : null,
  };
}

export function mapSearch(json) {
  assert(json && Array.isArray(json.docs) && Number.isInteger(json.numFound ?? json.num_found), 'Respons Open Library tidak valid');
  const items = [];
  for (const d of json.docs) {
    try {
      items.push(mapDoc(d));
    } catch {
      /* lewati entri rusak */
    }
  }
  return { total: json.numFound ?? json.num_found, items };
}

/** Pencarian. sort: relevance | readinglog (paling banyak disimpan pembaca) | new. */
export function searchBooks(q, { lang = 'ind', sort = 'relevance', page = 1, signal, force } = {}) {
  const params = new URLSearchParams({ q, fields: FIELDS, limit: String(PAGE_SIZE), page: String(page) });
  if (lang !== 'all') params.set('language', lang);
  if (sort !== 'relevance') params.set('sort', sort);
  return cachedRequest({
    key: `buku:cari:${params}`,
    ttl: 12 * HOUR,
    force,
    signal,
    load: (s) => fetchJson(`${BASE}/search.json?${params}`, { signal: s, timeout: 20000, validate: mapSearch }),
  });
}

/** Deskripsi Open Library bisa berupa string atau { type, value }. */
export function mapWork(json, id) {
  assert(json && json.key === `/works/${id}` && str(json.title, 300), 'Respons detail buku tidak valid');
  const raw = typeof json.description === 'string' ? json.description : typeof json.description?.value === 'string' ? json.description.value : '';
  return {
    id,
    title: str(json.title, 200),
    // Buang tautan/markup Markdown sederhana yang sering ada di deskripsi Open Library.
    description: raw.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\r/g, '').trim().slice(0, 2500),
    subjects: strList(json.subjects, 60, 10),
  };
}

export function getBookDetail(id, { signal, force } = {}) {
  return cachedRequest({
    key: `buku:detail:${id}`,
    ttl: 14 * DAY,
    force,
    signal,
    load: (s) => fetchJson(`${BASE}/works/${encodeURIComponent(id)}.json`, { signal: s, timeout: 20000, validate: (j) => mapWork(j, id) }),
  });
}

export const coverUrl = (cover, size = 'M') => `https://covers.openlibrary.org/b/id/${cover}-${size}.jpg`;
export const workUrl = (id) => `${BASE}/works/${encodeURIComponent(id)}`;
