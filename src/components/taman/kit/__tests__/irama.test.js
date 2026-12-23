import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { gerakPenuh, irama, iramaBaru } from '../irama';

const kamera = () => {
  const c = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 100);
  c.updateMatrixWorld();
  return c;
};

describe('irama gerak', () => {
  it('penuh untuk yang dekat dan terlihat saja', () => {
    const c = kamera(); // menghadap -z
    expect(gerakPenuh(c, 0, -5)).toBe(true);
    expect(gerakPenuh(c, 1, 1)).toBe(true);
    expect(gerakPenuh(c, 0, 5)).toBe(false);
    expect(gerakPenuh(c, 0, -15)).toBe(false);
    // Tepi layar rebah 16:9 masih penuh.
    const tepi = Math.atan(Math.tan((31 * Math.PI) / 180) * (16 / 9));
    expect(gerakPenuh(c, Math.sin(tepi) * 6, -Math.cos(tepi) * 6)).toBe(true);
  });
  it('waktu yang dilewati ditabung, jadi totalnya sama', () => {
    for (const penuh of [true, false]) {
      const st = iramaBaru(1);
      let total = 0;
      let jalan = 0;
      for (let i = 0; i < 300; i++) {
        const dt = irama(st, 1 / 60, penuh);
        total += dt;
        if (dt) jalan += 1;
      }
      expect(total).toBeCloseTo(5, 1);
      expect(jalan).toBe(penuh ? 300 : 100);
    }
  });
});
