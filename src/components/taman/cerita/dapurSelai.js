/** Ukuran Dapur Selai; sama dengan scripts/blender/dapur_selai.py. */
import { buatLangkah } from './langkahRuang';

export const EYE = 1.42;
export const RUANG = { x: 2.7, z0: -2.3, z1: 2.5, h: 2.7 };
export const PINTU = { x: 1.35, z: 2.5 };
export const MASUK = { x: 1.3, z: 1.8, yaw: 0.42, pitch: -0.1 };
export const MEJA = { x: -0.55, z: 0.35 };
/** Dasar panci di atas tungku; permukaan selainya 0,15 di atasnya. */
export const PANCI = { x: 2.3, y: 0.848, z: -0.55, isi: 0.15, r: 0.225 };
export const PENJUAL_DI = { x: 1.5, z: -1.32, yaw: -0.08 };
/** Stoples berlabel tulisan pemain, di meja tengah. */
export const LABEL_DI = { x: -0.02, y: 0.8235, z: 0.02 };

export const BENDA = [
  { id: 'panci', x: 2.3, y: 1.0, z: -0.55, hit: [0.6, 0.44, 0.7], r: 1.6 },
  { id: 'stoples', x: -0.6, y: 1.35, z: -2.12, hit: [2.7, 1.6, 0.34], r: 1.9 },
  { id: 'jendela', x: 2.7, y: 1.62, z: 0.12, hit: [0.14, 0.9, 0.7], r: 1.55 },
  { id: 'resep', x: -0.43, y: 0.86, z: 0.51, hit: [0.46, 0.14, 0.34], r: 1.5 },
];
const KOTAK = [
  [1.98, 2.7, -1.78, 0.68], // meja batu dan tungku
  [-1.32, 0.22, -0.08, 0.78], // meja tengah
  [-1.98, 0.78, -2.3, -1.98], // rak stoples
  [-2.7, -2.08, -0.65, 0.75], // meja kecil
  [-2.6, -1.98, -2.05, -1.42], // gentong
  [0.4, 0.84, 2.05, 2.35], // dingklik
  [2.25, 2.55, 2.15, 2.4], // sapu
];
export const kosong = buatLangkah(RUANG, KOTAK);
export const berpenghuni = buatLangkah(RUANG, KOTAK, [{ x: PENJUAL_DI.x, z: PENJUAL_DI.z, r: 0.24 }]);
