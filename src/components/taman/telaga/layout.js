/**
 * Telaga Harapan (revamp kit) — tata letak bersama.
 *
 * Skala 1 unit = 1 m, permukaan air di y = 0. Kolam berbentuk bebas
 * (jari-jari ±10–12,5 m) berpusat di POND_C. Pengunjung datang dari
 * jalan setapak di selatan (+z), melangkah ke dermaga kayu dan berdiri
 * di ujungnya memandang ke utara (−z): teratai harapan di depan, pohon
 * dedalu di tepi kiri, jembatan merah di atas anak sungai di kanan, dan
 * matahari sore rendah di atas padang jauh (celah tanpa pohon).
 *
 * Jalan setapak melingkari kolam (±3 m dari air) dan menyeberangi anak
 * sungai lewat jembatan, jadi seluruh tepi bisa dijelajahi.
 */
import * as THREE from 'three';

const ss = THREE.MathUtils.smoothstep;
const D2R = Math.PI / 180;

export const WATER_Y = 0;
export const POND_C = { x: 0, z: -7 };
// Matahari sore: azimut 0 = −z (utara), positif ke +x. Rendah di depan-kiri.
export const SUN_AZ = -18;
export const SUN_EL = 9;

// ------------------------------------------------------------------ kolam
/** Jari-jari tepi kolam pada sudut th (atan2(dz, dx) dari POND_C). */
export function pondRadius(th) {
  const c = Math.cos(th);
  const s = Math.sin(th);
  const base = 1 / Math.sqrt((c * c) / (12.5 * 12.5) + (s * s) / (9.6 * 9.6));
  return (
    base *
    (1 +
      0.075 * Math.sin(2 * th + 0.6) +
      0.055 * Math.sin(3 * th + 2.1) +
      0.03 * Math.sin(5 * th + 0.4) +
      0.018 * Math.sin(8 * th + 1.7))
  );
}

/** Perkiraan jarak bertanda ke tepi kolam (m): negatif = di dalam air. */
export function pondDist(x, z) {
  const dx = x - POND_C.x;
  const dz = z - POND_C.z;
  return (Math.hypot(dx, dz) - pondRadius(Math.atan2(dz, dx))) * 0.92;
}

/** Titik di sudut th, berjarak d dari tepi (d < 0 = ke dalam kolam). */
export function shorePoint(th, d) {
  const r = pondRadius(th) + d / 0.92;
  return [POND_C.x + Math.cos(th) * r, POND_C.z + Math.sin(th) * r];
}

// ------------------------------------------------------------ anak sungai
// Mengalir masuk dari timur laut, sedikit berkelok.
const STREAM_TH = -0.75;
const SD = [Math.cos(STREAM_TH), Math.sin(STREAM_TH)];
const SP = [-SD[1], SD[0]];
const sMouth = shorePoint(STREAM_TH, -2.2);
export const STREAM_PTS = [
  sMouth,
  [sMouth[0] + SD[0] * 7 + SP[0] * 0.7, sMouth[1] + SD[1] * 7 + SP[1] * 0.7],
  [sMouth[0] + SD[0] * 13 + SP[0] * -0.2, sMouth[1] + SD[1] * 13 + SP[1] * -0.2],
  [sMouth[0] + SD[0] * 22 + SP[0] * 0.9, sMouth[1] + SD[1] * 22 + SP[1] * 0.9],
];
export const STREAM_HALF = 1.15;

/** Titik dan arah garis tengah sungai pada jarak t (m) dari muara. */
export function streamPoint(t) {
  let acc = 0;
  const last = STREAM_PTS.length - 2;
  for (let i = 0; i <= last; i++) {
    const [ax, az] = STREAM_PTS[i];
    const [bx, bz] = STREAM_PTS[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (t <= acc + len || i === last) {
      const u = THREE.MathUtils.clamp((t - acc) / len, 0, 1);
      return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, dir: [(bx - ax) / len, (bz - az) / len] };
    }
    acc += len;
  }
  return null;
}

