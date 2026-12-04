// Tata letak Gerbang (revamp Fase 1). Gerbang di titik asal, jalan
// setapak lurus sepanjang sumbu z menuju kamera (kamera dolly z 18 → 6,
// setinggi mata 1,6 m, lensa 22 mm). Gelombang hidup memancar dari kaki
// gerbang, jadi semua jarak "tumbuh" diukur dari (0, 0).
import * as THREE from 'three';
import { smoothstep, wave3 } from '../kit/rng';

// Matahari sore rendah di belakang gerbang, agak ke kanan: tepi gerbang
// dan tajuk bercahaya, bayangan panjang menjulur ke arah kamera.
export const SUN_DIR = new THREE.Vector3(0.42, 0.3, -0.86).normalize();

// Gelombang hidup: mulai 0,25 s setelah gerbang dibuka, 7,5 m/detik.
export const GROW_DELAY = 0.25;
export const GROW_SPEED = 7.5;
export const GROW_MAX = 80;

/** Tinggi tanah: datar di jalan dan pelataran gerbang, berombak di luar. */
export function terrainHeight(x, z) {
  const path = smoothstep(1.2, 2.7, Math.abs(x));
  const plaza = smoothstep(2.3, 5.0, Math.hypot(x, z));
  const flat = Math.min(path, plaza);
  const relief = 0.24 * wave3(x * 0.21, 0.5, z * 0.21) + 0.08 * wave3(x * 0.83, 1.3, z * 0.83);
  const far = smoothstep(16, 44, Math.hypot(x, z)) * (0.9 + 0.9 * wave3(x * 0.045, 2.0, z * 0.045));
  return relief * flat + far - (1 - flat) * 0.02;
}

/** Tepi jalan yang berkelok: 0 di tengah jalan, 1 di luar jalan. */
export function pathEdge(x, z) {
  return smoothstep(0.9, 2.0, Math.abs(x) + 0.45 * wave3(x * 1.3, 0, z * 1.1));
}

export const TREE_DEFS = [
  { x: -4.4, z: -1.6, s: 1.15, seed: 3 }, // pohon utama, tempat gagak hinggap
  { x: 5.3, z: -5.8, s: 1.0, seed: 7 },
  { x: -8.8, z: -9.5, s: 1.3, seed: 11 },
  { x: 7.4, z: 3.0, s: 0.92, seed: 19 },
  { x: 2.7, z: -16, s: 1.25, seed: 23 }, // terlihat di bingkai gerbang
  { x: -9.6, z: 5.2, s: 0.85, seed: 29, desktopOnly: true },
  { x: 12.5, z: -12, s: 1.2, seed: 31, desktopOnly: true },
  { x: -15, z: -16.5, s: 1.1, seed: 37, desktopOnly: true },
];

export const LAMP = { x: 2.75, z: 0.9, rot: Math.PI };
export const LANTERN = { x: -2.75, z: 1.6, rot: 0.3 };
export const SIGN = { x: -1.95, z: 5.6, rot: 0.55 };
export const WHEEL = { x: 5.0, z: 5.5, rot: 0.4 };
export const URN = { x: -3.9, z: 4.6, rot: 1.2 };
export const CAIRN = { x: -2.15, z: 9.2 };

// Tiga bunga yang bertahan di padang kering: benih dari musim semi.
export const LONELY_FLOWERS = [
  { x: 1.75, z: 7.2, color: '#f4a8c0' },
  { x: -3.2, z: 2.4, color: '#f4d870' },
  { x: 4.4, z: -1.5, color: '#d4a8e0' },
];

// Palet langit: A = kemarau berdebu, B = senja sore.
export const SKY_PALETTE = {
  a: { top: '#8a705d', mid: '#c49d78', sun: '#ffe2bd', fog: '#b98d66' },
  b: { top: '#3a3253', mid: '#b98a8f', sun: '#ffb877', fog: '#d6a283' },
};
