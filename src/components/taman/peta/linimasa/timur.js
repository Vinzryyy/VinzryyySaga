/**
 * Bandung Timur: perluasan Pulau Bandung di belakang Gedung Sate. Jalan
 * rindang ala Dago, danau dengan pasar apung ala Lembang, dan padang di
 * selatannya dengan kebun stroberi, kampung warna-warni, dan menara pandang di
 * hutan pinus; jalannya melingkar kembali ke lapangan, tidak pernah buntu.
 *
 * Modul murni tanpa impor dari bandung.js (bandung.js yang memakainya), di
 * bingkai lokal pulau yang sama. Tanahnya dibuat dari angka di sini
 * (PulauBandungTimur.jsx); tanah lama dari Blender tidak berubah.
 */
import { makeRng } from '../../kit/rng';
import { BANGKU_RAYA, POHON_RAYA, TANAH_TIMUR, bebasRaya, jarakRaya } from './lingkar';
import { bebasPasar } from './tempatMuter';

const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const smax = (a, b, k) => {
  const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (a - b)) / k));
  return b + (a - b) * h + k * h * (1 - h);
};

// ------------------------------------------------------------ bentuk tanah

const BULAT = [
  [16.4, 0, 5],
  [22.7, -2.6, 5.6],
  [20.4, 4.1, 5],
  [17.2, 6.2, 5.2],
  [15.6, 12.2, 4.6],
  [19.2, 9.6, 3.9],
  ...TANAH_TIMUR,
];
/** Pusat bagian timur: untuk mesh tanah dan jarak muat. */
export const TIMUR = { x: 18.6, z: 5.5 };
/** Jarak ke tepi dataran timur; positif di dalam. */
export function timurInset(x, z) {
  if (x < 7.5 || z > 24) return -9;
  let d = -99;
  for (const [cx, cz, r] of BULAT) d = smax(d, r - Math.hypot(x - cx, z - cz), 1.2);
  return d + 0.16 * Math.sin(x * 1.1 + z * 0.7) + 0.1 * Math.sin(z * 1.9 - x * 0.8);
}

/** Danau Kembang (nama karangan). */
export const DANAU = { x: 22.9, z: -2.7, a: 3.1, b: 2.5 };
export const AIR_DANAU = -0.07;
/** Jarak ke tepi air; negatif di dalam danau. */
export function jarakDanau(x, z) {
  const dx = (x - DANAU.x) / DANAU.a;
  const dz = (z - DANAU.z) / DANAU.b;
  const a = Math.atan2(dz, dx);
  return (Math.hypot(dx, dz) - 1) * 2.75 + 0.13 * Math.sin(3 * a + 1) + 0.08 * Math.sin(5 * a + 2.4);
}
/** Cekungan danau (0 di dataran). */
export const timurH = (x, z) => (x < 18 ? 0 : -0.36 * (1 - sm(-0.55, 0.04, jarakDanau(x, z))));

// ------------------------------------------------------------ dermaga kayu

export const DERMAGA_Y = 0.07;
/** Dek dermaga: [x0, x1, z0, z1]. Cukup lebar untuk berpapasan dengan warga yang berhenti. */
export const DERMAGA_DANAU = [
  [19.25, 26.55, -3.3, -2.1],
  [22.0, 23.8, -3.8, -1.6],
  [22.48, 23.32, -1.85, 0.3],
];
export const diDermaga = (x, z, pad = 0) => DERMAGA_DANAU.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad);

// ------------------------------------------------------------ jalan

