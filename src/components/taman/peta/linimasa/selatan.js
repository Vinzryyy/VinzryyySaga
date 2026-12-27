/**
 * Bandung Selatan: dataran tinggi di balik hutan pinus. Padang terbuka untuk
 * bermain layang-layang, tiga bukit kebun teh yang bisa didaki, dan peron
 * kereta cepat di pantai baratnya; jalannya memutar kembali ke peron.
 *
 * Modul murni (bandung.js yang memakainya), di bingkai lokal pulau yang sama
 * dengan timur.js. Tanahnya dibuat dari angka di sini (PulauBandungSelatan.jsx).
 */
import { makeRng } from '../../kit/rng';
import { POHON_RAYA, TANAH_SELATAN, bebasRaya, jarakRaya } from './lingkar';
import { bebasPasar } from './tempatMuter';
import { halus, timurInset } from './timur';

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
  [15.2, 17.8, 3.9],
  [9.6, 22, 4.7],
  [15.6, 24, 6.2],
  [21.9, 21.8, 5.1],
  [21, 27.4, 4.9],
  [13.2, 28.3, 4.4],
  ...TANAH_SELATAN,
];
export const SELATAN = { x: 15.6, z: 23 };
/** Jarak ke tepi dataran selatan; positif di dalam. */
export function selatanInset(x, z) {
  if (z < 13.5 || x < 1.5) return -9;
  let d = -99;
  for (const [cx, cz, r] of BULAT) d = smax(d, r - Math.hypot(x - cx, z - cz), 1.2);
  return d + 0.16 * Math.sin(x * 0.9 + z * 1.2) + 0.1 * Math.sin(z * 1.7 - x * 1.1);
}
/** Bukit teh: tinggi h, jari-jari r. */
export const BUKIT = [
  { x: 20.7, z: 27.3, h: 1.75, r: 4.7 },
  { x: 23.0, z: 21.2, h: 0.95, r: 3.5 },
  { x: 12.7, z: 28.9, h: 1.05, r: 3.7 },
];
/** Tinggi tanah selatan (0 di padang). */
export function selatanH(x, z) {
  const tepi = sm(0, 1.9, selatanInset(x, z));
  let h = 0;
  for (const b of BUKIT) h = Math.max(h, b.h * (1 - sm(0.12 * b.r, b.r, Math.hypot(x - b.x, z - b.z))));
  return h * tepi;
}

// ------------------------------------------------------------ jalan

/** Jalan bata dari hutan pinus ke tangga peron. */
export const JALAN_PERON = halus([[17.6, 14.6], [17.5, 16.0], [16.7, 17.6], [15.2, 19.2], [13.4, 20.6], [11.6, 21.15], [10, 21.1], [8.7, 21.1]]);
export const JALAN_PERON_HALF = 0.5;
/** Jalan tanah: memutar lewat puncak bukit besar, lalu bukit barat, kembali ke peron. */
export const PUTARAN = halus([[15.4, 19.0], [17.4, 20.3], [19.4, 21.7], [20.4, 23.4], [22.0, 24.9], [22.9, 26.8], [22.0, 28.5], [20.7, 27.6], [19.3, 26.6], [17.6, 27.2], [15.6, 28.2], [13.4, 28.4], [11.3, 27.4], [10.0, 25.4], [9.7, 23.2], [9.9, 21.2]]);
/** Jalan pintas menyeberangi padang. */
export const PINTAS = halus([[13.4, 20.7], [14.2, 23.0], [15.6, 25.4], [16.8, 27.35]]);
export const SETAPAK_SELATAN = [PUTARAN, PINTAS];
const jarakKe = (P, x, z) => {
  let d = Infinity;
  for (const p of P) d = Math.min(d, Math.hypot(p.x - x, p.z - z));
  return d;
};
const diKotak = (x, z) => x > 4 && x < 28 && z > 13.8 && z < 34;
export const jarakPeron = (x, z) => (diKotak(x, z) ? jarakKe(JALAN_PERON, x, z) : Infinity);
export const jarakSetapakSelatan = (x, z) => (diKotak(x, z) ? Math.min(...SETAPAK_SELATAN.map((P) => jarakKe(P, x, z))) : Infinity);
export const diPeron = (x, z) => jarakPeron(x, z) < JALAN_PERON_HALF;

// ------------------------------------------------------------ letak benda

/** Peron kereta cepat (cepat.js): pusatnya di sumbu rel, rel sejajar x. */
export const PERON_CEPAT = { x: 8, z: 17.6 };
/** Bangku; bingkai benda sama dengan bangku lain di pulau (menghadap −z saat r = 0). */
export const BANGKU_SELATAN = [
  { id: 'duduk-puncak', x: 21.35, z: 26.75, r: 0.62 },
  { id: 'duduk-padang', x: 16.55, z: 21.55, r: 0.75 },
  { id: 'duduk-bukit', x: 12.6, z: 29.35, r: Math.PI },
];
export const LAMPU_SELATAN = [[16.75, 15.4], [13.0, 19.8], [8.1, 20.3]];
/** Pemain layang-layang di padang. */
export const PADANG = { x: 16.9, z: 23.4, r: 2.1 };

