// GET /api/kajian/feed/ → video terbaru dari kanal kajian pilihan (feed resmi YouTube, tanpa kunci API).
import { handle, json, preflight } from '../_lib/http.js';
import { curatedFeed, kajianRateLimit } from '../_lib/kajian.js';

export const maxDuration = 30;
export const OPTIONS = preflight;

export const GET = handle(async (request) => {
  await kajianRateLimit(request);
  const data = await curatedFeed();
  return json(request, 200, data, { 'Cache-Control': 'public, max-age=600, s-maxage=1800, stale-while-revalidate=3600' });
});
