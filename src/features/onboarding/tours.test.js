import { describe, expect, it } from 'vitest';
import { validateOnboarding } from '../../app/stores.js';
import { endTour, startTour, TOURS, tourForPath, tourState } from './tours.js';

describe('panduan sorotan', () => {
  it('memetakan halaman ke turnya', () => {
    expect(tourForPath('/')).toBe('welcome');
    expect(tourForPath('/quran/')).toBe('quran');
    expect(tourForPath('/quran/18')).toBe('surah');
    expect(tourForPath('/masjid')).toBe('masjid');
    expect(tourForPath('/doa/myquran/1')).toBeNull();
  });

  it('setiap langkah berisi judul & teks; hanya satu tur berjalan', () => {
    for (const tour of Object.values(TOURS)) for (const s of tour.steps) expect(s.title && s.text).toBeTruthy();
    startTour('quran');
    startTour('tidak-ada');
    expect(tourState.get()).toBe('quran');
    endTour();
    expect(tourState.get()).toBeNull();
  });

  it('data lama {"done":true} tetap valid; data rusak dibersihkan', () => {
    expect(validateOnboarding({ done: true })).toEqual({ done: true, seen: [], pageTips: true });
    expect(validateOnboarding({ done: 1, seen: ['quran', 5, 'quran', '<x>'], pageTips: false })).toEqual({ done: false, seen: ['quran'], pageTips: false });
    expect(validateOnboarding('x')).toEqual({ done: false, seen: [], pageTips: true });
  });
});
