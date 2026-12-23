import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { TINGKAT_JAUH, pecahPetak, sederhanakan, susun, tingkatJarak } from '../petakModel';

const siapkan = () => {
  const g = new THREE.SphereGeometry(5, 96, 64);
  const petak = pecahPetak(g.index.array, g.attributes.position);
  petak.forEach((q) => sederhanakan(MeshoptSimplifier, q, g));
  return { g, petak };
};

describe('model kasar untuk yang jauh', () => {
  beforeAll(() => MeshoptSimplifier.ready);

  it('petak memuat semua segitiga, tanpa ganda', () => {
    const { g, petak } = siapkan();
    expect(petak.length).toBeGreaterThan(4);
    expect(petak.reduce((a, q) => a + q.indeks[0].length, 0)).toBe(g.index.count);
  });

  it('makin jauh makin ringan, dan vertexnya tetap milik model asli', () => {
    const { g, petak } = siapkan();
    const jumlah = [0, 1, 2].map((t) => petak.reduce((a, q) => a + q.indeks[t].length, 0));
    expect(jumlah[1]).toBeLessThan(jumlah[0] * 0.7);
    expect(jumlah[2]).toBeLessThan(jumlah[1]);
    for (const q of petak) for (const i of q.indeks[2]) expect(i).toBeLessThan(g.attributes.position.count);
  });

  it('dekat tetap utuh; disusun ulang hanya kalau tingkatnya berubah', () => {
    const { g, petak } = siapkan();
    const a = new THREE.BufferAttribute(new Uint32Array(g.index.count), 1);
    const dekat = new THREE.Vector3(0, 0, 0);
    expect(susun(petak, dekat, a)).toBe(true);
    expect(a.count).toBe(g.index.count);
    expect(susun(petak, dekat, a)).toBe(false);
    expect(susun(petak, new THREE.Vector3(80, 0, 0), a)).toBe(true);
    expect(a.count).toBeLessThan(g.index.count * 0.6);
  });

  it('tingkat mengikuti jarak', () => {
    expect(tingkatJarak(-3)).toBe(0);
    expect(tingkatJarak(TINGKAT_JAUH[0].dari + 0.1)).toBe(1);
    expect(tingkatJarak(99)).toBe(2);
  });
});
