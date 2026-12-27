/**
 * Kepulauan Kereta Kenangan: perluasan kota Peta untuk perjalanan Eli
 * (ELI_TIMELINE). Empat pulau bab mengelilingi kota di seberang selat,
 * dihubungkan satu rel kereta kecil lewat jembatan:
 *
 *   Stasiun Kota (selatan pulau utama, ujung jalan Gerbang)
 *   → Pulau Bandung     (Prolog: kota asal, mimpi masa kecil; bandung.js)
 *   → Pulau Tunas       (Awal: Trainee + Theater, 2018–2019)
 *   → Pulau Sorot       (Bersinar: Senbatsu + New Era, 2019–2021)
 *   → Pulau Langit Biru (Dewasa: Mature + Variety, 2023–2025)
 *   → Pulau Mimpi       (JKT48 Fight, 2025–2026) + Terminal Senja (kelulusan)
 *
 * Tiap pulau punya stasiun, bangunan bab, dan penanda momen eranya.
 * Terminal Senja menghadap matahari terbenam (arah PETA_SUN).
 *
 * Modul murni (tanpa React/three): dipakai PetaIsland (tinggi tanah), mode
 * jalan kaki (batas berdiri), komponen Linimasa dan tes.
 */
import { ELI_TIMELINE } from '../../../../data/eliProfile';
import {
  BANDUNG,
  BANDUNG_LANDMARKS,
  BANDUNG_STORY,
  REL_Z,
  TARI,
  bandungGroundY,
  bandungInset,
  bandungStand,
  bandungToWorld,
  worldToBandung,
} from './bandung';
import { cepatPijak, cepatY } from './cepatRel';
import { availableOf } from './lenteraHarapan';
import { WATER_Y, dekY, sabitY } from '../tanah';
import { ERA_DEFS, ERA_LOOKUP } from '../../r1/era';

const DEG = Math.PI / 180;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

let active = false;
/** Dinyalakan komponen Linimasa saat tampil (kota pulih). */
export function setLinimasaActive(on) {
  active = !!on;
}
export function linimasaActive() {
  return active;
}

/** Arah matahari terbenam Peta di bidang xz (PETA_SUN_SKY_DIR). */
export const SUN = (() => {
  const x = -0.93;
  const z = 0.33;
  const l = Math.hypot(x, z);
  return { x: x / l, z: z / l };
})();

// ------------------------------------------------------------ pulau

const polar = (thDeg, R) => ({ x: Math.cos(thDeg * DEG) * R, z: Math.sin(thDeg * DEG) * R });

export const ISLANDS = [
  { id: 'tunas', name: 'Pulau Tunas', chapter: 'Bab I · Awal', years: '2018–2019', eras: ['trainee', 'theater'], th: 100, R: 31, r: 5.2, seed: 1, color: '#a8c0ff' },
  {
    id: 'sorot',
    name: 'Pulau Sorot',
    chapter: 'Bab II · Bersinar',
    years: '2019–2021',
    eras: ['senbatsu', 'new-era'],
    th: 124,
    R: 33,
    r: 5.6,
    seed: 2,
    color: '#ff9ec0',
    hill: { h: 0.85, r: 2.4 },
  },
  { id: 'langit', name: 'Pulau Langit Biru', chapter: 'Bab III · Dewasa', years: '2023–2025', eras: ['mature', 'variety'], th: 148, R: 33, r: 5.6, seed: 3, color: '#d8a8ff' },
  { id: 'mimpi', name: 'Pulau Mimpi', chapter: 'Bab IV · Mimpi', years: '2025–2026', eras: ['fight'], th: 171, R: 32, r: 6.9, seed: 4, color: '#ff9080', terminal: true },
].map((I) => {
  const c = polar(I.th, I.R);
  // Arah keluar (menjauhi kota).
  const ox = c.x / I.R;
  const oz = c.z / I.R;
  const out = { ...I, x: c.x, z: c.z, ox, oz };
  if (I.hill) out.hill = { ...I.hill, x: c.x + ox * 1.6, z: c.z + oz * 1.6 };
  return out;
});
export const ISLAND_BY_ID = Object.fromEntries(ISLANDS.map((I) => [I.id, I]));

/** Jari-jari tepi pulau di sudut a (bergelombang). */
function islandRadius(I, a) {
  return I.r * (1 + 0.09 * Math.sin(3 * a + I.seed * 1.7) + 0.05 * Math.sin(5 * a + I.seed * 2.9));
}

/** Jarak bertanda (perkiraan) ke tepi dataran pulau I. */
export function islandSdf(I, x, z) {
  const dx = x - I.x;
  const dz = z - I.z;
  return (Math.hypot(dx, dz) - islandRadius(I, Math.atan2(dz, dx))) * 0.92;
}

/** Bukit (Pulau Sorot): tinggi tambahan di atas dataran. */
export function hillY(x, z) {
  let y = 0;
  for (const I of ISLANDS) {
    if (!I.hill) continue;
    const d = Math.hypot(x - I.hill.x, z - I.hill.z);
    y = Math.max(y, I.hill.h * (1 - smooth(I.hill.r * 0.35, I.hill.r, d)));
  }
  return y;
}

// ------------------------------------------------------------ rel kereta

/** Terminal Senja: ujung rel dan teras di Pulau Mimpi, menghadap senja. */
const MIMPI = ISLANDS[3];
export const TERRACE = { x: MIMPI.x + SUN.x * 3.1, z: MIMPI.z + SUN.z * 3.1, r: 2.6 };
const TOWN_STATION_TH = 92;
const inner = (I, k) => ({ x: I.x - I.ox * k, z: I.z - I.oz * k });

