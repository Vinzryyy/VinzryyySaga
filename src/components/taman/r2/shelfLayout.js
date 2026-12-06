/**
 * Tata letak rak Perpustakaan (r2), dipakai bersama oleh halaman
 * (pages/TamanArsipIngatan.jsx) dan oleh ekspor untuk Blender
 * (scripts/blender/tools/export_r2.mjs → perpustakaan_rak.py), supaya buku
 * dekoratif hasil Blender dan buku interaktif dari kode jatuh di tempat yang
 * sama persis.
 */
import { makeRng } from '../kit/rng';
import { RAK_SLOTS } from '../../../data/arsipBooks';

// Deterministic pseudo-random 0..1 dari string seed — buat distribusi
// posisi paper drift / dust mote yang konsisten antar render.
export const hashSeed = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return (h % 10000) / 10000;
};

// Rak slot positions — match data layer rakSlot field.
export const RAK_LAYOUT = {
  meja: { pos: [0, 0.78, 0], type: 'meja' },
  // Depan rak = lokal +z; rak di dinding utara diputar 180° supaya
  // bukunya menghadap ruangan (dulu menghadap dinding).
  nw: { pos: [-4.5, 1.5, 8.5], rot: [0, Math.PI, 0], type: 'shelf-upright' },
  ne: { pos: [4.5, 1.5, 8.5], rot: [0, Math.PI, 0], type: 'shelf-upright' },
  // W tumbang — bersandar ke dinding -X. Drought: rotated, restored: tegak.
  w: { pos: [-6.5, 1.5, 2], rotDrought: [0, 0, 0.6], rotRestored: [0, 0, 0], type: 'shelf-tilt-w' },
  // E miring sedikit — drought: miring, restored: tegak.
  e: { pos: [6.5, 1.5, -2], rotDrought: [0, 0, -0.18], rotRestored: [0, 0, 0], type: 'shelf-tilt-e' },
  s: { pos: [5, 1.2, -8.5], rot: [0, 0, 0], type: 'shelf-small' },
};

export const SHELF = { board: 0.04, side: 0.06, back: 0.04, plinth: 0.08 };

// Sampul kulit warna-warni klasik (pulih) dan versi pudar berdebu (kering).
export const SPINES_RESTORED = [
  '#8a2030', // deep cranberry
  '#a83040', // burgundy
  '#3a6048', // forest green
  '#2a5a4a', // emerald dark
  '#3a4878', // navy
  '#2a3a68', // indigo deep
  '#c8a060', // mustard ochre
  '#a87030', // saffron
  '#7a3858', // vintage rose
  '#5a3858', // dark mauve
  '#4a7858', // sage
  '#a85040', // terracotta
  '#d4b890', // cream/ivory
  '#3a6878', // teal slate
  '#6a4830', // brown leather
  '#7a5840', // light brown
];
export const SPINES_DROUGHT = ['#7a5840', '#5a4030', '#a08068', '#6a4830', '#3a4858'];

/**
 * Tata letak rak terbuka (lokal rak, pusat di titik asal, depan = +z):
 * - papan tiap tingkat (4 tingkat untuk rak tinggi, 3 untuk rak pendek),
 * - buku interaktif di tingkat setinggi mata, maks. 5 per tingkat,
 * - buku dekoratif berdiri rapat bersandar ke panel belakang, dengan
 *   celah sesekali; versi pulih ditambah tumpukan rebah di bawah dan
 *   dua buku miring di tingkat atas.
 */
