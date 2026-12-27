/** Ukuran Bengkel Lentera; sama dengan scripts/blender/bengkel_lentera.py. */
import { buatLangkah } from './langkahRuang';

export const EYE = 1.42;
export const RUANG = { x: 2.7, z0: -2.3, z1: 2.5, h: 2.7 };
export const PINTU = { x: -1.3, z: 2.5 };
export const MASUK = { x: -1.25, z: 1.75, yaw: -0.42, pitch: 0.02 };
export const JENDELA = { z0: -1.3, z1: 0.3, y0: 1.0, y1: 1.95 };
export const PEMBUAT_DI = { x: 0.2, z: -1.2, yaw: -0.45 };
export const TEPLOK = { x: -0.62, y: 0.95, z: -1.98 };

export const BENDA = [
  { id: 'kerangka', x: 1.3, y: 0.34, z: 0.95, hit: [0.66, 0.66, 0.66], r: 1.5 },
  { id: 'kertas', x: 2.42, y: 0.95, z: -0.1, hit: [0.6, 0.4, 2.3], r: 1.6 },
  { id: 'topi', x: 0.32, y: 1.68, z: 2.4, hit: [0.42, 0.42, 0.3], r: 1.5 },
  { id: 'jendela', x: -2.7, y: 1.48, z: -0.5, hit: [0.2, 1.05, 1.7], r: 1.7 },
];
const KOTAK = [
  [-1.0, 1.8, -2.3, -1.55], // meja kerja
  [2.15, 2.7, -1.3, 1.1], // rak kertas
  [-2.7, -2.12, -1.28, 0.36], // peti di bawah jendela
  [-2.65, -2.12, -2.25, -1.72], // keranjang bambu
  [0.98, 1.62, 0.63, 1.27], // kerangka besar
  [1.45, 2.4, 2.02, 2.4], // jerigen minyak
  [0.12, 0.52, 2.12, 2.45], // sepatu
];
export const { lega, langkah } = buatLangkah(RUANG, KOTAK, [{ x: PEMBUAT_DI.x, z: PEMBUAT_DI.z, r: 0.24 }]);

const rapi = (v) => Math.round(v * 1000) / 1000;
/**
 * Lentera di lima bambu melintang: [x, y, z, r, bentuk 0–2, warna 0–3].
 * Di atas pembuatnya dikosongkan, supaya tangannya bebas melambai.
 * Baris z sama dengan bambu di model; jarak tiap 0,62 supaya tidak bersentuhan.
 */
export const LENTERA = [-1.7, -0.9, -0.1, 0.7, 1.5].flatMap((z, b) =>
  Array.from({ length: b % 2 ? 7 : 8 }, (_, i) => {
    const k = b * 8 + i;
    const r = 0.15 + 0.03 * Math.sin(k * 2.3);
    return [rapi((i - (b % 2 ? 3 : 3.5)) * 0.66), rapi(2.2 + 0.12 * Math.sin(k * 1.7)), z, rapi(r), (k * 5) % 3, (k * 7 + b) % 4];
  }),
).filter(([x, , z]) => Math.hypot(x - PEMBUAT_DI.x, z - PEMBUAT_DI.z) > 0.85);
