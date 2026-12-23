/**
 * Memisahkan benda dari mesh ruangan yang sudah terpanggang jadi satu: semua
 * segitiga yang ketiga titiknya di dalam `kotak` keluar jadi geometri sendiri
 * dengan titik putar `poros`, sisanya tetap. Atribut dipakai bersama.
 */
import * as THREE from 'three';

/** benda: [{ id, kotak: [x0, y0, z0, x1, y1, z1], poros: [x, y, z] }] → { sisa, potong: { id: geometri } } */
export function pisahGeometri(geo, benda) {
  const p = geo.attributes.position;
  const ix = geo.index ? geo.index.array : Uint32Array.from({ length: p.count }, (_, i) => i);
  const milik = new Int16Array(p.count).fill(-1);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    milik[i] = benda.findIndex(({ kotak: k }) => x >= k[0] && x <= k[3] && y >= k[1] && y <= k[4] && z >= k[2] && z <= k[5]);
  }
  const daftar = benda.map(() => []);
  const sisa = [];
  for (let i = 0; i < ix.length; i += 3) {
    const m = milik[ix[i]];
    (m >= 0 && m === milik[ix[i + 1]] && m === milik[ix[i + 2]] ? daftar[m] : sisa).push(ix[i], ix[i + 1], ix[i + 2]);
  }
  const s = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(geo.attributes)) s.setAttribute(n, a);
  s.setIndex(sisa);
  s.computeBoundingSphere();
  const potong = {};
  benda.forEach(({ id, poros }, m) => {
    const baru = new Map();
    const urut = daftar[m].map((v) => {
      if (!baru.has(v)) baru.set(v, baru.size);
      return baru.get(v);
    });
    const g = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(geo.attributes)) {
      const arr = new Float32Array(baru.size * a.itemSize);
      for (const [lama, b] of baru) for (let c = 0; c < a.itemSize; c++) arr[b * a.itemSize + c] = a.getComponent(lama, c) - (n === 'position' ? poros[c] : 0);
      g.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize));
    }
    g.setIndex(urut);
    potong[id] = g;
  });
  return { sisa: s, potong };
}
