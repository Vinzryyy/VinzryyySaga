/** Payung warga saat hujan: tajuk delapan sisi dan gagang; asalnya di genggaman. */
import * as THREE from 'three';
import { merge } from './geometry';

const WARNA = ['#c8483c', '#3f7f8f', '#e0a93f', '#6a5a9a', '#4f8f5a', '#d9849a'];
const cat = (g, w) => {
  const c = new THREE.Color(w);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const cache = new Map();
/** Geometri payung setinggi `h` dari genggaman ke puncak. */
export function payungGeo(seed, h) {
  const w = WARNA[Math.floor(Math.abs(seed) * 97) % WARNA.length];
  const key = `${w}|${h.toFixed(2)}`;
  if (!cache.has(key)) {
    const r = 0.44;
    cache.set(
      key,
      merge(
        [
          cat(new THREE.ConeGeometry(r, 0.19, 8, 1, true).toNonIndexed().translate(0, h - 0.095, 0), w),
          cat(new THREE.CylinderGeometry(0.008, 0.008, h + 0.09, 6).toNonIndexed().translate(0, h / 2 - 0.02, 0), '#5a3a24'),
          cat(new THREE.SphereGeometry(0.018, 8, 6).toNonIndexed().translate(0, h + 0.01, 0), '#5a3a24'),
        ],
        ['position', 'normal', 'color'],
      ),
    );
  }
  return cache.get(key);
}
export const PAYUNG_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, flatShading: true });
