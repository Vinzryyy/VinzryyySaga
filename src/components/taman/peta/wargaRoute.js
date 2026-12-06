/**
 * Bagian bersama warga yang berjalan (ReturningResidents, TownVillagers):
 * titik singgah rute, peta posisi warga yang sedang tampil (untuk saling
 * memberi jalan) dan barang yang mereka pegang.
 */

import { dayPhase } from './dayClock';

export const STORY_AUTO_DISMISS_MS = 4500;

/**
 * Titik singgah: { at, wait: [min, max] detik, face: [x, z] (opsional),
 * act (opsional), seat: [x, z] + seatH (untuk act 'sit') }.
 *
 * act: 'look-up' mendongak · 'watch' menonton (bertepuk) · 'read' membaca
 * · 'rest' tangan di punggung · 'sweep' menyapu · 'bow' membungkuk ·
 * 'knock' mengetuk pintu · 'draw' menimba sumur · 'sprinkle' memercik air
 * · 'browse' melihat dagangan · 'play' berputar dan melompat · 'floor'
 * duduk di rumput · 'sit' duduk di bangku (meluncur dari `at` ke `seat`).
 *
 * Array polos = titik lewat (belokan hasil A*).
 */
export const S = (at, opt = {}) => ({ at, wait: [3, 6], ...opt });

// uid → { x, z } warga yang sedang tampil.
export const ACTIVE = new Map();

// Titik singgah yang muat satu orang (kios pasar, stop.spot): kunci → uid
// yang sedang menuju atau berdiri di sana. Yang lain memilih titik lain.
export const SPOTS = new Map();

/** nodes[i] boleh dituju warga uid: bukan kios, atau kiosnya kosong / miliknya. */
export function spotFree(nodes, i, uid) {
  const k = nodes[i] && nodes[i].stop && nodes[i].stop.spot;
  if (!k) return true;
  const who = SPOTS.get(k);
  return who === undefined || who === uid;
}

/** Indeks titik pertama mulai `from` (berputar) yang boleh dituju; −1 bila semua penuh. */
export function nextFree(nodes, from, uid) {
  const L = nodes.length;
  for (let k = 0; k < L; k++) {
    const i = (from + k) % L;
    if (spotFree(nodes, i, uid)) return i;
  }
  return -1;
}

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const approach = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, rate * dt);

export function buildNodes(route) {
  return route.map((n) => (Array.isArray(n) ? { x: n[0], z: n[1], stop: null } : { x: n.at[0], z: n.at[1], stop: n }));
}

/**
 * Tempat pulang. `at` = depan pintu (bebas rintangan, dari peta jalan),
 * `in` = di ambang pintu (tempat warga memudar masuk), `face` = ke dalam
 * rumah, `lift` = tinggi ambang/beranda yang dinaiki selama
 * `liftFrom` → `liftTo` sisa jarak ke `in`. Rumah = RESTORED_HOUSE_DEFS
 * di town/houses.jsx (H1 dan H6 berberanda kayu).
 */
const DOOR = { lift: 0.1, liftFrom: 0.14, liftTo: 0.05 };
export const HOMES = {
  H0: { ...DOOR, at: [9.02, 1.54], in: [8.94, 1.28], face: [8.8, 0.82] },
  H1: { lift: 0.124, liftFrom: 0.4, liftTo: 0.27, at: [9.99, -0.27], in: [10.31, -0.86], face: [10.54, -1.28] },
  H2: { ...DOOR, lift: 0.12, at: [11.32, -2.08], in: [11.12, -2.32], face: [10.81, -2.69] },
  H3: { ...DOOR, lift: 0.08, at: [9.07, -2.57], in: [9.13, -2.84], face: [9.22, -3.31] },
  H4: { ...DOOR, at: [-10.68, 3.32], in: [-10.92, 2.98], face: [-11.19, 2.58] },
  H5: { ...DOOR, lift: 0.12, at: [-10.96, 5.52], in: [-10.87, 5.32], face: [-10.69, 4.88] },
  H6: { lift: 0.124, liftFrom: 0.4, liftTo: 0.27, at: [4.19, 11.44], in: [4.08, 10.88], face: [3.98, 10.41] },
  H7: { ...DOOR, lift: 0.08, at: [7.08, 11.61], in: [7.29, 11.31], face: [7.56, 10.91] },
};

