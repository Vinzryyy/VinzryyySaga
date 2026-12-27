/**
 * Benda Pulau Bandung yang bereaksi (klik, ketuk, atau E lewat ajakan). Semua
 * lewat event `arme:bandung` dengan nama bendanya; waktu sentuhan terakhir
 * disimpan di sini dan dibaca bandungReaksi.jsx. Modul murni.
 */
import { ANGKOT, DEK, GEROBAK, MEJA_KOPI, TOKO, TOKO_Z } from './bandung';

export { MEJA_KOPI };
export const POT_JALAN = [-3.0, -1.27, 0.1, 1.9];
const VINIL_X = TOKO.find(([n]) => n === 'PiringanHitam')[1];
/** Piringan di etalase: bingkai model toko (pulau_bandung.py, goods 'vinil'). */
export const PIRINGAN = [-0.088, 0.2, 0.488].map((x, i) => ({ id: `piringan-${i}`, kotak: [x - 0.105, 0.49, 0.255, x + 0.105, 0.715, 0.276], poros: [x, 0.602, 0.268] }));
/** Kanopi payung meja kopi (bingkai model). */
export const PAYUNG = [{ id: 'payung', kotak: [-0.6, 0.96, -0.6, 0.6, 1.3, 0.6], poros: [0, 1.1, 0] }];
/** Teropong kuningan di dek puncak (bingkai model Dek). */
export const TEROPONG_DEK = [{ id: 'teropong', kotak: [0.2, 0.02, -0.43, 0.42, 0.7, -0.15], poros: [0, 0, 0] }];

/** Kelopak dari benda mana, dan dari titik mana ia keluar (lokal pulau). */
export const KELOPAK_BANDUNG = {
  angkot: { id: 'angkot', dari: () => [ANGKOT.x - 0.4, 0.95, ANGKOT.z - 0.3] },
  gerobak: { id: 'gerobak', dari: () => [GEROBAK.x, 0.95, GEROBAK.z - 0.2] },
  'payung-0': { id: 'payung', dari: () => [MEJA_KOPI[0][0], 1.2, MEJA_KOPI[0][1]] },
  'payung-1': { id: 'payung', dari: () => [MEJA_KOPI[1][0], 1.2, MEJA_KOPI[1][1]] },
  piringan: { id: 'piringan', dari: () => [VINIL_X - 0.2, 0.62, TOKO_Z - 0.5] },
  // Idnya tetap 'kawah': sudah tersimpan di perangkat pengunjung.
  kawah: { id: 'kawah', dari: () => [DEK.x - 0.6, DEK.y + 0.5, DEK.z + 1.4] },
};
/** Pot bunga kelopak, di antara panggung tari dan jalan toko. */
export const POT = [-3.8, 0, -3.92];

const kena = new Map();
export const sentuhan = (id) => kena.get(id) ?? -99;
export const catat = (id, t) => kena.set(id, t);
export const sentuhBandung = (id) => window.dispatchEvent(new CustomEvent('arme:bandung', { detail: id }));

/** Lagu piringan hitam: karangan sendiri, [detik, Hz]. */
export const LAGU = [[0, 392], [0.36, 493.88], [0.72, 587.33], [1.26, 523.25], [1.62, 493.88], [1.98, 440], [2.52, 493.88], [2.88, 587.33], [3.24, 659.25], [3.78, 587.33], [4.14, 493.88], [4.5, 392]];
export const LAMA_LAGU = 5.4;
