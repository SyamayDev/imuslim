import { describe, expect, it } from 'vitest';
import { sizeInMb } from './pdf.js';

describe('ukuran berkas buku', () => {
  it('membaca format ukuran IslamHouse', () => {
    expect(sizeInMb('142.92 MB')).toBeCloseTo(142.92);
    expect(sizeInMb('952.33 KB')).toBeCloseTo(0.93, 2);
    expect(sizeInMb('1.2 GB')).toBeCloseTo(1228.8);
    expect(sizeInMb('')).toBeNull();
    expect(sizeInMb(undefined)).toBeNull();
  });
});
