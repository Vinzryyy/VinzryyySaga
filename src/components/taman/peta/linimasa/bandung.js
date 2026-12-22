/**
 * Pulau Bandung: prolog Kepulauan Kereta Kenangan, untuk kota asal Eli.
 * Pemberhentian pertama kereta dari Stasiun Kota; jembatan bambu menyambung
 * ke Pulau Tunas (Bab I). Pusatnya panggung tari kecil: mimpi seorang anak
 * yang hobi menari tradisional (Jaipong, lihat arsipBooks 'jaipong-akar').
 *
 * Hanya suasana umum Bandung (jalan art deco, angkot, batagor, kebun teh,
 * kawah). Nama toko karangan; tidak ada tempat pribadi atau keluarga.
 *
 * Modul murni: bentuk tanah, jembatan, jalan setapak, letak benda, dan batas
 * berdiri. Bentuk tanah harus sama dengan scripts/blender/pulau_bandung.py
 * (raw_h, ground_h). Bingkai lokal: +z menjauhi kota, jalan toko sejajar x.
 */
import { makeRng } from '../../kit/rng';

const DEG = Math.PI / 180;
const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const TH = 65 * DEG;
const R = 33;
export const BANDUNG = {
  id: 'bandung',
  name: 'Pulau Bandung',
  color: '#8fd0a8',
  x: Math.cos(TH) * R,
  z: Math.sin(TH) * R,
  r: 7.8,
  seed: 6,
  rotY: Math.PI / 2 - TH,
};
const CO = Math.cos(BANDUNG.rotY);
const SI = Math.sin(BANDUNG.rotY);
export const bandungToWorld = (x, z) => ({ x: BANDUNG.x + x * CO + z * SI, z: BANDUNG.z - x * SI + z * CO });
export function worldToBandung(wx, wz) {
  const dx = wx - BANDUNG.x;
  const dz = wz - BANDUNG.z;
  return { x: dx * CO - dz * SI, z: dx * SI + dz * CO };
}

// ------------------------------------------------------------ bentuk tanah

/** Sumbu x air terjun dan sungai. */
export const FALL_X = -0.55;
export const CRATER = { x: -0.35, z: 4.15, y: 3.44 };
export const riverX = (z) => FALL_X + 0.12 * Math.sin(z * 1.3);

function edgeR(a) {
  const t = Math.abs(a + 1.75) % (2 * Math.PI);
  const d = Math.min(t, 2 * Math.PI - t);
  const apron = 4 * (1 - sm(0.55, 1.25, d)); // dataran stasiun di sisi kota
  return BANDUNG.r * (1 + 0.09 * Math.sin(3 * a + BANDUNG.seed * 1.7) + 0.05 * Math.sin(5 * a + BANDUNG.seed * 2.9)) + apron;
}
/** Jarak dari (x, z) lokal ke tepi dataran; positif di dalam. */
export const bandungInset = (x, z) => edgeR(Math.atan2(z, x)) - Math.hypot(x, z);

function rawH(x, z) {
  const edge = sm(0, 1.5, bandungInset(x, z));
  const w = 1 - sm(2.5, 5.9, Math.abs(x + 0.3));
  const cl = 1 - sm(0.5, 1.15, Math.abs(x - FALL_X));
  const f = sm(0.75, 3.7, z) * (1 - cl) + sm(1.75, 2.35, z) * cl;
  let h = 4.9 * w * f * edge * (1 + 0.05 * Math.sin(x * 2.3 + z) + 0.04 * Math.sin(z * 3.1 - x * 1.7));
  const k = sm(1.05, 1.65, Math.hypot(x - CRATER.x, (z - CRATER.z) * 1.1));
  h = h * k + Math.min(h, 3.2) * (1 - k);
  if (z > 1.7 && z < 4) h += (Math.min(h, 3.4) - h) * (1 - sm(0.2, 0.42, Math.abs(x - FALL_X)));
  return h;
}