/** { d: jarak ke garis tengah sungai, t: jarak sepanjang sungai, dir }. */
export function streamInfo(x, z) {
  let best = Infinity;
  let bestT = 0;
  let acc = 0;
  let dir = SD;
  for (let i = 0; i < STREAM_PTS.length - 1; i++) {
    const [ax, az] = STREAM_PTS[i];
    const [bx, bz] = STREAM_PTS[i + 1];
    const ex = bx - ax;
    const ez = bz - az;
    const len = Math.hypot(ex, ez);
    const u = THREE.MathUtils.clamp(((x - ax) * ex + (z - az) * ez) / (len * len), 0, 1);
    const d = Math.hypot(x - (ax + ex * u), z - (az + ez * u));
    if (d < best) {
      best = d;
      bestT = acc + u * len;
      dir = [ex / len, ez / len];
    }
    acc += len;
  }
  return { d: best, t: bestT, dir };
}

// ----------------------------------------------------------- jalan setapak
export const RING_D = 3.0; // jarak tengah jalan dari tepi air
export const RING_HALF = 0.62;
// Jalan masuk dari selatan ke dermaga. Diteruskan masuk ke hutan (jauh di
// luar batas berjalan, radius 23) supaya ujungnya tidak terlihat di padang.
const APPROACH = { a: [0, 4.2], b: [1.8, 42], half: 0.72 };

function segDist(x, z, a, b) {
  const ex = b[0] - a[0];
  const ez = b[1] - a[1];
  const u = THREE.MathUtils.clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez), 0, 1);
  return Math.hypot(x - (a[0] + ex * u), z - (a[1] + ez * u));
}

/**
 * Geser titik keluar dari koridor jalan masuk (untuk pohon hutan). Tetap di
 * sisi jalan yang sama; makin dekat ke tengah, makin jauh digeser, supaya
 * pohon tidak berjajar rapi di bibir jalan.
 */
export function offApproach(x, z, clear) {
  const [ax, az] = APPROACH.a;
  const ex = APPROACH.b[0] - ax;
  const ez = APPROACH.b[1] - az;
  const len = Math.hypot(ex, ez);
  const u = THREE.MathUtils.clamp(((x - ax) * ex + (z - az) * ez) / (len * len), 0, 1);
  const px = ax + ex * u;
  const pz = az + ez * u;
  const d = Math.hypot(x - px, z - pz);
  if (d >= clear) return [x, z];
  let nx = -ez / len;
  let nz = ex / len;
  if ((x - px) * nx + (z - pz) * nz < 0) {
    nx = -nx;
    nz = -nz;
  }
  const r = clear + (clear - d) * 0.8;
  return [px + nx * r, pz + nz * r];
}

/** 0..1: seberapa dalam titik ini di jalan setapak (lingkar + jalan masuk). */
export function pathness(x, z) {
  const ring = 1 - ss(Math.abs(pondDist(x, z) - RING_D), RING_HALF * 0.7, RING_HALF * 1.25);
  const app = 1 - ss(segDist(x, z, APPROACH.a, APPROACH.b), APPROACH.half * 0.7, APPROACH.half * 1.3);
  return Math.max(ring, app);
}

