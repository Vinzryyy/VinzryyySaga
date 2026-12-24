/** Perahu cadik nelayan: lambung kayu bercat, cadik bambu, atap terpal, tiang lampu. Haluan ke +z, garis air y = 0. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cat = (g, hex, k = 1) => {
  const n = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex).multiplyScalar(k);
  const a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3));
  n.deleteAttribute('uv');
  return n;
};
const batang = (pts, r, hex, seg = 10) => cat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 6), hex);
const kotak = (w, h, d, x, y, z, hex) => cat(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
export const LAMPU_PERAHU = [0, 0.98, -0.32];

export function perahuCadik() {
  const P = 1.25; // setengah panjang
  const N = 18;
  const M = 9;
  // Penampang: lebar mengecil ke haluan dan buritan, bibirnya naik di kedua ujung.
  const kulit = (dalam) => {
    const v = [];
    const titik = (i, j) => {
      const u = (i / N) * 2 - 1;
      const w = 0.27 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.6), 0.7) - dalam;
      const bibir = 0.2 + 0.27 * Math.abs(u) ** 3.2;
      const lunas = -0.13 + 0.3 * Math.abs(u) ** 4 + dalam;
      const a = (j / M) * Math.PI - Math.PI / 2;
      const c = Math.abs(Math.sin(a)) ** 0.75 * Math.sign(Math.sin(a));
      return [Math.max(0.004, w) * c, lunas + (bibir - lunas) * (1 - Math.cos(a) ** 0.8), u * P];
    };
    const warna = [];
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const q = [titik(i, j), titik(i + 1, j), titik(i + 1, j + 1), titik(i, j + 1)];
      v.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
      const tepi = Math.min(j, M - 1 - j);
      c.set(dalam ? '#6e4c30' : tepi === 0 ? '#e9dfc8' : tepi === 1 ? '#b23a30' : '#2f6d84').multiplyScalar(0.9 + 0.12 * ((i * 7) % 3) / 2);
      for (let k = 0; k < 6; k++) warna.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
    g.computeVertexNormals();
    return g;
  };
  const B = [kulit(0), kulit(0.02)];
  for (const z of [-0.8, -0.25, 0.3, 0.8]) B.push(kotak(0.4 * (1 - Math.abs(z) * 0.35), 0.022, 0.12, 0, 0.17, z, '#a57a4a'));
  // Cadik: dua lengan melengkung dan pelampung bambu di tiap sisi.
  for (const s of [-1, 1]) {
    for (const z of [-0.5, 0.55]) B.push(batang([[0, 0.25, z], [s * 0.42, 0.34, z], [s * 0.78, 0.2, z], [s * 0.86, 0.02, z]], 0.018, '#c9a566'));
    B.push(batang([[s * 0.86, 0.02, -1.05], [s * 0.86, 0, 0], [s * 0.86, 0.02, 0.95], [s * 0.86, 0.1, 1.2]], 0.036, '#d8bd80', 14));
    // Tiang atap.
    for (const z of [-0.78, -0.02]) B.push(batang([[s * 0.2, 0.15, z], [s * 0.2, 0.66, z]], 0.012, '#8a6238', 1));
  }
  // Atap terpal melengkung.
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6 - 0.5) * 1.5;
    const g = new THREE.BoxGeometry(0.1, 0.012, 0.98).rotateZ(-a * 0.62).translate(Math.sin(a) * 0.33, 0.5 + Math.cos(a) * 0.24, -0.4);
    B.push(cat(g, i % 2 ? '#e6ddc8' : '#3f7fa0'));
  }
  B.push(batang([[0, 0.7, -0.32], [0, 0.96, -0.32]], 0.013, '#7a5632', 1));
  B.push(kotak(0.07, 0.09, 0.07, 0, LAMPU_PERAHU[1], LAMPU_PERAHU[2], '#3a3430'));
  // Jaring dan keranjang di buritan.
  B.push(cat(new THREE.SphereGeometry(0.13, 10, 6).scale(1, 0.55, 1.3).translate(0.02, 0.24, 0.55), '#5f8a78'));
  B.push(cat(new THREE.CylinderGeometry(0.08, 0.06, 0.1, 10).translate(-0.04, 0.23, -0.98), '#b98d52'));
  const g = mergeGeometries(B.map((q) => (q.index ? q.toNonIndexed() : q)));
  for (const q of B) q.dispose();
  return g;
}