/** Tinggi tanah di titik lokal (teras kebun teh, kolam, dan alur sungai ikut). */
export function bandungH(x, z) {
  let h = rawH(x, z);
  if (h > 0.02 && h < 2 && Math.abs(x - FALL_X) > 1) {
    const s = 0.33;
    const k = Math.floor(h / s);
    h = s * (k + sm(0.72, 1, h / s - k));
  }
  const pool = 1 - sm(0.42, 0.66, Math.hypot(x - FALL_X, z - 1.35));
  const ch = z < 1.4 ? 1 - sm(0.2, 0.34, Math.abs(x - riverX(z))) : 0;
  return h - 0.3 * Math.max(pool, ch);
}

// ------------------------------------------------------------ jembatan bambu

const BRIDGE_LEN = 6.9; // BRL di pulau_bandung.py
export const BRIDGE = (() => {
  const a = bandungToWorld(-6.75, -2.6);
  const tunas = { x: Math.cos(100 * DEG) * 31, z: Math.sin(100 * DEG) * 31 };
  const l = Math.hypot(tunas.x - a.x, tunas.z - a.z);
  const ux = (tunas.x - a.x) / l;
  const uz = (tunas.z - a.z) / l;
  return { a, b: { x: a.x + ux * BRIDGE_LEN, z: a.z + uz * BRIDGE_LEN }, ux, uz, len: BRIDGE_LEN, rotY: Math.atan2(-uz, ux) };
})();
/** { s, side } di sepanjang jembatan (s dari sisi Bandung). */
function onBridge(wx, wz) {
  const dx = wx - BRIDGE.a.x;
  const dz = wz - BRIDGE.a.z;
  return { s: dx * BRIDGE.ux + dz * BRIDGE.uz, side: Math.abs(dx * BRIDGE.uz - dz * BRIDGE.ux) };
}
const deckY = (s) => 0.063 + 0.42 * Math.sin((Math.PI * s) / BRIDGE_LEN);

// ------------------------------------------------------------ dek kawah & tangga batu

// Lantai dek di atas titik tanah tertinggi di bawahnya.
export const DEK = (() => {
  const x = 1.55;
  const z = 3.95;
  let y = 0;
  for (let i = -5; i <= 5; i++) for (let k = -6; k <= 6; k++) y = Math.max(y, bandungH(x + i * 0.1, z + k * 0.11));
  return { x, z, y: y + 0.03 };
})();
const DEK_FLOOR = DEK.y + 0.035;

const TRAIL_CTRL = [
  [1.2, 0.45],
  [1.5, 1.1],
  [1.02, 1.75],
  [1.3, 2.4],
  [1.95, 2.95],
  [2.5, 3.4],
  [2.5, 3.95],
  [1.97, 3.95],
];
/** Tangga batu dari jalan sampai dek kawah: titik berjarak ±0,08 dengan tinggi halus. */
export const TRAIL = (() => {
  const P = TRAIL_CTRL;
  const pts = [];
  const cm = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) {
    const [p0, p1, p2, p3] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    const n = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.08));
    for (let k = 0; k < n; k++) pts.push({ x: cm(p0[0], p1[0], p2[0], p3[0], k / n), z: cm(p0[1], p1[1], p2[1], p3[1], k / n) });
  }
  pts.push({ x: P[P.length - 1][0], z: P[P.length - 1][1] });
  const raw = pts.map((p) => bandungH(p.x, p.z));
  const W = 5;
  let top = 0;
  pts.forEach((p, i) => {
    let sum = 0;
    let n = 0;
    for (let k = -W; k <= W; k++) {
      sum += raw[Math.min(raw.length - 1, Math.max(0, i + k))];
      n++;
    }
    // Tidak pernah turun dan tidak pernah di bawah tanah di tengah tangga.
    top = Math.min(DEK_FLOOR, Math.max(top, sum / n + 0.03, raw[i] + 0.03));
    p.y = top;
    const q = pts[Math.min(pts.length - 1, i + 1)];
    const o = pts[Math.max(0, i - 1)];
    p.yaw = Math.atan2(q.x - o.x, q.z - o.z);
  });
  pts[pts.length - 1].y = DEK_FLOOR;
  return pts;
})();
export const TRAIL_HALF = 0.3;
/** Titik tangga terdekat: { d, y }. */
export function trailAt(x, z) {
  let d = Infinity;
  let y = 0;
  if (x < 0 || x > 3.2 || z < -0.4 || z > 4.8) return { d, y };
  for (const p of TRAIL) {
    const q = Math.hypot(p.x - x, p.z - z);
    if (q < d) {
      d = q;
      y = p.y;
    }
  }
  return { d, y };
}

