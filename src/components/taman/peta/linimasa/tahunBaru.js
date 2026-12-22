/**
 * Jadwal kembang api tahun baru di Terminal Senja (modul murni, dites).
 *
 * Semuanya dihitung dari jam WIB, tanpa server: letusan ke-n dibuat dari
 * nomor slot waktunya, jadi semua pengunjung melihat letusan yang sama di
 * detik yang sama. Berlaku tiap pergantian tahun, tanpa perlu diubah.
 *
 *   31 Des 05.00  kabar saja ("malam ini…")
 *   31 Des 19.00  letusan jarang
 *   23.59.50      hitung mundur 10…1 di langit
 *   00.00–00.10   puncak: angka tahun baru, letusan rapat
 *   s.d. 02.00    letusan jarang lagi
 *   1 Jan 19.00–24.00  malam kedua
 */
import { makeRng } from '../../kit/rng';

const WIB = 7 * 3600e3;
const MIN = 60e3;
const HOUR = 3600e3;

/** Pergantian tahun (WIB, ms epoch) yang paling dekat dengan `now`. */
export function nearestNewYear(now) {
  const y = new Date(now + WIB).getUTCFullYear();
  const at = (year) => Date.UTC(year, 0, 1) - WIB;
  const year = now - at(y) < at(y + 1) - now ? y : y + 1;
  return { year, at: at(year) };
}

/**
 * Keadaan acara: mode null | 'kabar' | 'jarang' | 'mundur' | 'puncak'.
 * `d` = ms sejak pergantian tahun (negatif = belum).
 */
export function tahunBaru(now) {
  const { year, at } = nearestNewYear(now);
  const d = now - at;
  let mode = null;
  if (d < -19 * HOUR || d >= 24 * HOUR) mode = null;
  else if (d < -5 * HOUR) mode = 'kabar';
  else if (d < -10e3) mode = 'jarang';
  else if (d < 0) mode = 'mundur';
  else if (d < 10 * MIN) mode = 'puncak';
  else if (d < 2 * HOUR) mode = 'jarang';
  else if (d < 19 * HOUR) mode = 'kabar';
  else mode = 'jarang';
  return { mode, year, d };
}

/** Kabar di layar Peta, atau null di luar acara. */
export function kabarTahunBaru(now) {
  const { mode, year, d } = tahunBaru(now);
  if (!mode) return null;
  if (d < -5 * HOUR) return 'Malam ini ada kembang api di Terminal Senja, mulai 19.00 WIB';
  if (d < -HOUR) return 'Kembang api di Terminal Senja, puncaknya 00.00 WIB';
  if (d < -MIN) return `${Math.ceil(-d / MIN)} menit lagi menuju ${year}, lihat dari Terminal Senja`;
  if (d < 0) return `${Math.ceil(-d / 1000)} detik lagi menuju ${year}`;
  if (d < 2 * HOUR) return `Selamat tahun baru ${year}`;
  if (d < 19 * HOUR) return 'Malam ini kembang api lagi di Terminal Senja, mulai 19.00 WIB';
  return `Selamat tahun baru ${year}. Kembang api di Terminal Senja sampai tengah malam`;
}

/** Angka yang sedang terbentuk di langit: { text, age (detik), life } atau null. */
export function angkaLangit(now) {
  const { mode, year, d } = tahunBaru(now);
  if (mode === 'mundur') {
    const n = Math.ceil(-d / 1000);
    return { text: String(n), age: (n * 1000 + d) / 1000, life: 1 };
  }
  // Sesudah tahun berganti: tiap menit saat puncak, lalu tiap 15 menit.
  if (d < 0 || (mode !== 'puncak' && mode !== 'jarang')) return null;
  const every = mode === 'puncak' ? MIN : 15 * MIN;
  const age = (d % every) / 1000;
  return age < 9 ? { text: String(year), age, life: 9 } : null;
}

export const KINDS = { bola: 0, cincin: 1, dedalu: 2, aprikot: 3 };
/** Lama satu letusan dari naik sampai padam (detik). */
export const SHELL_LIFE = 5.6;
/** Naik dari laut sampai pecah (detik). */
export const SHELL_RISE = 1.4;

