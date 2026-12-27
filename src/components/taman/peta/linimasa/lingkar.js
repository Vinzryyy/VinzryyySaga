/**
 * Jalan Lingkar: satu jalan satu arah yang mengelilingi Pulau Bandung. Dari
 * bundaran Gedung Sate ke utara danau, pantai timur, kaki bukit teh, stasiun
 * kereta cepat, Kampung Warni, lalu kembali ke bundaran. Semua kendaraan lewat
 * sini (lapangan.js), jadi tidak ada yang hanya memutari bundaran.
 *
 * Modul murni tanpa impor dari bandung.js (bandung.js yang memakainya), di
 * bingkai lokal pulau yang sama.
 */
import { bebasPasar } from './tempatMuter';

const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Lapangan di depan Gedung Sate: jalan melingkar (sumbu a, b; lebar 2 x half), trotoar di kedua sisinya. */
export const LAPANGAN = { x: 9.1, z: -2.65, a: 2.6, b: 2.45, half: 0.42, trotoar: 0.28, paving: 1.28, kolam: 0.72 };
/** Titik di jalan melingkar pada sudut t, digeser d ke luar. */
export const titikLingkar = (t, d = 0) => [LAPANGAN.x + Math.cos(t) * (LAPANGAN.a + d), LAPANGAN.z + Math.sin(t) * (LAPANGAN.b + d)];
/** Jarak bertanda ke sumbu jalan melingkar; negatif di dalam. */
export const jarakLingkar = (x, z) => (Math.hypot((x - LAPANGAN.x) / LAPANGAN.a, (z - LAPANGAN.z) / LAPANGAN.b) - 1) * ((LAPANGAN.a + LAPANGAN.b) / 2);

/** Sudut masuk dan keluar bundaran. */
export const [MASUK, KELUAR] = [1.95, 4.45];
const CTRL = [
  ...Array.from({ length: 14 }, (_, i) => titikLingkar(MASUK + ((KELUAR - MASUK) * i) / 13)),
  // Utara Gedung Sate dan danau.
  [10.2, -5.25], [12.4, -5.75], [15, -6.2], [18, -6.95], [21.3, -7.65], [24.8, -7.55], [27.9, -6.2], [29.9, -3.6],
  // Pantai timur.
  [30.7, 0], [30.3, 4], [31.1, 8.5], [32, 13], [32.2, 17.8], [32, 22.5], [30.9, 27], [28.2, 31],
  // Kaki bukit teh.
  [24, 33.7], [18.6, 34.3], [13.2, 34], [8.7, 32], [6, 28.6], [5.5, 25.2], [6.9, 22.95],
  // Stasiun kereta cepat, Kampung Warni, dan kembali.
  [9.8, 22.4], [12.6, 22], [14.5, 20.5], [14.6, 18.2], [13.4, 15.8], [11.8, 13.6], [11.05, 11], [10.7, 8], [11, 5.4], [10.95, 3.2], [10.45, 1.2], [9.5, 0.15],
];

/** Titik jalan berjarak rata: { x, z, ux, uz, s, k }; k = lengkung (1 / jari-jari). */
export const JALUR = (() => {
  const n = CTRL.length;
  const kasar = [];
  const cm = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n; i++) {
    const [p, q, r, o] = [CTRL[(i + n - 1) % n], CTRL[i], CTRL[(i + 1) % n], CTRL[(i + 2) % n]];
    for (let k = 0; k < 40; k++) kasar.push([cm(p[0], q[0], r[0], o[0], k / 40), cm(p[1], q[1], r[1], o[1], k / 40)]);
  }
  const jauh = [0];
  kasar.forEach((p, i) => jauh.push(jauh[i] + Math.hypot(p[0] - kasar[(i + 1) % kasar.length][0], p[1] - kasar[(i + 1) % kasar.length][1])));
  const L = jauh.at(-1);
  const N = Math.round(L / 0.16);
  const out = [];
  for (let i = 0, j = 0; i < N; i++) {
    const s = (L * i) / N;
    while (jauh[j + 1] < s) j++;
    const f = (s - jauh[j]) / (jauh[j + 1] - jauh[j]);
    const [a, b] = [kasar[j], kasar[(j + 1) % kasar.length]];
    out.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, s });
  }
  out.forEach((p, i) => {
    const [a, b] = [out[(i + N - 2) % N], out[(i + 2) % N]];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    p.ux = (b.x - a.x) / l;
    p.uz = (b.z - a.z) / l;
  });
  out.forEach((p, i) => {
    const [a, b] = [out[(i + N - 3) % N], out[(i + 3) % N]];
    p.k = (a.ux * b.uz - a.uz * b.ux) / ((6 * L) / N);
  });
  out.panjang = L;
  return out;
})();
export const PANJANG = JALUR.panjang;
export const JALAN_HALF = 0.46;
const LANGKAH = PANJANG / JALUR.length;

