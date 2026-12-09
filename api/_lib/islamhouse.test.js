// @vitest-environment node
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { __clearCache } from './cache.js';
import { islamhouseCatalog, mapBookPage } from './islamhouse.js';

// Respons asli API IslamHouse v3 (buku bahasa Indonesia, halaman 1), direkam 8 Desember 2026.
const PAGE1 = JSON.parse(readFileSync(new URL('../../src/test/fixtures/islamhouse-books-id-p1.json', import.meta.url), 'utf8'));
const c = { apiKey: 'k', redisUrl: '', redisToken: '' };
const ok = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => __clearCache());

describe('katalog IslamHouse', () => {
  it('memetakan respons asli: judul, sampul & PDF hanya dari d1.islamhouse.com', () => {
    const { books, pages } = mapBookPage(PAGE1);
    expect(books.length).toBeGreaterThan(40);
    expect(pages).toBeGreaterThan(1);
    for (const b of books) {
      expect(Number.isInteger(b.id)).toBe(true);
      expect(b.title.length).toBeGreaterThan(0);
      expect(b.pdf).toMatch(/^https:\/\/d1\.islamhouse\.com\/.+\.pdf$/i);
    }
  });

  it('buku tanpa PDF atau dengan tautan di luar IslamHouse dilewati', () => {
    const data = [
      { id: 1, type: 'books', title: 'A', attachments: [{ extension_type: 'DOC', url: 'https://d1.islamhouse.com/a.doc' }] },
      { id: 2, type: 'books', title: 'B', attachments: [{ extension_type: 'PDF', url: 'https://evil.example/b.pdf' }] },
      { id: 3, type: 'books', title: 'C', image: 'https://evil.example/c.jpg', attachments: [{ extension_type: 'PDF', url: 'https://d1.islamhouse.com/c.pdf', size: '1 MB' }] },
    ];
    expect(mapBookPage({ data, links: { pages_number: 1 } }).books).toEqual([{ id: 3, title: 'C', image: '', pdf: 'https://d1.islamhouse.com/c.pdf', size: '1 MB', added: null }]);
    expect(() => mapBookPage({ error: 'Error: There is no Data' })).toThrow();
  });

  it('mengambil semua halaman; halaman yang gagal ditandai tidak lengkap; cache dipakai', async () => {
    const fetchImpl = vi.fn(async (url) => (url.includes('/1/50/') ? ok({ ...PAGE1, links: { pages_number: 3 } }) : url.includes('/2/50/') ? ok(PAGE1) : new Response('x', { status: 500 })));
    const r = await islamhouseCatalog({ fetchImpl, c });
    expect(r.complete).toBe(false);
    expect(new Set(r.books.map((b) => b.id)).size).toBe(r.books.length); // tanpa duplikat
    await islamhouseCatalog({ fetchImpl, c });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('halaman pertama gagal → 502 upstream, tanpa data karangan', async () => {
    await expect(islamhouseCatalog({ fetchImpl: async () => new Response('down', { status: 503 }), c })).rejects.toMatchObject({ status: 502, code: 'upstream' });
  });
});
