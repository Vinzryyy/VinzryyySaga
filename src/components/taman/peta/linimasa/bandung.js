/**
 * Pulau Bandung: prolog Kepulauan Kereta Kenangan, untuk kota asal Eli.
 * Pemberhentian pertama kereta dari Stasiun Kota; jembatan bambu menyambung
 * ke Pulau Tunas (Bab I). Pusatnya panggung tari kecil: mimpi seorang anak
 * yang hobi menari tradisional (Jaipong, lihat arsipBooks 'jaipong-akar').
 *
 * Suasana umum Bandung (jalan art deco, angkot, batagor, kebun teh) dan tempat
 * umum yang dikenal: Gedung Sate, Jalan Braga, bola batu; semuanya
 * miniatur, bukan salinan persis. Nama toko karangan; tidak ada tempat pribadi atau keluarga.
 *
 * Modul murni: bentuk tanah, jembatan, jalan setapak, letak benda, dan batas
 * berdiri. Bentuk tanah harus sama dengan scripts/blender/pulau_bandung.py
 * (raw_h, ground_h). Bingkai lokal: +z menjauhi kota, jalan toko sejajar x.
 */
import { makeRng } from '../../kit/rng';
import { LAPANGAN, bebasRaya, diRaya, jarakLingkar, jarakRaya, titikLingkar } from './lingkar';
import { diPeron, selatanH, selatanInset } from './selatan';
import { AIR_DANAU, BEDENG, DERMAGA_Y, GAPURA as GAPURA_KAMPUNG, KIOS, PAPAN_DANAU, PERAHU, SETAPAK_HALF, diDermaga, diRindang, jarakDanau, jarakSetapak, menaraPijak, menaraY, timurH, timurInset } from './timur';

export { LAPANGAN, jarakLingkar, titikLingkar };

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
/** Mata air di puncak gunung, asal air terjun. */
export const MATA_AIR = { x: FALL_X, z: 3.75, y: 3.44 };
export const riverX = (z) => FALL_X + 0.12 * Math.sin(z * 1.3);

function edgeR(a) {
  const t = Math.abs(a + 1.75) % (2 * Math.PI);
  const d = Math.min(t, 2 * Math.PI - t);
  const apron = 4 * (1 - sm(0.55, 1.25, d)); // dataran stasiun di sisi kota
  const belakang = 1.78 * (1 - sm(0.45, 1.1, Math.abs(a - 1.38))); // padang di belakang gunung
  // Tanah timur: lapangan dan Gedung Sate (sisi utaranya sempit, di sana ada rel).
  const e = a + 0.2;
  const timur = 7.5 * (1 - (e < 0 ? sm(0.2, 0.65, -e) : sm(0.35, 1, e)));
  return BANDUNG.r * (1 + 0.09 * Math.sin(3 * a + BANDUNG.seed * 1.7) + 0.05 * Math.sin(5 * a + BANDUNG.seed * 2.9)) + apron + belakang + timur;
}
/** Jarak ke tepi dataran lama (tanah dari Blender). */
export const insetLama = (x, z) => edgeR(Math.atan2(z, x)) - Math.hypot(x, z);
/** Jarak dari (x, z) lokal ke tepi dataran, termasuk Bandung Timur dan Selatan (timur.js, selatan.js); positif di dalam. */
export const bandungInset = (x, z) => Math.max(insetLama(x, z), timurInset(x, z), selatanInset(x, z));

function rawH(x, z) {
  if (x > 11) return 0; // lapangan dan Bandung Timur rata
  const edge = sm(0, 1.5, insetLama(x, z));
  const w = 1 - sm(2.5, 5.9, Math.abs(x + 0.3));
  const cl = 1 - sm(0.5, 1.15, Math.abs(x - FALL_X));
  const f = sm(0.75, 3.7, z) * (1 - cl) + sm(1.75, 2.35, z) * cl;
  const ombak = 1 + 0.05 * Math.sin(x * 2.3 + z) + 0.04 * Math.sin(z * 3.1 - x * 1.7);
  let h = 4.9 * w * f * edge * ombak * (1 - sm(4.6, 6.3, z));
  const m = sm(0.4, 0.75, Math.hypot(x - MATA_AIR.x, z - MATA_AIR.z));
  h = h * m + Math.min(h, 3.25) * (1 - m);
  if (z > 1.7 && z < 4) h += (Math.min(h, 3.4) - h) * (1 - sm(0.2, 0.42, Math.abs(x - FALL_X)));
  return h;
}