// ------------------------------------------------------------ letak benda

const JALAN_MID = -2.65;
export const PAVILION = { x: 3.7, z: -5.15, r: -0.3 };
export const ANGKOT = { x: 2.0, z: -2.42 };
export const PAPAN = { x: 0.9, z: -4.7 };
export const GEROBAK = { x: -5.45, z: -1.35, r: -0.35 };
export const SAUNG = { x: 2.6, z: 1.95, y: bandungH(2.6, 1.5) + 0.05 };
/** Panggung tari kecil di tengah taman, segaris dengan lorong stasiun. */
export const TARI = { x: -3.2, z: -4.95, r: 0.8, floor: 0.142 };
/** Rel di pulau ini lurus sejajar jalan toko; stasiun di x yang sama dengan panggung. */
export const REL_Z = -9.4;
const STASIUN_Z = REL_Z + 1.15;
export const GAPURA = { x: -5.95, z: JALAN_MID };
export const TOKO = [
  ['TokoBuku', -3.95],
  ['KopiPagi', -2.1],
  ['PiringanHitam', 0.95],
  ['KainBenang', 2.85],
];
export const TOKO_Z = -1.17;
export const JALAN_Z = -2.65;
export const LAMPU_X = [-5.3, -4.25, -2.1, 0.3, 1.45, 3.4, 5.1];
export const LAMPU_Z = -3.68;

// Lantai paviliun (bingkai benda: +z ke kota).
const PC = Math.cos(PAVILION.r + Math.PI);
const PS = Math.sin(PAVILION.r + Math.PI);
function inPavilion(x, z) {
  const dx = x - PAVILION.x;
  const dz = z - PAVILION.z;
  const lx = dx * PC - dz * PS;
  const lz = dx * PS + dz * PC;
  return Math.abs(lx) < 1.24 && Math.abs(lz) < 0.96;
}

const onRailBed = (x, z) => Math.abs(z - REL_Z) < 0.8;
/** Tapak stasiun (peron dan bangunan) diperlebar pad. */
const inStasiun = (x, z, pad = 0) => Math.abs(x - TARI.x) < 1.95 + pad && z > REL_Z + 0.55 - pad && z < STASIUN_Z + 1.9 + pad;

/**
 * Tanaman, batu, dan rumput: { NamaModel: [[x, y, z, rotY, skala], ...] }.
 * `lite` (HP): rumput dan bunga lebih sedikit.
 */
