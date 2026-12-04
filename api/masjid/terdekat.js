// GET /api/masjid/terdekat/?lat=&lon=&r=3|8 → masjid & musala di sekitar petak wilayah
// (data OpenStreetMap lewat Overpass, cadangan Photon). Koordinat dibulatkan 0,01° di server.
import { handle, HttpError, json, preflight } from '../_lib/http.js';
import { masjidRateLimit, nearbyMosques, validateMasjidParams } from '../_lib/masjid.js';

export const maxDuration = 30;
export const OPTIONS = preflight;

export const GET = handle(async (request) => {
  await masjidRateLimit(request);
  const params = validateMasjidParams(new URL(request.url));
  try {
    const data = await nearbyMosques(params);
    const cache = data.complete ? 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' : 'public, max-age=1800, s-maxage=21600';
    return json(request, 200, data, { 'Cache-Control': cache });
  } catch (error) {
    if (error instanceof HttpError && error.code) return json(request, error.status, { error: error.message, code: error.code });
    throw error;
  }
});