/** Pengunjung dari luar kota datang dan pergi lewat Gerbang. */
export const GATE = { lift: 0, liftFrom: 0, liftTo: 0, at: [0, 9.4], in: [0, 10.9], face: [0, 12] };

// Tempat kegiatan harian bersama (diukur di peta jalan, jarak bebas ≥ 0,15).
export const TREE = [0, 0];
const STAGE_AT = [5, 5];
// Kios pasar dekat Gerbang: [berdiri, menghadap kios]. Tiga tempat per
// kios (jarak antar tempat ≥ 0,42); tiap tempat dipesan satu orang (SPOTS).
const KIOSK = {
  a1: [[-1.64, 7.29], [-1.4, 6.81]],
  a2: [[-0.94, 7.09], [-1.4, 6.81]],
  a3: [[-2.1, 7.3], [-2.05, 6.85]],
  b1: [[2.84, 7.46], [3.35, 7.28]],
  b2: [[3.48, 7.8], [3.35, 7.28]],
  b3: [[3.05, 7.85], [3.35, 7.28]],
  c1: [[-2.89, 9.3], [-2.82, 8.76]],
  c2: [[-2.59, 9.09], [-2.82, 8.76]],
  c3: [[-3.3, 9.5], [-3.0, 8.85]],
};
/** Melihat-lihat dagangan di kios `k`. */
export const browse = (k, wait = [5, 9]) => S(KIOSK[k][0], { wait, face: KIOSK[k][1], act: 'browse', spot: k });
// Berdiri menonton di belakang bangku penonton Panggung (busur r 2,6–3,2).
const WATCH = [
  [2.62, 5.08],
  [2.66, 5.71],
  [2.47, 3.56],
  [3.87, 2.98],
  [5.08, 2.62],
  [4.28, 2.15],
  [5.71, 2.66],
  [2.44, 4.36],
  [2.24, 2.24],
];
/** Menonton Panggung dari tempat ke-i. */
export const watch = (i, wait = [14, 22]) => S(WATCH[i], { wait, face: STAGE_AT, act: 'watch' });
// Lingkaran dongeng sore di rumput antara Pohon dan Panggung: pendongeng
// berdiri membaca, anak-anak duduk melingkar menghadapnya.
const TELLER = [3.55, 1.6];
const KIDS = [
  [3.11, 2.03],
  [2.93, 1.6],
  [3.14, 1.14],
  [3.58, 0.98],
];
export const storyTeller = S(TELLER, { wait: [40, 60], face: [2.64, 1.19], act: 'read' });
/** Anak ke-i duduk mendengarkan dongeng. */
export const storyKid = (i) => S(KIDS[i], { wait: [40, 60], face: TELLER, act: 'floor' });

/**
 * Bagian hari warga ini pada jam h. def.sleep = [tidur, bangun] (jam WIB)
 * membuat malam pribadi: selama tidur 'larut' (biasanya 'home'); di luar
 * jam tidurnya, jendela larut kota dipakai rencana 'malam' (sebelum tengah
 * malam) atau 'pagi' (subuh: tukang roti keluar sebelum jam lima).
 */
export function personKey(def, h) {
  const x = ((h % 24) + 24) % 24;
  const k = dayPhase(x);
  if (!def.sleep) return k;
  const [bed, wake] = def.sleep;
  const asleep = bed < wake ? x >= bed && x < wake : x >= bed || x < wake;
  if (asleep) return 'larut';
  if (k === 'larut') return x >= 12 ? 'malam' : 'pagi';
  return k;
}

/**
 * Rencana warga untuk satu bagian hari (dayClock.dayPhase): rute titik
 * singgah, atau pulang ('home', ke def.home) / pergi lewat Gerbang
 * ('away'). Bagian hari yang tidak diisi di def.day memakai def.route.
 */
export function planOf(def, key) {
  const v = (def.day && def.day[key]) || def.route;
  if (v === 'home') return { end: HOMES[def.home] || GATE };
  if (v === 'away') return { end: GATE };
  return { route: v };
}

/** Barang di tangan kiri (buku, keranjang, ember) dan kanan (tongkat, sapu, gayung). */
export function holdOf(spec) {
  const g = spec.gear || [];
  const pick = (list) => list.find((k) => g.includes(k)) || null;
  return { left: pick(['book', 'basket', 'bucket']), right: pick(['cane', 'broom', 'ladle']) };
}