/** Jarak maju dari s0 ke s1 (0 .. PANJANG). */
export const maju = (s0, s1) => (((s1 - s0) % PANJANG) + PANJANG) % PANJANG;

// Petak 1 x 1: titik jalan di sekitarnya, supaya jarak ke jalan murah dihitung.
const PETAK = new Map();
JALUR.forEach((p, i) => {
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    const k = (Math.floor(p.x) + a) * 1000 + Math.floor(p.z) + b;
    if (!PETAK.has(k)) PETAK.set(k, []);
    PETAK.get(k).push(i);
  }
});
/** Titik jalan terdekat: { d, i }; d Infinity kalau lebih dari ±2 jauhnya. */
export function dekatJalur(x, z) {
  let d = Infinity;
  let i = -1;
  for (const k of PETAK.get(Math.floor(x) * 1000 + Math.floor(z)) ?? []) {
    const q = Math.hypot(JALUR[k].x - x, JALUR[k].z - z);
    if (q < d) {
      d = q;
      i = k;
    }
  }
  return { d, i };
}
export const jarakRaya = (x, z) => dekatJalur(x, z).d;
export const diRaya = (x, z) => jarakRaya(x, z) < JALAN_HALF + 0.04;

/** Tinggi aspal: sejajar aspal bundaran, naik sedikit saat melintasi trotoarnya. */
export const tinggiRaya = (x, z) => {
  const d = jarakLingkar(x, z);
  return 0.047 + 0.05 * sm(0.36, 0.44, d) * (1 - sm(0.72, 1.3, d));
};

/** Letak pada jarak s, digeser d ke kiri (+) atau kanan (-) arah laju; moncong model menghadap +x. */
export function letakRaya(s, d = 0) {
  const u = maju(0, s) / LANGKAH;
  const i = Math.floor(u) % JALUR.length;
  const f = u - Math.floor(u);
  const [a, b] = [JALUR[i], JALUR[(i + 1) % JALUR.length]];
  const x = a.x + (b.x - a.x) * f;
  const z = a.z + (b.z - a.z) * f;
  const ux = a.ux + (b.ux - a.ux) * f;
  const uz = a.uz + (b.uz - a.uz) * f;
  return { x: x + uz * d, z: z - ux * d, yaw: Math.atan2(-uz, ux), k: a.k + (b.k - a.k) * f };
}

const sDari = (x, z) => JALUR[dekatJalur(x, z).i].s;
/** Halte menyusuri jalan; `d` = sisi tempat menunggunya. */
export const HALTE = [
  { id: 'kain', nama: 'Pasar Kain', x: 16.2, z: -6.5, d: -1 },
  { id: 'danau', nama: 'Danau Kembang', x: 22.6, z: -7.7, d: -1 },
  { id: 'pantai', nama: 'Pantai Timur', x: 30.4, z: 5.2, d: 1 },
  { id: 'sarapan', nama: 'Pojok Sarapan', x: 32.1, z: 20, d: -1 },
  { id: 'teh', nama: 'Bukit Teh', x: 19.8, z: 34.2, d: -1 },
  // Belum bernama sampai pengunjung menamainya (muter.js).
  { id: 'kosong', nama: 'Tanpa Nama', x: 5.8, z: 27.6, d: 1, tutup: true },
  { id: 'cepat', nama: 'Stasiun Kereta Cepat', x: 11.4, z: 22.3, d: 1 },
  { id: 'kampung', nama: 'Kampung Warni', x: 10.75, z: 8.3, d: -1 },
  { id: 'sate', nama: 'Gedung Sate', x: 11.02, z: 4.1, d: -1 },
].map((h) => {
  const s = sDari(h.x, h.z);
  const p = letakRaya(s);
  const t = letakRaya(s, h.d * 1.12);
  // Peneduhnya menghadap jalan.
  return { ...h, s, x: p.x, z: p.z, teduh: { x: t.x, z: t.z, r: Math.atan2(p.x - t.x, p.z - t.z) }, tunggu: letakRaya(s, h.d * 0.74) };
});
/** Penyeberangan: di mulut Jalan Braga, dan tempat jalan setapak memotong jalan ini. */
export const ZEBRA = [titikLingkar(Math.PI), [14.55, 19.7], [9.75, 22.4], [12.9, 21.85], [11.05, 10.2]].map(([x, z]) => sDari(x, z));

