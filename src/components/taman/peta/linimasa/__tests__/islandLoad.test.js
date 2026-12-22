import { afterEach, describe, expect, it } from 'vitest';
import { ISLAND_BY_ID } from '../layout';
import { LOAD_ISLANDS, getIslandLoad, makeIslandLoader, resetIslandLoad } from '../islandLoad';

afterEach(() => resetIslandLoad());

describe('islandLoad', () => {
  it('memuat pulau yang didekati seketika, tanpa menunggu giliran', () => {
    const tick = makeIslandLoader({ near: 5, first: 100, gap: 100 });
    const I = ISLAND_BY_ID.langit;
    tick(I.x, I.z, 0);
    expect([...getIslandLoad()]).toEqual(['langit']);
  });

  it('sisanya menyusul satu per satu dari yang terdekat, berjeda', () => {
    const tick = makeIslandLoader({ near: 0.1, first: 1, gap: 2 });
    const I = ISLAND_BY_ID.tunas;
    const order = [];
    for (let t = 0; t < 12; t += 0.1) {
      const before = getIslandLoad().size;
      tick(I.x + 3, I.z, t);
      for (const id of [...getIslandLoad()].slice(before)) if (LOAD_ISLANDS.includes(id)) order.push(id);
    }
    expect(order[0]).toBe('tunas');
    expect(new Set(order)).toEqual(new Set(LOAD_ISLANDS));
    expect(order.length).toBe(LOAD_ISLANDS.length);
  });
});

describe('LOD tekstur pulau', () => {
  it('penuh di dalam lod.in, turun lagi hanya setelah lewat lod.out', async () => {
    const { getIslandNear, makeIslandLoader, resetIslandLoad } = await import('../islandLoad');
    const { ISLANDS } = await import('../layout');
    resetIslandLoad();
    const T = ISLANDS.find((I) => I.id === 'tunas');
    const tick = makeIslandLoader({ lod: { in: 9, out: 12 } });
    tick(T.x + 5, T.z, 0);
    expect(getIslandNear().has('tunas')).toBe(true);
    tick(T.x + 10.5, T.z, 1); // di antara in dan out: tetap penuh
    expect(getIslandNear().has('tunas')).toBe(true);
    tick(T.x + 13, T.z, 2);
    expect(getIslandNear().has('tunas')).toBe(false);
    const H = makeIslandLoader(); // HP: tanpa LOD
    resetIslandLoad();
    H(T.x, T.z, 0);
    expect(getIslandNear().size).toBe(0);
  });
});
