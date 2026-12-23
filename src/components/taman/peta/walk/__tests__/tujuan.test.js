import { describe, expect, it } from 'vitest';
import { STATIONS, stationToWorld } from '../../linimasa/layout';
import { TUJUAN, stasiunTerdekat } from '../tujuan';

describe('pindah pulau', () => {
  it('memuat semua stasiun, urut jalur, dengan nama, isi, dan warna', () => {
    expect(TUJUAN.map((t) => t.id)).toEqual(STATIONS.map((s) => s.id));
    for (const t of TUJUAN) expect(t.nama && t.isi && t.warna, t.id).toBeTruthy();
  });
  it('mengenali stasiun tempat berdiri, dan diam bila jauh dari semuanya', () => {
    for (const S of STATIONS) {
      const w = stationToWorld(S, 0, 0.28);
      expect(stasiunTerdekat(w.x, w.z)).toBe(S.id);
    }
    expect(stasiunTerdekat(500, 500)).toBeNull();
  });
});
