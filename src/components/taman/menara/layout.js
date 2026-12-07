/**
 * Menara Jam (revamp kit) — tata letak bersama.
 *
 * 1 unit = 1 m. Kompleks menara memakai model Blender yang sama dengan di
 * Peta (public/models/menara-jam.glb), diskalakan TOWER_SCALE: dua yagura
 * kembar setinggi ±13,6 m dan honden kecil di antaranya, di atas platform
 * batu bundar berpusat di (0, 0, 0). Muka depan menghadap +z (selatan).
 *
 * Sekelilingnya halaman kerikil karesansui yang digaru melingkar, dengan
 * tiga pulau batu. Jalan batu (sandō) datang dari selatan, lewat torii
 * merah dan dua pasang lentera batu. Di luar halaman: padang berlumut,
 * pohon aprikot yang sedang berbunga, rumpun bambu di barat, bukit jauh.
 *
 * Pengunjung berdiri di sandō memandang ke utara. Matahari senja rendah di
 * barat laut (depan-kiri): sisi barat menara tersepuh jingga, muka depan
 * dalam bayang lembut sehingga dial kertasnya tampak menyala, dan bayangan
 * menara memanjang ke tenggara melintasi kerikil.
 */
import * as THREE from 'three';

const ss = THREE.MathUtils.smoothstep;
const D2R = Math.PI / 180;

// ------------------------------------------------------------- kompleks
/** Satuan model Blender → meter. */
export const TOWER_SCALE = 4;
const S = TOWER_SCALE;
export const PLATFORM_R = 0.95 * S;
export const PLATFORM_TOP = 0.12 * S;
/** Dua yagura (kiri berlonceng). r = jari-jari kaki batu ishigaki. */
export const TOWERS = [
  { x: -0.55 * S, z: 0, r: 0.3 * S },
  { x: 0.55 * S, z: 0, r: 0.3 * S },
];
/** Tinggi pusat dial dan jari-jarinya (model: DIAL_Z 2.02, DIAL_R 0.118). */
export const DIAL_Y = 2.02 * S;
export const DIAL_R = 0.118 * S;

// ------------------------------------------------------------- halaman
export const COURT_R = 10.5;
export const PATH_HALF = 0.95;
const PATH_Z0 = PLATFORM_R - 0.25;
// Sandō menerus ke selatan sampai masuk hutan: ujungnya tidak terlihat.
const PATH_Z1 = 44;
export const TORII_Z = 19;
export const TORII_HALF = 1.95;

/** Lentera batu di kedua sisi sandō (menyala saat senja). */
export const STONE_LANTERNS = [
  { x: -1.9, z: 6.6 },
  { x: 1.9, z: 6.6 },
  { x: -1.9, z: 10.8 },
  { x: 1.9, z: 10.8 },
];
/** Tempat cuci tangan batu (tsukubai) dan pancuran bambu shishi-odoshi. */
export const TSUKUBAI = { x: 4.3, z: 8.4 };
export const SHISHI = { x: 5.25, z: 7.7, yaw: -0.65 };
/** Bangku kayu menghadap menara, ada yang meninggalkan payung kertas. */
export const BENCH = { x: -4.5, z: 9.4, yaw: 0.42 };
/** Mantan penjaga menara berdiri di depan yagura berlonceng (WargaMenara). */
export const PENJAGA = { x: -3.3, z: 4.4 };
/** Rak omikuji: kertas ramalan yang diikat pengunjung. */
export const OMIKUJI = { x: 3.95, z: 3.9, yaw: -0.55 };
/** Pulau batu di tengah kerikil: garukan melingkari tiap pulau. */
export const ROCK_ISLANDS = [
  { x: -5.6, z: 2.6, r: 1.05, seed: 3 },
  { x: 6.2, z: -5.2, r: 0.8, seed: 8 },
  { x: -3.4, z: -7.4, r: 0.65, seed: 13 },
];
/** Pohon aprikot berbunga (Armeniaca) di tepi halaman. */
export const APRICOTS = [
  { x: 7.4, z: -2.2, h: 4.9, seed: 3 },
  { x: -7.8, z: -4.6, h: 5.4, seed: 7 },
  { x: 8.8, z: 9.6, h: 4.4, seed: 11 },
  { x: -7.4, z: 14.6, h: 4.6, seed: 5 },
  { x: 2.6, z: -12.4, h: 5.0, seed: 17 },
];
/** Rumpun bambu di barat (kiri pengunjung), tersinari matahari dari belakang. */
export const BAMBOO = { x: -14, z: 4, rx: 4.2, rz: 9.5 };

export function inBamboo(x, z, pad = 0) {
  const dx = (x - BAMBOO.x) / (BAMBOO.rx + pad);
  const dz = (z - BAMBOO.z) / (BAMBOO.rz + pad);
  return dx * dx + dz * dz < 1;
}