/** [jenis, x, z, skala]. */
const POHON = [
  ['PinusA', 13.0, 16.4, 1.35], ['PinusB', 18.4, 17.7, 1.4], ['PinusA', 19.7, 18.9, 1.3], ['PinusB', 13.1, 18.6, 1.2],
  ['PinusB', 25.3, 23.7, 1.45], ['PinusA', 24.6, 25.3, 1.3], ['PinusA', 24.8, 28.4, 1.4], ['PinusB', 23.5, 30.3, 1.35], ['PinusA', 18.0, 30.0, 1.4], ['PinusB', 16.3, 29.7, 1.25], ['PinusB', 9.6, 29.3, 1.3], ['PinusA', 9.0, 26.4, 1.35],
  ['PohonMerah', 6.6, 23.4, 1.2], ['PohonUngu', 7.8, 25.2, 1.15], ['PohonMerah', 12.3, 22.6, 1.15], ['PohonUngu', 11.0, 23.7, 1.1], ['PohonHijau', 12.4, 25.4, 1.5], ['PohonHijau', 18.4, 19.4, 1.25], ['PohonUngu', 6.2, 21.3, 0.95],
  ...POHON_RAYA.filter(([, , z]) => z >= 19.5),
].filter(([, x, z]) => jarakRaya(x, z) > 0.95 && bebasPasar(x, z, 0.5) && selatanInset(x, z) > 0.6 && jarakPeron(x, z) > 0.9 && jarakSetapakSelatan(x, z) > 0.6);

const bebas = (x, z, r) =>
  BANGKU_SELATAN.every((b) => Math.hypot(b.x - x, b.z - z) > 0.55 + r) &&
  LAMPU_SELATAN.every((b) => Math.hypot(b[0] - x, b[1] - z) > 0.2 + r) &&
  !(z < 21.1 + r && x > 4.4 - r && x < 12.95 + r && (z < 19.7 + r || Math.abs(x - 10) < 0.8 + r)); // peron, rel, dan tangganya
export const layakTanamSelatan = (x, z, r = 0) =>
  selatanInset(x, z) > 0.35 + r && timurInset(x, z) < 0.35 && jarakPeron(x, z) > JALAN_PERON_HALF + 0.06 + r && jarakSetapakSelatan(x, z) > 0.3 + r && bebas(x, z, r) && bebasRaya(x, z, r);

/** Tanaman bagian selatan, bentuk yang sama dengan timurPlants. */
export function selatanPlants(lite) {
  const rnd = makeRng(7318);
  const spin = () => rnd() * 6.283;
  const out = {};
  const add = (n, v) => (out[n] ??= []).push(v);
  for (const [n, x, z, s] of POHON) add(n, [x, selatanH(x, z) - 0.03, z, spin(), s]);
  const jauhPohon = (x, z, d) => POHON.every(([, a, b]) => Math.hypot(a - x, b - z) > d);
  // Baris teh melingkari tiap bukit; puncaknya dibiarkan rumput untuk duduk.
  for (const [q, b] of BUKIT.entries()) {
    for (let r = q ? 0.9 : 1.5; r < b.r * 0.93; r += 0.56) {
      const n = Math.round((r * 6.283) / (lite ? 0.25 : 0.2));
      const geser = spin();
      for (let i = 0; i < n; i++) {
        const a = geser + (i / n) * 6.283;
        const x = b.x + Math.cos(a) * r;
        const z = b.z + Math.sin(a) * r;
        if (selatanH(x, z) < 0.09 || !layakTanamSelatan(x, z, 0.14) || !jauhPohon(x, z, 0.5)) continue;
        if (BUKIT.some((c, k) => k < q && Math.hypot(c.x - x, c.z - z) < c.r * 0.95)) continue;
        add(rnd() < 0.5 ? 'TehA' : 'TehB', [x, selatanH(x, z) - 0.02, z, spin(), 0.95 + rnd() * 0.3]);
      }
    }
  }
  const acak = () => [2.6 + rnd() * 33, 14.4 + rnd() * 23.4];
  for (let i = 0; i < (lite ? 2500 : 8600); i++) {
    const [x, z] = acak();
    const h = selatanH(x, z);
    if ((h > 0.09 && rnd() < 0.72) || !layakTanamSelatan(x, z, 0.02)) continue;
    add(rnd() < 0.5 ? 'RumputA' : 'RumputB', [x, h - 0.01, z, spin(), 0.8 + rnd() * 0.7]);
  }
  ['BungaR', 'BungaY', 'BungaW', 'BungaV'].forEach((n, q) => {
    for (let i = 0; i < (lite ? 260 : 800); i++) {
      const [x, z] = acak();
      const kelompok = Math.sin(x * 1.4 + q * 1.5) + Math.sin(z * 1.8 + x * 0.5 - q * 1.2);
      if (kelompok > 0.9 && selatanH(x, z) < 0.09 && layakTanamSelatan(x, z, 0.05) && Math.hypot(x - PADANG.x, z - PADANG.z) > 1.3) add(n, [x, 0, z, spin(), 0.9 + rnd() * 0.4]);
    }
  });
  for (let i = 0; i < 300; i++) {
    const [x, z] = acak();
    if (selatanInset(x, z) < 1.4 && layakTanamSelatan(x, z, 0.16) && jauhPohon(x, z, 0.5)) add('Semak', [x, selatanH(x, z) - 0.03, z, spin(), 0.8 + rnd() * 0.6]);
  }
  return out;
}