// Ujung rel lurus melintasi Pulau Mimpi: Stasiun Mimpi lalu Terminal Senja
// berderet di satu peron panjang, dan masih ada rel untuk lokomotif (yang
// selalu di sisi +s) di depan gerbong yang berhenti di terminal.
const MIMPI_IN = inner(ISLANDS[3], 2.6);
const MIMPI_DIR = (() => {
  const a = inner(ISLANDS[2], 2.1);
  const l = Math.hypot(MIMPI_IN.x - a.x, MIMPI_IN.z - a.z);
  return { x: (MIMPI_IN.x - a.x) / l, z: (MIMPI_IN.z - a.z) / l };
})();
const RAIL_END = { x: MIMPI_IN.x + MIMPI_DIR.x * 5.1, z: MIMPI_IN.z + MIMPI_DIR.z * 5.1 };

// Titik kendali rel: stasiun kota → menyusuri laut dan melingkar masuk Pulau
// Bandung (lurus di depan stasiunnya) → sisi dalam tiap pulau → terminal.
const RAIL_CTRL = [
  polar(TOWN_STATION_TH, 13.6),
  polar(TOWN_STATION_TH, 17.0),
  { x: 1.5, z: 20.5 },
  { x: 5.9, z: 20.3 },
  { x: 10.4, z: 17.3 },
  { x: 15.0, z: 13.8 },
  { x: 18.8, z: 11.7 },
  { x: 21.9, z: 13.0 },
  { x: 21.4, z: 16.3 },
  bandungToWorld(6.0, REL_Z),
  bandungToWorld(1.2, REL_Z),
  bandungToWorld(TARI.x, REL_Z),
  bandungToWorld(-7.0, REL_Z),
  inner(ISLANDS[0], 1.9),
  inner(ISLANDS[1], 2.1),
  inner(ISLANDS[2], 2.1),
  MIMPI_IN,
  RAIL_END,
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return { x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) };
}

/** Rel sebagai titik-titik berjarak ±0,25 dengan s kumulatif. */
export const RAIL = (() => {
  const raw = [];
  const P = RAIL_CTRL;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)];
    const p3 = P[Math.min(P.length - 1, i + 2)];
    const len = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z);
    const n = Math.max(2, Math.ceil(len / 0.25));
    for (let k = 0; k < n; k++) raw.push(catmull(p0, P[i], P[i + 1], p3, k / n));
  }
  raw.push(P[P.length - 1]);
  let s = 0;
  return raw.map((p, i) => {
    if (i > 0) s += Math.hypot(p.x - raw[i - 1].x, p.z - raw[i - 1].z);
    return { x: p.x, z: p.z, s };
  });
})();
export const RAIL_LENGTH = RAIL[RAIL.length - 1].s;
export const RAIL_HALF = 0.72; // setengah lebar dek/bantalan yang bisa diinjak

/** Posisi dan arah (yaw three.js: +z lokal searah maju) di rel pada jarak s. */
export function railAt(s) {
  const t = Math.min(RAIL_LENGTH, Math.max(0, s));
  let lo = 0;
  let hi = RAIL.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (RAIL[m].s <= t) lo = m;
    else hi = m;
  }
  const a = RAIL[lo];
  const b = RAIL[hi];
  const f = b.s > a.s ? (t - a.s) / (b.s - a.s) : 0;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  return { x: a.x + dx * f, z: a.z + dz * f, yaw: Math.atan2(dx, dz) };
}

// Indeks ember 2 unit untuk jarak ke rel (dipakai tiap frame dan per segitiga).
const BUCKET = 2;
const buckets = new Map();
for (let i = 0; i < RAIL.length - 1; i++) {
  const a = RAIL[i];
  const b = RAIL[i + 1];
  const x0 = Math.floor((Math.min(a.x, b.x) - 1) / BUCKET);
  const x1 = Math.floor((Math.max(a.x, b.x) + 1) / BUCKET);
  const z0 = Math.floor((Math.min(a.z, b.z) - 1) / BUCKET);
  const z1 = Math.floor((Math.max(a.z, b.z) + 1) / BUCKET);
  for (let bx = x0; bx <= x1; bx++) {
    for (let bz = z0; bz <= z1; bz++) {
      const k = `${bx},${bz}`;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(i);
    }
  }
}

/** Jarak ke garis tengah rel (Infinity bila lebih jauh dari ±1 unit). */
export function railDist(x, z) {
  const list = buckets.get(`${Math.floor(x / BUCKET)},${Math.floor(z / BUCKET)}`);
  if (!list) return Infinity;
  let best = Infinity;
  for (const i of list) {
    const a = RAIL[i];
    const b = RAIL[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / l2));
    const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (d < best) best = d;
  }
  return best;
}

// ------------------------------------------------------------ tanah

/** Jarak bertanda ke tepi dataran kepulauan (semua pulau). */
export function linimasaSdf(x, z) {
  let d = Infinity;
  for (const I of ISLANDS) d = Math.min(d, islandSdf(I, x, z));
  return d;
}

export const DECK_Y = 0.06;

