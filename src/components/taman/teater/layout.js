/**
 * Ukuran ruang Gedung Teater (meter; -z ke panggung, +z ke pintu). Angkanya
 * sama dengan scripts/blender/teater.py. Modul murni.
 */
export const RUANG = { x: 7, z0: -9.5, z1: 9, tinggi: 6.6 };
export const PANGGUNG = { y: 1, x: 5, depan: -2.2, belakang: -9.2, bukaan: 4.6, atas: 4.9, tirai: -3.5 };
/** Tangga panggung di kiri dan kanan. */
export const TANGGA = { x: 4.1, half: 0.55, z0: -2.2, z1: -0.7 };
export const LORONG = 0.8; // setengah lebar lorong tengah
export const BARIS = [1.1, 2.3, 3.5, 4.7, 5.9].map((z, i) => ({ z, y: 0.2 * i }));
export const LANTAI_BELAKANG = 1;
export const EYE = 1.5;
export const EYE_DUDUK = 1.12;
/** Tiang balkon kiri dan kanan. */
export const TIANG = [-1.2, 1.7, 4.6, 7.2].flatMap((z) => [-1, 1].map((s) => ({ x: s * 5.75, z, r: 0.1 })));
/** Titik tengah panggung yang dibiarkan terang. */
export const TITIK = { x: 0, z: -5 };
/** Pot bunga kelopak, di tepi depan panggung. */
export const POT = [-2.7, PANGGUNG.y, -2.36];
export const MASUK = { x: 0, z: 8.1, yaw: 0, pitch: -0.03 };

/** Kursi [x, y, z, baris]; tujuh di tiap sisi lorong. */
export const KURSI = BARIS.flatMap(({ z, y }, baris) => [-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => ({ x: s * (1.15 + i * 0.72), y, z, baris, id: `${baris}${s < 0 ? 'A' : 'B'}${i}` }))));

/** Tinggi pijakan: undakan penonton, tangga, lantai panggung. */
export function lantaiY(x, z) {
  if (z <= PANGGUNG.depan) return PANGGUNG.y;
  if (z < TANGGA.z1 && Math.abs(Math.abs(x) - TANGGA.x) < TANGGA.half + 0.15) return Math.ceil(((TANGGA.z1 - z) / 0.3) - 1e-6) * 0.2;
  let y = 0;
  for (const b of BARIS) if (z > b.z - 0.62) y = b.y;
  if (z > BARIS[BARIS.length - 1].z + 0.62) y = LANTAI_BELAKANG;
  return y;
}

/** Boleh berdiri di (x, z)? terbuka = tirai sudah dibuka. */
export function boleh(x, z, terbuka) {
  const r = 0.28;
  if (Math.abs(x) > RUANG.x - r - 0.1 || z > RUANG.z1 - r - 0.1) return false;
  if ((x - POT[0]) ** 2 + (z - POT[2]) ** 2 < 0.36 ** 2) return false;
  for (const t of TIANG) if ((x - t.x) ** 2 + (z - t.z) ** 2 < (t.r + r) ** 2) return false;
  if (z < PANGGUNG.depan + r) {
    const ax = Math.abs(x);
    // Naik turun hanya lewat tangga; di atas panggung tetap di dalam bukaan.
    if (z > PANGGUNG.depan - r) return Math.abs(ax - TANGGA.x) < TANGGA.half - 0.12;
    if (!terbuka) return z > PANGGUNG.tirai + 0.35 && ax < PANGGUNG.x - r;
    return z > PANGGUNG.belakang + 0.9 && ax < PANGGUNG.bukaan - r;
  }
  if (z < TANGGA.z1 + r && Math.abs(Math.abs(x) - TANGGA.x) > TANGGA.half - 0.12 && Math.abs(Math.abs(x) - TANGGA.x) < TANGGA.half + r) return false;
  // Barisan kursi: hanya lorong tengah dan samping.
  for (const b of BARIS) if (z > b.z - 0.34 && z < b.z + 0.42 && Math.abs(x) > LORONG - 0.05 && Math.abs(x) < 5.25) return false;
  return true;
}

/** Langkah dari (x, z) ke (nx, nz), menyusuri dinding bila tertahan. */
export function gerak(nx, nz, x, z, terbuka) {
  if (boleh(nx, nz, terbuka)) return [nx, nz];
  if (boleh(nx, z, terbuka)) return [nx, z];
  if (boleh(x, nz, terbuka)) return [x, nz];
  return [x, z];
}

