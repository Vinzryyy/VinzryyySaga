/** Ukuran Rumah Nenek; sama dengan scripts/blender/rumah_nenek.py. */
import { buatLangkah } from './langkahRuang';

export const EYE = 1.42;
export const RUANG = { x: 2.7, z0: -2.3, z1: 2.5, h: 2.7 };
export const JENDELA = { z0: -1.55, z1: 0.95, y0: 0.86, y1: 2.2 };
export const PINTU = { x: -0.9, z: 2.5 };
export const MASUK = { x: -0.9, z: 1.85, yaw: -0.24, pitch: -0.1 };
export const MEJA = { x: 0.35, z: 0.15 };
export const KURSI_NENEK = { x: 0.3, z: -1.13, h: 0.51 };
export const POT = { x: -2.57, y: 0.863, z: -0.36 };
/** [x, y, lebar, tinggi] bingkai di dinding belakang. */
export const GAMBAR = [
  [-1.55, 1.42, 0.52, 0.4],
  [-0.88, 1.3, 0.42, 0.54],
  [-0.2, 1.46, 0.58, 0.44],
  [0.48, 1.28, 0.42, 0.5],
  [1.12, 1.44, 0.52, 0.4],
  [-0.88, 1.92, 0.44, 0.34],
  [0.48, 1.9, 0.46, 0.34],
];
/** Muka jam bandul di dinding belakang, foto dan kalender di dinding depan. */
export const JAM = { x: 1.98, y: 1.62 };
export const FOTO = { x: 1.5, y: 1.74, w: 0.505, h: 0.39 };
export const KALENDER = { x: 2.2, y: 1.69, w: 0.29, h: 0.45 };
/** Benda yang bisa dilihat: titik pandang dan jarak jangkau. */
export const BENDA = [
  { id: 'meja', x: 0.35, y: 0.8, z: 0.15, hit: [1.25, 0.5, 1.25], r: 1.75 },
  { id: 'radio', x: 2.4, y: 1.0, z: -0.81, hit: [0.4, 0.36, 0.5], r: 1.6 },
  { id: 'kaleng', x: 2.36, y: 0.93, z: -0.23, hit: [0.36, 0.26, 0.36], r: 1.6 },
  { id: 'gambar', x: -0.2, y: 1.5, z: -2.26, hit: [3.3, 1.1, 0.12], r: 2.0 },
  { id: 'jahit', x: 1.72, y: 0.9, z: 2.2, hit: [1, 0.6, 0.5], r: 1.5 },
  { id: 'pot', x: -2.5, y: 1.08, z: -0.36, hit: [0.5, 0.5, 0.55], r: 1.75 },
];

// Perabot sebagai kotak [x0, x1, z0, z1].
const KOTAK = [
  [2.06, 2.7, -1.3, 0.6], // bufet
  [-2.7, -1.3, -2.3, -1.12], // kursi malas
  [-2.42, -1.98, -0.94, -0.5], // keranjang benang
  [0.06, 0.54, -1.44, -0.88], // kursi nenek
  [0.16, 0.64, 0.91, 1.44], // kursi tamu
  [1.22, 2.24, 1.98, 2.5], // mesin jahit
  [2.12, 2.7, -2.3, -1.98], // tikar gulung dan sapu
];
const ruang = buatLangkah(RUANG, KOTAK, [{ x: MEJA.x, z: MEJA.z, r: 0.62 }]);
export const lega = ruang.lega;
export const langkah = ruang.langkah;
