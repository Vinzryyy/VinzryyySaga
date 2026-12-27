/**
 * Hujan sesekali di kota, dihitung dari jam WIB: tiap potongan tiga jam ada
 * kemungkinan satu hujan pendek. Semua pengunjung melihat hujan yang sama.
 * Dev: ?hujan=1 atau window.__setHujan(0..1), null = kembali ke jadwal.
 */
const POTONG = 3 * 3600;
const REDA = 100; // detik naik dan reda

const acak = (n) => {
  let h = (n ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Deras hujan 0..1 pada waktu `ms` (epoch). */
export function hujanPada(ms) {
  const s = ms / 1000 + 7 * 3600;
  const k = Math.floor(s / POTONG);
  if (acak(k * 3 + 1) > 0.24) return 0;
  const lama = 1200 + acak(k * 3 + 2) * 1500;
  const mulai = REDA + acak(k * 3 + 3) * (POTONG - lama - 2 * REDA);
  const t = s - k * POTONG - mulai;
  return Math.max(0, Math.min(1, Math.min(t, lama - t) / REDA));
}

/** Bahan tanah yang menggelap dan mengilap saat hujan (diatur Hujan.jsx). */
export const BASAH = new Set();
export function basahi(material) {
  BASAH.add(material);
  return () => BASAH.delete(material);
}

let lokal = 0;
/** Hujan setempat di pulau yang sedang dikunjungi (Pulau Tunas, tiap sore). */
export const setHujanLokal = (v) => {
  lokal = v;
};

/** Udara hangat sehabis hujan di Pulau Bandung (0..1), diisi UdaraBandung.jsx, digambar Hujan.jsx. */
export const SORE = { v: 0 };

let paksa = null;
if (import.meta.env.DEV && typeof window !== 'undefined') {
  const q = parseFloat(new URLSearchParams(window.location.search).get('hujan'));
  if (Number.isFinite(q)) paksa = q;
  window.__setHujan = (v) => {
    paksa = v ?? null;
    cache.at = -1e9;
  };
}
let cache = { at: -1e9, v: 0 };
/** Deras hujan sekarang; dibaca ulang tiap detik. */
export function hujan() {
  const now = Date.now();
  if (now - cache.at > 1000) cache = { at: now, v: paksa ?? hujanPada(now) };
  return paksa === null ? Math.max(cache.v, lokal) : cache.v;
}
