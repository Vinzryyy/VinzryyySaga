import { describe, expect, it } from 'vitest';
import { RINGAN, buatPenilai } from '../LajuGambar';

const jalan = (nilai, fps, detik) => {
  const hasil = [];
  for (let t = 0; t < detik; t += 1 / fps) {
    const h = nilai(1 / fps);
    if (h !== null) hasil.push(h);
  }
  return hasil;
};

describe('resolusi menyesuaikan', () => {
  const T = [1, 1.25, 1.5, 2];
  it('turun bertahap saat tersendat, berhenti di tingkat terendah', () => {
    expect(jalan(buatPenilai(T, 2), 20, 30)).toEqual([1.5, 1.25, 1]);
  });
  it('tidak berubah saat lancar, dan satu hentakan diabaikan', () => {
    const n = buatPenilai(T, 2);
    expect(jalan(n, 60, 5)).toEqual([]);
    expect(n(0.4)).toBe(null);
    expect(jalan(n, 60, 5)).toEqual([]);
  });
  it('tingkat yang berat dicoba sekali lagi setelah lama lancar, lalu tidak lagi', () => {
    const n = buatPenilai(T, 2);
    expect(jalan(n, 25, 4)).toEqual([1.5]);
    expect(jalan(n, 60, 15)).toEqual([]);
    expect(jalan(n, 60, 15)).toEqual([2]);
    expect(jalan(n, 25, 4)).toEqual([1.5]);
    expect(jalan(n, 60, 90)).toEqual([]);
  });
  it('mode ringan jadi pilihan terakhir, dan lepas saat sudah lancar', () => {
    const n = buatPenilai([RINGAN, 1, 1.5], 1.5);
    expect(jalan(n, 20, 20)).toEqual([1, RINGAN]);
    expect(jalan(n, 60, 35)).toEqual([1, 1.5]);
  });
});
