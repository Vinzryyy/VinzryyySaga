import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TINTS } from '../../data/lemari';
import { bacaFilter, warnai } from '../lemariGambar';

const satu = (rgb, css) => {
  const d = new Uint8ClampedArray([...rgb, 255]);
  warnai(d, bacaFilter(css));
  return [...d.slice(0, 3)];
};

describe('kartu jadi gambar', () => {
  it('membaca semua langkah filter warna baju', () => {
    for (const t of TINTS) expect(bacaFilter(t.filter), t.id).toHaveLength((t.filter?.match(/\(/g) || []).length);
    expect(bacaFilter('none')).toEqual([]);
  });
  it('hitungannya sama dengan filter CSS', () => {
    expect(satu([200, 100, 50], 'brightness(0.5)')).toEqual([100, 50, 25]);
    expect(satu([200, 100, 50], 'saturate(1) hue-rotate(0deg) contrast(1)')).toEqual([200, 100, 50]);
    const abu = satu([200, 100, 50], 'grayscale(1)');
    expect(Math.max(...abu) - Math.min(...abu)).toBeLessThanOrEqual(1);
    expect(satu([255, 255, 255], 'sepia(1)')).toEqual([255, 255, 239]);
  });
  it('piksel tembus pandang tidak disentuh', () => {
    const d = new Uint8ClampedArray([9, 8, 7, 0]);
    warnai(d, bacaFilter('brightness(3)'));
    expect([...d]).toEqual([9, 8, 7, 0]);
  });
  it('kartu tidak lagi difoto langsung dengan html-to-image (kosong di Safari)', () => {
    expect(readFileSync('src/pages/Lemari.jsx', 'utf8')).not.toContain('html-to-image');
  });
});