/** Tinggi tanah di titik lokal (teras kebun teh, kolam, dan alur sungai ikut). */
export function bandungH(x, z) {
  if (z > 14 && selatanInset(x, z) > 0) return selatanH(x, z);
  if (x > 11) return timurH(x, z);
  let h = rawH(x, z);
  if (h > 0.02 && h < 2 && Math.abs(x - FALL_X) > 1) {
    const s = 0.33;
    const k = Math.floor(h / s);
    const t = 1 - sm(4.4, 5.2, z); // teras hanya di lereng kebun teh
    h += (s * (k + sm(0.72, 1, h / s - k)) - h) * t;
  }
  const pool = 1 - sm(0.42, 0.66, Math.hypot(x - FALL_X, z - 1.35));
  const ch = z < 1.4 ? 1 - sm(0.2, 0.34, Math.abs(x - riverX(z))) : 0;
  return h - 0.3 * Math.max(pool, ch);
}

// ------------------------------------------------------------ jembatan bambu

/**
 * Di belakang stasiun, seberang rel: yang baru keluar stasiun melihat kiri dan
 * kanan Bandung dulu, bukan langsung jembatan ke Jakarta.
 */
export const BRIDGE = (() => {
  const a = bandungToWorld(-6.05, -10.38);
  const b = bandungToWorld(-15.3, -11.75);
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const ux = (b.x - a.x) / len;
  const uz = (b.z - a.z) / len;
  return { a, b, ux, uz, len, rotY: Math.atan2(-uz, ux), skala: len / 6.9 }; // 6.9 = BRL di pulau_bandung.py
})();
/** Ujung jembatan di Pulau Tunas: pohon dan semak tidak boleh menghalangi yang turun. */
export const dekatUjungJembatan = (wx, wz, pad = 0) => {
  const b = onBridge(wx, wz);
  return b.side < 0.4 + pad && b.s > BRIDGE.len - 1.6 && b.s < BRIDGE.len + 1.6;
};
/** Perlintasan papan di atas rel menuju jembatan. */
export const LINTASAN = { x: -5.6, z: -9.4 };
/** Lantai papan kecil di antara perlintasan dan pangkal jembatan (lokal: tengah, setengah lebar). */
export const PANGKAL = { x: -5.58, z: -10.38, hx: 0.5, hz: 0.42, y: 0.063 };
const diPangkal = (x, z, pad = 0) => Math.abs(x - PANGKAL.x) < PANGKAL.hx - pad && z < PANGKAL.z + PANGKAL.hz && z > PANGKAL.z - PANGKAL.hz + pad;
/** { s, side } di sepanjang jembatan (s dari sisi Bandung). */
function onBridge(wx, wz) {
  const dx = wx - BRIDGE.a.x;
  const dz = wz - BRIDGE.a.z;
  return { s: dx * BRIDGE.ux + dz * BRIDGE.uz, side: Math.abs(dx * BRIDGE.uz - dz * BRIDGE.ux) };
}
const deckY = (s) => 0.063 + 0.42 * Math.sin((Math.PI * s) / BRIDGE.len);

// ------------------------------------------------------------ dek puncak & tangga batu

// Lantai dek di atas titik tanah tertinggi di bawahnya.
export const DEK = (() => {
  const x = 1.55;
  const z = 4.25;
  let y = 0;
  for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) y = Math.max(y, bandungH(x + i * 0.13, z + k * 0.1));
  return { x, z, y: y + 0.03 };
})();
const DEK_FLOOR = DEK.y + 0.035;
/** Teras warung kecil di sebelah barat dek puncak, lantainya serata. */
export const WARUNG = { x: 0.28, z: 4.225, hx: 0.63, hz: 0.725, y: DEK_FLOOR };
const diWarung = (x, z, pad = 0) => x > WARUNG.x - WARUNG.hx + pad && x < DEK.x - 0.4 && Math.abs(z - WARUNG.z) < WARUNG.hz - pad;

