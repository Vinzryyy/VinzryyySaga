/**
 * Ruang dalam Sanggar Tari di Pulau Bandung (meter; -z ke cermin, +z ke
 * pintu). Angkanya sama dengan scripts/blender/sanggar.py. Modul murni:
 * batas jalan, irama kendang, dan urutan cahaya.
 *
 * Kalimat bertanda kutip persis seperti tweet @H_EliJKT48 (sumbernya jejak.js).
 */
import { LANGKAH, PENUTUP } from '../peta/linimasa/jejak';

export const RUANG = { x: 4.5, z0: -4, z1: 4.5 };
export const CERMIN = { z: -4, x: 3.6, y0: 0.33, y1: 2.56 };
/** z sebuah titik di balik cermin. */
export const pantul = (z) => 2 * CERMIN.z - z;
export const JENDELA = [-2.4, 0.2, 2.8];
export const LAMPU = [-1.1, 1.5];
export const EYE = 1.45;
export const MASUK = { x: 0, z: 3.4, yaw: 0, pitch: -0.02 };
/** Tanda silang merah di lantai: tempat pengunjung menari. */
export const TITIK = { x: 0, y: 0, z: -0.8 };
/** Kendang, gong, dan rak: { x, z, r }. */
export const BENDA = [
  { x: 3.25, z: -2.75, r: 0.5 },
  { x: 3.75, z: -2.1, r: 0.18 },
  { x: 2.65, z: -3.3, r: 0.18 },
  { x: 2.75, z: -2.15, r: 0.28 },
  { x: 3.0, z: 3.85, r: 0.3 },
  { x: 3.7, z: 3.85, r: 0.3 },
  { x: -3.8, z: -3.55, r: 0.15 },
];
/** Pot bunga kelopak, di samping cermin. */
export const POT = [-3.8, 0, -3.55];
const R = 0.26;
export function boleh(x, z) {
  if (Math.abs(x) > RUANG.x - 0.5 || z < RUANG.z0 + 0.5 || z > RUANG.z1 - 0.65) return false;
  return !BENDA.some((b) => (x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + R) ** 2);
}
export function gerak(nx, nz, x, z) {
  if (boleh(nx, nz)) return [nx, nz];
  if (boleh(nx, z)) return [nx, z];
  if (boleh(x, nz)) return [x, nz];
  return [x, z];
}

// ------------------------------------------------------------ irama

/** Satu putaran kendang (detik) dan pukulannya per seperdelapan putaran. */
export const PUTARAN = 1.7;
export const POLA = ['dang', null, 'pak', 'pak', 'dut', null, 'pak', null];
/** Jeda sebelum ketukan pertama yang diikuti. */
export const ABA = PUTARAN * 2;
export const TOLERANSI = 0.3;
export const PERLU = 8;
/** Nada angklung tiap ketukan yang pas (pentatonis, naik lalu pulang). */
export const NADA = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 880, 1046.5];

/** Ketukan utama terdekat dari waktu t: { ke, selisih }. */
export function ketukan(t) {
  const ke = Math.max(0, Math.round((t - ABA) / PUTARAN));
  return { ke, selisih: t - ABA - ke * PUTARAN };
}
/** Sisa menuju ketukan utama berikutnya, 1 → 0 (untuk lingkaran penunjuk). */
export function menuju(t) {
  if (t < ABA) return Math.min(1, (ABA - t) / PUTARAN);
  return 1 - (((t - ABA) / PUTARAN) % 1);
}
/** Apakah pukulan pada t pas, dan belum dihitung untuk ketukan itu? */
export function pas(t, terakhir, longgar = false) {
  const { ke, selisih } = ketukan(t);
  if (ke === terakhir) return null;
  return longgar || Math.abs(selisih) <= TOLERANSI ? ke : null;
}

// ------------------------------------------------------------ penari

