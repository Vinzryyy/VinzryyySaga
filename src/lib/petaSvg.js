/**
 * Peta Indonesia untuk SVG, dari garis pantai di data/petaIndonesia.js. Fungsi
 * murni, dipakai Wrapped versi tanpa 3D. Peta di Rekap 2026 sudah berupa gambar.
 */

import { PULAU } from '../data/petaIndonesia.js';
import { garisRuas } from './perjalanan.js';

const bulat = (x) => Math.round(x * 10) / 10;

/**
 * kawasan: [bujur barat, lintang selatan, bujur timur, lintang utara], lebar:
 * lebar gambarnya. Tanah yang sama sekali di luar kawasan itu tidak ikut.
 * → { w, h, pulau: semua pulau dalam satu path, titik([bujur, lintang]) → [x, y],
 *     garis(dari, ke) → path rutenya }
 */
export const petaSvg = ([b0, l0, b1, l1], lebar = 1000) => {
  const k = lebar / (b1 - b0);
  const titik = ([b, l]) => [bulat((b - b0) * k), bulat((l1 - l) * k)];
  const pulau = Object.values(PULAU)
    .map((P) => Array.from({ length: P.length / 2 }, (_, i) => [P[i * 2], P[i * 2 + 1]]))
    .filter((T) => T.some(([b, l]) => b > b0 && b < b1 && l > l0 && l < l1))
    .map((T) => `M${T.map((t) => titik(t).join(' ')).join('L')}Z`)
    .join('');
  return {
    w: lebar,
    h: bulat((l1 - l0) * k),
    pulau,
    titik,
    garis: (dari, ke, n = 40) => `M${garisRuas(dari, ke, n).titik.map((t) => titik(t).join(' ')).join('L')}`,
  };
};
