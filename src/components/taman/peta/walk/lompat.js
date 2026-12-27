/**
 * Lompat kecil saat berjalan (Spasi, atau tombol di HP). Hanya mengangkat
 * pandangan: rintangan dan tepi air tetap dihitung di tanah, jadi melompat
 * tidak bisa menembus benda atau keluar pulau.
 */
export const LOMPAT = { tinggi: 0.27, gravitasi: 5.2, sabar: 0.16 };
const AWAL = Math.sqrt(2 * LOMPAT.gravitasi * LOMPAT.tinggi);

export const lompatBaru = () => ({ h: 0, v: 0, mau: 0, tekuk: 0 });
/** Diminta melompat; sedikit sebelum mendarat pun masih dihitung. */
export const mintaLompat = (L) => {
  L.mau = LOMPAT.sabar;
};
export const batalLompat = (L) => Object.assign(L, lompatBaru());
export const diUdara = (L) => L.h > 0 || L.v > 0;
/** Satu frame; mengembalikan tambahan tinggi pandangan (sedikit negatif saat mendarat). */
export function majuLompat(L, dt, tenang = false) {
  if (!diUdara(L) && L.mau > 0) {
    L.v = AWAL;
    L.mau = 0;
  }
  L.mau = Math.max(0, L.mau - dt);
  if (diUdara(L)) {
    L.h += L.v * dt - 0.5 * LOMPAT.gravitasi * dt * dt;
    L.v -= LOMPAT.gravitasi * dt;
    if (L.h <= 0) {
      L.h = 0;
      L.v = 0;
      L.tekuk = tenang ? 0 : 1;
    }
  }
  L.tekuk = Math.max(0, L.tekuk - dt * 5);
  return L.h - 0.035 * Math.sin(Math.PI * L.tekuk);
}
