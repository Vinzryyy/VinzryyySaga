import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { nyalakanHematMatriks } from '../hematMatriks';

let mati;
beforeEach(() => {
  mati = nyalakanHematMatriks();
});
afterEach(() => mati());

const pohon = () => {
  const akar = new THREE.Scene();
  const a = new THREE.Group();
  const b = new THREE.Group();
  const c = new THREE.Object3D();
  akar.add(a);
  a.add(b);
  b.add(c);
  c.position.set(0, 0, 1);
  akar.updateMatrixWorld();
  return { akar, a, b, c };
};
const dunia = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).toArray().map((v) => +v.toFixed(5));

describe('hemat matriks', () => {
  it('anak yang diam tetap ikut saat leluhurnya bergerak atau berputar', () => {
    const { akar, a, b, c } = pohon();
    a.position.x = 3;
    akar.updateMatrixWorld();
    expect(dunia(c)).toEqual([3, 0, 1]);
    b.rotation.y = Math.PI / 2;
    akar.updateMatrixWorld();
    expect(dunia(c)).toEqual([4, 0, 0]);
  });
  it('pindah induk dihitung ulang walau posisi lokalnya sama', () => {
    const { akar, a, c } = pohon();
    const lain = new THREE.Group();
    lain.position.y = 5;
    akar.add(lain);
    akar.updateMatrixWorld();
    lain.add(c);
    akar.updateMatrixWorld();
    expect(dunia(c)).toEqual([0, 5, 1]);
    a.attach(c);
    akar.updateMatrixWorld();
    expect(dunia(c)).toEqual([0, 5, 1]);
  });
  it('benda diam tidak disusun ulang', () => {
    const { akar, c } = pohon();
    c.matrixWorldNeedsUpdate = false;
    c.updateMatrix();
    expect(c.matrixWorldNeedsUpdate).toBe(false);
    c.scale.x = 2;
    akar.updateMatrixWorld();
    expect(c.matrix.elements[0]).toBe(2);
  });
  it('sama persis dengan bawaan three untuk gerak acak', () => {
    const { akar, a, b, c } = pohon();
    for (let i = 0; i < 200; i++) {
      const o = [a, b, c][i % 3];
      if (i % 4) o.position.set(Math.sin(i), Math.cos(i * 1.3), i * 0.01);
      if (i % 5 === 0) o.rotation.set(i, i * 0.5, 0);
      akar.updateMatrixWorld();
      const harap = [a, b, c].reduce((m, n) => m.multiply(new THREE.Matrix4().compose(n.position, n.quaternion, n.scale)), new THREE.Matrix4());
      c.matrixWorld.elements.forEach((v, k) => expect(v).toBeCloseTo(harap.elements[k], 6));
    }
  });
});
