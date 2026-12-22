import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_MASJID, masjidStore } from '../../app/stores.js';

const getNearbyMosques = vi.fn();
vi.mock('../../services/api/masjid.js', () => ({ getNearbyMosques: (...a) => getNearbyMosques(...a) }));
const { refreshMasjidLocation, seedMasjidFromPosition } = await import('./location.js');
const { mosqueForNotification } = await import('./nearby.js');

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

  it('belum ada rekomendasi → diambil ulang walau belum berpindah; alternatif ikut disimpan', async () => {
    masjidStore.set((s) => ({ ...s, nearest: null }));
    setDevice({ position: HOME });
    getNearbyMosques.mockResolvedValue({ data: { mosques: [mosque('n2', HOME), mosque('n3', { lat: HOME.lat + 0.003, lon: HOME.lon }), mosque('n4', { lat: HOME.lat + 0.006, lon: HOME.lon })] } });
    expect(await refreshMasjidLocation({ force: true })).toBe('moved');
    const s = masjidStore.get();
    expect(s.nearest.id).toBe('n2');
    expect(s.others.map((m) => m.id)).toEqual(['n3', 'n4']);
    // Notifikasi: rekomendasi langsung (jarak + waktu jalan) dan satu alternatif, muat di batas native.
    const info = mosqueForNotification(s);
    expect(info.line).toMatch(/^Masjid terdekat: Masjid n2 · \d+ m, ±\d+ menit jalan kaki\nAlternatif: Masjid n3/);
    expect(info.line.length).toBeLessThanOrEqual(240);
    expect(info.url).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\//);
  });
});

describe('lokasi dari Jadwal Sholat menyiapkan masjid terdekat', () => {
  it('GPS baru → masjid terdekat dihitung; dimatikan / tempat manual → tidak disentuh', async () => {
    masjidStore.set({ ...DEFAULT_MASJID });
    getNearbyMosques.mockResolvedValue({ data: { mosques: [mosque('n5', FAR)] } });
    expect(await seedMasjidFromPosition(FAR.lat, FAR.lon)).toBe('moved');
    expect(masjidStore.get()).toMatchObject({ here: { source: 'gps' }, nearest: { id: 'n5' } });
    masjidStore.set((s) => ({ ...s, here: { ...s.here, source: 'search' } }));
    expect(await seedMasjidFromPosition(HOME.lat, HOME.lon)).toBe('skip');
    masjidStore.set({ ...DEFAULT_MASJID, notify: false });
    expect(await seedMasjidFromPosition(HOME.lat, HOME.lon)).toBe('skip');
    expect(masjidStore.get().here).toBeNull();
  });
});
