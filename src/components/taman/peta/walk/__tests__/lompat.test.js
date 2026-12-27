import { describe, expect, it } from 'vitest';
import { LOMPAT, batalLompat, diUdara, lompatBaru, majuLompat, mintaLompat } from '../lompat';

const main = (L, detik, dt = 1 / 60) => {
  let puncak = 0;
  for (let t = 0; t < detik; t += dt) puncak = Math.max(puncak, majuLompat(L, dt));
  return puncak;
};
describe('lompat', () => {
  it('naik setinggi yang ditentukan lalu mendarat, sama di 30 dan 120 fps', () => {
    for (const fps of [20, 30, 60, 120]) {
      const L = lompatBaru();
      mintaLompat(L);
      expect(Math.abs(main(L, 0.9, 1 / fps) - LOMPAT.tinggi)).toBeLessThan(0.012);
      expect(diUdara(L)).toBe(false);
    }
  });
  it('tidak bisa melompat lagi di udara', () => {
    const L = lompatBaru();
    mintaLompat(L);
    majuLompat(L, 0.2);
    mintaLompat(L);
    expect(main(L, 0.3)).toBeLessThanOrEqual(LOMPAT.tinggi + 0.01);
  });
  it('diam tanpa diminta, dan bisa dibatalkan', () => {
    const L = lompatBaru();
    expect(main(L, 0.5)).toBe(0);
    mintaLompat(L);
    majuLompat(L, 0.1);
    batalLompat(L);
    expect(majuLompat(L, 0.1)).toBe(0);
  });
});