// [warna inti, warna pinggir]
const WARNA = [
  ['#ff6fa5', '#ffc4d8'],
  ['#ff9a3d', '#ffe0a0'],
  ['#4f9dff', '#bfe0ff'],
  ['#a56bff', '#e0c8ff'],
  ['#ff5f4a', '#ffc49a'],
];

const slotMs = (mode, lite) => (mode === 'puncak' ? (lite ? 1300 : 800) : 3600);

/** Letusan di slot `i`, atau null (malam yang jarang punya jeda). */
export function letusan(i, mode, ms) {
  const rng = makeRng((i % 1e8) + 17);
  for (let k = 0; k < 3; k++) rng();
  if (mode === 'jarang' && rng() < 0.3) return null;
  const p = rng();
  const kind = p < 0.34 ? KINDS.aprikot : p < 0.66 ? KINDS.bola : p < 0.84 ? KINDS.dedalu : KINDS.cincin;
  const [a, b] = kind === KINDS.aprikot ? ['#ff7fb0', '#ffc46b'] : kind === KINDS.dedalu ? ['#ffa632', '#ffdf9a'] : WARNA[Math.floor(rng() * WARNA.length)];
  return {
    id: i,
    t0: i * ms + rng() * ms * 0.6,
    side: (rng() - 0.5) * 30, // kiri-kanan dilihat dari teras
    up: 9.5 + rng() * 6,
    deep: rng() * 7,
    size: 4.2 + rng() * 2.6,
    kind,
    a,
    b,
  };
}

/** Letusan yang naik pada `t0` masih menyala saat angka tahun tampil. */
function sekitarAngka(t0) {
  return !!angkaLangit(t0) || !!angkaLangit(t0 + SHELL_LIFE * 1000);
}

/** Letusan yang sedang menyala pada `now`, terbaru dulu, paling banyak `max`. */
export function letusanAktif(now, { max = 8, lite = false } = {}) {
  const { mode, d } = tahunBaru(now);
  // Saat hitung mundur langit dikosongkan supaya angkanya terbaca.
  if (mode !== 'jarang' && mode !== 'puncak') return [];
  const ms = slotMs(mode, lite);
  const out = [];
  for (let i = Math.floor(now / ms); i * ms > now - SHELL_LIFE * 1000 - ms && out.length < max; i--) {
    const L = letusan(i, mode, ms);
    if (!L || L.t0 > now || now - L.t0 >= SHELL_LIFE * 1000) continue;
    // Selama angka tahun menyala, letusan hanya di kiri-kanannya.
    if (sekitarAngka(L.t0)) L.side = Math.sign(L.side || 1) * (15 + Math.abs(L.side) * 0.35);
    // Tidak menyeberangi pergantian babak (hitung mundur, tengah malam).
    if (tahunBaru(L.t0).mode !== mode || (d < 0 && L.t0 - (now - d) > -10e3 - SHELL_LIFE * 1000)) continue;
    out.push(L);
  }
  return out;
}

// ------------------------------------------------------------ jam

let offset = 0;
/** Selisih jam server − jam perangkat (ms), supaya hitung mundurnya bersama. */
export function setClockOffset(ms) {
  if (Number.isFinite(ms)) offset = ms;
}

const T_LOAD = Date.now();
/**
 * Waktu acara sekarang. Dev saja: ?tahunbaru=-15 = mulai 15 detik sebelum
 * pergantian tahun, lalu berjalan; window.__tahunBaru(detik) menggantinya.
 */
let devBase = null;
if (import.meta.env.DEV && typeof window !== 'undefined') {
  const jump = (sec) => {
    devBase = sec === null ? null : { real: Date.now(), at: nearestNewYear(T_LOAD).at + sec * 1000 };
  };
  const q = new URLSearchParams(window.location.search).get('tahunbaru');
  if (q !== null && q !== '' && Number.isFinite(Number(q))) jump(Number(q));
  window.__tahunBaru = jump;
}
export function eventNow() {
  const real = Date.now();
  return devBase ? devBase.at + (real - devBase.real) : real + offset;
}
