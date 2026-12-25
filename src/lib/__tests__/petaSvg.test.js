// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { KOTA_2026 } from '../../data/perjalanan2026';
import { PULAU } from '../../data/petaIndonesia';
import { petaSvg } from '../petaSvg';

const KAWASAN = [104, -10, 126, 4];

describe('petaSvg', () => {
  const peta = petaSvg(KAWASAN, 1100);

  it('memasang bujur dan lintang di gambarnya, utara di atas', () => {
    expect([peta.w, peta.h]).toEqual([1100, 700]);
    expect(peta.titik([104, 4])).toEqual([0, 0]);
    expect(peta.titik([126, -10])).toEqual([1100, 700]);
    expect(peta.titik([115, -3])).toEqual([550, 350]);
  });

  it('satu path untuk semua pulau di kawasan itu saja', () => {
    expect(peta.pulau).toMatch(/^M[-\d. L]+Z(M[-\d. L]+Z)+$/);
    const jumlah = peta.pulau.split('M').length - 1;
    expect(jumlah).toBeGreaterThan(15);
    expect(jumlah).toBeLessThan(Object.keys(PULAU).length);
    expect(petaSvg([106.9, -5, 107, -4.9]).pulau).toBe(''); // laut saja
  });

  it('garis rutenya dari kota ke kota', () => {
    const titik = peta.garis('jakarta', 'manado', 30).slice(1).split('L').map((t) => t.split(' ').map(Number));
    expect(titik).toHaveLength(31);
    expect(titik[0]).toEqual(peta.titik(KOTA_2026.jakarta.letak));
    expect(titik.at(-1)).toEqual(peta.titik(KOTA_2026.manado.letak));
  });
});
