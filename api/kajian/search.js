// GET /api/kajian/search/?q=&durasi=any|short|medium|long&urutan=relevance|date|viewCount
// Pencarian kajian lewat YouTube Data API v3 (kunci hanya di server: YOUTUBE_API_KEY).
import { handle, HttpError, json, preflight } from '../_lib/http.js';
import { kajianRateLimit, searchVideos, validateSearchParams } from '../_lib/kajian.js';

export const maxDuration = 30;
export const OPTIONS = preflight;

export const GET = handle(async (request) => {
  await kajianRateLimit(request);
  const params = validateSearchParams(new URL(request.url));
  try {
    const data = await searchVideos(params);
    return json(request, 200, data, { 'Cache-Control': 'public, max-age=900, s-maxage=3600, stale-while-revalidate=7200' });
  } catch (error) {
    if (error instanceof HttpError && error.code) return json(request, error.status, { error: error.message, code: error.code });
    throw error;
  }
});