const TRAIL_CTRL = [
  [1.2, 0.45],
  [1.5, 1.1],
  [1.02, 1.75],
  [1.3, 2.4],
  [1.95, 2.85],
  [2.3, 3.2],
  [1.95, 3.5],
  [1.55, 3.83],
];
/** Tangga batu dari jalan sampai dek puncak: titik berjarak ±0,08 dengan tinggi halus. */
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
export const GEROBAK = { x: 9.0, z: 1.75, r: 0 };
/** Meja kopi berpayung: [x, z]. */
export const MEJA_KOPI = [[12.5, 1.95], [-1.2, -4.15]];
export const SAUNG = { x: 2.6, z: 1.95, y: bandungH(2.6, 1.5) + 0.05 };
/** Panggung tari kecil di tengah taman, segaris dengan lorong stasiun. */
export const TARI = { x: -3.2, z: -4.95, r: 0.8, floor: 0.142 };
/** Titian bambu kecil di atas sungai: dari stasiun langsung ke paviliun. */
export const TITIAN = { x: riverX(-6.1), z: -6.1, half: 0.66, w: 0.27 };
export const titianY = (x) => 0.075 + 0.075 * Math.cos((Math.PI * Math.min(1, Math.abs(x - TITIAN.x) / TITIAN.half)) / 2);
const onTitian = (x, z, pad = 0) => Math.abs(x - TITIAN.x) < TITIAN.half && Math.abs(z - TITIAN.z) < TITIAN.w + pad;
/** Batu pijak di rumput: [titik belok, ...] per jalur. */
const PIJAK_JALUR = [
  [[-1.55, -6.05], [-1.2, -6.1]],
  [[0.2, -6.1], [1.1, -6.3], [2.0, -6.35], [2.75, -6.75], [3.7, -6.95], [4.85, -6.5], [5.45, -5.5], [5.3, -4.3], [5.0, -3.85]],
  [[-4.5, -3.75], [-4.9, -4.55], [-4.95, -4.9], [-4.75, -6.1], [-5.5, -6.8], [-5.6, -8.5]],
  // Memutari kaki gunung ke padang di belakangnya.
  [[6.75, -1.9], [6.7, -0.4], [6.3, 1.0], [5.85, 2.3], [6.15, 3.9], [6.1, 5.4], [5.2, 6.9], [3.2, 7.4], [1.2, 7.7]],
];
export const PIJAK = (() => {
  const out = [];
  for (const J of PIJAK_JALUR) {
    let carry = 0;
    for (let i = 1; i < J.length; i++) {
      const [ax, az] = J[i - 1];
      const l = Math.hypot(J[i][0] - ax, J[i][1] - az);
      let d = carry;
      for (; d < l; d += 0.3) {
        const k = out.length;
        out.push([ax + ((J[i][0] - ax) * d) / l + 0.05 * Math.sin(k * 5.1), az + ((J[i][1] - az) * d) / l + 0.05 * Math.sin(k * 3.7), k * 2.4, 0.9 + 0.18 * Math.sin(k * 7.3)]);
      }
      carry = d - l;
    }
  }
  return out;
})();
const onPijak = (x, z, pad) => PIJAK.some(([px, pz]) => Math.abs(px - x) < pad && Math.abs(pz - z) < pad);
/** Tepi anak tangga di sisi jurang (lereng yang lebih rendah): [x, z, sisi]. */
export function tepiJurang(p, d = 0.3) {
  const cx = Math.cos(p.yaw);
  const sz = Math.sin(p.yaw);
  const s = bandungH(p.x - cx * 0.4, p.z + sz * 0.4) <= bandungH(p.x + cx * 0.4, p.z - sz * 0.4) ? -1 : 1;
  return [p.x + s * cx * d, p.z - s * sz * d, s];
}
/** Lentera di tangga gunung dan dek: [x, y, z] nyalanya. */
export const LENTERA_JALUR = (() => {
  const out = [0.1, 0.36, 0.62, 0.86].map((f) => {
    const p = TRAIL[Math.round(f * (TRAIL.length - 1))];
    const [x, z] = tepiJurang(p);
    return [x, p.y + 0.52, z];
  });
  out.push([DEK.x - 0.62, DEK.y + 0.66, DEK.z + 0.44]);
  return out;
})();
/** Rel di pulau ini lurus sejajar jalan toko; stasiun di x yang sama dengan panggung. */
export const REL_Z = -9.4;
const STASIUN_Z = REL_Z + 1.15;
/** Gapura selamat datang: di antara stasiun dan taman, segaris lorong peron. */
export const GAPURA = { x: TARI.x, z: -6.3 };
export const TOKO = [
  ['TokoBuku', -3.95],
  ['KopiPagi', -2.1],
  ['PiringanHitam', 0.95],
  ['KainBenang', 2.85],
];
export const TOKO_Z = -1.17;
export const JALAN_Z = -2.65;
export const LAMPU_X = [-4.25, -2.1, 0.3, 1.45, 3.4, 5.1];
export const LAMPU_Z = -3.68;

