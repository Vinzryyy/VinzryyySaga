import { describe, expect, it } from 'vitest';
import { MOTIF, PAPAN, bidangPunggung } from '../PunggungPapan';

const papan = PAPAN.filter((m) => m.kind !== 'km');

describe('lukisan punggung papan', () => {
  it('tiap papan punya motif, patok batu tidak', () => {
    for (const m of papan) expect(MOTIF).toContain(m.island);
    for (const m of PAPAN) expect(!!bidangPunggung(m)).toBe(m.kind !== 'km');
  });
  it('menghadap ke belakang dan berada di sisi belakang papan', () => {
    for (const m of papan) {
      const g = bidangPunggung(m);
      const n = g.attributes.normal;
      const muka = [Math.sin(m.rotY), Math.cos(m.rotY)];
      expect(n.getX(0) * muka[0] + n.getZ(0) * muka[1]).toBeCloseTo(-1, 5);
      g.computeBoundingSphere();
      const c = g.boundingSphere.center;
      expect((c.x - m.x) * muka[0] + (c.z - m.z) * muka[1]).toBeLessThan(0);
    }
  });
});
