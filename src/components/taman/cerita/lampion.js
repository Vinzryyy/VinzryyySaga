/** Bentuk lampion bambu berkertas, jari-jari 1, dipakai di bengkel dan di depan rumahnya. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Garis tepi [r, y] dari bawah ke atas: bulat, lonjong, dan tabung membulat.
const PROFIL = [
  [[0.36, -0.95], [0.72, -0.72], [0.94, -0.36], [1, 0], [0.94, 0.36], [0.72, 0.72], [0.36, 0.95]],
  [[0.3, -1.3], [0.58, -1.02], [0.78, -0.5], [0.84, 0], [0.78, 0.5], [0.58, 1.02], [0.3, 1.3]],
  [[0.5, -1.05], [0.78, -0.92], [0.84, -0.5], [0.86, 0], [0.84, 0.5], [0.78, 0.92], [0.5, 1.05]],
];
export const TINGGI = PROFIL.map((p) => p[p.length - 1][1]);
const polos = (g) => {
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
};
const kurva = (b) => new THREE.CatmullRomCurve3(PROFIL[b].map(([r, y]) => new THREE.Vector3(r, y, 0)));

/** Kertas: menggembung sedikit di antara ruas bambunya. */
export function kertasLampion(b, ruas = 12) {
  const titik = kurva(b).getPoints(22);
  const g = new THREE.LatheGeometry(titik.map((p) => new THREE.Vector2(p.x * 0.985, p.y)), ruas * 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 - 0.035 * Math.abs(Math.cos((Math.atan2(p.getZ(i), p.getX(i)) * ruas) / 2)) ** 6;
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}
/** Ruas tegak, gelang, tutup kayu, dan rumbai bawah. */
export function rangkaLampion(b, ruas = 12) {
  const list = [];
  const c = kurva(b);
  const h = TINGGI[b];
  const r0 = PROFIL[b][0][0];
  for (let i = 0; i < ruas; i++) list.push(polos(new THREE.TubeGeometry(c, 14, 0.018, 5).rotateY((i / ruas) * Math.PI * 2)));
  for (const [r, y] of PROFIL[b].filter((_, i) => i % 2 === 0)) list.push(polos(new THREE.TorusGeometry(r, 0.02, 5, 32).rotateX(Math.PI / 2).translate(0, y, 0)));
  for (const s of [-1, 1]) list.push(polos(new THREE.CylinderGeometry(r0 * 1.05, r0 * 1.05, 0.11, 24).translate(0, s * (h + 0.02), 0)));
  list.push(polos(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6).translate(0, -h - 0.2, 0)));
  list.push(polos(new THREE.CylinderGeometry(0.06, 0.1, 0.42, 12).translate(0, -h - 0.5, 0)));
  const g = mergeGeometries(list);
  list.forEach((l) => l.dispose());
  return g;
}

/**
 * Bahan kertas yang bercahaya dari dalam. Dengan `ragam`, terangnya dibaca per
 * lampion dari atribut aNyala; tanpa itu dari userData.nyala.
 */
export function bahanKertas(ragam, warna = '#ffffff') {
  const m = new THREE.MeshStandardMaterial({ color: warna, roughness: 0.85, side: THREE.DoubleSide });
  m.userData.nyala = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uNyala = m.userData.nyala;
    s.vertexShader = `${ragam ? 'attribute' : 'uniform'} float ${ragam ? 'aNyala' : 'uNyala'};\nvarying float vNyala;\nvarying float vTinggi;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\nvNyala = ${ragam ? 'aNyala' : 'uNyala'};\nvTinggi = position.y;`,
    );
    s.fragmentShader = `varying float vNyala;\nvarying float vTinggi;\n${s.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float inti = 1.0 - smoothstep(0.0, 1.25, abs(vTinggi + 0.15));
      totalEmissiveRadiance += diffuseColor.rgb * mix(diffuseColor.rgb, vec3(1.0, 0.86, 0.62), 0.35) * vNyala * (0.28 + 0.8 * inti);`,
    );
  };
  m.customProgramCacheKey = () => `kertas-${ragam}`;
  return m;
}