/** Titik halus berjarak ±0,14 melewati titik kendali, dengan arah (ux, uz) dan jarak tempuh s. */
export function halus(P) {
  const raw = [];
  const cm = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) {
    const [p0, p1, p2, p3] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    const n = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.14));
    for (let k = 0; k < n; k++) raw.push([cm(p0[0], p1[0], p2[0], p3[0], k / n), cm(p0[1], p1[1], p2[1], p3[1], k / n)]);
  }
  raw.push(P.at(-1));
  let s = 0;
  return raw.map(([x, z], i) => {
    const a = raw[Math.max(0, i - 1)];
    const b = raw[Math.min(raw.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (i) s += Math.hypot(x - raw[i - 1][0], z - raw[i - 1][1]);
    return { x, z, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, s };
  });
}
/** Jalan rindang: dari lapangan, lewat sisi Gedung Sate, sampai ujung timur. */
export const RINDANG = halus([[11.95, -0.3], [13.2, 0.02], [15, 0.4], [17, 0.65], [19, 0.95], [21, 1.3], [23, 1.9], [24.6, 2.9]]);
export const RINDANG_HALF = 0.56;
/** Jalan setapak tanah: ke dermaga barat, tepi timur danau, dermaga selatan, dan padang selatan kembali ke awal jalan rindang. */
export const SETAPAK = [
  halus([[18.3, 0.9], [18.45, -0.6], [18.6, -1.9], [18.95, -2.6], [19.65, -2.7]]),
  halus([[26.15, -2.7], [26.7, -1.9], [26.5, -0.3], [25.7, 1.3], [24.6, 2.8]]),
  halus([[22.9, 0.2], [22.9, 1.75]]),
  halus([[24.5, 2.8], [24.0, 4.9], [22.6, 6.7], [20.4, 8.3], [17.6, 8.8], [15.3, 7.2], [14.8, 5.0], [14.7, 3.4], [14.0, 1.9], [13.3, 0.4]]),
  halus([[15.3, 7.2], [13.9, 8.5], [13.0, 9.5], [12.95, 10.3]]),
  halus([[17.5, 14.5], [18.4, 14.4], [19.1, 13.0], [19.1, 10.4], [19.2, 9.2], [19.45, 8.5]]),
];
/** Gang kampung: lurus dari gapura ke hutan pinus. */
export const GANG = halus([[12.9, 10.25], [15.25, 12.425], [17.6, 14.6]]);
export const SETAPAK_HALF = 0.3;
const jarakKe = (P, x, z) => {
  let d = Infinity;
  for (const p of P) d = Math.min(d, Math.hypot(p.x - x, p.z - z));
  return d;
};
const diKotak = (x, z) => x > 11 && x < 28 && z > -4 && z < 17.5;
export const jarakRindang = (x, z) => (diKotak(x, z) ? Math.min(jarakKe(RINDANG, x, z), jarakKe(GANG, x, z)) : Infinity);
export const jarakSetapak = (x, z) => (diKotak(x, z) ? Math.min(...SETAPAK.map((P) => jarakKe(P, x, z))) : Infinity);
export const diRindang = (x, z) => jarakRindang(x, z) < RINDANG_HALF;

/** Titik di sisi jalan rindang: `d` ke kiri (+) atau kanan (−) arah timur, pada jarak s. */
export function sisiRindang(s, d) {
  const p = RINDANG.find((q) => q.s >= s) ?? RINDANG.at(-1);
  return [p.x + p.uz * d, p.z - p.ux * d, Math.atan2(p.ux, p.uz)];
}
const PANJANG = RINDANG.at(-1).s;

// ------------------------------------------------------------ kampung, menara, stroberi

const [GX, GZ] = [15.25, 12.425];
const GL = Math.hypot(4.7, 4.35);
const [GUX, GUZ] = [4.7 / GL, 4.35 / GL];
/** Titik di gang: `s` menyusuri (0 di tengah, + ke arah hutan), `d` ke samping (+ = sisi laut). */
export const gangDi = (s, d) => [GX + GUX * s - GUZ * d, GZ + GUZ * s + GUX * d];
const ARAH_GANG = Math.atan2(GUX, GUZ);
/** Rumah warna-warni di kedua sisi gang: +z model menghadap gang. */
export const RUMAH = ['A', 'B', 'C', 'D', 'E', 'F', 'A', 'B'].map((m, i) => {
  const d = i < 4 ? 1.3 : -1.3;
  const [x, z] = gangDi((i % 4) * 1.32 - 1.98, d);
  return { model: `Rumah${m}`, x, z, r: ARAH_GANG + (d > 0 ? Math.PI / 2 : -Math.PI / 2) - Math.PI };
});
/** Kaca jendela rumah (bingkai model): [x, y, lebar, tinggi]. */
export const JENDELA = [[0.26, 0.56, 0.32, 0.38], [-0.26, 1.46, 0.28, 0.4], [0.26, 1.46, 0.28, 0.4]];
export const JEMURAN = [-1.32, 0, 1.32].map((s, i) => { const [x, z] = gangDi(s, 0); return { x, z, y: 1.72 + 0.06 * (i % 2), r: ARAH_GANG + (i % 2 ? Math.PI : 0) }; });
export const GAPURA = (() => { const [x, z] = gangDi(-3.05, 0); return { x, z, r: ARAH_GANG }; })();
/** Menara pandang: dek setinggi y, setengah lebar a; tangganya turun ke utara sepanjang `run`. */
export const MENARA_P = { x: 20.4, z: 12, y: 1.9, a: 0.75, run: 2.7 };
/** Tinggi pijakan di tangga dan dek menara, atau null di luarnya. */
export function menaraY(x, z) {
  const dx = Math.abs(x - MENARA_P.x);
  const dz = z - MENARA_P.z;
  const { a, run, y } = MENARA_P;
  if (dx < a && Math.abs(dz) < a) return y;
  if (dx < 0.5 && dz <= -a && dz > -a - run) return y * (1 + (dz + a) / run);
  return null;
}
/** true: di tangga atau dek; false: terhalang menaranya; null: bukan urusan menara. */
export function menaraPijak(x, z) {
  const dx = Math.abs(x - MENARA_P.x);
  const dz = z - MENARA_P.z;
  const { a, run } = MENARA_P;
  if ((dx < 0.5 && Math.abs(dz) < 0.5) || (dx < 0.27 && dz < -0.4 && dz > -a - run - 0.1)) return true;
  if ((dx < a + 0.25 && Math.abs(dz) < a + 0.25) || (dx < 0.68 && dz < 0 && dz > -a - run + 0.3)) return false;
  return null;
}
/** Bedeng stroberi, memanjang ke x. */
export const BEDENG = [4.5, 5.6, 6.7].flatMap((z) => [17.45, 19.8].map((x) => ({ x, z })));
export const PAPAN_STROBERI = { x: 18.62, z: 7.55, r: Math.PI };
/** Buah tiap bedeng: [x, y, z, putaran, skala] (lokal pulau). */
export const STROBERI = BEDENG.map((b, i) => Array.from({ length: 10 }, (_, k) => {
  const h = Math.sin(i * 12.9 + k * 78.2) * 43758.5;
  const f = h - Math.floor(h);
  return [b.x - 0.88 + 0.195 * k, 0.175 + 0.03 * f, b.z + (k % 2 ? 1 : -1) * (0.15 + 0.05 * f), f * 6.28, 0.85 + 0.35 * f];
}));
export const STROBERI_TUMBUH = 45; // detik sampai buah yang dipetik matang lagi

// ------------------------------------------------------------ letak benda

/** Perahu tertambat di dermaga; bingkai model: haluan ke +x sesudah diputar r + π. */
export const PERAHU = [
  { id: 'buah', model: 'PerahuBuah', x: 21.1, z: -3.73, r: 0 },
  { id: 'jajan', model: 'PerahuJajan', x: 24.7, z: -3.73, r: Math.PI },
  { id: 'bunga', model: 'PerahuBunga', x: 21.1, z: -1.67, r: Math.PI },
];
/** Lampion yang tergantung di atap perahu (0,05 dari tengah model, setinggi 0,83). */
export const LAMPION_PERAHU = PERAHU.map((p) => [p.x - 0.05 * Math.cos(p.r), AIR_DANAU + 0.83, p.z]);
export const PERAHU_KOSONG = [{ x: 24.7, z: -1.67, r: 0.06 }, { x: 23.3, z: -4.55, r: 2.95 }];
export const KIOS = { x: 16.6, z: -0.86, r: Math.PI };
export const PAPAN_DANAU = { x: 19.45, z: -1.05, r: Math.PI + 0.35 };
/** Bangku: [x, z, r] (bingkai benda, sama dengan bangku lain di pulau). */
export const BANGKU_TIMUR = [
  { id: 'duduk-rindang', ...bangkuDi(5.2, -1.0) },
  { id: 'duduk-rindang-b', ...bangkuDi(9.6, 1.0) },
  { id: 'duduk-danau', x: 26.2, z: -4.55, r: Math.PI / 2 - 0.35 },
  { id: 'duduk-laut', x: 16.2, z: 15.6, r: Math.PI },
];
function bangkuDi(s, d) {
  const [x, z] = sisiRindang(s, d);
  const p = RINDANG.find((q) => q.s >= s);
  // Menghadap jalannya. Dudukan model menghadap +z, dan benda diputar r + π.
  return { x, z, r: Math.atan2(p.x - x, p.z - z) - Math.PI };
}
export const LAMPU_RINDANG = [2.6, 5.4, 10.6, 12.1].map((s, i) => sisiRindang(s, i % 2 ? 0.78 : -0.78));
/** Lentera di tiang sudut dermaga: [x, y, z] nyalanya. */
export const LENTERA_DANAU = [[19.62, 0.72, -3.24], [22.06, 0.72, -3.74], [23.74, 0.72, -3.74], [23.74, 0.72, -1.66], [26.18, 0.72, -2.16], [22.54, 0.72, 0.18]];
/** Jalur renang bebek: pusat, jari-jari, laju, jumlah. */
export const BEBEK = [
  { x: 21.7, z: -4.5, r: 0.28, laju: 0.5, a: 0 },
  { x: 21.7, z: -4.5, r: 0.28, laju: 0.5, a: -0.75, k: 0.72 },
  { x: 21.7, z: -4.5, r: 0.28, laju: 0.5, a: -1.35, k: 0.66 },
  { x: 24.4, z: -0.95, r: 0.3, laju: -0.42, a: 2, k: 0.92 },
];

const bebas = (x, z, r) =>
  Math.hypot(x - KIOS.x, z - KIOS.z) > 1.15 + r &&
  Math.hypot(x - PAPAN_DANAU.x, z - PAPAN_DANAU.z) > 0.75 + r &&
  BANGKU_TIMUR.every((b) => Math.hypot(b.x - x, b.z - z) > 0.55 + r) &&
  LAMPU_RINDANG.every((b) => Math.hypot(b[0] - x, b[1] - z) > 0.2 + r) &&
  RUMAH.every((b) => Math.hypot(b.x - x, b.z - z) > 0.86 + r) &&
  BEDENG.every((b) => Math.abs(b.x - x) > 1.08 + r || Math.abs(b.z - z) > 0.3 + r) &&
  Math.hypot(x - PAPAN_STROBERI.x, z - PAPAN_STROBERI.z) > 0.3 + r &&
  Math.hypot(x - GAPURA.x, z - GAPURA.z) > 0.95 + r &&
  menaraPijak(x, z) === null &&
  !diDermaga(x, z, 0.15 + r);
/** Di tanah timur yang tidak tertutup tanah lama: `lama` = jarak ke tepi dataran lama. */
export const layakTanam = (x, z, r = 0) => timurInset(x, z) > 0.35 + r && jarakDanau(x, z) > 0.12 + r && jarakRindang(x, z) > RINDANG_HALF + 0.06 + r && jarakSetapak(x, z) > SETAPAK_HALF + r && bebas(x, z, r) && bebasRaya(x, z, r);

/** Pohon berjarak: [jenis, x, z, skala]. */
const POHON = [
  // Tepi danau.
  ['PohonHijau', 19.3, -4.3, 1.38], ['PohonHijau', 21.2, -6.2, 1.44], ['PohonMerah', 23.4, -6.6, 1.05], ['PohonHijau', 25.9, -5.5, 1.31], ['PohonHijau', 24.6, 0.75, 1.0],
  ['PohonUngu', 17.3, -3.2, 1], ['PohonHijau', 15.6, -3.3, 1.15],
  // Padang selatan.
  ['PinusB', 17.0, 10.0, 1.3], ['PinusA', 18.0, 11.3, 1.25], ['PinusA', 13.6, 6.7, 1.25], ['PinusB', 13.2, 5.1, 1.15], ['PinusA', 23.6, 7.3, 1.35], ['PinusB', 24.6, 5.8, 1.3], ['PinusB', 22.2, 9.2, 1.4], ['PinusA', 22.0, 10.5, 1.3], ['PinusB', 21.9, 11.9, 1.05], ['PinusA', 18.4, 15.4, 1.3],
  // Padang timur, berjauhan.
  ['PohonHijau', 26.6, 4.6, 1.5], ['PohonHijau', 27.4, 11.2, 1.5], ['PohonHijau', 25.4, 15.4, 1.45], ['PohonHijau', 28.8, 15.8, 1.5], ['PohonHijau', 33.4, 9.6, 1.3],
  ['PohonUngu', 12.2, 13.9, 1.15], ['PohonHijau', 14.0, 15.4, 1.44], ['PohonHijau', 21.6, 4.2, 1.31], ['PohonHijau', 17.4, 3.5, 1.25], ['PohonUngu', 16.0, 5.0, 1],
  ...POHON_RAYA.filter(([, x, z]) => z < 19.5),
].filter(([, x, z]) => jarakRaya(x, z) > 0.95 && bebasPasar(x, z, 0.5) && timurInset(x, z) > 0.6 && jarakDanau(x, z) > 0.3 && jarakSetapak(x, z) > 0.55 && jarakRindang(x, z) > 0.85 && BANGKU_RAYA.every((b) => Math.hypot(b.x - x, b.z - z) > 0.9));
/** Pohon peneduh di kedua sisi jalan. */
export const PENEDUH = (() => {
  const out = [];
  for (let i = 0, s = 1.9; s < PANJANG - 0.2; i++, s += 0.68) {
    const d = i % 2 ? 1.14 : -1.14;
    const [x, z] = sisiRindang(s, d);
    if (bebas(x, z, 0.12) && jarakSetapak(x, z) > 0.5 && jarakDanau(x, z) > 0.4 && Math.hypot(x - 13.2, z + 2.65) > 2.4) out.push([x, z, 1.32 + 0.16 * Math.sin(i * 2.7)]);
  }
  return out;
})();

/** Tanaman bagian timur, bentuk yang sama dengan bandungPlants. `lama(x, z)`: jarak ke tepi dataran lama. */
export function timurPlants(lite, lama) {
  const rnd = makeRng(4022);
  const spin = () => rnd() * 6.283;
  const out = {};
  const add = (n, v) => (out[n] ??= []).push(v);
  const batang = [];
  for (const [x, z, s] of PENEDUH) {
    add('PohonHijau', [x, -0.02, z, spin(), s]);
    batang.push([x, z]);
  }
  for (const [n, x, z, s] of POHON) {
    add(n, [x, -0.02, z, spin(), s]);
    batang.push([x, z]);
  }
  const luar = (x, z) => lama(x, z) < 0.15; // tanah lama sudah punya rumputnya sendiri
  const jauhPohon = (x, z, d) => batang.every(([a, b]) => Math.hypot(a - x, b - z) > d);
  const acak = () => [8.5 + rnd() * 27.5, -9.5 + rnd() * 31.5];
  for (let i = 0; i < (lite ? 2300 : 7600); i++) {
    const [x, z] = acak();
    if (luar(x, z) && layakTanam(x, z, 0.02)) add(rnd() < 0.5 ? 'RumputA' : 'RumputB', [x, -0.01, z, spin(), 0.8 + rnd() * 0.7]);
  }
  // Bunga: hanyut berkelompok di padang, dan melingkari danau.
  ['BungaR', 'BungaY', 'BungaW', 'BungaV'].forEach((n, q) => {
    for (let i = 0; i < (lite ? 260 : 800); i++) {
      const [x, z] = acak();
      const kelompok = Math.sin(x * 1.7 + q * 1.5) + Math.sin(z * 2.1 + x * 0.5 - q * 1.2);
      if (kelompok > 0.75 && luar(x, z) && layakTanam(x, z, 0.05)) add(n, [x, 0, z, spin(), 0.9 + rnd() * 0.4]);
    }
    for (let i = 0; i < (lite ? 14 : 34); i++) {
      const a = spin();
      const k = 1.13 + rnd() * 0.1;
      const x = DANAU.x + Math.cos(a) * DANAU.a * k;
      const z = DANAU.z + Math.sin(a) * DANAU.b * k;
      if (layakTanam(x, z, 0.02)) add(n, [x, 0, z, spin(), 1 + rnd() * 0.4]);
    }
  });
  for (let i = 0; i < 260; i++) {
    const [x, z] = acak();
    if (luar(x, z) && timurInset(x, z) < 1.5 && layakTanam(x, z, 0.16) && jauhPohon(x, z, 0.5)) add('Semak', [x, -0.03, z, spin(), 0.8 + rnd() * 0.6]);
  }
  // Batu di bibir danau.
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * 6.283 + rnd() * 0.05;
    for (let k = 0.9; k < 1.2; k += 0.01) {
      const x = DANAU.x + Math.cos(a) * DANAU.a * k;
      const z = DANAU.z + Math.sin(a) * DANAU.b * k;
      if (jarakDanau(x, z) < -0.02) continue;
      if (!diDermaga(x, z, 0.12) && rnd() < 0.8) add(['BatuA', 'BatuB', 'BatuB', 'BatuC'][i % 4], [x, i % 4 === 3 ? -0.12 : -0.05, z, spin(), 0.6 + rnd() * 0.55]);
      break;
    }
  }
  return out;
}

