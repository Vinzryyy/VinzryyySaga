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
