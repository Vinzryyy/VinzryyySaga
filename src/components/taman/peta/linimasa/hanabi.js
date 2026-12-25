/**
 * Hanabi penutup Malam Semua Lentera: susunan acaranya, ditonton dari tepi
 * teluk timur kota. Empat babak seperti pesta hanabi musim panas di Jepang:
 * satu per satu, enam warna pulau, hujan emas, hening sebentar, lalu puncak.
 * Modul murni (tanpa three.js), dites. Waktu = detik sejak hanabi dimulai.
 */
import { makeRng } from '../../kit/rng';

const A = (-15 * Math.PI) / 180;
/** Arah laut (u) dan arah kanan penonton (v). */
export const LAUT = { x: Math.cos(A), z: Math.sin(A) };
export const KANAN = { x: -LAUT.z, z: LAUT.x };
/** (depan, kanan) dari pusat kota ke (x, z) dunia. */
export const diTeluk = (u, v) => ({ x: LAUT.x * u + KANAN.x * v, z: LAUT.z * u + KANAN.z * v });
/** Tempat pengunjung duduk; bentuknya sama dengan BANGKU (walk/bangku.js). */
export const DUDUK_HANABI = { ...diTeluk(16.9, 0), ux: LAUT.x, uz: LAUT.z, y: 0.5, tangga: true, hanabi: true, pitch: 0.3 };
/** Jarak letusan dari pusat kota: di atas laut lepas. */
export const JAUH_API = 47;

export const JENIS = { kiku: 0, botan: 1, kamuro: 2, aprikot: 3, hachi: 4 };
/** [naik, lama menyala] tiap jenis, detik. */
const UMUR = [[1.7, 4.8], [1.6, 3.4], [1.9, 6.6], [1.6, 3.8], [0.8, 2.2]];

const EMAS = '#ff9c2a';
const WARNA_PULAU = ['#5f8dff', '#58e070', '#ff4f86', '#a56bff', '#ff7a4a', '#ffc64a'];

function susun() {
  const rng = makeRng(815);
  const L = [];
  const api = (t, side, up, r, jenis, a, b, inti = '#fff0c8', kecil = false) =>
    L.push({ id: L.length, t, side, up: up - 1, r: r * 1.22, deep: rng() * 5, acak: rng(), jenis, a, b, inti, kecil, naik: UMUR[jenis][0], umur: UMUR[jenis][0] + UMUR[jenis][1] });
  const { kiku, botan, kamuro, aprikot, hachi } = JENIS;
  // 1. Satu per satu: krisan besar, tiap letusan dinikmati sendiri.
  api(0.4, 0, 17, 10, kiku, EMAS, '#ff5a6a');
  api(4.2, -8, 16, 9, kiku, EMAS, '#5fa8ff', '#ffd0e0');
  api(7.6, 8, 18, 9.5, kiku, EMAS, '#7af0a0', '#ff9ab8');
  api(11, 0, 19, 11, kiku, EMAS, '#c88aff', '#fff0c8');
  // 2. Enam warna, enam pulau.
  WARNA_PULAU.forEach((w, i) => {
    const s = i % 2 ? 1 : -1;
    api(15 + i * 2.3, s * (4 + (i % 3) * 3), 15 + (i % 3) * 2, 8.5, botan, w, w, '#fff6e0');
    api(15.5 + i * 2.3, -s * (9 + (i % 2) * 3), 12, 5, botan, w, '#fff0d8', w, true);
  });
  // 3. Hujan emas, lalu tiga bunga aprikot.
  api(31, 0, 20, 11.5, kamuro, EMAS, '#ffc054');
  api(33.4, -10, 17, 9.5, kamuro, EMAS, '#ffc054');
  api(34.6, 10, 17, 9.5, kamuro, EMAS, '#ffc054');
  api(39.4, -9, 15, 7.5, aprikot, '#ff7fb0', '#ffc46b');
  api(40, 9, 15, 7.5, aprikot, '#ff7fb0', '#ffc46b');
  api(40.8, 0, 19, 9, aprikot, '#ff7fb0', '#ffc46b');
  // Hening sebentar (46,5–49), lalu puncak: air mancur kecil rapat di bawah, krisan di atasnya.
  for (let i = 0; i < 20; i++) {
    const w = WARNA_PULAU[i % 6];
    api(49 + i * 0.52, ((i * 5) % 9) * 3 - 12, 7 + rng() * 3.5, 4.2, hachi, w, '#fff0c8', w, i % 2 === 1);
  }
  for (let i = 0; i < 5; i++) api(50.4 + i * 1.7, [-7, 7, -2, 10, -10][i], 17 + (i % 2) * 2, 9, kiku, EMAS, WARNA_PULAU[(i * 2 + 2) % 6], '#fff0c8', i === 3);
  api(60, -11, 19, 12, kamuro, EMAS, '#ffcc66', '#fff', true);
  api(60, 11, 19, 12, kamuro, EMAS, '#ffcc66', '#fff', true);
  api(60.5, 0, 22, 15, kamuro, EMAS, '#ffcc66');
  return L.sort((p, q) => p.t - q.t);
}
export const SUSUNAN = susun();
/** Layar kecil: letusan pendamping dilewati. */
export const susunan = (lite) => (lite ? SUSUNAN.filter((L) => !L.kecil) : SUSUNAN);
export const PALING_BANYAK = { penuh: 16, lite: 9 };
/** Bara terakhir padam. */
export const LAMA_HANABI = Math.max(...SUSUNAN.map((L) => L.t + L.umur));
/** Letusan yang menyala pada detik t. */
export const menyala = (t, lite = false) => susunan(lite).filter((L) => t >= L.t && t < L.t + L.umur);
