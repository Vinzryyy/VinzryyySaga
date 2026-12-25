/**
 * Penutup seluruh perjalanan, "Malam Semua Lentera": enam lentera melingkari
 * Pohon Terakhir di tengah kota, satu untuk tiap cerita pulau. Lentera menyala
 * begitu ceritanya tamat. Kalau keenamnya menyala, malam penutup bisa dimulai:
 * warga berkumpul, lentera menyala bergiliran, pohon berbunga, lalu semuanya
 * pindah ke tepi teluk untuk menonton hanabi (hanabi.js).
 * Modul murni (tanpa three.js), dites.
 */
import { CERITA_PULAU, pernahTamat } from './ceritaPulau';
import { LAMA_HANABI } from './hanabi';

const R = 2;
const letak = (derajat, r = R) => {
  const a = (derajat * Math.PI) / 180;
  return { x: +(Math.cos(a) * r).toFixed(2), z: +(Math.sin(a) * r).toFixed(2) };
};
/** Urutan perjalanan; di sela jalan-jalan yang bertemu di Pohon. */
export const LENTERA_KISAH = [
  { id: 'bandung', ...letak(112), warna: '#a8c0ff', nada: 392, teks: 'Semuanya berawal dari satu langkah menari.' },
  { id: 'tunas', ...letak(68), warna: '#b6f0a0', nada: 440, teks: 'Lalu malam pertama di atas panggung.' },
  { id: 'sorot', ...letak(20), warna: '#ff9ab8', nada: 523.25, teks: 'Lampunya sempat padam, lalu menyala lagi.' },
  { id: 'langit', ...letak(-27), warna: '#c8b0ff', nada: 587.33, teks: 'Nyala yang kecil pun tetap dijaga.' },
  { id: 'mimpi', ...letak(-67), warna: '#ffb09a', nada: 659.25, teks: 'Yang dulu belajar, gantian mengajari.' },
  { id: 'senja', ...letak(-113), warna: '#ffd9a0', nada: 783.99, teks: 'Perhentian berikutnya masih kosong, dan itu tidak apa-apa.' },
].map((L) => ({ ...L, nama: CERITA_PULAU.find((C) => C.id === L.id).pulau }));

/** Lentera yang sudah menyala, dan nama pulau yang belum. */
export const kisahTamat = () => LENTERA_KISAH.filter((L) => pernahTamat(L.id)).map((L) => L.id);
export const lengkap = () => kisahTamat().length === LENTERA_KISAH.length;
const dan = (n) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} dan ${n.at(-1)}`);

// ------------------------------------------------------------ jalannya malam

/** Detik sejak malam dimulai (layar sempat gelap selama 1,6 detik pertama). */
export const WAKTU = { sambut: 2.4, lentera: 7, jarak: 4.8, bunga: 36.5, pindah: 43.5, api: 50, tutup: 50 + LAMA_HANABI + 0.6, selesai: 50 + LAMA_HANABI + 8 };
export const JAM_MALAM = 19.8;
export const JAM_HANABI = 21.5;
/** Sejauh ini dari Pohon malamnya berhenti. */
export const JAUH = 8;

/** Keadaan panggung pada detik t. */
export function adegan(t) {
  const n = Math.floor((t - WAKTU.lentera) / WAKTU.jarak) + 1;
  return {
    nyala: Math.min(LENTERA_KISAH.length, Math.max(0, n)),
    bunga: t >= WAKTU.bunga,
    laut: t >= WAKTU.pindah + 1.1,
    selesai: t >= WAKTU.selesai,
  };
}
/** Kalimat yang muncul saat t melewati waktunya: [detik, judul, teks]. */
export const KALIMAT = [
  [WAKTU.sambut, 'Malam semua lentera', 'Warga berkumpul di sekitar Pohon.'],
  ...LENTERA_KISAH.map((L, i) => [WAKTU.lentera + i * WAKTU.jarak, L.nama, L.teks]),
  [WAKTU.bunga, 'Pohonnya berbunga', 'Enam pulau, satu perjalanan.'],
  [WAKTU.pindah + 2.4, 'Hanabi di tepi laut', 'Tikarnya sudah digelar. Duduk saja, langitnya sebentar lagi ramai.'],
  [WAKTU.api + 14.6, 'Enam warna, enam pulau', 'Satu untuk tiap kisah yang sudah selesai.'],
  [WAKTU.tutup, 'Terima kasih sudah ikut berjalan', 'Lenteranya tetap menyala. Malam ini bisa diulang kapan saja.'],
];
export const kalimatDi = (lama, t) => KALIMAT.find(([d]) => d > lama && d <= t) ?? null;

// ------------------------------------------------------------ keadaan

const KEY = 'armeniaca.malamKota';
let state = { jalan: false, siap: false, padam: false, bunga: false };
const listeners = new Set();
export const getMalam = () => state;
export function subscribeMalam(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setMalam(next) {
  state = { ...state, ...next };
  for (const fn of listeners) fn();
}
export const berhentiMalam = () => setMalam({ jalan: false, siap: false, padam: false, bunga: false });
export function sudahMalam() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
export function tandaiMalam() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* penyimpanan diblokir: malamnya tetap bisa diulang */
  }
}

/** Ajakan di lentera pertama. */
export const MALAM_LANDMARK = {
  id: 'main-malam', x: LENTERA_KISAH[0].x, z: LENTERA_KISAH[0].z, radius: 0.85, lini: true, dulu: 1,
  get label() {
    if (state.jalan) return 'Akhiri malam lentera';
    if (state.siap) return 'Ya, mulai sekarang';
    return lengkap() ? 'Mulai malam semua lentera' : `Lihat lentera kisah (${kisahTamat().length} dari ${LENTERA_KISAH.length})`;
  },
};
export function lakukanMalam() {
  if (state.jalan) {
    berhentiMalam();
    return ['Lenteranya tetap menyala', 'Malam ini bisa diulang kapan saja.'];
  }
  const ada = kisahTamat();
  if (ada.length < LENTERA_KISAH.length) {
    const belum = LENTERA_KISAH.filter((L) => !ada.includes(L.id)).map((L) => L.nama);
    return belum.length === LENTERA_KISAH.length
      ? ['Enam lentera, enam kisah', 'Selesaikan kisah di satu pulau, dan lenteranya menyala di sini.']
      : [`${ada.length} dari ${LENTERA_KISAH.length} lentera menyala`, belum.length > 3 ? `Masih ada ${belum.length} kisah lagi. Berikutnya ${belum[0]}.` : `Masih menunggu ${dan(belum)}.`];
  }
  // Kilatannya diberitahukan dulu; baru mulai setelah ditekan sekali lagi.
  if (!state.siap) {
    setMalam({ siap: true });
    return ['Ada kilatan cahaya dan dentuman', 'Kalau kamu sensitif cahaya, pakai Jeda animasi dulu. Tekan sekali lagi untuk mulai.'];
  }
  setMalam({ jalan: true, siap: false, bunga: false });
  return null;
}