/** Jalan Pulau Tunas; jembatannya ke kota seberang memanjang ke selatan (+lz). */
export const JALAN_KOTA = { x: -0.42, z: 31.5, yaw: -0.14 };
/** Pejalan kaki sampai garis merah saja; selebihnya untuk bus. */
export const UJUNG_JEMBATAN = 8.6;
/** Tinggi aspal di lz: 0.045 di jalan, naik sedikit ke jembatan. */
export const aspalY = (lz) => {
  const u = Math.min(1, Math.max(0, (lz - 1.0) / 0.9));
  return 0.045 + 0.04 * u * u * (3 - 2 * u);
};
/** Tinggi aspal jembatan dan dek putarnya di (x, z), atau null. */
export function jembatanKotaY(x, z, pad = 0) {
  const dx = x - JALAN_KOTA.x;
  const dz = z - JALAN_KOTA.z;
  const [c, s] = [Math.cos(JALAN_KOTA.yaw), Math.sin(JALAN_KOTA.yaw)];
  const lx = c * dx - s * dz;
  const lz = s * dx + c * dz;
  if (lz < 0.9 || lz > UJUNG_JEMBATAN) return null;
  // Sedikit lebih lebar dari aspalnya supaya pagarnya ikut (walkGrid mengukur dari tanah di bawahnya).
  const dek = lz > 3.2 - pad && lz < 6.5 + pad && lx > -2.08 - pad && lx < 1.02 + pad;
  return dek || Math.abs(lx) < 0.68 + pad ? aspalY(lz) : null;
}

/** Tinggi tanah alami bulan sabit (tanpa rel), atau null bila laut lepas. */
export function landY(x, z) {
  return sabitY(x, z, linimasaSdf(x, z), hillY(x, z));
}

/**
 * Tinggi tanah Linimasa di (x, z) termasuk dek rel/jembatan, atau null
 * bila jauh. Hanya berlaku saat aktif.
 */
export function linimasaGroundY(x, z) {
  if (!active) return null;
  let g = landY(x, z);
  const b = bandungGroundY(x, z);
  if (b !== null) g = Math.max(g ?? -Infinity, b);
  const dek = dekY(x, z);
  if (dek !== null) g = Math.max(g ?? -Infinity, dek);
  const cepat = cepatY(x, z);
  if (cepat !== null) return cepat;
  const kota = jembatanKotaY(x, z);
  if (kota !== null) g = Math.max(g ?? -Infinity, kota);
  if (railDist(x, z) <= RAIL_HALF + 0.06) return Math.max(g ?? -Infinity, DECK_Y);
  return g;
}

/** Boleh berdiri di sini (daratan sampai bibir air, dek rel, jembatan, dermaga)? */
export function linimasaStand(x, z) {
  if (!active) return false;
  const cepat = cepatPijak(x, z);
  if (cepat !== null) return cepat;
  return railDist(x, z) <= RAIL_HALF - 0.08 || bandungStand(x, z) || dekY(x, z, -0.14) !== null || jembatanKotaY(x, z, -0.08) !== null || (landY(x, z) ?? -9) > WATER_Y - 0.08;
}

/** Titik rel ini di atas air (bagian jembatan)? */
export function railOverWater(p) {
  if (Math.hypot(p.x, p.z) < 17.3) return false;
  const b = worldToBandung(p.x, p.z);
  return linimasaSdf(p.x, p.z) > -0.25 && bandungInset(b.x, b.z) < 0.3;
}

/** Jarak rel (s) titik di rel yang paling dekat dengan (x, z). */
function railNear(x, z) {
  let best = 0;
  let d = Infinity;
  for (let s = 0; s <= RAIL_LENGTH; s += 0.02) {
    const p = railAt(s);
    const q = Math.hypot(p.x - x, p.z - z);
    if (q < d) {
      d = q;
      best = s;
    }
  }
  return best;
}

// ------------------------------------------------------------ stasiun & bangunan

/** Sisi rel (+1 kiri / −1 kanan arah maju) yang menghadap arah (ox, oz). */
function sideToward(s, ox, oz) {
  const p = railAt(s);
  // Kiri arah maju (yaw) = (cos yaw, −sin yaw).
  return Math.cos(p.yaw) * ox - Math.sin(p.yaw) * oz > 0 ? 1 : -1;
}

function stationAt(id, name, s, side, extra = {}) {
  const p = railAt(s);
  const nx = Math.cos(p.yaw) * side;
  const nz = -Math.sin(p.yaw) * side;
  // Bangunan stasiun di belakang peron; muka (+z lokal) menghadap rel.
  return {
    id,
    name,
    s,
    side,
    x: p.x + nx * 1.15,
    z: p.z + nz * 1.15,
    rotY: Math.atan2(-nx, -nz),
    railYaw: p.yaw,
    ...extra,
  };
}

// Stasiun Kota (model Blender scripts/blender/stasiun_kota.py): di ujung rel,
// pusatnya 1,75 dari awal rel supaya peron 3,9 dan gerbong muat di daratan.
const KOTA_S = 1.75;

/**
 * Letak (s) dan tapak tiap stasiun di bingkai lokalnya (x sejajar rel ke +s,
 * +z ke rel; tepi peron z 0,55, sumbu rel z 1,15): [x0, x1, z0, z1] peron
 * dan bangunan, sama dengan model Blender (stasiun_kota.py, stasiun_pulau.py).
 * Letak dipilih di bagian rel yang hampir lurus, di daratan, dan tidak di
 * bukit panggung Sorot.
 */