// --------------------------------------------------------------- jembatan
// Tempat jalan lingkar menyeberangi sungai: dicari sekali saat modul dimuat.
function findBridge() {
  let prevD = -Infinity;
  for (let i = 0; i < STREAM_PTS.length - 1; i++) {
    const [ax, az] = STREAM_PTS[i];
    const [bx, bz] = STREAM_PTS[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    for (let u = 0; u <= 1; u += 0.05 / len) {
      const x = ax + (bx - ax) * u;
      const z = az + (bz - az) * u;
      const d = pondDist(x, z);
      if (prevD < RING_D && d >= RING_D) return { x, z, dir: [(bx - ax) / len, (bz - az) / len] };
      prevD = d;
    }
  }
  return { x: 10, z: -16.3, dir: SD };
}
const bridgeAt = findBridge();
/** Jembatan lengkung: membentang tegak lurus arah aliran sungai. */
export const BRIDGE = {
  x: bridgeAt.x,
  z: bridgeAt.z,
  // Sumbu bentang (melintang sungai) dan sudut putarnya.
  span: [-bridgeAt.dir[1], bridgeAt.dir[0]],
  // Putaran Y yang membawa sumbu x lokal ke arah bentang.
  rotY: Math.atan2(-bridgeAt.dir[0], -bridgeAt.dir[1]),
  length: 4.6,
  width: 1.45,
  rise: 0.82,
};

function bridgeLocal(x, z) {
  const dx = x - BRIDGE.x;
  const dz = z - BRIDGE.z;
  const s = dx * BRIDGE.span[0] + dz * BRIDGE.span[1];
  const w = dx * -BRIDGE.span[1] + dz * BRIDGE.span[0];
  return { s, w };
}

/** Tinggi atas dek jembatan (tanpa batas lebar). */
export function bridgeDeckY(s) {
  const u = THREE.MathUtils.clamp((2 * s) / BRIDGE.length, -1, 1);
  return BRIDGE_BASE_Y + BRIDGE.rise * (1 - u * u);
}

export function onBridge(x, z) {
  const { s, w } = bridgeLocal(x, z);
  return Math.abs(s) <= BRIDGE.length / 2 && Math.abs(w) <= BRIDGE.width / 2 - 0.12;
}

// ------------------------------------------------------------------ tanah
function hills(x, z) {
  const a = Math.atan2(z - POND_C.z, x - POND_C.x);
  const n = Math.sin(a * 3 + 1.1) * 0.5 + Math.sin(a * 7 + 0.4) * 0.3 + Math.sin(a * 13 + 2.2) * 0.2;
  // Celah rendah di arah matahari (utara agak ke barat): langit terbuka.
  const az = Math.atan2(x - POND_C.x, -(z - POND_C.z)) / D2R;
  const window = 1 - 0.55 * Math.exp(-Math.pow((az - SUN_AZ) / 28, 2));
  return (7 + 5 * n) * window;
}

/** Relief tanah: cekungan kolam, tepi landai, padang bergelombang, bukit jauh. */
export function groundY(x, z) {
  const d = pondDist(x, z);
  let y;
  if (d < 0) {
    const t = -d;
    y = -0.07 - 0.42 * ss(t, 0, 1.6) - 0.6 * ss(t, 1.2, 6.5);
  } else {
    y = -0.07 + 0.37 * ss(d, 0, 1.5) + 0.12 * ss(d, 1.5, 6);
  }
  const app = 1 - ss(segDist(x, z, APPROACH.a, APPROACH.b), 1.2, 4);
  const away = ss(d, 3.8, 10) * (1 - app);
  // Lembah gelombang dibuat dangkal (lantai halus, kemiringan tetap menyambung):
  // tanpa ini padang turun sampai 0,5 m, di bawah garis lumpur, dan jadi petak
  // cokelat gundul seperti kubangan kering.
  let wave = Math.sin(x * 0.21 + z * 0.13) * 0.35 + Math.sin(x * 0.09 - z * 0.17 + 1.7) * 0.45 + 0.3;
  if (wave < 0) wave = -0.12 * (1 - Math.exp(wave / 0.12));
  y += away * wave;
  const rc = Math.hypot(x - POND_C.x, z - POND_C.z);
  y += hills(x, z) * ss(rc, 30, 92);
  // Anak sungai: alur berdasar kerikil, makin ke hulu makin dangkal.
  const si = streamInfo(x, z);
  if (d > -2.5) {
    // Hulu (t > 15 m) naik ke atas air: sungai lahir dari mata air di padang.
    const bed = -0.42 + 0.004 * si.t + 0.55 * ss(si.t, 15, 21);
    const cut = (1 - ss(si.d, STREAM_HALF * 0.55, STREAM_HALF + 0.75)) * (1 - ss(si.t, 19, 23));
    if (cut > 0) y = Math.min(y, THREE.MathUtils.lerp(y, bed, cut));
  }
  return y;
}

// ---------------------------------------------------------------- dermaga
export const DOCK = { x: 0, zLand: 5.6, zEnd: -1.15, half: 0.78, deckY: 0.38 };

export function onDock(x, z) {
  return Math.abs(x - DOCK.x) <= DOCK.half - 0.14 && z <= DOCK.zLand && z >= DOCK.zEnd + 0.2;
}

const BRIDGE_BASE_Y = groundY(BRIDGE.x + BRIDGE.span[0] * 2.6, BRIDGE.z + BRIDGE.span[1] * 2.6);

/** Tinggi pijakan: dek dermaga, dek jembatan, atau tanah. */
export function standY(x, z) {
  if (onDock(x, z)) return DOCK.deckY;
  if (onBridge(x, z)) return bridgeDeckY(bridgeLocal(x, z).s);
  return groundY(x, z);
}

// ------------------------------------------------------------------ kamera
export const EYE = 1.6;
// Berdiri di ujung dermaga, memandang telaga dan teratai.
export const STAND = { x: 0, z: -0.55, yaw: 0, pitch: -0.14 };
// Pembuka: berjalan dari jalan setapak selatan sampai ujung dermaga.
export const INTRO_FROM = { x: 0.35, z: 12.6, yaw: 0.02, pitch: 0.05 };

/** Bisa diinjak: tanah kering di sekitar kolam, dermaga, atau jembatan. */
export function walkable(x, z) {
  if (onDock(x, z) || onBridge(x, z)) return true;
  if (pondDist(x, z) < 0.55) return false;
  if (streamInfo(x, z).d < STREAM_HALF + 0.4) return false;
  return Math.hypot(x - POND_C.x, z - POND_C.z) < 23;
}

/** Batas berjalan: geser sepanjang tepi bila langkah penuh tertahan. */
export function constrainWalk(nx, nz, ox, oz) {
  if (walkable(nx, nz)) return [nx, nz];
  if (walkable(nx, oz)) return [nx, oz];
  if (walkable(ox, nz)) return [ox, nz];
  return [ox, oz];
}

// ------------------------------------------------------------------ langit
export function skyDir(azDeg, elDeg, out = new THREE.Vector3()) {
  const az = azDeg * D2R;
  const el = elDeg * D2R;
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}
export const SUN_DIR = skyDir(SUN_AZ, SUN_EL);

/** Azimut (derajat) titik dilihat dari tempat berdiri di dermaga. */
export function azFromStand(x, z) {
  return Math.atan2(x - STAND.x, -(z - STAND.z)) / D2R;
}

// ----------------------------------------------------------------- pohon
/** Pohon taman di sekeliling kolam. tint = warna tajuk (mis. momiji). */
export const GARDEN_TREES = [
  { x: -16.9, z: -4.9, h: 6.6, seed: 12 },
  { x: -14.6, z: 2.4, h: 5.8, seed: 27 },
  { x: -9.6, z: 7.6, h: 6.1, seed: 33 },
  { x: 8.9, z: 7.9, h: 6.0, seed: 45 },
  { x: 17.1, z: -1.1, h: 6.9, seed: 51 },
  { x: 14.6, z: -9.4, h: 5.4, seed: 64 },
  { x: 18.6, z: -20.0, h: 6.3, seed: 72 },
  { x: 5.6, z: -21.8, h: 5.7, seed: 88 },
  { x: -18.2, z: -16.6, h: 6.4, seed: 93 },
  { x: -3.4, z: 12.2, h: 5.1, seed: 104 },
  { x: 4.6, z: 13.4, h: 5.7, seed: 115 },
  { x: 18.4, z: -14.2, h: 5.9, seed: 126 },
  { x: -19.6, z: -7.8, h: 7.1, seed: 131 },
  { x: 7.6, z: -19.2, h: 4.3, seed: 142, tint: '#b8452c', leaf: 0.85 },
];

/** Dedalu di tepi barat laut: condong ke air, dahannya menjuntai. */
export const WILLOW = { x: -11.4, z: -14.6, h: 7.4, lean: [0.55, 0.42] };

// ----------------------------------------------------------- benda lain
export const STONE_LANTERNS = [
  { x: -1.75, z: 5.1, rot: 0.2 },
  { pos: shorePoint(2.72, 1.75), rot: 1.1 },
  { pos: shorePoint(-2.32, 1.7), rot: -0.4 },
  { pos: shorePoint(0.22, 1.75), rot: 0.6 },
].map((l) => (l.pos ? { x: l.pos[0], z: l.pos[1], rot: l.rot } : l));

const benchPos = shorePoint(0.58, 4.45);
/** Bangku menghadap kolam (depan bangku = +z lokal). */
export const BENCH = {
  x: benchPos[0],
  z: benchPos[1],
  rot: Math.atan2(POND_C.x - benchPos[0], POND_C.z - benchPos[1]),
};

/** Rak ema (papan harapan kayu) di dekat pangkal dermaga. */
export const EMA_RACK = { x: 2.5, z: 7.4, rot: -Math.PI / 2 + 0.25 };

/** Petani aprikot berdiri di jalan setapak seberang (WargaTelaga). */
const petaniPos = shorePoint(-1.35, RING_D);
export const PETANI = { x: petaniPos[0], z: petaniPos[1] };

/** Perahu kecil tertambat di sisi kanan dermaga. */
export const ROWBOAT = { x: 1.62, z: 1.0, rot: 0.06 };

// ------------------------------------------------------------- teratai
export const LOTUS_CENTER = { x: 0.35, z: -5.3 };

/**
 * Posisi teratai harapan: [0] wish utama di depan dermaga, sisanya
 * spiral sudut emas di sekelilingnya, dijaga di dalam air, menjauh dari
 * dermaga, dan berjarak satu sama lain.
 */
export function lotusAnchors(count) {
  const out = [];
  if (count <= 0) return out;
  out.push([LOTUS_CENTER.x, LOTUS_CENTER.z]);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const ok = (x, z) => {
    if (pondDist(x, z) > -1.7) return false;
    if (Math.abs(x - DOCK.x) < 1.9 && z > DOCK.zEnd - 1.5) return false;
    if (streamInfo(x, z).d < 2.2) return false;
    return out.every(([px, pz]) => Math.hypot(px - x, pz - z) > 1.75);
  };
  for (let i = 1; i < count; i++) {
    let r = 2.3 + Math.sqrt(i - 1) * 1.5;
    let a = (i - 1) * golden + 0.5;
    let p = null;
    for (let k = 0; k < 40 && !p; k++) {
      const x = LOTUS_CENTER.x + 0.2 + Math.cos(a) * r * 1.22;
      const z = LOTUS_CENTER.z - 1.2 + Math.sin(a) * r * 0.86;
      if (ok(x, z)) p = [x, z];
      a += 0.37;
      if (k % 9 === 8) r *= 0.88;
    }
    out.push(p || [LOTUS_CENTER.x + (i % 2 ? -1 : 1) * (2 + i * 0.6), LOTUS_CENTER.z - 2 - (i % 3)]);
  }
  return out;
}

// --------------------------------------------------------- penghalang
/** Lingkaran penghalang untuk berjalan (x, z, r). */
export function buildObstacles() {
  const o = [];
  for (const t of GARDEN_TREES) o.push({ x: t.x, z: t.z, r: 0.26 + t.h * 0.03 });
  o.push({ x: WILLOW.x, z: WILLOW.z, r: 0.62 });
  for (const l of STONE_LANTERNS) o.push({ x: l.x, z: l.z, r: 0.28 });
  const bx = Math.cos(BENCH.rot);
  const bz = -Math.sin(BENCH.rot);
  for (const k of [-0.55, 0, 0.55]) o.push({ x: BENCH.x + bx * k, z: BENCH.z + bz * k, r: 0.34 });
  const ex = Math.cos(EMA_RACK.rot);
  const ez = -Math.sin(EMA_RACK.rot);
  for (const k of [-0.7, 0, 0.7]) o.push({ x: EMA_RACK.x + ex * k, z: EMA_RACK.z + ez * k, r: 0.3 });
  o.push({ x: PETANI.x, z: PETANI.z, r: 0.32 });
  return o;
}