/** Tanah tambahan di timur (dipakai timurInset) dan di selatan (selatanInset): [x, z, r]. */
export const TANAH_TIMUR = [
  [16.4, -5.7, 2.75], [19.4, -6, 3.1], [23.6, -6, 3.7], [27.6, -3.6, 4.6], [29.6, 1.4, 4.8], [30, 6.4, 5], [30.4, 11.6, 5.2], [30.6, 16.6, 5.2],
  [25.8, 8, 4.6], [25.6, 13.6, 4.8], [24.4, 18, 4.2], [11.6, 6, 3.4], [11.5, 10, 3.5], [12.9, 13.8, 2.5], [20.6, 16.8, 2.6], [13.7, -5.55, 2.35],
];
export const TANAH_SELATAN = [
  [30, 21.6, 5], [28.6, 26.6, 5.2], [25.4, 31, 5.4], [19, 32.4, 4.9], [13, 32, 4.8], [8.9, 29.6, 4.9], [7.2, 25.6, 4.2],
];
/** Bangku menghadap laut di pantai timur dan selatan (bingkai sama dengan bangku lain di pulau). */
export const BANGKU_RAYA = [
  { id: 'duduk-pantai', x: 33.1, z: 4.2, r: -Math.PI / 2 },
  { id: 'duduk-pantai-b', x: 34.1, z: 14.2, r: -Math.PI / 2 },
  { id: 'duduk-ujung', x: 16.2, z: 35.6, r: Math.PI },
  // Taman barat di ujung Asia Afrika, dan padang di belakang gunung.
  { id: 'duduk-tepi', x: -7.75, z: -1.75, r: Math.PI / 2 },
  { id: 'duduk-tepi-b', x: -7.75, z: -3.9, r: Math.PI / 2 },
  { id: 'duduk-belakang', x: 0.4, z: 9.0, r: Math.PI },
];
/** Lampu jalan berselang-seling di kedua sisi. */
export const LAMPU_RAYA = (() => {
  const out = [];
  for (let s = 9.5, i = 0; s < PANJANG - 5; s += 5.4, i++) {
    const p = letakRaya(s, i % 2 ? 0.78 : -0.78);
    if (HALTE.some((h) => Math.min(maju(h.s, s), maju(s, h.s)) < 1.5) || ZEBRA.some((z) => Math.min(maju(z, s), maju(s, z)) < 0.9)) continue;
    out.push([p.x, p.z]);
  }
  return out;
})();
/** Pohon peneduh jalan, jarang supaya lautnya tetap terlihat: [jenis, x, z, skala]. */
export const POHON_RAYA = (() => {
  const out = [];
  for (let s = 11, i = 0; s < PANJANG - 8; s += 3.1, i++) {
    const q = letakRaya(s);
    const n = q.z < -4 ? ['PohonHijau', 'PohonHijau', 'PohonUngu'][i % 3] : q.x > 26 ? 'PohonHijau' : q.z > 26 ? ['PinusA', 'PinusB'][i % 2] : ['PohonUngu', 'PohonHijau'][i % 2];
    const p = letakRaya(s, (i % 2 ? 1 : -1) * (1.5 + 0.35 * Math.sin(i * 2.3)));
    if (HALTE.some((h) => Math.hypot(h.teduh.x - p.x, h.teduh.z - p.z) < 2)) continue; // halte tidak terjepit
    if (!bebasPasar(p.x, p.z, 0.7)) continue;
    out.push([n, p.x, p.z, (n === 'PohonHijau' ? 1.4 : 1.1) + 0.15 * Math.sin(i * 1.7)]);
  }
  return out;
})();
/** Bebas dari jalan lingkar dan perabotnya, untuk tanaman berjari-jari r. */
export const bebasRaya = (x, z, r = 0) =>
  jarakRaya(x, z) > JALAN_HALF + 0.1 + r &&
  bebasPasar(x, z, r) &&
  HALTE.every((h) => Math.hypot(h.teduh.x - x, h.teduh.z - z) > 0.75 + r) &&
  BANGKU_RAYA.every((b) => Math.hypot(b.x - x, b.z - z) > 0.55 + r) &&
  LAMPU_RAYA.every((b) => Math.hypot(b[0] - x, b[1] - z) > 0.2 + r);
