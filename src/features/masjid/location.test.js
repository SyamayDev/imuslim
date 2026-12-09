import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_MASJID, masjidStore } from '../../app/stores.js';

const getNearbyMosques = vi.fn();
vi.mock('../../services/api/masjid.js', () => ({ getNearbyMosques: (...a) => getNearbyMosques(...a) }));
const { refreshMasjidLocation } = await import('./location.js');

const HOME = { lat: -6.2409, lon: 106.9997 }; // Bekasi
const FAR = { lat: -6.1754, lon: 106.8272 }; // ±20 km (Jakarta Pusat)
const mosque = (id, p) => ({ id, name: `Masjid ${id}`, kind: 'masjid', lat: p.lat + 0.001, lon: p.lon, address: '' });

function setDevice({ permission = 'granted', position = FAR } = {}) {
  Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: permission }) } });
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition: (ok, fail) => (position ? ok({ coords: { latitude: position.lat, longitude: position.lon } }) : fail({ code: 2 })) },
  });
}

beforeEach(() => {
  getNearbyMosques.mockReset();
  masjidStore.set({ ...DEFAULT_MASJID, here: { ...HOME, label: 'Lokasi Anda', source: 'gps', at: 1 }, nearest: { id: 'n1', name: 'Masjid lama', kind: 'masjid', ...HOME, distance: 300 } });
});

describe('lokasi masjid terdekat ikut diperbarui', () => {
  it('sudah pindah jauh → masjid terdekat dihitung ulang dari posisi baru', async () => {
    setDevice();
    getNearbyMosques.mockResolvedValue({ data: { mosques: [mosque('n9', FAR)] } });
    expect(await refreshMasjidLocation({ force: true })).toBe('moved');
    const s = masjidStore.get();
    expect(s.here.lat).toBeCloseTo(FAR.lat, 3);
    expect(s.nearest).toMatchObject({ id: 'n9' });
    expect(s.nearest.distance).toBeLessThan(200);
  });

  it('pindah tetapi data gagal diambil → masjid lama dihapus (bukan ditampilkan padahal jauh)', async () => {
    setDevice();
    getNearbyMosques.mockRejectedValue(new Error('offline'));
    expect(await refreshMasjidLocation({ force: true })).toBe('moved-no-data');
    expect(masjidStore.get().nearest).toBeNull();
  });

  it('belum ada izin lokasi → tidak meminta izin & tidak mengubah apa pun', async () => {
    setDevice({ permission: 'prompt' });
    const spy = vi.spyOn(navigator.geolocation, 'getCurrentPosition');
    expect(await refreshMasjidLocation({ force: true })).toBe('no-permission');
    expect(spy).not.toHaveBeenCalled();
    expect(masjidStore.get().nearest.id).toBe('n1');
  });

  it('lokasi pilihan manual (nama tempat) tidak ditimpa GPS; posisi sama → tanpa pengambilan ulang', async () => {
    setDevice({ position: { lat: HOME.lat + 0.0003, lon: HOME.lon } }); // ±33 m
    expect(await refreshMasjidLocation({ force: true })).toBe('same');
    expect(getNearbyMosques).not.toHaveBeenCalled();
    masjidStore.set((s) => ({ ...s, here: { ...s.here, source: 'search' } }));
    expect(await refreshMasjidLocation({ force: true })).toBe('skip');
  });
});