export function bandungPlants(lite = false) {
  const rnd = makeRng(2018);
  const out = {};
  const add = (n, v) => (out[n] ??= []).push(v);
  const spin = () => rnd() * 6.283;
  const offTrail = (x, z, pad = 0.46) => trailAt(x, z).d > pad;

  [
    [-5.9, 1.3, 1.2], [-5.3, 2.6, 1.45], [-4.4, 4.1, 1.3], [-6.3, 0.1, 1], [5.4, 1.5, 1.35], [5, 2.8, 1.5], [4.1, 4.2, 1.25], [6.0, 0.3, 1.1],
    [-3.1, 5.3, 1], [2.7, 5.3, 1.1], [6.3, -0.9, 0.95], [-5.2, 0.6, 0.9], [-6.6, 1.2, 0.85], [4.6, 0.7, 0.9], [3.3, 5, 0.9], [-3.9, 3.2, 0.9],
  ]
    .filter(([x, z]) => bandungInset(x, z) > 0.45)
    .forEach(([x, z, s], i) => add(i % 2 ? 'PinusB' : 'PinusA', [x, bandungH(x, z) - 0.03, z, x * 7, i % 2 ? s * 1.15 : s]));
  out.PohonUngu = [[-6.5, 0, -5.4, 1, 1.1], [2.0, 0, -6.7, 3, 0.85], [5.9, 0, -3.2, 2, 0.95], [-6.4, 0, -8.0, 5, 0.8]];
  out.PohonMerah = [[0.55, 0, -7.6, 0.4, 1.05], [4.6, 0, -7.6, 1.2, 0.95], [5.55, 0, -1.2, 2.6, 1], [-6.1, 0, -0.4, 4, 0.9]];

  // Kebun teh: satu baris di bibir tiap teras.
  for (let k = 0; k < 6; k++) {
    for (let x = -5.2; x < 4.9; x += 0.19) {
      if (Math.abs(x - FALL_X) <= 1.2 || (Math.abs(x - SAUNG.x) < 0.85 && k > 1 && k < 5)) continue;
      for (let z = 0.7; z < 4.4; z += 0.02) {
        if (rawH(x, z) < 0.33 * k + 0.12) continue;
        if (offTrail(x, z + 0.06)) add(rnd() < 0.5 ? 'TehA' : 'TehB', [x, bandungH(x, z + 0.06) - 0.01, z + 0.06, spin(), 0.95 + rnd() * 0.3]);
        break;
      }
    }
  }

  // Taman bunga melingkari panggung tari (terbuka di dua sisi), bunga liar, dan
  // petak bunga sepanjang peron.
  [['BungaR', 1.02], ['BungaY', 1.16], ['BungaW', 1.3], ['BungaV', 1.44]].forEach(([n, r0], q) => {
    const N = 30 + q * 5;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283;
      if (Math.abs(Math.cos(a)) < 0.36) continue;
      const z = TARI.z + Math.sin(a) * r0 * 0.86;
      if (z > LAMPU_Z - 0.16 || (z < STASIUN_Z + 1.75 && Math.abs(Math.cos(a)) < 0.7)) continue;
      add(n, [TARI.x + Math.cos(a) * r0 * 1.12, 0, z, spin(), 0.95 + rnd() * 0.3]);
    }
    for (let i = 0; i < (lite ? 14 : 40); i++) {
      const x = (rnd() - 0.5) * 13;
      const z = -5 - rnd() * 5.4;
      if (bandungInset(x, z) < 0.35 || Math.hypot(x - TARI.x, z - TARI.z) < 1.7 || onRailBed(x, z) || inStasiun(x, z, 0.15) || Math.hypot(x - PAVILION.x, z - PAVILION.z) < 1.75 || Math.abs(x - FALL_X) < 0.6) continue;
      add(n, [x, 0, z, spin(), 0.9 + rnd() * 0.3]);
    }
    for (let x = 0.4 + q * 0.07; x < 6; x += lite ? 0.56 : 0.28) {
      const z = REL_Z + 0.98 + q * 0.15 + 0.05 * Math.sin(x * 3);
      if (bandungInset(x, z) > 0.3) add(n, [x, 0, z, spin(), 0.85 + rnd() * 0.3]);
    }
  });

  // Batu: tepi kolam air terjun, tepi sungai, dan muka tebing.
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.28;
    if (Math.sin(a) < -0.75) continue;
    add(i % 4 ? 'BatuA' : 'BatuC', [FALL_X + Math.cos(a) * 0.74, -0.08, 1.35 + Math.sin(a) * 0.7, i * 2, 0.7 + rnd() * 0.5]);
  }
  for (let z = 0.4; bandungInset(FALL_X, z) > 0.3; z -= 0.36) {
    if ((z < -1.6 && z > -3.75) || onRailBed(0, z)) continue;
    for (const s of [-1, 1]) if (rnd() > 0.2) add(rnd() < 0.6 ? 'BatuB' : 'BatuA', [riverX(z) + s * (0.4 + rnd() * 0.08), -0.04, z, spin(), 0.55 + rnd() * 0.4]);
  }
  for (let i = 0; i < 14; i++) {
    const y = rnd() * 3;
    const x = FALL_X + (i % 2 ? 1 : -1) * (0.44 + rnd() * 0.3);
    let z = 1.5;
    while (z < 2.6 && bandungH(x, z) < y + 0.05) z += 0.02;
    add('BatuC', [x, y, z + 0.1, spin(), 0.7 + rnd() * 0.5]);
  }

  // Rumput di padang dan semak di gunung.
  for (let i = 0; i < (lite ? 1200 : 3400); i++) {
    const a = spin();
    const rr = edgeR(a) * Math.sqrt(rnd()) * 0.97;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    const h = bandungH(x, z);
    if (h < -0.02 || edgeR(a) - rr < 0.18) continue;
    if (z > -3.65 && z < -0.55 && Math.abs(x) < 5.75) continue;
    if (Math.hypot(x - PAVILION.x, z - PAVILION.z) < 1.6 || Math.hypot(x - TARI.x, z - TARI.z) < 0.95 || onRailBed(x, z) || inStasiun(x, z, 0.1) || Math.hypot(x - CRATER.x, z - CRATER.z) < 1.6) continue;
    if (Math.abs(x - FALL_X) < 1.05 && z > 1 && z < 3) continue;
    if (!offTrail(x, z) || (Math.abs(x - DEK.x) < 0.75 && Math.abs(z - DEK.z) < 0.9)) continue;
    if (h > 1.9 && rnd() < 0.3) add('Semak', [x, h - 0.03, z, spin(), 0.8 + rnd() * 0.8]);
    else if (h < 0.05 || h > 1.9 || rnd() < 0.3) add(rnd() < 0.5 ? 'RumputA' : 'RumputB', [x, h - 0.01, z, spin(), 0.8 + rnd() * 0.7]);
  }
  return out;
}

