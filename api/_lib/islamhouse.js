// Buku Islam berbahasa Indonesia dari IslamHouse.com (dibaca langsung di iMuslim).
//  - Katalog diambil dari API v3 IslamHouse (8 halaman × 50) lalu diringkas & divalidasi.
//  - Isi buku (PDF) TIDAK disalin ke server iMuslim: pembaca mengambilnya langsung dari
//    d1.islamhouse.com (mengizinkan CORS) dan menampilkan atribusi sumber.
//  - Kunci di URL API adalah pengenal publik yang juga dipakai halaman IslamHouse sendiri; tetap
//    disimpan di server (bisa diganti lewat env ISLAMHOUSE_API_KEY).
import { cached, rateLimit } from './cache.js';
import { HttpError } from './http.js';

const UA = 'iMuslim/2.4 (+https://imuslim-seven.vercel.app; perpustakaan buku)';
const PAGE_SIZE = 50;
const MAX_PAGES = 30;
const FILE_HOST = 'https://d1.islamhouse.com/';

export function islamhouseConfig(env = process.env) {
  return {
    apiKey: env.ISLAMHOUSE_API_KEY || 'paV29H2gm56kvLPy',
    redisUrl: env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '',
    redisToken: env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '',
  };
}

const clean = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '');

/** Satu halaman daftar buku IslamHouse → { books, pages }. Buku tanpa PDF dilewati. */
export function mapBookPage(json) {
  if (!json || !Array.isArray(json.data)) throw new Error('Respons IslamHouse tidak valid');
  const books = [];
  for (const b of json.data) {
    if (!b || !Number.isInteger(b.id) || b.type !== 'books') continue;
    const title = clean(b.title, 300);
    const pdf = (Array.isArray(b.attachments) ? b.attachments : []).find((a) => a?.extension_type === 'PDF' && typeof a.url === 'string' && a.url.startsWith(FILE_HOST));
    if (!title || !pdf) continue;
    books.push({
      id: b.id,
      title,
      image: typeof b.image === 'string' && b.image.startsWith(FILE_HOST) ? b.image : '',
      pdf: pdf.url,
      size: clean(pdf.size, 20),
      added: Number.isFinite(b.add_date) ? b.add_date * 1000 : null,
    });
  }
  const pages = Number(json.links?.pages_number);
  return { books, pages: Number.isInteger(pages) && pages > 0 ? Math.min(pages, MAX_PAGES) : 1 };
}

/** Seluruh katalog buku berbahasa Indonesia (dengan cache 12 jam). */
export async function islamhouseCatalog({ fetchImpl = fetch, c = islamhouseConfig() } = {}) {
  return cached(
    'buku:islamhouse:id:v1',
    12 * 3600,
    async () => {
      const get = async (page) => {
        const url = `https://api3.islamhouse.com/v3/${c.apiKey}/main/books/id/id/${page}/${PAGE_SIZE}/json`;
        const res = await fetchImpl(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return mapBookPage(await res.json());
      };
      let first;
      try {
        first = await get(1);
      } catch (error) {
        console.error('[islamhouse]', error?.message);
        const err = new HttpError(502, 'Katalog buku IslamHouse sedang tidak dapat diambil. Coba lagi beberapa saat lagi.');
        err.code = 'upstream';
        throw err;
      }
      const rest = await Promise.allSettled(Array.from({ length: first.pages - 1 }, (_, i) => get(i + 2)));
      const seen = new Set();
      const books = [first, ...rest.filter((r) => r.status === 'fulfilled').map((r) => r.value)].flatMap((p) => p.books).filter((b) => !seen.has(b.id) && seen.add(b.id));
      return { books, complete: rest.every((r) => r.status === 'fulfilled'), fetchedAt: new Date().toISOString() };
    },
    c,
  );
}

export async function islamhouseRateLimit(request, c = islamhouseConfig()) {
  if (await rateLimit(request, 'buku', 60, c)) throw new HttpError(429, 'Terlalu banyak permintaan, coba lagi sebentar');
}
