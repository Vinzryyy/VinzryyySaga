import { afterEach, describe, expect, it } from 'vitest';
import { bandungGroundY, bandungInset, bandungStand, bandungToWorld, setBandungReady } from '../bandung';
import { LANGKAH, TELAPAK, getJejak, resetJejak, sampai } from '../jejak';

afterEach(() => {
  resetJejak();
  setBandungReady(false);
});

describe('jejak kaki kecil di Bandung', () => {
  it('telapak selalu di tanah yang bisa diinjak', () => {
    setBandungReady(true);
    for (const [x, y, z, , k] of TELAPAK) {
      const w = bandungToWorld(x, z);
      expect(bandungInset(x, z)).toBeGreaterThan(0.4);
      expect(bandungStand(w.x, w.z), `ruas ${k} ${x.toFixed(2)},${z.toFixed(2)}`).toBe(true);
      expect(Math.abs(y - bandungGroundY(w.x, w.z))).toBeLessThan(0.05);
    }
  });

  it('perhentian hanya tercapai berurutan', () => {
    const [a, b, c] = LANGKAH;
    expect(sampai(b.x, b.z)).toBeNull();
    expect(sampai(a.x, a.z)?.id).toBe('mulai');
    expect(sampai(c.x, c.z)).toBeNull();
    for (const T of LANGKAH.slice(1)) expect(sampai(T.x, T.z)?.id).toBe(T.id);
    expect(getJejak().rampak).toBe(true);
    expect(sampai(a.x, a.z)).toBeNull();
  });

  it('kutipan selalu bertanggal', () => {
    for (const T of LANGKAH) expect(!!T.kutip).toBe(!!T.tanggal);
  });
});