export function buildShelfLayout({ w, h, d, books, restored, seedKey }) {
  const levels = h >= 2.6 ? 4 : 3;
  const levelH = h / levels;
  const innerW = w - SHELF.side * 2;
  const boards = [];
  for (let k = 0; k <= levels; k++) {
    if (k === 0) boards.push(-h / 2 + SHELF.plinth - SHELF.board / 2);
    else if (k === levels) boards.push(h / 2 - SHELF.board / 2);
    else boards.push(-h / 2 + k * levelH);
  }
  const surface = (k) => boards[k] + SHELF.board / 2;
  const clearance = (k) => boards[k + 1] - SHELF.board / 2 - surface(k);
  const rng = makeRng(Math.floor(hashSeed(`shelf-${seedKey}`) * 1e6) + 1);
  const left = -innerW / 2 + 0.03;
  const right = innerW / 2 - 0.03;
  const backZ = -d / 2 + SHELF.back + 0.01; // muka belakang buku
  const cursor = Array.from({ length: levels }, () => left);
  const ends = Array.from({ length: levels }, () => right);
  const palette = restored ? SPINES_RESTORED : SPINES_DROUGHT;
  const pick = () => palette[Math.floor(rng() * palette.length)];

  // Buku interaktif: tingkat setinggi mata dulu, lalu satu di bawahnya.
  const slots = books.slice(0, 10).map((book, i) => {
    const k = i < 5 ? 2 : 1;
    const spineH = 0.42 + hashSeed(book.id) * 0.1;
    const spineW = 0.12 + hashSeed(`${book.id}-w`) * 0.04;
    const x = cursor[k] + spineW / 2;
    cursor[k] += spineW + 0.035;
    return { x, base: surface(k), z: backZ + 0.18, spineH, spineW };
  });

  const deco = [];
  const bands = [];
  if (restored) {
    // Tumpukan rebah di ujung kanan tingkat bawah.
    ends[0] = right - 0.4;
    const ry = (rng() - 0.5) * 0.25;
    for (let i = 0; i < 3; i++) {
      deco.push({
        x: right - 0.18 - i * 0.008,
        y: surface(0) + 0.029 + i * 0.06,
        z: backZ + 0.14,
        ry: ry + (rng() - 0.5) * 0.1,
        rz: 0,
        sx: 0.3,
        sy: 0.058,
        sz: 0.26,
        color: pick(),
      });
    }
    // Dua buku miring bersandar ke sisi kiri di tingkat atas.
    const top = levels - 1;
    let x = left;
    [
      [0.11, 0.24],
      [0.1, 0.15],
    ].forEach(([bw, theta]) => {
      const bh = Math.min(0.44, clearance(top) - 0.08);
      const cx = x + (bw / 2) * Math.cos(theta) + (bh / 2) * Math.sin(theta);
      deco.push({
        x: cx,
        y: surface(top) + (bh / 2) * Math.cos(theta) + (bw / 2) * Math.sin(theta),
        z: backZ + 0.15,
        ry: 0,
        rz: theta,
        sx: bw,
        sy: bh,
        sz: 0.3,
        color: pick(),
      });
      x = cx + (bw / 2) * Math.cos(theta) + 0.01;
    });
    cursor[top] = Math.max(cursor[top], x + 0.08);
  }

  // Buku dekoratif berdiri rapat di tiap tingkat.
  const gapChance = restored ? 0.06 : 0.18;
  for (let k = 0; k < levels; k++) {
    let x = cursor[k] > left ? cursor[k] + 0.05 : cursor[k];
    const maxH = Math.min(0.5, clearance(k) - 0.06);
    while (x < ends[k]) {
      if (rng() < gapChance) {
        x += 0.1 + rng() * 0.22;
        continue;
      }
      const bw = (restored ? 0.06 : 0.08) + rng() * 0.07;
      if (x + bw > ends[k]) break;
      const bh = Math.max(0.24, maxH * (0.62 + rng() * 0.38));
      const bd = 0.22 + rng() * 0.08;
      deco.push({
        x: x + bw / 2,
        y: surface(k) + bh / 2,
        z: backZ + bd / 2,
        ry: 0,
        rz: rng() < 0.06 ? (rng() - 0.5) * 0.08 : 0,
        sx: bw,
        sy: bh,
        sz: bd,
        color: pick(),
      });
      // ~28% buku pulih punya pita judul emas/perak di punggungnya.
      if (restored && rng() > 0.72) {
        bands.push({
          x: x + bw / 2,
          y: surface(k) + bh * 0.65,
          z: backZ + bd + 0.002,
          sx: bw * 0.84,
          color: rng() > 0.5 ? '#d4b060' : '#b8a890',
        });
      }
      x += bw + 0.004;
    }
  }
  return { slots, deco, bands, boards };
}

