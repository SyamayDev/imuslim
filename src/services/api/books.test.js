import { describe, expect, it } from 'vitest';
import search from '../../test/fixtures/openlibrary-search-fiqih.json';
import work from '../../test/fixtures/openlibrary-work-OL295667W.json';
import { ACCESS, mapDoc, mapSearch, mapWork } from './books.js';
import { mapVideoList } from './kajian.js';

describe('Open Library (respons asli 2 Des 2026)', () => {
  it('memetakan hasil pencarian: ID work, judul, penulis, bahasa, status akses', () => {
    const r = mapSearch(search);
    expect(r.total).toBeGreaterThan(0);
    expect(r.items.length).toBe(search.docs.length);
    for (const b of r.items) {
      expect(b.id).toMatch(/^OL\d+W$/);
      expect(b.title.length).toBeGreaterThan(0);
      expect(Object.keys(ACCESS)).toContain(b.access);
    }
    expect(r.items[0].languages).toContain('ind');
  });

  it('tidak pernah menganggap buku tersedia gratis tanpa penanda dari Open Library', () => {
    expect(mapDoc({ key: '/works/OL1W', title: 'X' }).access).toBe('no_ebook');
    expect(mapDoc({ key: '/works/OL1W', title: 'X', ebook_access: 'aneh' }).access).toBe('no_ebook');
    expect(mapDoc({ key: '/works/OL1W', title: 'X', ebook_access: 'public' }).access).toBe('public');
  });

  it('entri rusak dilewati, respons rusak ditolak', () => {
    expect(mapSearch({ numFound: 2, docs: [{ key: '/books/OL1M', title: 'edisi' }, { key: '/works/OL2W', title: 'Benar' }] }).items.map((b) => b.id)).toEqual(['OL2W']);
    expect(() => mapSearch({ docs: 'x' })).toThrow();
  });

  it('detail work: judul & deskripsi (string atau {value}), ID harus cocok', () => {
    const w = mapWork(work, 'OL295667W');
    expect(w.title).toBe('Pedoman shalat');
    expect(mapWork({ key: '/works/OL1W', title: 'A', description: { type: '/type/text', value: 'Lihat [tautan](https://x)' } }, 'OL1W').description).toBe('Lihat tautan');
    expect(() => mapWork(work, 'OL1W')).toThrow();
  });
});

describe('kajian: validasi respons API iMuslim', () => {
  it('membuang video rusak tanpa menolak seluruh daftar', () => {
    const r = mapVideoList({
      videos: [
        { id: 'abcdefghijk', channelId: 'UCdrvZwKNB9Ys37y2rhInSPA', title: 'Tafsir', views: 5, duration: 60 },
        { id: 'bukan id', channelId: 'UCdrvZwKNB9Ys37y2rhInSPA', title: 'Rusak' },
      ],
      failed: ['UCO3muy2MWpMLBB21a_9DVpw', 'x'],
    });
    expect(r.videos.map((v) => v.id)).toEqual(['abcdefghijk']);
    expect(r.failed).toEqual(['UCO3muy2MWpMLBB21a_9DVpw']);
    expect(() => mapVideoList({})).toThrow();
  });
});