const SENJA_S = RAIL_LENGTH - 4.35; // lokomotif (sisi +s) masih di rel
export const STATION_SPEC = {
  kota: { s: KOTA_S, feet: [[-1.95, 1.95, -0.35, 0.55], [-1.28, 1.28, -1.95, -0.35]] },
  bandung: { s: railNear(...Object.values(bandungToWorld(TARI.x, REL_Z))), feet: [[-1.95, 1.95, -0.35, 0.55], [-1.72, 1.72, -1.6, -0.35], [-0.6, 0.6, -1.74, -1.6]] },
  tunas: { s: railNear(-7.64, 28.578), feet: [[-1.3, 1.3, -0.55, 0.55]], exit: 0.85 }, // tangga belakang di samping bangku
  sorot: { s: railNear(-19.635, 24.002), feet: [[-1.9, 1.9, -0.35, 0.55], [-1.05, 1.05, -1.6, -0.35]] },
  langit: { s: railNear(-25.628, 17.343), feet: [[-1.9, 1.9, -0.35, 0.55], [-1.05, 1.05, -1.6, -0.35]] },
  // Peron Mimpi menyambung ke peron terminal (x 2,3 = x −2,0 terminal).
  mimpi: { s: SENJA_S - 4.3, feet: [[-2.0, 2.3, -0.35, 0.55], [-1.65, 1.65, -2.1, -0.35]] },
  senja: { s: SENJA_S, feet: [[-2.0, 2.0, -0.35, 0.55]] },
};

export const STATIONS = (() => {
  const out = [stationAt('kota', 'Stasiun Kota', KOTA_S, sideToward(KOTA_S, 1, 0))];
  const sB = STATION_SPEC.bandung.s;
  out.push(stationAt('bandung', 'Stasiun Bandung', sB, sideToward(sB, Math.cos(65 * DEG), Math.sin(65 * DEG)), { island: 'bandung', color: BANDUNG.color }));
  for (const I of ISLANDS) {
    if (I.terminal) continue;
    const { s } = STATION_SPEC[I.id];
    out.push(stationAt(I.id, `Stasiun ${I.name.replace('Pulau ', '')}`, s, sideToward(s, I.ox, I.oz), { island: I.id }));
  }
  const sM = STATION_SPEC.mimpi.s;
  out.push(stationAt('mimpi', 'Stasiun Mimpi', sM, sideToward(sM, MIMPI.ox, MIMPI.oz), { island: 'mimpi', grand: true }));
  out.push({ ...stationAt('senja', 'Terminal Senja', SENJA_S, sideToward(SENJA_S, SUN.x, SUN.z)), terminal: true, island: 'mimpi' });
  for (const S of out) {
    S.feet = STATION_SPEC[S.id].feet;
    S.c = Math.cos(S.rotY);
    S.sn = Math.sin(S.rotY);
  }
  return out;
})();

/** Titik di bingkai lokal stasiun S → dunia. */
export function stationToWorld(S, lx, lz) {
  return { x: S.x + S.c * lx + S.sn * lz, z: S.z - S.sn * lx + S.c * lz };
}

/** (x, z) di tapak stasiun S (peron, bangunan) diperlebar `pad`. */
export function inStation(S, x, z, pad = 0) {
  const dx = x - S.x;
  const dz = z - S.z;
  const lx = S.c * dx - S.sn * dz;
  const lz = S.sn * dx + S.c * dz;
  for (const [x0, x1, z0, z1] of S.feet) if (lx >= x0 - pad && lx <= x1 + pad && lz >= z0 - pad && lz <= z1 + pad) return true;
  return false;
}

/** Stasiun yang tapaknya memuat (x, z), atau null. */
export function stationUnder(x, z, pad = 0) {
  for (const S of STATIONS) if (Math.abs(x - S.x) < 5 && Math.abs(z - S.z) < 5 && inStation(S, x, z, pad)) return S;
  return null;
}

/** Bangunan bab tiap pulau (blok kasar dulu): posisi di sisi luar pulau. */
export const LANDMARKS = [
  { id: 'theater', island: 'tunas', kind: 'theater', k: 2.4, a: 0.55, r: 1.5 },
  { id: 'aula', island: 'tunas', kind: 'aula', k: 2.7, a: -0.95, r: 1.1 },
  // Panggung konser di lapangan timur, menghadap bukit penonton.
  { id: 'panggung', island: 'sorot', kind: 'panggung', pos: [-14.7, 29.7], r: 1.35 },
  { id: 'mercusuar', island: 'langit', kind: 'mercusuar', k: 3.9, a: 0.15, r: 0.7 },
  { id: 'kafe', island: 'langit', kind: 'kafe', k: 3.9, a: -1.2, r: 1.3 },
  // Titik kisah Eli (kartu KISAH): papan doa di dekat halte Tunas, ruang
  // tunggu di Langit Biru, bangku tunas untuk adik-adik di peron Mimpi
  // (bagian model Stasiun Mimpi; `on`: stasiun, x dan z lokal).
  { id: 'kisah-doa', island: 'tunas', kind: 'papanDoa', k: 2.2, a: -1.9, r: 0.8, clear: 1.3, behind: 1.5, kisah: 'doa' },
  { id: 'kisah-bertahan', island: 'langit', kind: 'ruangTunggu', k: 1.8, a: 0.8, r: 1.0, kisah: 'bertahan' },
  { id: 'kisah-adik', island: 'mimpi', kind: 'bangkuTunas', on: ['mimpi', -1.2, -0.05], r: 0.8, kisah: 'adik' },
].map((L) => {
  if (L.on) {
    const S = STATIONS.find((q) => q.id === L.on[0]);
    const p = stationToWorld(S, L.on[1], L.on[2]);
    return { ...L, x: p.x, z: p.z, y: 0.18, rotY: S.rotY };
  }
  const I = ISLAND_BY_ID[L.island];
  if (L.pos) {
    const [x, z] = L.pos;
    return { ...L, x, z, y: hillY(x, z), rotY: Math.atan2(I.hill.x - x, I.hill.z - z) };
  }
  const base = Math.atan2(I.oz, I.ox) + L.a;
  const x = I.x + Math.cos(base) * L.k;
  const z = I.z + Math.sin(base) * L.k;
  return { ...L, x, z, y: hillY(x, z), rotY: Math.atan2(I.x - x, I.z - z) };
});

