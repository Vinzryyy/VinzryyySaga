import { beforeAll, describe, expect, it } from 'vitest';
import { ISLANDS, linimasaSdf, linimasaStand, railDist, setLinimasaActive, stationUnder } from '../layout';
import { PAPAN_NAMA } from '../namaStasiun';
import { SETAPAK, TARI_MIMPI, TEMA, lightstickSorot, setapakDist, tamanPulau } from '../letakTaman';

describe('taman empat pulau', () => {
  beforeAll(() => setLinimasaActive(true));

  it('tanaman di darat, tidak di rel, stasiun, papan, atau jalan', () => {
    for (const I of ISLANDS) {
      const T = tamanPulau(I.id);
      for (const [n, list] of Object.entries(T)) {
        for (const [x, y, z, r, s] of list) {
          expect([x, y, z, r, s].every(Number.isFinite), `${I.id} ${n}`).toBe(true);
          expect(linimasaSdf(x, z)).toBeLessThan(-0.2);
          expect(railDist(x, z)).toBeGreaterThan(0.9);
          expect(stationUnder(x, z)).toBeNull();
          expect(setapakDist(x, z)).toBeGreaterThan(0.29);
          for (const P of PAPAN_NAMA) expect(Math.hypot(P.x - x, P.z - z)).toBeGreaterThan(0.39);
        }
      }
      const pohon = TEMA[I.id].pohon.reduce((a, [n]) => a + (T[n]?.length ?? 0), 0);
      expect(pohon, I.id).toBeGreaterThanOrEqual(4);
      expect(Object.values(tamanPulau(I.id, true)).flat().length).toBeLessThan(Object.values(T).flat().length);
    }
  });

  it('letaknya sama di setiap kunjungan', () => {
    expect(tamanPulau('mimpi')).toEqual(tamanPulau('mimpi'));
  });

  it('jalan setapak bisa diinjak dan ada di tiap pulau', () => {
    for (const I of ISLANDS) expect(SETAPAK.some(([x, z]) => Math.hypot(x - I.x, z - I.z) < I.r * 1.2), I.id).toBe(true);
    for (const [ax, az, bx, bz] of SETAPAK) for (let t = 0; t <= 1; t += 0.1) expect(linimasaStand(ax + (bx - ax) * t, az + (bz - az) * t)).toBe(true);
  });

  it('selendang Mimpi dan lightstick Sorot punya tempat', () => {
    expect(TARI_MIMPI).toBeTruthy();
    expect(lightstickSorot().length).toBeGreaterThan(30);
  });
});
