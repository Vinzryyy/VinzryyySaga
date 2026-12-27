/**
 * Dua tempat yang lahir dari cerita «Muter Sekali Lagi» (muter.js): pasar kain
 * di belakang Gedung Sate dan pojok sarapan di padang timur. Letak saja, murni,
 * bingkai lokal Pulau Bandung; gambarnya di PasarMuter.jsx.
 */
/** Lapak: pusat, r = arah hadap (bingkai +z diputar r), lebar 1,3 x dalam 0,62. */
export const LAPAK_KAIN = [14.8, 16.25, 17.7].map((x, i) => ({ x, z: -3.75 - 0.06 * i, r: Math.PI, kain: i }));
export const LAPAK_SARAPAN = ['Kupat Tahu', 'Mie Kocok', 'Yamin', 'Bandros'].map((nama, i) => ({ nama, x: 27.3, z: 17.7 + i * 1.6, r: Math.PI / 2 }));
/** Meja panjang dengan dua bangku, sejajar z. */
export const MEJA_SARAPAN = [[29.2, 18.6], [29.2, 21.2]];
/** Tempat singgah kenangan (singgah.js): r = arah hadap, luas = jari-jari yang dikosongkan. */
export const DI_SINGGAH = {
  payet: { x: 19.7, z: -3.9, r: Math.PI, luas: 1.1 },
  perpisahan: { x: 29.1, z: 13, r: Math.PI / 2, luas: 2.1 },
  bakso: { x: 25.7, z: 29.9, r: 0.67, luas: 1.5 },
};
/** Bebas dari lapak dan mejanya, untuk tanaman berjari-jari r. */
export const bebasPasar = (x, z, r = 0) => !(x > 13.9 - r && x < 18.5 + r && z > -5 - r && z < -2.7 + r) && !(x > 26.5 - r && x < 30 + r && z > 16.7 - r && z < 23.3 + r) && Object.values(DI_SINGGAH).every((d) => Math.hypot(d.x - x, d.z - z) > d.luas + r);