// ------------------------------------------------------------ momen

const SHOW_IDS = new Set(['show-100', 'show-200', 'show-300', 'show-400']);
const BOARD_IDS = new Set([
  'first-senbatsu',
  'darashinai-aishikata',
  'sayonara-crawl',
  'spv-langit-biru-2024',
  'undergirl-bibir-2024',
  'belajar-konseling',
  'revoice',
  'ayo-senyumlah-mv',
]);

/** Jenis penanda: km (show), poster (rilisan/program), jadwal (lainnya). */
export function momentKind(id) {
  if (SHOW_IDS.has(id)) return 'km';
  if (BOARD_IDS.has(id)) return 'poster';
  if (id === 'graduation-announce') return 'lulus';
  return 'jadwal';
}

function blocked(x, z, I) {
  if (railDist(x, z) < 1.25) return true;
  if (islandSdf(I, x, z) > -0.7) return true;
  // clear: jarak bebas lebih lebar dari r (rak doa + lentera batunya).
  for (const L of LANDMARKS) {
    if (L.island !== I.id) continue;
    if (Math.hypot(x - L.x, z - L.z) < (L.clear ?? L.r) + 0.55) return true;
    // behind: lajur di belakang landmark (dilihat dari tengah pulau) dibiarkan
    // kosong supaya tidak ada penanda yang mengintip dari balik raknya.
    if (L.behind) {
      const ux = L.x - I.x;
      const uz = L.z - I.z;
      const ul = Math.hypot(ux, uz) || 1;
      const along = ((x - L.x) * ux + (z - L.z) * uz) / ul;
      const side = Math.abs(((x - L.x) * uz - (z - L.z) * ux) / ul);
      if (along > 0 && side < L.behind) return true;
    }
  }
  for (const S of STATIONS) {
    if (S.island !== I.id) continue;
    if (inStation(S, x, z, 0.6)) return true;
    // Jalan keluar lurus di x 0 dari pintu belakang / tangga peron ke pulau.
    const dx = x - S.x;
    const dz = z - S.z;
    const lx = S.c * dx - S.sn * dz;
    const lz = S.sn * dx + S.c * dz;
    const back = Math.min(...S.feet.map((f) => f[2]));
    if (Math.abs(lx - (STATION_SPEC[S.id].exit ?? 0)) < 0.9 && lz < back && lz > back - 2.6) return true;
  }
  if (I.terminal && Math.hypot(x - TERRACE.x, z - TERRACE.z) < TERRACE.r + 0.5) return true;
  if (I.hill && Math.hypot(x - I.hill.x, z - I.hill.z) < I.hill.r * 0.75) return true;
  return false;
}

/**
 * Letak momen di pulau eranya: berurutan tanggal mengelilingi pulau,
 * mulai dari sisi kedatangan kereta, menjauhi rel dan bangunan.
 */
export function buildLinimasa(timeline = ELI_TIMELINE) {
  const moments = [];
  const placed = [];
  for (const [idx, I] of ISLANDS.entries()) {
    const list = timeline
      .filter((m) => m.id !== 'graduation-announce')
      .filter((m) => I.eras.includes(ERA_LOOKUP.get(m.id)?.eraDef.id))
      .sort((a, b) => a.date.localeCompare(b.date));
    const prev = idx === 0 ? { x: 0, z: 0 } : ISLANDS[idx - 1];
    const a0 = Math.atan2(prev.z - I.z, prev.x - I.x);
    const outA = Math.atan2(I.oz, I.ox);
    const dir = Math.sin(outA - a0) >= 0 ? 1 : -1;
    list.forEach((m, k) => {
      const t = (k + 0.5) / list.length;
      let spot = null;
      for (const rf of [0.66, 0.78, 0.52, 0.86, 0.42]) {
        for (const da of [0, 0.12, -0.12, 0.25, -0.25, 0.4, -0.4, 0.6, -0.6, 0.85, -0.85]) {
          const a = a0 + dir * (0.55 + t * (Math.PI * 2 - 1.1)) + da;
          const rr = islandRadius(I, a) * rf;
          const x = I.x + Math.cos(a) * rr;
          const z = I.z + Math.sin(a) * rr;
          if (blocked(x, z, I)) continue;
          if (placed.some((q) => Math.hypot(q.x - x, q.z - z) < 1.05)) continue;
          spot = { x, z };
          break;
        }
        if (spot) break;
      }
      if (!spot) spot = { x: I.x + I.ox * 0.5, z: I.z + I.oz * 0.5 };
      placed.push(spot);
      const info = ERA_LOOKUP.get(m.id);
      const kind = momentKind(m.id);
      moments.push({
        id: m.id,
        kind,
        island: I.id,
        x: spot.x,
        z: spot.z,
        y: hillY(spot.x, spot.z),
        rotY: Math.atan2(I.x - spot.x, I.z - spot.z),
        year: Number(m.date.slice(0, 4)),
        era: info ? info.eraDef.id : null,
        eraColor: info ? info.eraDef.color : '#e8d8c0',
        eraName: info ? info.eraDef.name : '',
        show: kind === 'km' ? Number(m.id.slice(5)) : null,
        entry: m,
      });
    });
  }
  const grad = timeline.find((m) => m.id === 'graduation-announce') || null;
  return { moments, grad: grad && { id: grad.id, kind: 'lulus', entry: grad, island: 'mimpi' } };
}

