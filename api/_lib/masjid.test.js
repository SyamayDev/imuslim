// @vitest-environment node
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { __clearCache } from './cache.js';
import { kindOf, mapOverpass, mapPhoton, nearbyMosques, nearestFirst, OVERPASS, validateMasjidParams } from './masjid.js';

// Respons asli, direkam 3 Desember 2026: Overpass (Bekasi, radius 3,8 km) & Photon ("musholla", Jakarta).
const fixture = (name) => JSON.parse(readFileSync(new URL(`../../src/test/fixtures/${name}`, import.meta.url), 'utf8'));
const OVERPASS_BEKASI = fixture('overpass-masjid-bekasi.json');
const PHOTON_JAKARTA = fixture('photon-musholla-jakarta.json');
const noRedis = { redisUrl: '', redisToken: '' };
const jsonResponse = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => __clearCache());

describe('parameter', () => {
  it('koordinat dibulatkan ke petak 0,01° (posisi persis tidak dipakai server)', () => {
    expect(validateMasjidParams(new URL('https://x/api?lat=-6.208812&lon=106.845599'))).toEqual({ lat: -6.21, lon: 106.85, radius: 3 });
    expect(validateMasjidParams(new URL('https://x/api?lat=-6.2&lon=106.8&r=8')).radius).toBe(8);
    expect(validateMasjidParams(new URL('https://x/api?lat=-6.2&lon=106.8&r=50')).radius).toBe(3);
  });

  it('menolak koordinat kosong/rusak', () => {
    for (const q of ['', 'lat=abc&lon=1', 'lat=-6.2', 'lat=95&lon=10', 'lat=1&lon=200']) {
      expect(() => validateMasjidParams(new URL(`https://x/api?${q}`))).toThrow();
    }
  });
});

describe('pemetaan data OpenStreetMap', () => {
  it('Overpass: node/way/relation dengan titik pusat, hanya religion=muslim', () => {
    const list = mapOverpass(OVERPASS_BEKASI);
    expect(list.length).toBe(OVERPASS_BEKASI.elements.length);
    for (const m of list) {
      expect(m.id).toMatch(/^[nwr]\d+$/);
      expect(Math.abs(m.lat + 6.24)).toBeLessThan(0.06);
      expect(Math.abs(m.lon - 107)).toBeLessThan(0.06);
    }
    expect(list.some((m) => m.id.startsWith('w'))).toBe(true); // way → koordinat dari "center"
    expect(mapOverpass({ elements: [{ type: 'node', id: 1, lat: 1, lon: 1, tags: { religion: 'christian', amenity: 'place_of_worship' } }] })).toEqual([]);
    expect(() => mapOverpass({ remark: 'runtime error' })).toThrow();
  });

  it('Photon: hanya tempat ibadah yang namanya jelas masjid/musala', () => {
    const list = mapPhoton(PHOTON_JAKARTA);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((m) => m.kind === 'musala')).toBe(true);
    const church = { type: 'Feature', geometry: { coordinates: [106.8, -6.2] }, properties: { osm_type: 'N', osm_id: 5, osm_key: 'amenity', osm_value: 'place_of_worship', name: 'Gereja Santo Yosef' } };
    expect(mapPhoton({ features: [church] })).toEqual([]);
  });

  it('jenis tempat dari nama & tag', () => {
    expect(kindOf('Musholla Al-Fattah')).toBe('musala');
    expect(kindOf('Mushola Nurul Huda')).toBe('musala');
    expect(kindOf('Surau Darussalam')).toBe('musala');
    expect(kindOf('Masjid Agung Al-Barkah')).toBe('masjid');
    expect(kindOf('', { building: 'mosque' })).toBe('masjid');
    expect(kindOf('Al-Ikhlas')).toBeNull(); // tidak ditebak
  });

  it('urut dari pusat petak, tanpa duplikat, di dalam radius', () => {
    const a = { id: 'n1', lat: -6.21, lon: 106.85 };
    const b = { id: 'n2', lat: -6.22, lon: 106.85 };
    const far = { id: 'n3', lat: -6.5, lon: 106.85 };
    expect(nearestFirst([b, far, a, a], { lat: -6.21, lon: 106.85 }, 3).map((m) => m.id)).toEqual(['n1', 'n2']);
  });
});

describe('sumber & cadangan', () => {
  const params = { lat: -6.24, lon: 107, radius: 3 };

  it('Overpass berhasil → complete: true; server cermin yang rusak dilewati', async () => {
    const fetchImpl = vi.fn(async (url) => (url === OVERPASS[0] ? new Response('<html>runtime error</html>', { status: 200 }) : jsonResponse(OVERPASS_BEKASI)));
    const r = await nearbyMosques(params, { fetchImpl, c: noRedis });
    expect(r).toMatchObject({ source: 'overpass', complete: true, radius: 3, cell: { lat: -6.24, lon: 107 } });
    expect(r.mosques.length).toBeGreaterThan(50);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('semua Overpass gagal → Photon, ditandai tidak lengkap', async () => {
    const fetchImpl = vi.fn(async (url) => (String(url).includes('photon') ? jsonResponse(PHOTON_JAKARTA) : new Response('busy', { status: 504 })));
    const r = await nearbyMosques({ lat: -6.21, lon: 106.85, radius: 3 }, { fetchImpl, c: noRedis });
    expect(r).toMatchObject({ source: 'photon', complete: false });
    expect(r.mosques.length).toBeGreaterThan(0);
  });

  it('semua sumber gagal → 502 upstream (tidak mengarang data)', async () => {
    const fetchImpl = vi.fn(async () => new Response('down', { status: 503 }));
    await expect(nearbyMosques(params, { fetchImpl, c: noRedis })).rejects.toMatchObject({ status: 502, code: 'upstream' });
  });

  it('hasil per petak di-cache: permintaan kedua tidak memanggil OpenStreetMap', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(OVERPASS_BEKASI));
    await nearbyMosques(params, { fetchImpl, c: noRedis });
    await nearbyMosques(params, { fetchImpl, c: noRedis });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
