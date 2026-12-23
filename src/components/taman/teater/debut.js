/**
 * Malam pertama di panggung, dilihat dari balik tirai: pengunjung berdiri di
 * tanda silang, tirai terbuka, ruangan gelap, lalu lightstick menyala satu per
 * satu. Sesudah itu langkah dari lantai latihan Pulau Tunas (BABAK terakhir di
 * jejakTunas.js) diulang di panggung dengan mengikuti lampu sorot. Modul murni.
 */
import { BABAK } from '../peta/linimasa/jejakTunas';
import { PANGGUNG, TITIK } from './layout';

/** Tempat mulai: di belakang, menghadap tirai dan penonton (+z). */
export const MASUK_PANGGUNG = { x: -0.9, z: -7.9, yaw: Math.PI + 0.24, pitch: -0.2 };
/** Titik ubin di panggung; urutannya sama dengan lantai latihan (kiri/kanan, depan/belakang). */
export const PIJAK = [[-1.25, -4.3], [1.25, -4.3], [-1.25, -5.9], [1.25, -5.9]];
/** Tujuan lampu sorot: babak terakhir di lantai latihan, lalu pulang ke tengah. */
export const LANGKAH = [...BABAK[BABAK.length - 1].map((p) => ({ ubin: p, x: PIJAK[p][0], z: PIJAK[p][1] })), { ubin: null, x: TITIK.x, z: TITIK.z }];
export const R_PIJAK = 0.62;
export const R_TANDA = 0.5;

/** Detik sejak berdiri di tanda. */
export const WAKTU_DEBUT = { padam: 1.2, tirai: 6.4, buka: 5.2, stick: 13, rata: 9, tari: 23.5 };
/** Detik sejak langkah terakhir. */
export const PUNCAK = { teks: 1.4, akhir: 11 };
export const CERITA_DEBUT = [
  [1.4, '16 Desember 2018'],
  [3.8, 'Malam debut teater pertama Eli, di setlist “Theater no Megami”.'],
  [7.6, null],
  [11.8, 'Awalnya cuma gelap.'],
  [14.6, 'Lalu satu cahaya menyala.'],
  [18, 'Lalu satu lagi. Dan satu lagi.'],
  [22, null],
];
export const CERITA_PUNCAK = [
  [PUNCAK.teks, 'Dari panggung kecil ini, jalannya masih panjang.'],
  [6, 'Aslinya di Teater JKT48, fX Sudirman, Jakarta. Ruang ini bukan tiruannya, cuma tempat untuk mengingatnya.'],
];
const s01 = (t, a, d) => {
  const k = Math.min(1, Math.max(0, (t - a) / d));
  return k * k * (3 - 2 * k);
};
/** Lampu pada detik t (t < 0 = masih di balik tirai). kerja = lampu biru di belakang panggung. */
export function adeganDebut(t) {
  if (t < 0) return { lampu: 1, tirai: 0, sorot: 0, stick: 0, kerja: 1 };
  const W = WAKTU_DEBUT;
  return {
    lampu: 1 - s01(t, W.padam, 2.6),
    kerja: 1 - 0.85 * s01(t, W.padam + 1.4, 3),
    tirai: s01(t, W.tirai, W.buka),
    // Sorotnya baru menyala saat waktunya melangkah.
    sorot: s01(t, W.tari - 1.6, 1.6),
    stick: Math.min(1, Math.max(0, (t - W.stick) / W.rata)),
  };
}
const kalimat = (daftar, t) => daftar.reduce((s, [a, k]) => (t >= a ? k : s), null);
export const teksDebut = (t) => kalimat(CERITA_DEBUT, t);
export const teksPuncak = (t) => kalimat(CERITA_PUNCAK, t);

/** Nyala lightstick ke-`urut` (0..1): yang pertama sendirian dulu, sisanya makin cepat menyusul. */
export function nyalaStick(stick, urut) {
  if (stick >= 1) return 1;
  const mulai = urut <= 0 ? 0 : 0.28 + 0.66 * Math.sqrt(urut);
  return s01(stick, mulai, 0.06);
}
/** Gelombang cahaya dari panggung ke belakang: 0..1 di jarak d, t detik sejak langkah. */
export function gelombang(t, d) {
  const u = t - d / 11;
  if (u <= 0 || u >= 1.1) return 0;
  return Math.sin((Math.PI * u) / 1.1) ** 2;
}

/** Selama di balik tirai: di antara kelir dan tirai, tidak menembus perlengkapan. */
export function bolehBelakang(x, z) {
  if (Math.abs(x) > 2.9 || z < -8.3 || z > PANGGUNG.tirai - 0.4) return false;
  return Math.hypot(x - 2.55, z + 7.4) > 0.5;
}
/** Selama pertunjukan: panggung terang saja, tidak turun ke penonton. */
export const bolehPentas = (x, z) => Math.abs(x) < 2.9 && z > -7.6 && z < -3.0;
export function gerakPanggung(nx, nz, x, z, main) {
  const ok = main ? bolehPentas : bolehBelakang;
  if (ok(nx, nz)) return [nx, nz];
  if (ok(nx, z)) return [nx, z];
  if (ok(x, nz)) return [x, nz];
  return [x, z];
}

// ------------------------------------------------------------ penonton di balkon

/** Warga di balkon samping dan belakang: [x, y, z, menghadap]. Tidak bisa didatangi. */
export function balkon(n = Infinity) {
  const out = [];
  const arah = (x, z) => Math.atan2(TITIK.x - x, TITIK.z - z);
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.64;
    out.push([x, 3.94, 7.55, arah(x, 7.55)]);
    if (i < 16) out.push([x + 0.32, 4.14, 8.4, arah(x + 0.32, 8.4)]);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const z = -0.9 + i * 0.68;
      out.push([s * 5.98, 3.36, z, arah(s * 5.98, z)]);
      out.push([s * 6.52, 3.36, z + 0.34, arah(s * 6.52, z + 0.34)]);
    }
  }
  if (out.length <= n) return out;
  return Array.from({ length: n }, (_, i) => out[Math.floor((i * out.length) / n)]);
}