export const LINIMASA = buildLinimasa();

// ------------------------------------------------------------ teras senja

/**
 * Isi Terminal Senja. Lantai dan pagarnya menghadap laut barat (+z lokal =
 * arah matahari terbenam); bangku kosong menghadap senja; prasasti
 * kelulusan menyambut dari ujung rel; rak papan harapan di seberangnya.
 */
export const TERRACE_ITEMS = (() => {
  const yaw = Math.atan2(SUN.x, SUN.z);
  const ex = RAIL_END.x - TERRACE.x;
  const ez = RAIL_END.z - TERRACE.z;
  const el = Math.hypot(ex, ez) || 1;
  const entry = Math.atan2(ex / el, ez / el);
  const at = (ang, r) => ({ x: TERRACE.x + Math.sin(ang) * r, z: TERRACE.z + Math.cos(ang) * r });
  const facing = (p) => Math.atan2(TERRACE.x - p.x, TERRACE.z - p.z);
  const stele = at(entry + 0.7, 1.6);
  const ema = at(entry - 0.7, 1.65);
  // Lentera Harapan (#WhenThePetalsFall): di depan bangku, dekat pagar laut;
  // muka dai menghadap ke tengah teras, lenteranya terbang ke arah senja.
  const lantern = at(yaw, 1.85);
  return {
    floor: { x: TERRACE.x, z: TERRACE.z, rotY: yaw },
    bench: { ...at(yaw, 0.9), rotY: yaw },
    stele: { ...stele, rotY: Math.atan2(RAIL_END.x - stele.x, RAIL_END.z - stele.z) },
    ema: { ...ema, rotY: facing(ema) },
    lantern: { ...lantern, rotY: yaw + Math.PI },
  };
})();

// ------------------------------------------------------------ jalan pulau utama

const KOTA = STATIONS[0];
const KC = Math.cos(KOTA.rotY);
const KS = Math.sin(KOTA.rotY);

/** Titik di bingkai lokal Stasiun Kota (x sejajar rel, +z ke rel) → dunia. */
export function kotaToWorld(lx, lz) {
  return { x: KOTA.x + KC * lx + KS * lz, z: KOTA.z - KS * lx + KC * lz };
}

// Pintu ruang tunggu di x lokal 0,2 (stasiun_kota.py DOOR_X), pintu belakang
// di z −1,85, lantai peron dan ruang tunggu y 0,18.
const KOTA_DOOR_X = 0.2;
export const KOTA_FLOOR = 0.18;
/** Posisi s pusat gerbong saat berhenti di Kota: pintunya segaris dengan pintu peron. */
export const KOTA_STOP = KOTA.s + KOTA.side * KOTA_DOOR_X;

/** (x, z) di tapak Stasiun Kota (peron, bangunan) diperlebar `pad`; tidak bergantung pada `active`. */
export function inKota(x, z, pad = 0) {
  return inStation(KOTA, x, z, pad);
}

/** Tinggi lantai peron / bangunan stasiun mana pun di (x, z), atau null di luarnya. */
export function stationFloorY(x, z) {
  if (!active) return null;
  return stationUnder(x, z) ? KOTA_FLOOR : null;
}

const KOTA_BACK = kotaToWorld(KOTA_DOOR_X, -2.4);
/** Jalan tanah di dataran pulau utama: dari Gerbang ke pintu belakang Stasiun Kota. */
export const ISLAND_PATH = { from: [0, 8.9], to: [KOTA_BACK.x, KOTA_BACK.z], half: 0.6 };