/** Gedung Sate di ujung timur jalan toko, menghadap gapura (panjangnya sejajar z). */
export const SATE = { x: 13.15, z: -2.65, halfX: 0.72, halfZ: 1.92, puncak: 3.22 };
/** Piknik dan dua anak yang melempar bola: di padang timur yang lapang. */
export const PIKNIK = { x: 27.6, z: 8.4, r: 0.25 };
export const ANAK_BOLA = [[27.3, 1.6], [28.8, 1.35]];
const inSate = (x, z, pad = 0) => Math.abs(x - SATE.x) < SATE.halfX + pad && Math.abs(z - SATE.z) < SATE.halfZ + pad;
/**
 * Jembatan penyeberangan Asia Afrika di ujung barat jalan toko: bentangannya
 * sejajar z, kedua menara mengapit jalan, tulisannya di dinding kolong.
 */
export const JPO = { x: -5.68, z: -2.625, dalam: 1.03, tebal: 0.75, half: 0.66 };
const inMenara = (x, z, pad = 0) => Math.abs(x - JPO.x) < JPO.half + pad && Math.abs(Math.abs(z - JPO.z) - JPO.dalam - JPO.tebal / 2) < JPO.tebal / 2 + pad;
/** Aspal, trotoar, dan paving di lapangan serta sambungannya ke jalan toko. */
function diLapangan(x, z) {
  if (x < 5.5 || x > 12.6) return false;
  const dz = Math.abs(z - LAPANGAN.z);
  if (Math.abs(jarakLingkar(x, z)) < LAPANGAN.half + LAPANGAN.trotoar) return true;
  if (Math.hypot(x - LAPANGAN.x, z - LAPANGAN.z) < LAPANGAN.paving) return true;
  if (x < 6.4 && dz < 1) return true;
  return dz < 0.45 && x > 6.4;
}
/** Tiga anak yang berlatih menari di tepi air mancur. */
export const ANAK_TARI = [-0.95, -1.57, -2.19].map((t) => [LAPANGAN.x + Math.cos(t) * 1.07, LAPANGAN.z + Math.sin(t) * 1.07]);
export const LAMPU_TAMAN = [0.62, -0.62, 2.5, -2.5].map((t) => titikLingkar(t, 0.9));

/** Aspal dan trotoar di bawah jembatan, menyambung ujung jalan toko. */
export const diAspal = (x, z) => (Math.abs(x - JPO.x) < 0.86 && Math.abs(z - JPO.z) < 1.03) || diLapangan(x, z) || diRindang(x, z) || diPeron(x, z) || diRaya(x, z);
/** Permukaan jalan (untuk telapak kaki), termasuk jalan toko. */
export const diJalan = (x, z) => (Math.abs(x) < 5.75 && z > -3.65 && z < -1.6) || diAspal(x, z);
export const BOLA_BATU = [0.55, 1.05, 1.57, 2.09, 2.59].flatMap((t) => [titikLingkar(t, -0.88), titikLingkar(-t, -0.88)]);
/** Lukisan di kaki lima: [x, z]; papan nama Jalan Braga: [x, z, putar], serong supaya terbaca dari jalan dan dari lapangan. */
export const LUKISAN_BRAGA = [[4.05, -1.42], [4.62, -1.36], [5.19, -1.42]];
export const PAPAN_BRAGA = [[5.45, -1.98, Math.PI / 2 - 0.6], [-3.05, -3.62, Math.PI / 2 + 0.35]];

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

export const onRailBed = (x, z) => Math.abs(z - REL_Z) < 0.8;
/** Tapak stasiun (peron dan bangunan) diperlebar pad. */
const inStasiun = (x, z, pad = 0) => Math.abs(x - TARI.x) < 1.95 + pad && z > REL_Z + 0.55 - pad && z < STASIUN_Z + 1.9 + pad;

/**
 * Tanaman, batu, dan rumput: { NamaModel: [[x, y, z, rotY, skala], ...] }.
 * `lite` (HP): rumput dan bunga lebih sedikit.
 */
