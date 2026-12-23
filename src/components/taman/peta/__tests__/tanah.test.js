import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LANDMARKS, LINIMASA, STATIONS, inStation, landY, linimasaGroundY, linimasaStand, setLinimasaActive } from '../linimasa/layout';
import { PAPAN_NAMA } from '../linimasa/namaStasiun';
import { isLand } from '../petaLaut';
import { DERMAGA, ISLAND_R, JALUR, JEMBATAN, WATER_Y, cityY, dekY, jalurDist } from '../tanah';

const groundY = (x, z) => Math.max(linimasaGroundY(x, z) ?? -9, cityY(x, z));
const stand = (x, z) => cityY(x, z) > WATER_Y - 0.08 || linimasaStand(x, z);

describe('daratan Peta Kota', () => {
  beforeAll(() => setLinimasaActive(true));
  afterAll(() => setLinimasaActive(false));

  it('dataran kota tetap rata dan tidak ada pulau pasir yang terpisah', () => {
    for (let a = 0; a < 6.28; a += 0.1) expect(cityY(Math.cos(a) * ISLAND_R, Math.sin(a) * ISLAND_R)).toBe(0);
    const N = 200;
    const at = (k) => isLand(-54 + (k % N) * 0.5, -44 + Math.floor(k / N) * 0.5);
    const left = new Set(Array.from({ length: N * N }, (_, k) => k).filter(at));
    const queue = [left.values().next().value];
    left.delete(queue[0]);
    while (queue.length) {
      const k = queue.pop();
      for (const p of [k - 1, k + 1, k - N, k + N]) if (left.delete(p)) queue.push(p);
    }
    expect(left.size).toBe(0);
  });

  it('jembatan merah dan dermaga di atas air, naik turunnya halus', () => {
    const J = JEMBATAN;
    let wet = 0;
    let prev = groundY(J.a.x - J.ux, J.a.z - J.uz);
    for (let s = -1; s <= J.len + 1; s += 0.05) {
      const x = J.a.x + J.ux * s;
      const z = J.a.z + J.uz * s;
      const y = groundY(x, z);
      expect(Math.abs(y - prev)).toBeLessThan(0.08);
      expect(stand(x, z)).toBe(true);
      if (Math.max(cityY(x, z), landY(x, z) ?? -9) < WATER_Y) wet += 0.05;
      prev = y;
    }
    expect(wet).toBeGreaterThan(1);
    const D = DERMAGA;
    expect(cityY(D.ux * (D.r1 - 1), D.uz * (D.r1 - 1))).toBeLessThan(WATER_Y);
    expect(dekY(D.ux * (D.r1 - 1), D.uz * (D.r1 - 1))).toBe(D.y);
  });

  it('jalan tanah bisa dilalui, tidak menabrak papan, bangunan atau stasiun', () => {
    for (const m of [...LINIMASA.moments, ...PAPAN_NAMA, ...LANDMARKS.filter((l) => !l.on)]) expect(jalurDist(m.x, m.z), m.id).toBeGreaterThan((m.r ?? 0.42) + 0.4);
    for (const { id, pts } of JALUR)
      for (const [x, z] of pts) {
        expect(stand(x, z), id).toBe(true);
        for (const S of STATIONS) expect(inStation(S, x, z, 0.3), `${id} ${S.id}`).toBe(false);
      }
  });
});
