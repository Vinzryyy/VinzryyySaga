// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildLeafyForest, disposeTreeSet, petaTree } from '../petaTrees';

describe('sulur pohon kota', () => {
  // Dulu sulurnya melayang di udara; sekarang pangkalnya harus di dalam daun.
  it('berpangkal di dalam tajuk dan tidak menyentuh tanah', () => {
    const defs = [
      { pos: [-4, 0, -10], seed: 0, vine: 0.85 },
      { pos: [-8, 0, -5], seed: 1 },
      { pos: [10, 0, -5], seed: 9, vine: 1.2 },
    ];
    const set = buildLeafyForest(defs);
    disposeTreeSet(set);
    expect(set.vines).toHaveLength(2);
    const withVine = defs.filter((d) => d.vine);
    set.vines.forEach(({ pos: [x, y, z], length }, i) => {
      const d = withVine[i];
      const h = 2.75 * (0.85 + ((d.seed * 13) % 30) / 100); // sama dengan buildLeafyForest
      const { clumps } = petaTree({ x: d.pos[0], z: d.pos[2], h, seed: 60 + d.seed * 7 });
      expect(clumps.some((cl) => Math.hypot(x - cl.c.x, y - cl.c.y, z - cl.c.z) < cl.r)).toBe(true);
      expect(length).toBe(d.vine);
      expect(y - length).toBeGreaterThan(0.5);
    });
  });
});
