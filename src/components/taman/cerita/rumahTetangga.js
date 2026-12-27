/** Ukuran Rumah Dua Tetangga; sama dengan scripts/blender/rumah_tetangga.py. */
import { buatLangkah } from './langkahRuang';

export const EYE = 1.42;
export const RUANG = { x: 2.7, z0: -2.3, z1: 2.5, h: 2.7 };
export const PINTU = { x: 0, z: 2.5 };
export const MASUK = { x: 0, z: 1.85, yaw: 0, pitch: -0.12 };
export const KARPET = { x: 0, z: 0.05 };
/** Kursi di karpet, sedikit serong ke tetangganya. */
export const KURSI = [
  { x: -0.5, z: 0.05, yaw: 0.3 },
  { x: 0.5, z: 0.05, yaw: -0.3 },
];
export const DUDUK = 0.525;
export const LACI = { x: 0, y: 0.66, z: -1.885 };
export const FOTO = { x: -0.44, y: 0.828, z: -1.975, yaw: 0.12, miring: -0.16, w: 0.272, h: 0.202 };
export const KALENDER = { x: 1.95, y: 1.62, w: 0.29, h: 0.45 };
/** Jam dinding [z, y, jari-jari muka, selisih jam, laju]; yang ketiga jam burung. */
export const JAM_KIRI = [
  { z: 0.2, y: 1.7, x: -2.659, r: 0.13, geser: 2.4, laju: 1 },
  { z: 0.68, y: 1.98, x: -2.659, r: 0.1, geser: -3.7, laju: 1 },
  { z: 1.2, y: 1.695, x: -2.57, r: 0.08, geser: 5.2, laju: 1 },
];
export const JAM_KANAN = { x: 2.476, y: 0.88, z: -0.35, r: 0.077 };
export const SANGKAR = { x: -2.32, y: 1.74, z: -0.98 };

export const BENDA = [
  { id: 'kiri', x: -2.62, y: 1.78, z: 0.7, hit: [0.2, 0.8, 1.4], r: 2.0 },
  { id: 'kanan', x: 2.45, y: 0.9, z: -0.35, hit: [0.4, 0.34, 0.6], r: 1.75 },
  { id: 'karpet', x: 0, y: 0.03, z: 0.05, hit: [1.5, 0.08, 1.2], r: 1.9 },
  { id: 'foto', x: -0.44, y: 0.96, z: -1.98, hit: [0.36, 0.3, 0.16], r: 1.6 },
  { id: 'laci', x: 0, y: 0.66, z: -1.88, hit: [0.5, 0.24, 0.3], r: 1.6 },
];
const KOTAK = [
  [-0.8, 0.8, -2.3, -1.88], // lemari laci
  [-2.7, -2.34, -1.8, -0.15], // rak penuh
  [-2.5, -2.2, 0.04, 0.36], // majalah
  [-2.5, -1.74, 0.62, 1.38], // kursi rotan
  [2.14, 2.7, -0.95, 0.25], // meja
  [1.72, 2.2, -0.6, -0.1], // kursi meja
  [2.38, 2.7, 0.92, 1.88], // rak pendek
];
export const kosong = buatLangkah(RUANG, KOTAK);
/** Saat keduanya di rumah, kursinya ada di karpet. */
export const berpenghuni = buatLangkah(RUANG, [...KOTAK, [-0.82, 0.82, -0.28, 0.5]]);
