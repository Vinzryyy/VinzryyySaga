/**
 * Lorong Pohon (revamp kit) — tata letak bersama.
 *
 * Skala 1 unit = 1 m. Jalan setapak menuju −z: masuk dari terowongan
 * pohon (A, z +3 … −5), keluar ke padang terbuka di bawah langit, lalu
 * terowongan kedua yang lebih pendek (B, z −27 … −34) menuju pohon tua
 * di ujung (z −37) tempat pulang ke Peta.
 *
 * Posisi benda interaktif lama dipertahankan (bangku z −15, ayunan
 * −18,67, lonceng angin −8,67, monumen −32, siluet −34, pohon −37),
 * jadi kartu, teks kenangan dan pemicu jarak tetap di tempatnya.
 */
import * as THREE from 'three';
import { ERA_DEFS, SKY_CENTER, milestoneSkyPosition } from '../r1/era';

export const PATH_Z0 = 5.5; // mulut terowongan A
export const PATH_Z1 = -36; // kaki pohon tua
export const PATH_HALF = 0.78; // setengah lebar jalan tanah

/** Jalan sedikit berkelok, supaya lorong tidak tampak seperti rel. */
export const pathX = (z) => 0.32 * Math.sin(z * 0.11 + 0.9) * (1 - THREE.MathUtils.smoothstep(z, 2, 6));

/** Relief tanah: rata di jalan, bergelombang di padang, naik jadi bukit di tepi. */
export function groundY(x, z) {
  const dPath = Math.abs(x - pathX(z));
  const away = THREE.MathUtils.smoothstep(dPath, 1.1, 3.5);
  const roll = (Math.sin(x * 0.55 + z * 0.21) * 0.5 + Math.sin(x * 0.17 - z * 0.37 + 1.3) * 0.5) * 0.22;
  const rim = THREE.MathUtils.smoothstep(Math.abs(x), 10, 22) * 3.2 + THREE.MathUtils.smoothstep(z, 9, 18) * 2.4;
  const back = THREE.MathUtils.smoothstep(-z, 40, 52) * 3.5;
  return away * roll + rim + back - 0.02;
}

// Busur pohon terowongan: z tiap pasang pohon yang dahannya bertemu.
export const ARCH_A = [3.2, 0.8, -1.6, -4.0];
export const ARCH_B = [-27.0, -29.4, -31.8, -34.2];
export const ARCH_HALF = 2.35; // jarak batang dari sumbu jalan
export const ARCH_TOP = 4.35;

// Kamera berdiri: setinggi mata 1,6 m di tepi padang, memandang jalan.
export const EYE = 1.6;
export const STAND = { x: 0, z: -5.6, yaw: 0, pitch: 0.21 };
// "Tatap langit": tetap berdiri di tempat, menengadah ke rasi Trainee.
export const SKY_GAZE = { x: 0, z: -5.6, yaw: 0, pitch: 0.62 };
// Pembuka kunjungan pertama: berjalan dari mulut terowongan ke tepi padang.
export const INTRO_FROM = { x: 0.05, z: 7.2, yaw: 0, pitch: 0.02 };
export const WALK_BOUNDS = { x: 5.5, zMax: 6.5, zMin: -35.2 };

// Benda interaktif (posisi lama, lihat r1/landmarks.jsx).
// Bangku menghadap jalan (−x), sedikit diputar ke arah pintu masuk.
export const BENCH = { x: 3.0, z: -15, rot: -Math.PI / 2 + 0.32 };
export const SWING = { pivot: [1.3, 2.75, -18.67] };
export const CHIME = { pivot: [-1.45, 2.95, -8.67] };
export const MONUMENT = { x: 0, z: -32 };
/** Warga (WargaLorong): pendongeng di samping bangku (bangkunya tetap kosong), anak di dekat ayunan. */
export const PENDONGENG = { x: 2.15, z: -16.2 };
export const ANAK = { x: 2.15, z: -19.1 };
export const BIG_TREE = { x: 0, z: -37.6 };