/** 0..1: seberapa dalam titik ini di sandō. */
export function pathness(x, z) {
  const across = 1 - ss(Math.abs(x), PATH_HALF * 0.82, PATH_HALF * 1.2);
  const along = ss(z, PATH_Z0 - 0.3, PATH_Z0 + 0.1) * (1 - ss(z, PATH_Z1 - 2, PATH_Z1));
  return across * along;
}

// ---------------------------------------------------------------- tanah
function hills(x, z) {
  const a = Math.atan2(z, x);
  const n = Math.sin(a * 3 + 0.4) * 0.5 + Math.sin(a * 7 + 2.1) * 0.3 + Math.sin(a * 11 + 0.9) * 0.2;
  // Bukit lebih rendah di arah matahari: langit senja terbuka di sana.
  const az = Math.atan2(x, -z) / D2R;
  const dip = 1 - 0.6 * Math.exp(-Math.pow((az - SUN_AZ) / 30, 2));
  return (6.5 + 4.5 * n) * dip;
}

/**
 * Halaman datar (kerikil di y = 0), padang bergelombang lembut di luarnya,
 * bukit jauh. Gelombang padang tidak pernah turun di bawah halaman, jadi
 * tidak ada lekukan gundul.
 */
export function groundY(x, z) {
  const r = Math.hypot(x, z);
  const out = ss(r, COURT_R + 0.8, COURT_R + 8);
  // Sandō di selatan tetap hampir datar sampai masuk hutan.
  const nearPath = (1 - ss(Math.abs(x), 2, 6)) * ss(z, 0, 4);
  const wave =
    (Math.sin(x * 0.17 + z * 0.11) * 0.4 + Math.sin(x * 0.07 - z * 0.13 + 1.3) * 0.5 + 0.9) * 0.55;
  return out * wave * (1 - nearPath * 0.85) + hills(x, z) * ss(r, 34, 95);
}

/** Tinggi pijakan: puncak platform batu atau tanah. */
export function standY(x, z) {
  if (Math.hypot(x, z) < PLATFORM_R - 0.06) return PLATFORM_TOP;
  return groundY(x, z);
}

// ------------------------------------------------------------- berjalan
export const WALK_R = 24;

export function walkable(x, z) {
  if (Math.hypot(x, z) > WALK_R) return false;
  if (inBamboo(x, z, -0.6)) return false;
  return true;
}

/** Batas berjalan: geser sepanjang tepi bila langkah penuh tertahan. */
export function constrainWalk(nx, nz, ox, oz) {
  if (walkable(nx, nz)) return [nx, nz];
  if (walkable(nx, oz)) return [nx, oz];
  if (walkable(ox, nz)) return [ox, nz];
  return [ox, oz];
}

/** Penghalang lingkaran { x, z, r } untuk EyeLevelControls. */
export function buildObstacles() {
  const obs = TOWERS.map((t) => ({ x: t.x, z: t.z, r: t.r * 1.05 }));
  // Honden + undakannya.
  obs.push({ x: 0, z: 0.45, r: 1.45 });
  for (const l of STONE_LANTERNS) obs.push({ x: l.x, z: l.z, r: 0.42 });
  for (const sx of [-1, 1]) obs.push({ x: sx * TORII_HALF, z: TORII_Z, r: 0.28 });
  obs.push({ x: TSUKUBAI.x, z: TSUKUBAI.z, r: 0.65 });
  obs.push({ x: SHISHI.x, z: SHISHI.z, r: 0.35 });
  obs.push({ x: BENCH.x, z: BENCH.z, r: 0.85 });
  obs.push({ x: OMIKUJI.x, z: OMIKUJI.z, r: 0.75 });
  obs.push({ x: PENJAGA.x, z: PENJAGA.z, r: 0.35 });
  for (const t of APRICOTS) obs.push({ x: t.x, z: t.z, r: 0.45 });
  for (const r of ROCK_ISLANDS) obs.push({ x: r.x, z: r.z, r: r.r * 0.8 });
  return obs;
}

// -------------------------------------------------------- kamera & langit
export const EYE = 1.6;
/** Berdiri di sandō, di antara lentera kedua dan torii: menara utuh sampai puncaknya. */
export const STAND = { x: 0, z: 16.2, yaw: 0, pitch: 0.24 };
/** Pembuka: berjalan dari luar torii ke tempat berdiri. */
export const INTRO_FROM = { x: 0.3, z: 29.5, yaw: 0.0, pitch: 0.05 };

// Matahari senja: azimut 0 = −z (utara), positif ke +x. Rendah di depan-kiri.
export const SUN_AZ = -40;
export const SUN_EL = 6;

export function skyDir(azDeg, elDeg, out = new THREE.Vector3()) {
  const az = azDeg * D2R;
  const el = elDeg * D2R;
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}
export const SUN_DIR = skyDir(SUN_AZ, SUN_EL);