// ------------------------------------------------------------ berjalan

let ready = false;
/** Dinyalakan komponen setelah tanah dan jembatannya termuat. */
export function setBandungReady(on) {
  ready = !!on;
}
export const bandungReady = () => ready;

const REACH = 16;
const near = (wx, wz) => Math.abs(wx - BANDUNG.x) < REACH && Math.abs(wz - BANDUNG.z) < REACH;

/** Tinggi pijakan di titik dunia (tanah, jembatan, tangga, dek), atau null bila bukan di sini. */
export function bandungGroundY(wx, wz) {
  if (!ready || !near(wx, wz)) return null;
  const b = onBridge(wx, wz);
  const deck = b.side < 0.62 && b.s >= 0 && b.s <= BRIDGE.len ? deckY(b.s) : null;
  const { x, z } = worldToBandung(wx, wz);
  if (bandungInset(x, z) < 0) return deck;
  let y = bandungH(x, z);
  if (Math.abs(x) < 5.75 && z > -3.65 && z < -0.6) y = 0.04;
  if (inPavilion(x, z)) y = 0.19;
  if (Math.hypot(x - TARI.x, z - TARI.z) < TARI.r) y = TARI.floor;
  if (onRailBed(x, z)) y = Math.max(y, 0); // rel menutup alur sungai
  const t = trailAt(x, z);
  if (t.d < TRAIL_HALF + 0.06) y = t.y;
  if (Math.abs(x - DEK.x) < 0.5 && Math.abs(z - DEK.z) < 0.65) y = DEK_FLOOR;
  return deck === null ? y : Math.max(y, deck);
}

