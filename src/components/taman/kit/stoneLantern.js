/**
 * Lentera batu (tōrō) gaya kasuga dari kit: umpak bertingkat, tiang
 * lathe dengan cincin di tengah, dudukan segi enam, rumah api dengan
 * enam tiang sudut (cahaya terlihat di antaranya), atap segi enam yang
 * ujung-ujungnya melengkung naik, dan mustika (hōju) di puncak.
 *
 * Dulu tumpukan silinder, kotak dan piramida empat sisi: dari udara
 * terbaca, tapi di tinggi mata terlihat seperti mainan balok.
 * Tinggi total ±1,18 dan jari-jari umpak 0,18, sama dengan versi lama,
 * jadi lingkaran tabrakan mode jalan tidak berubah.
 *
 * Geometri dibuat sekali lalu dipakai semua lentera (diberikan lewat
 * prop, jadi R3F tidak men-dispose-nya).
 */
import * as THREE from 'three';
import { merge, place, roundedBox } from './geometry';

const V2 = THREE.Vector2;
let cache = null;

/** Prisma segi enam dengan tepi atas sedikit miring. */
function hexSlab(rTop, rBottom, h) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, 6, 1);
  g.rotateY(Math.PI / 6);
  return g;
}

/** Atap segi enam, ujung sudutnya melengkung naik (warabi). */
function hexRoof(radius, height, curl) {
  const g = new THREE.ConeGeometry(radius, height, 36, 3, false);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const sector = Math.PI / 3;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = Math.hypot(v.x, v.z);
    if (r < 1e-6) continue;
    const a = Math.atan2(v.z, v.x);
    // Jejak segi enam: jari-jari mengecil di tengah tiap sisi.
    const local = ((((a - sector / 2) % sector) + sector) % sector) - sector / 2;
    const hexK = Math.cos(sector / 2) / Math.cos(local);
    const nx = (v.x / r) * r * hexK;
    const nz = (v.z / r) * r * hexK;
    // Sudut terangkat, makin kuat di tepi bawah.
    const edge = Math.max(0, r / radius - 0.55) / 0.45;
    const corner = Math.pow(Math.abs(Math.cos((local / (sector / 2)) * (Math.PI / 2))), 0.5);
    const lift = curl * edge * edge * (1 - corner * 0.85);
    pos.setXYZ(i, nx, v.y + lift, nz);
  }
  g.rotateY(Math.PI / 6);
  g.computeVertexNormals();
  return g;
}

export function stoneLanternGeometries() {
  if (cache) return cache;
  const stone = [];

  // Umpak dua tingkat.
  stone.push(place(hexSlab(0.165, 0.18, 0.08), { p: [0, 0.04, 0] }));
  stone.push(place(hexSlab(0.12, 0.135, 0.05), { p: [0, 0.105, 0] }));

  // Tiang: meruncing, cincin (fushi) di tengah.
  const shaft = new THREE.LatheGeometry(
    [
      new V2(0.0, 0.125),
      new V2(0.078, 0.125),
      new V2(0.07, 0.36),
      new V2(0.084, 0.375),
      new V2(0.084, 0.41),
      new V2(0.068, 0.425),
      new V2(0.062, 0.65),
      new V2(0.0, 0.66),
    ],
    14,
  );
  stone.push(shaft);

  // Dudukan rumah api.
  stone.push(place(hexSlab(0.15, 0.115, 0.06), { p: [0, 0.69, 0] }));

  // Rumah api: enam tiang sudut + bibir atas.
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    stone.push(place(roundedBox(0.036, 0.2, 0.036, 0.008), { p: [Math.cos(a) * 0.1, 0.82, Math.sin(a) * 0.1], r: [0, -a, 0] }));
  }
  stone.push(place(hexSlab(0.135, 0.12, 0.025), { p: [0, 0.932, 0] }));

  // Mustika (hōju) + bunga dasar (ukebana).
  const hoju = new THREE.LatheGeometry(
    [
      new V2(0.0, 0.0),
      new V2(0.035, 0.008),
      new V2(0.04, 0.022),
      new V2(0.028, 0.03),
      new V2(0.032, 0.05),
      new V2(0.044, 0.075),
      new V2(0.032, 0.1),
      new V2(0.012, 0.12),
      new V2(0.0, 0.128),
    ],
    12,
  );
  stone.push(place(hoju, { p: [0, 1.045, 0] }));

  const roof = hexRoof(0.25, 0.13, 0.05);
  roof.translate(0, 0.945 + 0.065, 0);

  const glow = hexSlab(0.078, 0.078, 0.17);
  glow.translate(0, 0.82, 0);

  cache = {
    stone: merge(stone),
    roof: merge([roof]),
    glow,
  };
  cache.stone.computeBoundingSphere();
  cache.roof.computeBoundingSphere();
  cache.glow.computeBoundingSphere();
  return cache;
}
