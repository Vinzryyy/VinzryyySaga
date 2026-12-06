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
      if (getIslandLoad().size > before) order.push([...getIslandLoad()].at(-1));
    }
    expect(order[0]).toBe('tunas');
    expect(new Set(order)).toEqual(new Set(LOAD_ISLANDS));
    expect(order.length).toBe(LOAD_ISLANDS.length);
  });
});