/** Selendang di balik cermin; `saat` = jumlah ketukan pas saat ia muncul. */
export const PENARI = [
  { x: 0, z: -0.8, saat: 0, warna: '#c8202f' },
  { x: -1.25, z: -0.2, saat: 1, warna: '#d9731c' },
  { x: 1.25, z: -0.2, saat: 2, warna: '#2f8f66' },
  { x: -2.5, z: -0.1, saat: 3, warna: '#8a4a88' },
  { x: 2.5, z: -0.1, saat: 4, warna: '#d8a02c' },
  { x: -0.65, z: 1.3, saat: 5, warna: '#e58ea0' },
  { x: 0.65, z: 1.3, saat: 6, warna: '#3a74ad' },
  { x: -1.95, z: 1.4, saat: 7, warna: '#c8202f' },
  { x: 1.95, z: 1.4, saat: 8, warna: '#d9731c' },
];

// ------------------------------------------------------------ urutan

const dari = (id) => LANGKAH.find((l) => l.id === id);
const kutip = (id) => ({ teks: `“${dari(id).kutip}”`, tanggal: dari(id).tanggal });
export const CERITA = {
  mulai: kutip('sanggar'),
  tengah: kutip('intip'),
  ramai: kutip('rampak'),
  penutup: { teks: PENUTUP.teks },
};
/** Kalimat yang tampil selama latihan, menurut jumlah ketukan pas. */
export const teksLatihan = (n) => (n >= PERLU ? null : n >= 4 ? CERITA.tengah : CERITA.mulai);

/** Detik sejak latihan selesai. */
export const WAKTU = { redup: 7, stick: 8.5, penutup: 10.5, selesai: 14 };
const s01 = (t, a, d) => {
  const k = Math.min(1, Math.max(0, (t - a) / d));
  return k * k * (3 - 2 * k);
};
/** Cahaya sore dan lightstick di cermin pada detik t; t < 0 = belum. */
export const adegan = (t) => ({ sore: 1 - 0.9 * s01(t, WAKTU.redup, 2.6), stick: s01(t, WAKTU.stick, 3.2) });
export const teksRamai = (t) => (t < 1 ? null : t < WAKTU.redup ? CERITA.ramai : t < WAKTU.penutup ? null : CERITA.penutup);

// ------------------------------------------------------------ benda yang bisa disentuh

/** Kotak = isi benda di model ruangan (kit/pisahGeometri.js); poros = titik geraknya. */
const benda = (id, gerak, kotak, poros, extra) => ({
  id,
  gerak,
  kotak,
  poros,
  pusat: [(kotak[0] + kotak[3]) / 2, (kotak[1] + kotak[4]) / 2, (kotak[2] + kotak[5]) / 2],
  hit: [kotak[3] - kotak[0], kotak[4] - kotak[1], kotak[5] - kotak[2]],
  ...extra,
});
export const BENDA_LUCU = [
  benda('gong', 'ayun', [2.96, 0.36, 3.62, 3.74, 1.325, 4.02], [3.35, 1.32, 3.85], { kelopak: 'gong' }),
  benda('kendang', 'gembul', [2.8, 0.05, -3.12, 3.7, 0.56, -2.4], [3.25, 0.1, -2.75]),
  benda('bantal', 'gembul', [2.49, -0.01, -2.41, 3.01, 0.07, -1.89], [2.75, 0, -2.15]),
  // Delapan selendang; yang hijau menyimpan kelopak.
  ...Array.from({ length: 8 }, (_, i) => {
    const z = -3.2 + i * 0.53;
    return benda(`selendang-${i}`, 'kibas', [4.15, 0.6, z - 0.2, 4.42, 1.872, z + 0.2], [4.38, 1.87, z], i === 2 ? { kelopak: 'selendang' } : {});
  }),
  ...Array.from({ length: 4 }, (_, i) => {
    const z = 2.05 + i * 0.46;
    return benda(`mahkota-${i}`, 'putarY', [4.14, 1.819, z - 0.16, 4.46, 2.3, z + 0.16], [4.3, 1.82, z], i === 1 ? { kelopak: 'mahkota' } : {});
  }),
  ...Array.from({ length: 5 }, (_, i) => {
    const x = -3.32 + i * 0.31;
    return benda(`sepatu-${i}`, 'loncat', [x - 0.12, 0.2149, 4.05, x + 0.12, 0.34, 4.35], [x, 0.215, 4.2], i === 3 ? { kelopak: 'sepatu' } : {});
  }),
  benda('tas', 'goyang', [-1.53, 0, 4.03, -1.17, 0.42, 4.32], [-1.35, 0.02, 4.2], { kelopak: 'tas' }),
];
