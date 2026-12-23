/**
 * Irama gerak menurut pandangan (mode jalan kaki): tokoh yang di luar
 * pandangan atau jauh cukup digerakkan sekali tiap tiga frame, dengan waktu
 * yang ditabung, jadi langkah dan jadwalnya tetap sama cepat. Yang dekat dan
 * terlihat bergerak penuh.
 */
const JAUH = 11;
const TIAP = 3;
// Kosinus sudut dari arah pandang; layar rebah paling lebar ±47° ke samping,
// sisanya cadangan supaya tokoh di tepi layar tidak patah-patah.
const TEPI = 0.5;

export const iramaBaru = (geser = 0) => ({ n: geser % TIAP, t: 0 });

/** Perlu gerak penuh? */
export function gerakPenuh(camera, x, z) {
  const e = camera.matrixWorld.elements;
  const dx = x - e[12];
  const dz = z - e[14];
  const d = Math.hypot(dx, dz);
  if (d < 2) return true;
  if (d > JAUH) return false;
  const f = Math.hypot(e[8], e[10]);
  // Menatap lurus ke atas atau ke bawah: arah datarnya tidak berarti.
  if (f < 0.4) return true;
  return (-e[8] * dx - e[10] * dz) / (d * f) > TEPI;
}

/** Waktu yang harus dijalankan frame ini (detik), atau 0 untuk dilewati. */
export function irama(st, delta, penuh) {
  st.t += delta;
  st.n = (st.n + 1) % TIAP;
  if (!penuh && st.n) return 0;
  const dt = Math.min(penuh ? 0.05 : 0.12, st.t);
  st.t = 0;
  return dt;
}