/** Boleh berdiri di titik dunia ini? Dataran, jembatan, tangga batu, dan dek kawah. */
export function bandungStand(wx, wz) {
  if (!ready || !near(wx, wz)) return false;
  const b = onBridge(wx, wz);
  if (b.side < 0.3 && b.s > -0.7 && b.s < BRIDGE.len + 0.3) return true;
  const { x, z } = worldToBandung(wx, wz);
  if (bandungInset(x, z) < 0.3) return false;
  if (x > DEK.x - 0.32 && x < DEK.x + 0.52 && Math.abs(z - DEK.z) < 0.47) return true;
  if (trailAt(x, z).d < TRAIL_HALF - 0.04) return true;
  if (Math.abs(x) < 5.75 && z > -3.7 && z < -1.6) return true; // jalan, juga di atas sungai
  return Math.abs(bandungH(x, z)) < 0.05;
}

// ------------------------------------------------------------ ajakan & kartu

export const BANDUNG_STORY = {
  name: 'Pulau Bandung',
  eyebrow: 'Prolog · Kota asal Eli',
  longDesc:
    'Dari mimpi seorang anak kecil dengan hobi tari tradisional, perjalanan ini dimulai.\n\nSebelum audisi dan panggung theater, ada Bandung, kota asal Eli. Di taman depan stasiun, dua selendang menari di panggung kecil. Di belakangnya ada jalan toko, angkot hijau, gerobak batagor, kebun teh, dan kawah di puncak gunung.\n\nYang dibangun di sini hanya suasananya; semua nama toko karangan. Setelah puas berkeliling, naik kereta atau menyeberang jembatan bambu ke Pulau Tunas, tempat Bab I dimulai.',
  accent: BANDUNG.color,
};

/** Kartu panggung tari; fakta Jaipong dari Perpustakaan (arsipBooks 'jaipong-akar'). */
export const TARI_STORY = {
  name: 'Mimpi di Panggung Kecil',
  eyebrow: 'Prolog · Pulau Bandung',
  longDesc:
    'Dari mimpi seorang anak kecil dengan hobi tari tradisional.\n\nJauh sebelum panggung JKT48, Eli sudah mengenal tari Jaipong. Gerakannya melekat sampai sekarang: saat sedang sangat bersemangat di panggung, kadang Jaipong-nya muncul sendiri di tengah koreografi.\n\nDua selendang di sini masih menari. Tengah panggungnya kosong, karena penarinya sudah berangkat mengejar mimpinya.\n\nCerita lengkapnya ada di Perpustakaan: "Akar Jaipong yang Tidak Mau Diam".',
  accent: '#f2a65a',
};

/** Kartu papan foto; acara dan tanggal dari caption foto di arsip galeri. */
export const PAPAN_STORY = {
  name: 'Pulang Manggung',
  eyebrow: 'Pulau Bandung · Papan foto penggemar',
  longDesc:
    'Foto-foto saat Eli tampil di Bandung.\n\n• 20 Jul 2024 · Pestipalin Festival\n• 27 Apr 2025 · Soundsfest Bandung\n• 18 Okt 2025 · Axioo Hype in Store, Bandung Electronic Center\n\nSemua foto: @armeniaca15, dari Galeri Armeniaca.',
  accent: BANDUNG.color,
};

const spot = (id, label, x, z, radius) => ({ id, label, ...bandungToWorld(x, z), radius, lini: true });
export const BANDUNG_LANDMARKS = [
  spot('bandung-tari', 'Naik ke panggung tari kecil', TARI.x, TARI.z, 1.35),
  spot('bandung-angklung', 'Bunyikan angklung', PAVILION.x, PAVILION.z, 1.7),
  spot('bandung-angkot', 'Bunyikan klakson angkot', ANGKOT.x, ANGKOT.z, 1.25),
  spot('bandung-papan', 'Lihat papan Pulang Manggung', PAPAN.x, PAPAN.z, 1.3),
];