/**
 * Pohon taman di tepi padang: [x, z, tinggi, seed]. Tiga di antaranya
 * memegang benda: lonceng angin (kiri dekat), bangku (kanan), ayunan.
 */
export const GARDEN_TREES = [
  { id: 'chime', x: -3.1, z: -8.9, h: 5.2, seed: 11, reach: [1, 0, 0.1] },
  { id: 'bench', x: 5.2, z: -15.9, h: 5.6, seed: 23 },
  { id: 'swing', x: 3.05, z: -18.9, h: 5.0, seed: 31, reach: [-1, 0, 0] },
  { id: 'left-mid', x: -4.9, z: -15.2, h: 5.8, seed: 41 },
  { id: 'left-far', x: -4.4, z: -22.6, h: 5.3, seed: 53 },
  { id: 'right-far', x: 4.7, z: -24.4, h: 5.5, seed: 61 },
  { id: 'right-near', x: 4.3, z: -8.2, h: 4.6, seed: 71 },
  { id: 'left-end', x: -5.1, z: -29.6, h: 5.9, seed: 83 },
];

// Lentera batu di sepanjang padang (yang ketiga sengaja padam, cerita lama).
export const STONE_LANTERNS = [
  { x: -1.55, z: -9.6, phase: 0 },
  { x: 1.6, z: -13.4, phase: 1.3 },
  { x: -1.6, z: -17.2, phase: 2.5, dead: true },
  { x: 1.55, z: -21.0, phase: 0.7 },
  { x: -1.5, z: -24.6, phase: 1.8 },
];

// ---------------------------------------------------------------- langit
export const SKY_R = 60; // jari-jari bola rasi (mengikuti kamera)
const D2R = Math.PI / 180;

/** Arah dari azimut (0 = −z, positif ke +x) dan elevasi, derajat. */
export function skyDir(azDeg, elDeg, out = new THREE.Vector3()) {
  const az = azDeg * D2R;
  const el = elDeg * D2R;
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}

export const MOON_DIR = skyDir(-22, 30);

// Rasi di langit jauh: sudut antarbintang direnggangkan dari pusat era
// supaya tiap bintang terbaca sendiri (di bola lama r 11 m mereka rapat).
const SPREAD = 1.7;
const MIN_EL = 16;

/** Arah satu milestone di langit jauh (vektor satuan). */
export function milestoneDir(id) {
  const p = milestoneSkyPosition(id);
  const d = new THREE.Vector3(p[0] - SKY_CENTER[0], p[1] - SKY_CENTER[1], p[2] - SKY_CENTER[2]).normalize();
  const era = ERA_DEFS.find((e) => e.milestoneIds.includes(id));
  if (!era) return d;
  const az = Math.atan2(d.x, -d.z) / D2R;
  const el = Math.asin(d.y) / D2R;
  const cAz = era.azimuth / D2R;
  const cEl = era.altitude * 90;
  let dAz = az - cAz;
  if (dAz > 180) dAz -= 360;
  if (dAz < -180) dAz += 360;
  return skyDir(cAz + dAz * SPREAD, Math.max(MIN_EL, cEl + (el - cEl) * SPREAD));
}

/** Arah pusat satu era (untuk label nama era). */
export function eraDir(era) {
  return skyDir(era.azimuth / D2R, era.altitude * 90);
}

// Bintang terang penanda (bereaksi saat bintang tertua diklik).
export const ANCHOR_STARS = [
  { az: 24, el: 50, size: 1.0, color: '#fff3d6', phase: 0 },
  { az: -96, el: 47, size: 0.9, color: '#f4f0ff', phase: 1.4 },
  { az: 128, el: 56, size: 1.0, color: '#fff7e6', phase: 2.7 },
  { az: -128, el: 52, size: 0.85, color: '#fff3d6', phase: 0.8 },
  { az: 78, el: 63, size: 0.95, color: '#eef3ff', phase: 2.0 },
  { az: -8, el: 72, size: 1.1, color: '#fff0c8', phase: 3.2 },
];
