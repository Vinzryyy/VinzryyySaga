/**
 * Buku Perjalanan: diambil di awal, di mimbar kayu dekat Pohon Terakhir, lalu
 * terisi di tiap pulau yang disinggahi. Modul kecil: hanya punya atau belum.
 * Isinya di isiBuku.js, gambarnya CapBook.jsx. Tersimpan di perangkat ini saja.
 */
import { getCaps, stampCap, subscribeCaps } from './capStasiun';

const KEY = 'armeniaca.buku';
function baca() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
let diambil = baca();
const listeners = new Set();

/** Yang sudah singgah ke pulau lain (juga pengunjung lama) dianggap membawanya. */
export const punyaBuku = () => diambil || Object.keys(getCaps()).some((id) => id !== 'kota');
export function subscribeBuku(fn) {
  listeners.add(fn);
  const lepas = subscribeCaps(fn);
  return () => {
    listeners.delete(fn);
    lepas();
  };
}
/** Ambil bukunya; cap Stasiun Kota langsung tercetak di halaman pertamanya. */
export function ambilBuku(now = new Date()) {
  if (punyaBuku()) return false;
  diambil = true;
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* tetap terbawa di kunjungan ini */
  }
  stampCap('kota', now);
  for (const fn of listeners) fn();
  return true;
}
/** Untuk tes: baca ulang simpanannya. */
export const muatBuku = () => {
  diambil = baca();
};

/** Mimbar di kiri tempat mulai berjalan (WALK_SPAWNS[0]), menghadap ke sana. */
export const MIMBAR = { x: -0.8, z: 3.8, rotY: Math.atan2(0.8, 5.4 - 3.8) };
export const BUKU_LANDMARK = {
  id: 'buku-ambil', label: 'Ambil Buku Perjalanan', x: MIMBAR.x, z: MIMBAR.z, radius: 1.3, lini: true, dulu: 1,
  get mati() {
    return punyaBuku();
  },
};
