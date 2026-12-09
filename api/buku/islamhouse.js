// GET /api/buku/islamhouse/ → katalog buku Islam berbahasa Indonesia dari IslamHouse.com
// (judul, sampul, tautan PDF). Isi buku dibaca langsung dari server IslamHouse.
import { handle, HttpError, json, preflight } from '../_lib/http.js';
import { islamhouseCatalog, islamhouseRateLimit } from '../_lib/islamhouse.js';

export const maxDuration = 30;
export const OPTIONS = preflight;

export const GET = handle(async (request) => {
  await islamhouseRateLimit(request);
  try {
    const data = await islamhouseCatalog();
    return json(request, 200, data, { 'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400' });
  } catch (error) {
    if (error instanceof HttpError && error.code) return json(request, error.status, { error: error.message, code: error.code });
    throw error;
  }
});