/** Jarak ke jalan pulau utama → stasiun (untuk rumput padang). */
export function islandPathDist(x, z) {
  const [ax, az] = ISLAND_PATH.from;
  const [bx, bz] = ISLAND_PATH.to;
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

// ------------------------------------------------------------ cerita (kartu)

export const STORY = {
  bandung: BANDUNG_STORY,
  kota: {
    name: 'Stasiun Kota',
    eyebrow: 'Kereta Kenangan Helisma · stasiun yang hidup lagi',
    longDesc:
      'Stasiun kayu tua ini sudah lama diam. Atapnya melengkung, pintunya dipaku, lonceng peronnya jatuh, dan relnya tertutup rumput kering, sampai tidak ada yang ingat stasiun ini pernah ada.\n\nSetelah Armeniaca pulih, gentengnya ditambal, noren baru dipasang, dan loncengnya digantung lagi. Kini kereta kenangan berangkat lagi dari sini: menyeberang selat, singgah dulu di Bandung tempat semuanya bermula, lalu di empat pulau bab, dari hari pertama di 2018 sampai senja di 2026.\n\nNaik, atau berjalan saja di sampingnya. Tiap pulau menyimpan satu bab.',
    accent: '#f4c890',
  },
  tunas: {
    name: 'Pulau Tunas',
    eyebrow: 'Bab I · Awal · 2018–2019',
    longDesc:
      'Di sinilah semuanya dimulai: audisi Generasi 7, kelas Academy, lalu panggung theater pertama. Peron kota, lantai latihan, dan tirai merah yang baru dibuka.',
    accent: '#a8c0ff',
  },
  sorot: {
    name: 'Pulau Sorot',
    eyebrow: 'Bab II · Bersinar · 2019–2021',
    longDesc:
      'Panggung di tepi laut, dengan bukit sebagai tribunnya. Show ke-100, Senbatsu pertama lewat "Rapsodi", lalu era baru bersama formasi New Era.',
    accent: '#ff9ec0',
  },
  langit: {
    name: 'Pulau Langit Biru',
    eyebrow: 'Bab III · Tetap menyala · 2022–2024',
    longDesc:
      'Pulau yang lebih sepi, dengan mercusuar di tepi laut barat. Di sini ceritanya tentang tetap menyala: #SURVIVE, kembali naik panggung di Bandung, "Langit Biru Cinta Searah", show ke-300, dan peringkat ke-22 bersama Undergirls.\n\nTurunlah di peron, ikuti jejak kecilnya ke ruang tunggu, dan bawa apinya sampai ke puncak menara.',
    accent: '#d8a8ff',
  },
  mimpi: {
    name: 'Pulau Mimpi',
    eyebrow: 'Bab IV · Giliran mengajari · 2025–2026',
    longDesc:
      'Stasiun paling ramai di jalur ini. Yang dulu belajar, kini mengajak para trainee bercerita lewat "Belajar Konseling", lalu Team Dream, "Dream Bakudan", show ke-400, REVOICE, dan "Ayo Senyumlah".\n\nTiga murid baru menunggu di bangku peron. Kali ini kamu yang memberi contoh. Di ujung rel, Terminal Senja menunggu.',
    accent: '#ff9080',
  },
};

/**
 * Kisah Eli dari kata-katanya sendiri di X (@H_EliJKT48): diringkas, satu
 * kutipan pendek per kartu, tanggal tweet sebagai sumber. Alasan kelulusan
 * tidak pernah ia tulis di sana, jadi kartu terminal tidak menebaknya.
 */
const SRC = (d) => `\n\nDari tweet @H_EliJKT48 · ${d}`;
export const KISAH = {
  doa: {
    name: 'Doa Anak SMP',
    eyebrow: 'Kisah · Kenapa semuanya dimulai',
    longDesc:
      'Sejak SMP, Eli berdoa supaya suatu hari bisa jadi idol yang membawa aura positif untuk banyak orang: bernyanyi dan menari di atas panggung. Di awal 2020 ia menulis bahwa doa itu akhirnya terwujud.\n\nSetahun sebelumnya ia menyematkan satu kata di profilnya, #SURVIVE, dan menjelaskan bahwa kata itu bukan cuma untuk dirinya sendiri.' +
      SRC('15 Oktober 2019, 20 Februari 2020'),
    accent: '#a8c0ff',
  },
  bertahan: {
    name: 'Kenapa Aku Bertahan',
    eyebrow: 'Kisah · Ruang tunggu Langit Biru',
    longDesc:
      'Di tahun-tahun yang tidak selalu mudah, Eli beberapa kali menulis alasannya. Penggemar adalah salah satu alasannya untuk bertahan, dan yang membuatnya masih bisa bermimpi. Pada 2022 ia berterima kasih pada #SURVIVE karena sudah menuntunnya sejauh itu.\n\nPada 2024, teringat cerita penggemar yang merasa terbantu melewati masa sulit, ia menulis: "misiku masih harus berlanjut." Awal 2026, dalam tugas kuliah berbahasa Korea, ia bilang ingin bertahan sedikit lebih lama dan tidak menyerah pada mimpinya.' +
      SRC('21 Agustus 2020, 30 November 2022, 4 Juni 2024, 20 Januari 2026'),
    accent: '#d8a8ff',
  },
  adik: {
    name: 'Untuk yang Berangkat Berikutnya',
    eyebrow: 'Kisah · Bangku tunas di peron Mimpi',
    longDesc:
      'Eli selalu menengok ke adik-adiknya. Ia berpesan pada yang akan pergi agar percaya pada kemampuannya dan tidak takut bersinar, dan terharu melihat generasi baru tumbuh sebagai penerus JKT48: "Did well adik-adikku."\n\nTiap ulang tahun angkatannya ia mendoakan semua sukses di jalan masing-masing. Saat Team Dream terbentuk, yang ia tekankan cuma satu: setiap member dan tim saling mendukung, sebagai satu JKT48.' +
      SRC('14 September 2019, 25 Maret 2023, 29 September 2021, 17 April 2026'),
    accent: '#ffb890',
  },
  jalan: {
    name: 'Jalannya Sendiri',
    eyebrow: 'Kisah · Terminal Senja',
    longDesc:
      'Pada 2021 Eli menulis bahwa kalau kita mengambil jalan yang lebih berliku dari rencana, jalani saja prosesnya, karena dari situ kita belajar batas diri sendiri. Sejak 2023 ia juga mendahulukan pendidikannya.\n\nDi penghujung 2025 ia menulis surat untuk dirinya: tahun itu tidak selalu ramah, tapi ia tetap bertahan, belajar, dan tumbuh. Keinginannya masih sama, ingin bermimpi, mewujudkannya, dan menyebarkan kebahagiaan.\n\nPapan "Perhentian berikutnya" sengaja dibiarkan kosong. Yang menulisnya nanti adalah Eli sendiri.' +
      SRC('7 Februari 2021, 14 November 2023, 31 Desember 2025'),
    accent: '#ff9080',
  },
};

/**
 * Kartu bangunan bab: satu kalimat tentang tempatnya (bukan kata-kata Eli),
 * lalu daftar momen linimasa di pulau itu yang dekat dengan bangunannya
 * (judul dan tanggal dari ELI_TIMELINE, tanpa tulisan baru).
 */
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tgl = (d) => `${Number(d.slice(8, 10))} ${BULAN[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
const BAB_DEFS = {
  theater: {
    name: 'Gedung Teater',
    place: 'Gedung teater di tengah kota, dengan kanopi berlampu, layar besar, dan antrean di depan pintunya.',
    ids: ['theater-debut', 'team-kiii'],
  },
  aula: {
    name: 'Aula Belajar',
    place: 'Studio latihan di sebuah ruko, dengan lantai kayu, cermin besar, dan palang di dinding, tempat semuanya dipelajari dari awal.',
    ids: ['audition', 'sousenkyo-2018', 'class-a'],
  },
  panggung: {
    name: 'Panggung Sorot',
    place: 'Panggung konser luar ruang di tepi laut, menghadap bukit yang menjadi tribunnya.',
    ids: ['show-100', 'first-senbatsu', 'new-formation-2021', 'darashinai-aishikata', 'show-200'],
  },
  mercusuar: {
    name: 'Mercusuar',
    place: 'Menara lampu batu di tepi pulau, rumah lampunya dari kayu berkisi. Pintunya terbuka bagi yang datang membawa api, dan dari balkonnya kelihatan perahu-perahu cadik di laut barat.',
    ids: ['sayonara-crawl', 'spv-langit-biru-2024', 'show-300', 'undergirl-bibir-2024', 'pertaruhan-cinta-shonichi'],
  },
  kafe: {
    name: 'Kedai Teh',
    place: 'Kedai teh kecil di dekat stasiun, untuk sisi yang lebih santai.',
    ids: ['belajar-konseling'],
  },
};
export const BAB = Object.fromEntries(
  LANDMARKS.filter((L) => BAB_DEFS[L.id]).map((L) => {
    const D = BAB_DEFS[L.id];
    const I = ISLAND_BY_ID[L.island];
    const st = STORY[L.island];
    const list = LINIMASA.moments.filter((m) => m.island === L.island && D.ids.includes(m.id));
    const lines = list.map((m) => `• ${tgl(m.entry.date)} · ${m.entry.title}`).join('\n');
    return [
      L.id,
      {
        name: D.name,
        eyebrow: `${st.eyebrow.split(' · ').slice(0, 2).join(' · ')} · ${st.name}`,
        longDesc: `${D.place}\n\nMomen yang berkaitan:\n${lines}\n\nPenandanya tersebar di sekeliling ${I.name}.`,
        accent: st.accent,
        count: list.length,
      },
    ];
  }),
);

/** Tempat yang bisa didekati/dibaca dengan E saat jalan kaki. */
export const LINIMASA_LANDMARKS = [
  { id: 'stasiun', label: 'Hampiri Stasiun Kota', x: KOTA.x, z: KOTA.z, radius: 2.2, lini: true },
  ...STATIONS.filter((S) => S.island && !S.terminal).map((S) => ({
    id: `pulau-${S.island}`,
    label: `Baca papan ${S.name}`,
    x: S.x,
    z: S.z,
    radius: 1.8,
    lini: true,
  })),
  ...BANDUNG_LANDMARKS,
  ...LANDMARKS.filter((L) => L.kisah).map((L) => ({
    id: L.id,
    label: `Baca: ${KISAH[L.kisah].name}`,
    x: L.x,
    z: L.z,
    radius: 1.4,
    lini: true,
  })),
  ...LANDMARKS.filter((L) => BAB[L.id]).map((L) => ({
    id: `bab-${L.id}`,
    label: `${L.id === 'theater' ? 'Masuki' : 'Lihat'} ${BAB[L.id].name}`,
    x: L.x,
    z: L.z,
    radius: L.r + 0.45,
    lini: true,
  })),
  { id: 'kisah-jalan', label: `Baca: ${KISAH.jalan.name}`, x: TERRACE_ITEMS.bench.x, z: TERRACE_ITEMS.bench.z, radius: 1.3, lini: true },
  {
    id: 'lentera-harapan',
    get label() {
      return availableOf() > 0 ? 'Tulis harapan di lentera' : 'Lihat Lentera Harapan';
    },
    x: TERRACE_ITEMS.lantern.x,
    z: TERRACE_ITEMS.lantern.z,
    radius: 1.3,
    lini: true,
  },
  ...LINIMASA.moments.map((m) => ({ id: `lini:${m.id}`, label: `Baca: ${m.entry.title}`, x: m.x, z: m.z, radius: 1.1, lini: true })),
  ...(LINIMASA.grad
    ? [
        {
          id: `lini:${LINIMASA.grad.id}`,
          label: `Baca: ${LINIMASA.grad.entry.title}`,
          x: TERRACE_ITEMS.stele.x,
          z: TERRACE_ITEMS.stele.z,
          radius: 1.3,
          lini: true,
        },
      ]
    : []),
];

/** Era (ERA_DEFS) yang ada di pulau. */
export const islandEras = (I) => ERA_DEFS.filter((e) => I.eras.includes(e.id));