export const BOOK_BASE = [0.1, 0.4, 0.28];


/** Ukuran rak: lebar = tinggi = 3 × scaleH, dalam 0,6. */
export const shelfSize = (scaleH = 1) => ({ w: 3 * scaleH, h: 3 * scaleH, d: 0.6 });

/** Rak tambahan pengisi dinding (keadaan pulih saja, tanpa buku interaktif). */
export const EXTRA_SHELVES = [
  // back-center: antara NW dan NE di dinding belakang
  { key: 'bc', pos: [0, 1.5, 8.7], rot: [0, Math.PI, 0], scaleH: 1 },
  // east-north: dinding +X, lepas dari ReadingLectern
  { key: 'en', pos: [6.5, 1.5, 6], rot: [0, -Math.PI / 2, 0], scaleH: 1 },
  // east-south-small: dinding +X dekat pojok depan-kanan
  { key: 'es', pos: [6.5, 1.2, -7], rot: [0, -Math.PI / 2, 0], scaleH: 0.75 },
  // west-south: dinding -X antara rak W dan lemari katalog
  { key: 'ws', pos: [-6.5, 1.5, -3], rot: [0, Math.PI / 2, 0], scaleH: 1 },
  // island: rak berdiri di tengah bagian belakang, buku menghadap barat
  { key: 'is', pos: [3, 1.2, 4.5], rot: [0, -Math.PI / 2, 0], scaleH: 0.85 },
];

/** Rak utama pulih (pos/rot/scaleH) per slot. */
export const MAIN_SHELVES = [
  { key: 'nw', slot: RAK_SLOTS.NW ?? 'nw', pos: RAK_LAYOUT.nw.pos, rot: RAK_LAYOUT.nw.rot, scaleH: 1 },
  { key: 'ne', slot: RAK_SLOTS.NE ?? 'ne', pos: RAK_LAYOUT.ne.pos, rot: RAK_LAYOUT.ne.rot, scaleH: 1 },
  { key: 'w', slot: RAK_SLOTS.W ?? 'w', pos: RAK_LAYOUT.w.pos, rot: RAK_LAYOUT.w.rotRestored, scaleH: 1 },
  { key: 'e', slot: RAK_SLOTS.E ?? 'e', pos: RAK_LAYOUT.e.pos, rot: RAK_LAYOUT.e.rotRestored, scaleH: 1 },
  { key: 's', slot: RAK_SLOTS.S ?? 's', pos: RAK_LAYOUT.s.pos, rot: RAK_LAYOUT.s.rot, scaleH: 0.75 },
];

/** Tata letak satu rak, sama seperti yang dihitung komponen Bookshelf. */
export const layoutFor = ({ pos, scaleH = 1 }, books, restored) => {
  const { w, h, d } = shelfSize(scaleH);
  return buildShelfLayout({ w, h, d, books, restored, seedKey: `${pos[0]}-${pos[2]}` });
};

export const MEJA_INTERACTIVE_IDS = [];
export const STACK_INTERACTIVE_IDS = ['sebelum-panggung', 'jaipong-akar'];
// 11 buku interactive di side table (sisa setelah 2 buku di stack
// dan halaman-terakhir dihapus).
export const SIDE_TABLE_INTERACTIVE_IDS = [
  'anak-pohon',
  'bukan-kolonial',
  'culture-shock',
  'panggung-kecil',
  'asal-nama',
  'tas-tiga-kilo',
  'pengangguran-dananya',
  'vocal-bertanya',
  'fangirl-dewasa',
  'stay-in-place',
  'revenge-2023',
];

/** Buku interaktif per rak pulih (tanpa yang sudah di meja/tumpukan/meja samping). */
export const restoredShelfBooks = (books, slot) => {
  const placed = new Set([...MEJA_INTERACTIVE_IDS, ...STACK_INTERACTIVE_IDS, ...SIDE_TABLE_INTERACTIVE_IDS]);
  return books.filter((b) => b.rakSlot === slot && !placed.has(b.id));
};
