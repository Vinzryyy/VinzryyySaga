import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { aturJarakPandang, pasangJarakPandang, terlaluKecil } from '../jarakPandang';

const bola = (r, z, mat) => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 4), mat);
  o.geometry.computeBoundingSphere();
  o.position.z = z;
  o.updateMatrixWorld();
  return o;
};
const NOL = new THREE.Vector3();

describe('jarak pandang', () => {
  it('menyembunyikan yang mungil dan jauh, bukan yang besar atau dekat', () => {
    const m = new THREE.MeshStandardMaterial();
    expect(terlaluKecil(bola(0.05, -20, m), NOL, 0.009)).toBe(true);
    expect(terlaluKecil(bola(0.05, -2, m), NOL, 0.009)).toBe(false);
    expect(terlaluKecil(bola(2, -60, m), NOL, 0.009)).toBe(false);
  });
  it('lampu tetap terlihat lebih jauh', () => {
    const lampu = new THREE.MeshStandardMaterial({ emissive: '#ffd9a0', emissiveIntensity: 0.6 });
    expect(terlaluKecil(bola(0.08, -20, lampu), NOL, 0.009)).toBe(false);
  });
  it('hanya bekerja saat dinyalakan, dan bisa dilepas', () => {
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    cam.updateMatrixWorld();
    const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const o = bola(0.05, -20, new THREE.MeshStandardMaterial());
    const lepas = pasangJarakPandang();
    expect(f.intersectsObject(o)).toBe(true);
    aturJarakPandang(cam, 0.009);
    expect(f.intersectsObject(o)).toBe(false);
    lepas();
    expect(f.intersectsObject(o)).toBe(true);
  });
});
