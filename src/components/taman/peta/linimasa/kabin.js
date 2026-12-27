/**
 * Keadaan di dalam gerbong yang dibagi pengendali jalan kaki (PetaWalk) dan
 * penumpangnya (Penumpang.jsx). Diubah langsung tiap frame, tanpa langganan.
 */
export const KABIN = {
  naik: false, // pengunjung sedang duduk di gerbong
  sisi: 1, // sisi duduknya (x lokal)
  menuju: null, // tujuan yang dipilih pengunjung: menentukan isi gerbongnya
  toleh: null, // titik bingkai gerbong [x, z] yang menarik pandangannya
};
/** Tempat duduk pengunjung (bingkai gerbong; x dikali sisi). */
export const KURSI = { x: 0.16, y: 0.79, z: 0.675 };
/** Terang lampu minyak gerbong: bahan gerbong dan penumpangnya. */
export const uLampu = { value: 0.2 };

/**
 * Pandangan penumpang (bingkai gerbong, +z ke lokomotif): `yaw` relatif
 * terhadap gerbong, `serong` memakai sudut duduk biasa.
 */
export const PANDANGAN = [
  { id: 'kursi', nama: 'Kursi' },
  { id: 'jendela', nama: 'Jendela', x: 0.27, y: 0.86, z: 0.675 },
  { id: 'balkon', nama: 'Balkon', x: 0, y: 1.02, z: -1.5, yaw: 0, pitch: -0.12 },
];

// Tombol penumpang di layar (walk/TombolPenumpang.jsx).
let tumpang = { duduk: false, jalan: false, henti: false, pandangan: 'kursi' };
const pendengar = new Set();
export const getTumpang = () => tumpang;
export function subscribeTumpang(fn) {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
}
export function setTumpang(next) {
  if (Object.keys(next).every((k) => next[k] === tumpang[k])) return;
  tumpang = { ...tumpang, ...next };
  for (const fn of pendengar) fn();
}
export const turunTumpang = () => setTumpang({ duduk: false, jalan: false, henti: false, pandangan: 'kursi' });
