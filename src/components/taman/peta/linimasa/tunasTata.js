/**
 * Tata kota Pulau Tunas: Jakarta di mata yang baru datang. Trotoar, plaza,
 * jalan, dan letak benda kota. Modul murni, koordinat dunia; hanya bergantung
 * pada layout.js supaya letakTaman.js dan rumput boleh memakainya.
 */
import { ISLAND_BY_ID, LANDMARKS } from './layout';

const I = ISLAND_BY_ID.tunas;
export const TEATER = LANDMARKS.find((l) => l.id === 'theater');
export const AULA = LANDMARKS.find((l) => l.id === 'aula');
/** Titik di bingkai lokal bangunan L (+z = muka) → dunia. */
export const diMuka = (L, lx, lz) => [L.x + Math.cos(L.rotY) * lx + Math.sin(L.rotY) * lz, L.z - Math.sin(L.rotY) * lx + Math.cos(L.rotY) * lz];

/** Lantai latihan: empat ubin 2 x 2 yang menyala. 0 1 di utara, 2 3 di selatan. */
export const LANTAI = { x: -4.95, z: 30.72, s: 0.5 };
export const ubinDi = (x, z) => {
  const u = (x - LANTAI.x) / LANTAI.s;
  const v = (z - LANTAI.z) / LANTAI.s;
  if (Math.abs(u) >= 1 || Math.abs(v) >= 1) return null;
  return (u >= 0 ? 1 : 0) + (v >= 0 ? 2 : 0);
};
export const pusatUbin = (i) => [LANTAI.x + (i % 2 ? 0.5 : -0.5) * LANTAI.s, LANTAI.z + (i > 1 ? 0.5 : -0.5) * LANTAI.s];

/** Jalan kota di tepi timur: pusat, arah, setengah panjang dan setengah lebar (dengan kerb). */
export const JALAN = { x: -0.42, z: 31.5, yaw: -0.14, l: 1.75, w: 0.5 };
export const diJalanKota = (x, z, pad = 0) => {
  const dx = x - JALAN.x;
  const dz = z - JALAN.z;
  const c = Math.cos(JALAN.yaw);
  const s = Math.sin(JALAN.yaw);
  return Math.abs(c * dx - s * dz) < JALAN.w + pad && Math.abs(s * dx + c * dz) < JALAN.l + 0.08 + pad;
};
const diJalur = (lx, lz) => [JALAN.x + Math.cos(JALAN.yaw) * lx + Math.sin(JALAN.yaw) * lz, JALAN.z - Math.sin(JALAN.yaw) * lx + Math.cos(JALAN.yaw) * lz];

const taruh = ([x, z], r = 0) => ({ x, z, r });
export const BUS = taruh(diJalur(0.05, 0.42), JALAN.yaw - Math.PI / 2);
export const BAJAJ = taruh(diJalur(-0.08, -1.42), JALAN.yaw + 1.9);
export const HALTE_KOTA = taruh([-1.42, 32.72], Math.PI / 2 + JALAN.yaw);
/** [x, z, arah lengan lampu]. */
export const LAMPU_KOTA = [
  [-5.5, 32.6, 3.05],
  [-3.95, 30.98, 0.1],
  [-1.32, 30.45, 1.5],
  [-2.35, 33.35, -2.4],
  [-9.05, 31.9, 1.2],
];
export const PALEM = [
  [-9.35, 32.75, 1], [-8.95, 33.55, 0.86], [-5.0, 34.6, 0.95], [-4.2, 34.75, 1.05], [-2.55, 34.05, 0.9], [-3.0, 33.75, 1.02], [-1.7, 29.95, 0.92], [-9.4, 30.2, 0.84],
];
const PLAZA = [
  [LANTAI.x, LANTAI.z, 0.98],
  [...diMuka(TEATER, 0, 1.0), 1.0],
  [...diMuka(TEATER, -0.8, 1.05), 0.62],
  [...diMuka(AULA, 0, 0.85), 0.75],
  [HALTE_KOTA.x, HALTE_KOTA.z, 0.72],
  [-1.3, 31.35, 0.62],
];
/** Berlantai kota (plaza, jalan)? Trotoar di atas jalan setapak ditambahkan PulauTunas. */
export const diKota = (x, z, pad = 0) => {
  if (Math.abs(x - I.x) > 8 || Math.abs(z - I.z) > 6) return false;
  return diJalanKota(x, z, pad) || PLAZA.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + pad);
};
/** Benda kota yang tidak boleh ditumbuhi pohon. */
export const dekatBendaKota = (x, z, pad = 0) => diKota(x, z, pad) || [...LAMPU_KOTA, ...PALEM, ...TIANG].some(([a, b]) => Math.hypot(a - x, b - z) < 0.22 + pad);

/** Tiang listrik beton dan urutan kabelnya; [x, z, punya trafo]. */
export const TIANG = [[-1.12, 29.72, 0], [-1.85, 33.2, 1], [-4.55, 34.2, 0], [-8.75, 33.1, 0]];

/** Garis langit di seberang laut, dua baris: [jenis menara, x, z, arah, skala, baris]. */
export const LANGIT_KOTA = [
  ['lebar', -17.5, 50.2, 0.2, 0.95, 0],
  ['kaca', -14.6, 48.6, -0.1, 1, 0],
  ['kisi', -12.3, 50.8, 0.15, 1.02, 0],
  ['jarum', -9.6, 49.4, 0.05, 1.08, 0],
  ['kotak', -4.2, 49.2, -0.12, 1, 0],
  ['kisi', -1.6, 50.6, 0.25, 0.9, 0],
  ['kaca', 0.9, 48.8, -0.2, 1.12, 0],
  ['lebar', 4.2, 50.4, 0.1, 1.05, 0],
  ['kotak', 7.4, 49.3, 0.3, 0.88, 0],
  ['jarum', -20.5, 63, 0.3, 1.25, 1],
  ['kotak', -16, 60.5, 0.1, 1.35, 1],
  ['kaca', -11.2, 62, 0.4, 1.5, 1],
  ['lebar', -7.4, 60, 0, 1.5, 1],
  ['kisi', -3, 62.5, 0.2, 1.45, 1],
  ['jarum', 1.8, 61, -0.2, 1.4, 1],
  ['kotak', 5.6, 63, 0.15, 1.5, 1],
  ['kaca', 10.4, 60.5, -0.1, 1.2, 1],
];
export const MONAS = { x: -6.9, z: 46.2, s: 1.25 };