export const DANAU_STORY = {
  name: 'Danau Kembang',
  eyebrow: 'Pulau Bandung · Pasar apung',
  longDesc:
    'Di Lembang, sebelah utara Bandung, ada pasar apung: pedagangnya berjualan dari atas perahu, pembelinya berjalan di dermaga kayu.\n\nDi sini ada tiga perahu: buah, jajanan, dan bunga. Dermaganya menyeberangi danau, jadi kamu bisa masuk dari satu sisi dan keluar di sisi lain.\n\nDanaunya karangan, begitu juga namanya. Yang asli jauh lebih ramai.',
  accent: '#8fd0a8',
};
/** Kabar kecil saat perahunya didekati. */
export const KABAR_PERAHU = {
  'perahu-buah': ['Perahu buah', 'Jeruk, apel, dan mangga, baru turun dari kebun.'],
  'perahu-jajan': ['Perahu jajanan', 'Kukusannya baru dibuka. Hangat.'],
  'perahu-bunga': ['Perahu bunga', 'Bunganya dipetik pagi tadi.'],
};
export const KAMPUNG_STORY = {
  name: 'Kampung Warni',
  eyebrow: 'Pulau Bandung · Gang warna-warni',
  longDesc:
    'Di Bandung ada kampung yang rumah-rumahnya dicat berwarna-warni, sampai gangnya sendiri jadi tempat orang datang berjalan-jalan.\n\nGang yang ini pendek saja: delapan rumah, tiga jemuran, dan tetangga yang saling tahu masakan hari ini.\n\nNamanya karangan. Ujung gangnya sampai ke hutan pinus.',
  accent: '#f0bd4a',
};
