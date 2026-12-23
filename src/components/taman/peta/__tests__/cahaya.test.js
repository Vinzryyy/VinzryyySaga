import { describe, expect, it } from 'vitest';
import { cahayaPada, sudutMatahari } from '../cahaya';

describe('cahaya kota', () => {
  it('siang berlangit biru, senja hangat, malam gelap', () => {
    const siang = cahayaPada(12).mid;
    const senja = cahayaPada(17.9).mid;
    const malam = cahayaPada(0).mid;
    expect(siang.b).toBeGreaterThan(siang.r);
    expect(senja.r).toBeGreaterThan(senja.b);
    expect(malam.r + malam.g + malam.b).toBeLessThan(siang.r + siang.g + siang.b);
  });
  it('matahari terbit di timur, terbenam di barat', () => {
    expect(cahayaPada(7).posKunci[0]).toBeGreaterThan(5);
    expect(cahayaPada(17.5).posKunci[0]).toBeLessThan(-5);
  });
  it('tidak pernah meloncat sepanjang 24 jam', () => {
    for (let h = 0; h < 24; h += 0.05) {
      const a = cahayaPada(h);
      const b = cahayaPada(h + 0.05);
      expect(Math.abs(sudutMatahari(h) - sudutMatahari(h + 0.05))).toBeLessThan(0.03);
      for (const n of ['top', 'mid', 'fog', 'key']) for (const c of ['r', 'g', 'b']) expect(Math.abs(a[n][c] - b[n][c]), `${n} ${h}`).toBeLessThan(0.05);
      expect(a.posKunci[1]).toBeGreaterThan(7);
    }
  });
});