export function bandungPlants(lite = false) {
  const rnd = makeRng(2018);
  const out = {};
  const add = (n, v) => {
    if (diAspal(v[0], v[2]) || jarakSetapak(v[0], v[2]) < SETAPAK_HALF || Math.hypot(v[0] - GEROBAK.x, v[2] - GEROBAK.z) < 0.7 || !bebasRaya(v[0], v[2], n.startsWith('Po') || n.startsWith('Pi') ? 0.4 : 0) || MEJA_KOPI.some(([a, b]) => Math.hypot(v[0] - a, v[2] - b) < 0.8) || Math.hypot(v[0] - PIKNIK.x, v[2] - PIKNIK.z) < 0.78) return;
    if (!inSate(v[0], v[2], 0.12) && !inMenara(v[0], v[2], 0.14)) (out[n] ??= []).push(v);
  };
  const spin = () => rnd() * 6.283;
  const offTrail = (x, z, pad = 0.46) => trailAt(x, z).d > pad;

  [
    [-5.9, 1.3, 1.2], [-5.3, 2.6, 1.45], [-4.4, 4.1, 1.3], [-6.3, 0.1, 1], [5.4, 1.5, 1.35], [5, 2.8, 1.5], [4.1, 4.2, 1.25], [7.4, 0.4, 1.1],
    [-3.1, 5.3, 1], [2.7, 5.3, 1.1], [-5.2, 0.6, 0.9], [-6.6, 1.2, 0.85], [4.6, 0.7, 0.9], [3.3, 5, 0.9], [-3.9, 3.2, 0.9],
    [7.0, 3.3, 1.2], [8.1, 4.2, 1.35], [6.4, 2.1, 1], [12.4, 2.6, 1.15], [15.9, 2.9, 1.2], [12.9, 3.6, 1], [14.7, -2.3, 1.05], [10.2, 4.3, 1.1],
  ]
    .filter(([x, z]) => insetLama(x, z) > 0.45 && z < 4.9)
    .forEach(([x, z, s], i) => add(i % 2 ? 'PinusB' : 'PinusA', [x, bandungH(x, z) - 0.03, z, x * 7, i % 2 ? s * 1.15 : s]));
  // Peneduh besar seperti di jalan-jalan tua Bandung; yang berbunga tinggal beberapa.
  out.PohonHijau = [[-6.5, 0, -5.4, 1, 1.5], [6.4, 0, -5.55, 2, 1.45], [12.1, 0, 1.0, 4.1, 1.4], [-6.1, 0, -0.4, 4, 1.4], [9.0, 0, 3.3, 1.7, 1.45], [9.6, 0, -5.95, 2.4, 1.35], [0.55, 0, -7.6, 0.4, 1.35], [7.6, 0, 1.6, 2.2, 1.3]];
  out.PohonUngu = [[2.0, 0, -6.7, 3, 0.85], [-6.4, 0, -8.0, 5, 0.8], [11.9, 0, -5.9, 0.6, 0.9]];
  out.PohonMerah = [[4.6, 0, -7.6, 1.2, 0.95], [3.9, 0, 7.9, 1.4, 1], [-2.9, 0, 7.7, 3.6, 0.9]];

  for (const n of ['PohonHijau', 'PohonUngu', 'PohonMerah', 'PinusA', 'PinusB']) out[n] = out[n].filter(([x, , z]) => jarakRaya(x, z) > 0.95);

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
    const N = q < 2 ? 22 + q * 4 : 0; // cukup dua lingkar, supaya tamannya lega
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
      if (bandungInset(x, z) < 0.35 || Math.hypot(x - TARI.x, z - TARI.z) < 1.7 || onRailBed(x, z) || inStasiun(x, z, 0.15) || Math.hypot(x - PAVILION.x, z - PAVILION.z) < 1.75 || Math.abs(x - FALL_X) < 0.6 || onPijak(x, z, 0.2)) continue;
      add(n, [x, 0, z, spin(), 0.9 + rnd() * 0.3]);
    }
    // Petak bunga di dalam lapangan, di sela bola batu.
    for (let i = 0; i < (lite ? 16 : 34); i++) {
      const a = ((i + q * 0.25) / (lite ? 16 : 34)) * 6.283;
      if (Math.abs(Math.sin(a)) < 0.32) continue;
      const rr = 1.36 + q * 0.07;
      add(n, [LAPANGAN.x + Math.cos(a) * rr, 0, LAPANGAN.z + Math.sin(a) * rr, spin(), 0.9 + rnd() * 0.3]);
    }
    // Padang bunga di rumput utara: hanyut berkelompok, tengahnya untuk bermain bola.
    for (let i = 0; i < (lite ? 26 : 74); i++) {
      const x = 6.6 + rnd() * 7.2;
      const z = -7.4 + rnd() * 3.1;
      const kelompok = Math.sin(x * 1.9 + q * 1.4) + Math.sin(z * 2.7 + x * 0.6 - q);
      if (kelompok < 0.1 || insetLama(x, z) < 0.35 || inSate(x, z, 0.25) || onRailBed(x, z) || (x > 7 && x < 9.2 && Math.abs(z + 6.55) < 0.5)) continue;
      add(n, [x, 0, z, spin(), 0.9 + rnd() * 0.35]);
    }
    for (let x = 0.4 + q * 0.07; x < 6; x += lite ? 0.56 : 0.28) {
      const z = REL_Z + 0.98 + q * 0.15 + 0.05 * Math.sin(x * 3);
      if (bandungInset(x, z) > 0.3) add(n, [x, 0, z, spin(), 0.85 + rnd() * 0.3]);
    }
  });

  // Taman barat di ujung Asia Afrika dan padang di belakang gunung: bunga berkelompok.
  ['BungaR', 'BungaY', 'BungaW', 'BungaV'].forEach((n, q) => {
    for (let i = 0; i < (lite ? 40 : 110); i++) {
      const barat = i % 4 === 0;
      const x = barat ? -8.6 + rnd() * 2.1 : -4.2 + rnd() * 9.6;
      const z = barat ? -6.2 + rnd() * 6.8 : 6.4 + rnd() * 3.5;
      if (insetLama(x, z) < 0.35 || Math.abs(bandungH(x, z)) > 0.05 || onPijak(x, z, 0.24) || (barat && Math.abs(z + 2.65) < 0.6)) continue;
      if (Math.sin(x * 1.7 + q * 1.5) + Math.sin(z * 2.3 - x * 0.8 + q) < 0.15) continue;
      add(n, [x, 0, z, spin(), 0.9 + rnd() * 0.35]);
    }
  });

  // Batu: tepi kolam air terjun, tepi sungai, dan muka tebing.
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.28;
    if (Math.sin(a) < -0.75) continue;
    add(i % 4 ? 'BatuA' : 'BatuC', [FALL_X + Math.cos(a) * 0.74, -0.08, 1.35 + Math.sin(a) * 0.7, i * 2, 0.7 + rnd() * 0.5]);
  }
  for (let z = 0.4; bandungInset(FALL_X, z) > 0.3; z -= 0.36) {
    if ((z < -1.6 && z > -3.75) || onRailBed(0, z) || Math.abs(z - TITIAN.z) < 0.3) continue;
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
  for (let i = 0; i < (lite ? 1500 : 4600); i++) {
    const a = spin();
    const rr = edgeR(a) * Math.sqrt(rnd()) * 0.97;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    const h = bandungH(x, z);
    if (h < -0.02 || edgeR(a) - rr < 0.18) continue;
    if (z > -3.65 && z < -0.55 && Math.abs(x) < 5.75) continue;
    if (diAspal(x, z)) continue;
    if (Math.hypot(x - PAVILION.x, z - PAVILION.z) < 1.6 || Math.hypot(x - TARI.x, z - TARI.z) < 0.95 || onRailBed(x, z) || inStasiun(x, z, 0.1) || onPijak(x, z, 0.17) || onTitian(x, z, 0.1)) continue;
    if (Math.abs(x - FALL_X) < 1.05 && z > 1 && z < 3) continue;
    if (!offTrail(x, z) || (Math.abs(x - DEK.x) < 0.9 && Math.abs(z - DEK.z) < 0.75) || Math.hypot(x - MATA_AIR.x, z - MATA_AIR.z) < 0.75) continue;
    // Di depan dek hanya rumput: semak menutup pandangan ke padang dan laut.
    const pandang = z > DEK.z && Math.abs(x - 0.9) < 3;
    if (h > 1.9 && !pandang && rnd() < 0.3) add('Semak', [x, h - 0.03, z, spin(), 0.8 + rnd() * 0.8]);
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

const near = (wx, wz) => wx > BANDUNG.x - 21 && wx < BANDUNG.x + 46 && wz > BANDUNG.z - 24 && wz < BANDUNG.z + 33;

/** Lantai Stasiun Bandung (scripts/blender/pulau_bandung.py): peron, lorong tengah, dua anak tangga ke taman. */
export const LANTAI_STASIUN = 0.18;
export function stasiunY(x, z) {
  const mx = Math.abs(x - TARI.x);
  const mz = STASIUN_Z - z; // bingkai model: +z ke rel
  if (mx < 1.95 && mz > -0.36 && mz < 0.55) return LANTAI_STASIUN;
  if (mx < 0.44 && mz > -1.6 && mz <= -0.36) return LANTAI_STASIUN;
  if (mx < 0.55 && mz > -1.74 && mz <= -1.6) return 0.12;
  if (mx < 0.63 && mz > -1.88 && mz <= -1.74) return 0.06;
  return null;
}

/** Tinggi pijakan di titik dunia (tanah, jembatan, tangga, dek), atau null bila bukan di sini. */
export function bandungGroundY(wx, wz) {
  if (!ready || !near(wx, wz)) return null;
  const b = onBridge(wx, wz);
  const deck = b.side < 0.62 && b.s >= 0 && b.s <= BRIDGE.len ? deckY(b.s) : null;
  const { x, z } = worldToBandung(wx, wz);
  if (deck === null && diPangkal(x, z)) return PANGKAL.y;
  if (bandungInset(x, z) < 0) return deck;
  let y = bandungH(x, z);
  if ((Math.abs(x) < 5.75 && z > -3.65 && z < -0.6) || diAspal(x, z)) y = 0.04;
  if (x > 18) {
    const m = menaraY(x, z);
    if (m !== null) return Math.max(m, y);
    if (diDermaga(x, z, 0.04)) return DERMAGA_Y;
    if (jarakDanau(x, z) < 0) return Math.max(y, AIR_DANAU);
  }
  if (inPavilion(x, z)) y = 0.19;
  if (Math.hypot(x - TARI.x, z - TARI.z) < TARI.r) y = TARI.floor;
  if (onTitian(x, z, 0.06)) y = titianY(x);
  if (onRailBed(x, z)) y = Math.max(y, 0); // rel menutup alur sungai
  const st = stasiunY(x, z);
  if (st !== null) y = Math.max(y, st);
  const t = trailAt(x, z);
  if (t.d < TRAIL_HALF + 0.06) y = t.y;
  if (Math.abs(x - DEK.x) < 0.65 && Math.abs(z - DEK.z) < 0.5) y = DEK_FLOOR;
  else if (diWarung(x, z)) y = WARUNG.y;
  return deck === null ? y : Math.max(y, deck);
}

/** Boleh berdiri di titik dunia ini? Dataran, jembatan, tangga batu, dan dek puncak. */
export function bandungStand(wx, wz) {
  if (!ready || !near(wx, wz)) return false;
  const b = onBridge(wx, wz);
  if (b.side < 0.3 && b.s > -0.7 && b.s < BRIDGE.len + 0.3) return true;
  const { x, z } = worldToBandung(wx, wz);
  if (diPangkal(x, z, 0.12)) return true;
  if (bandungInset(x, z) < 0.3 || inSate(x, z, 0.12) || Math.hypot(x - LAPANGAN.x, z - LAPANGAN.z) < LAPANGAN.kolam + 0.06 || inMenara(x, z, 0.1)) return false;
  if (z > 14 && selatanInset(x, z) > 0.3) return true; // padang dan bukitnya
  if (x > 18) {
    const m = menaraPijak(x, z);
    if (m !== null) return m;
  }
  if (x > 14.8) return diDermaga(x, z, -0.08) || jarakDanau(x, z) > 0.1;
  if (diWarung(x, z, 0.14) && (x < DEK.x - 0.66 || (z > DEK.z - 0.36 && z < DEK.z + 0.32))) return true;
  if (z > DEK.z - 0.52 && z < DEK.z + 0.32 && Math.abs(x - DEK.x) < 0.47) return true;
  if (trailAt(x, z).d < TRAIL_HALF - 0.04) return true;
  if (Math.abs(x) < 5.75 && z > -3.7 && z < -1.6) return true; // jalan, juga di atas sungai
  if (onTitian(x, z, -0.05)) return true;
  return Math.abs(bandungH(x, z)) < 0.05;
}

// ------------------------------------------------------------ ajakan & kartu

export const BANDUNG_STORY = {
  name: 'Pulau Bandung',
  eyebrow: 'Prolog · Kota asal Eli',
  longDesc:
    'Dari mimpi seorang anak kecil dengan hobi tari tradisional, perjalanan ini dimulai.\n\nSebelum audisi dan panggung theater, ada Bandung, kota asal Eli. Di taman depan stasiun, dua selendang menari di panggung kecil. Di belakangnya ada jembatan Asia Afrika dengan pesan di dinding kolongnya, Jalan Braga dengan lukisan di kaki lima, angkot hijau, lapangan dengan air mancur dan gerobak batagor, Gedung Sate di ujungnya, jalan rindang ke danau pasar apung di belakangnya, kebun stroberi, kampung warna-warni, menara pandang di antara pinus, kebun teh, dan padang bunga menghadap laut di belakang gunung.\n\nDari panggung itu ada jejak kaki kecil. Ikuti, dan kamu akan menjalani satu hari Helisma sepulang sekolah.\n\nTempat-tempatnya miniatur, letaknya didekatkan, dan semua nama toko karangan. Setelah puas berkeliling, naik kereta, naik kereta cepat dari Bandung Selatan, atau menyeberang jembatan bambu di belakang stasiun ke Pulau Tunas, tempat Bab I dimulai.',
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

/** Sanggar Tari: paviliun bambu tempat jejak kaki kecil berhenti (jejak.js); ruang dalamnya di pages/TamanSanggar.jsx. */
export const SANGGAR_ID = 'masuk-sanggar';
export const SANGGAR_STORY = {
  name: 'Sanggar Tari',
  eyebrow: 'Prolog · Pulau Bandung',
  longDesc:
    'Lantai papan, cermin panjang, dan kendang di sudut. Selendangnya tergantung rapi, menunggu ada yang mulai.\n\nIkuti iramanya. Tidak perlu hafal gerakannya.\n\nRuang ini rekaan penggemar, bukan tiruan sanggar yang sebenarnya.',
  cta: 'Masuki sanggar',
  route: '/armeniacaTown/sanggar',
  accent: '#f2a65a',
};

/** Kartu Gedung Sate; fakta umum dari Wikipedia dan laman pariwisata. */
export const SATE_STORY = {
  name: 'Gedung Sate',
  eyebrow: 'Pulau Bandung · Ikon kota',
  longDesc:
    'Coba lihat puncak menaranya. Ada enam bulatan yang tertusuk seperti sate, dan dari situlah namanya.\n\nGedung aslinya dirancang J. Gerber dan mulai dibangun tahun 1920. Jendelanya lengkung, badannya putih, dan atap menaranya bertingkat seperti atap pura.\n\nYang ini miniatur buatan penggemar. Yang asli jauh lebih besar, dan ada di Bandung.',
  accent: BANDUNG.color,
};

/**
 * Pesan di dinding kolong jembatan: kalimat Armeniaca sendiri dari halaman
 * Tentang (siteConfig: etymology dan philosophy), bukan kutipan Eli.
 */
export const PESAN_ARMENIACA = [
  ['Yang dingin akan lewat,', 'yang baru akan mekar.'],
  ['Setiap panggung Eli adalah momen', 'yang sekejap. Tugas Armeniaca adalah', 'memastikan cahaya itu tetap terjaga.'],
];
export const JPO_STORY = {
  name: 'Pesan di Bawah Jembatan',
  eyebrow: 'Pulau Bandung · Jembatan Asia Afrika',
  longDesc:
    'Di Jalan Asia Afrika, Bandung, ada jembatan penyeberangan yang dinding kolongnya bertuliskan kalimat tentang kotanya. Di sini dindingnya memuat pesan Armeniaca.\n\n"Yang dingin akan lewat, yang baru akan mekar."\n\n"Setiap panggung Eli adalah momen yang sekejap. Tugas Armeniaca adalah memastikan cahaya itu tetap terjaga."\n\nKeduanya kalimat Armeniaca dari halaman Tentang, bukan kutipan Eli. Jembatannya miniatur buatan penggemar.',
  accent: BANDUNG.color,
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
  // Di depan tangga paviliun, tempat jejak berhenti.
  spot(SANGGAR_ID, 'Masuki Sanggar Tari', 4.08, -6.5, 1.1),
  spot('bandung-angkot', 'Bunyikan klakson angkot', ANGKOT.x, ANGKOT.z, 1.25),
  // Benda yang bereaksi dan menyimpan kelopak (bandungSentuh.js).
  spot('bandung-gerobak', 'Intip wajan batagor', GEROBAK.x, GEROBAK.z, 1.6),
  spot('bandung-piringan', 'Putar piringan hitam', 0.75, -1.75, 0.95),
  spot('bandung-payung-0', 'Putar payungnya', MEJA_KOPI[0][0], MEJA_KOPI[0][1], 1.15),
  spot('bandung-payung-1', 'Putar payungnya', MEJA_KOPI[1][0], MEJA_KOPI[1][1], 1.15),
  spot('bandung-pesan', 'Baca pesan di jembatan', JPO.x, JPO.z, 0.95),
  spot('bandung-sate', 'Lihat Gedung Sate', SATE.x - 0.95, SATE.z, 1.1),
  spot('bandung-lampu', 'Nyalakan bulatan satenya', LAPANGAN.x - 1.25, LAPANGAN.z, 1.0),
  // Bandung Timur.
  ...PERAHU.map((p) => spot(`bandung-perahu-${p.id}`, `Lihat perahu ${p.id === 'jajan' ? 'jajanan' : p.id}`, p.x, p.z, 1.15)),
  spot('bandung-danau', 'Baca papan danau', PAPAN_DANAU.x, PAPAN_DANAU.z, 1.0),
  spot('bandung-kampung', 'Baca gapura', GAPURA_KAMPUNG.x, GAPURA_KAMPUNG.z, 0.95),
  ...BEDENG.map((b, i) => spot(`bandung-stroberi-${i}`, 'Petik stroberi', b.x, b.z, 1.05)),
  spot('bandung-kios', 'Cium bunganya', KIOS.x, KIOS.z + 0.5, 1.05),
  spot('bandung-papan', 'Lihat papan Pulang Manggung', PAPAN.x, PAPAN.z, 1.3),
];