// ------------------------------------------------------------ urutan malam debut

/** Detik sejak duduk. */
export const WAKTU = { padam: 2.4, tirai: 6.5, buka: 4.2, sorot: 9.4, stick: 11.5, selesai: 21 };
export const CERITA = [
  [2.8, '16 Desember 2018'],
  [6.6, 'Malam debut teater pertama Eli, di setlist “Theater no Megami”.'],
  [12, 'Aslinya di Teater JKT48, fX Sudirman, Jakarta. Ruang ini bukan tiruannya, cuma tempat untuk mengingatnya.'],
  [17, 'Satu titik di tengah dibiarkan terang.'],
];
const s01 = (t, a, d) => {
  const k = Math.min(1, Math.max(0, (t - a) / d));
  return k * k * (3 - 2 * k);
};
/** Keadaan lampu pada detik t: t < 0 = belum mulai. */
export function adegan(t) {
  if (t < 0) return { lampu: 1, tirai: 0, sorot: 0, stick: 0 };
  return {
    lampu: 1 - 0.93 * s01(t, 0.6, WAKTU.padam),
    tirai: s01(t, WAKTU.tirai, WAKTU.buka),
    sorot: s01(t, WAKTU.sorot, 1.6),
    stick: s01(t, WAKTU.stick, 3.5),
  };
}
export const teksCerita = (t) => CERITA.reduce((s, [a, k]) => (t >= a ? k : s), null);

// ------------------------------------------------------------ benda yang bisa disentuh

/** Lentera samping (di bawah balkon), lalu dua lingkaran lentera di langit-langit. */
export const LENTERA = [
  ...[-1.1, 0.35, 1.7, 3.1, 4.6, 5.9, 7.1].flatMap((z) => [-1, 1].map((s) => [s * 5.4, 3.12, z])),
  ...[0.5, 4].flatMap((z) => Array.from({ length: 6 }, (_, k) => [Math.sin((k * Math.PI) / 3) * 1.5, RUANG.tinggi - 0.46, z + Math.cos((k * Math.PI) / 3) * 1.5])),
];
/** Bunga kayu di kiri kanan panggung (mesh PanggungTeater), diputar di porosnya. */
export const BUNGA = [-1, 1].map((s) => ({
  id: `bunga-${s}`,
  gerak: 'putarZ',
  kotak: [s * 5.85 - 0.64, 2.86, -2.99, s * 5.85 + 0.64, 4.14, -2.85],
  poros: [s * 5.85, 3.5, -2.98],
  hit: [1.2, 1.2, 0.2],
  jangkau: 9,
  ...(s > 0 ? { kelopak: 'bunga' } : {}),
}));
/** Lampu sorot di rel (mesh RuangTeater). */
export const SOROT = Array.from({ length: 7 }, (_, i) => {
  const x = -3.9 + i * 1.3;
  return { id: `sorot-${i}`, gerak: 'geleng', kotak: [x - 0.24, 5.08, -1, x + 0.24, 5.59, -0.35], poros: [x, 5.36, -0.66], hit: [0.5, 0.6, 0.6], jangkau: 10, ...(i === 1 ? { kelopak: 'sorot' } : {}) };
});
export const LENTERA_SENTUH = LENTERA.map(([x, y, z], i) => ({ id: `lentera-${i}`, poros: [x, y, z], pusat: [x, y - 0.38, z], hit: [0.42, 0.6, 0.42], jangkau: 7, ...(i === 4 ? { kelopak: 'lentera' } : {}) }));
export const TIRAI_SENTUH = [-1, 1].map((s) => ({ id: `tirai-${s}`, poros: [s * 4.25, 2.9, PANGGUNG.tirai], hit: [0.95, 3.8, 0.4], jangkau: 11, ...(s < 0 ? { kelopak: 'tirai' } : {}) }));
/** Penonton di kursi ke-i; satu di antaranya menyimpan kelopak. */
export const penontonSentuh = (isi) => isi.map((i, n) => ({ id: `orang-${i}`, poros: [KURSI[i].x, KURSI[i].y + 1.0, KURSI[i].z], hit: [0.5, 0.75, 0.45], jangkau: 4.5, ...(n === 3 ? { kelopak: 'penonton' } : {}) }));
