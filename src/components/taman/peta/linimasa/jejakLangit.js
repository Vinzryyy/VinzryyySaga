/**
 * Bab III di Pulau Langit Biru, "Tetap Menyala" (2022-2024): turun di peron
 * yang sepi, mengambil api kecil di ruang tunggu, membawanya melewati tahun
 * demi tahun, lalu menyalakan mercusuar. Perahu di laut menjawab satu per satu.
 * Tanggal dan kejadian dari data/eliProfile.js, konser.js, dan KISAH;
 * kalimatnya suara Armeniaca, tidak ada kutipan karangan.
 */
import { LANDMARKS } from './layout';
import { PERON } from './jadwalKereta';
import { buatJejak, buatTelapak, diStasiun, tenang, titik } from './jejakBersama';

const st = diStasiun('langit');
export const MERCU = LANDMARKS.find((l) => l.id === 'mercusuar');
/** Balkon mercusuar: berdiri di sisi laut, mata setinggi MATA. Arahnya menghindari bukit barat. */
export const PANDANG_LAUT = (() => {
  const l = Math.hypot(-0.86, -0.51);
  return { ux: -0.86 / l, uz: -0.51 / l };
})();
export const BALKON = { x: MERCU.x + PANDANG_LAUT.ux * 0.36, z: MERCU.z + PANDANG_LAUT.uz * 0.36, y: 2.52 };
export const PINTU = { x: MERCU.x + Math.sin(MERCU.rotY) * 0.78, z: MERCU.z + Math.cos(MERCU.rotY) * 0.78 };

/** Api di tangan: 1 = penuh; mengecil saat angin dan saat terburu-buru, tidak pernah padam. */
export const api = { k: 1, angin: 0 };
export const API_CUKUP = 0.55;
export const API_KECIL = 0.22;
/** Satu langkah waktu api; laju = kecepatan pengunjung, angin 0..1. */
export function rawatApi(dt, laju, angin) {
  const mau = Math.max(API_KECIL, 1 - 0.28 * Math.min(1, laju / 1.25) - 0.75 * angin * Math.min(1, 0.25 + laju / 1.25) - (laju > 1.6 ? 0.3 : 0));
  api.k += (mau - api.k) * (1 - Math.exp(-(mau > api.k ? 1.6 : 2.2) * dt));
  api.angin = angin;
  return api.k;
}
const cukup = (s) => tenang(s) && api.k >= API_CUKUP;

export const JUMLAH_PERAHU = 7;
export const LANGKAH_LANGIT = [
  { id: 'tiba', ...titik(st(0, 0.02)), r: 1.0, judul: '2022', teks: 'Peron ini lebih sepi dari sebelumnya. Jejak kecil itu tetap turun, dan tetap berjalan.' },
  { id: 'api', x: -28.92, z: 17.2, r: 0.6, via: [st(0, -1.75), [-28.06, 18.86], [-28.95, 18.7]], judul: '30 November 2022', teks: 'Satu kata yang menuntunnya sejauh ini: #SURVIVE. Bawalah api kecil ini, dan jaga supaya tetap menyala.', butuh: tenang },
  { id: 'pulang', x: -28.88, z: 19.95, r: 0.5, via: [[-28.95, 18.7]], judul: '9 Juli 2023', teks: 'Naik panggung di Bandung, kota tempat jejak ini dimulai.', butuh: cukup },
  { id: 'searah', x: -30.4, z: 19.6, r: 0.5, via: [], judul: '26 Maret 2024', teks: 'Langit Biru Cinta Searah. Judul yang lalu menjadi nama pulau ini.', butuh: cukup },
  { id: 'tigaratus', x: -31.08, z: 16.4, r: 0.5, via: [[-30.85, 18.6]], judul: '7 Juli 2024', teks: 'Pertunjukan ke-300, lebih dari lima tahun sejak malam pertamanya.', butuh: cukup },
  { id: 'peringkat', x: -28.92, z: 14.95, r: 0.5, via: [[-30.2, 15.2]], judul: '15 Desember 2024', teks: 'Dulu belum masuk peringkat. Kali ini ke-22, bersama Undergirls.', butuh: cukup },
  { id: 'mercusuar', ...PINTU, r: 0.65, via: [[-30.2, 15.4], [-31.0, 16.5], [-30.85, 18.4]], judul: 'Mercusuar', teks: 'Apinya sampai. Naiklah, lampunya sudah lama menunggu.', butuh: cukup },
  { id: 'puncak', x: BALKON.x, z: BALKON.z, r: 0.5, via: null, judul: 'Lampunya menyala', teks: 'Sekarang lihat ke laut.', butuh: (s) => s.naik },
  { id: 'jawab', x: BALKON.x, z: BALKON.z, r: 0.5, via: null, judul: 'Mereka menjawab', teks: 'Satu lampu yang tetap menyala, dan ternyata banyak yang mencari arahnya.', butuh: (s) => tenang(s) && s.perahu >= JUMLAH_PERAHU },
  { id: 'lanjut', ...titik(st(PERON.x - 0.12, PERON.z)), r: 0.75, via: [[-30.55, 19.1], [-29.9, 19.35], [-29.0, 19.05], [-28.06, 18.86], st(0, -1.75), st(0, -0.4)], teks: 'Apinya tinggal di sini, menyala untuk yang lewat sesudahmu. Berikutnya Pulau Mimpi.', butuh: (s) => tenang(s) && !s.naik },
];
// Jejak pulang dimulai dari pintu, bukan dari balkon.
export const telapakLangit = () => buatTelapak(LANGKAH_LANGIT.map((l) => (l.id === 'jawab' ? { ...l, ...PINTU } : l)));

const J = buatJejak(LANGKAH_LANGIT, { naik: false, perahu: 0 });
export const getLangit = J.get;
export const setLangit = J.set;
export const subscribeLangit = J.subscribe;
export const resetLangit = J.reset;
export const sampaiLangit = J.sampai;
export const lewatLangit = J.lewat;
/** Api sedang di tangan pengunjung? */
export const bawaApi = (s = J.get()) => !s.usai && J.lewat('api', s) && !J.lewat('puncak', s);
export const lampuMercu = (s = J.get()) => J.lewat('puncak', s);
export const malamLangit = (s = J.get()) => !s.usai && (J.lewat('puncak', s) || (J.lewat('mercusuar', s) && s.naik));
/** Boleh naik ke balkon: mulai saat apinya sampai, dan seterusnya. */
export const bolehNaik = () => J.lewat('mercusuar');

/** Tiang lampu kecil yang menyala dari api itu, satu tiap perhentian [x, z, perhentian]. */
export const TIANG_API = [
  [-29.42, 17.62, 'api'],
  [-28.42, 20.12, 'pulang'],
  [-30.05, 19.18, 'searah'],
  [-31.5, 16.75, 'tigaratus'],
  [-28.45, 14.72, 'peringkat'],
];
/** Perahu cadik di laut barat [x, z, arah, ukuran]; urutan menjawabnya dari yang dekat. */
export const PERAHU = [
  [-39.8, 14.6, 0.6, 1],
  [-41.6, 11.2, 2.2, 1.05],
  [-43.4, 16.6, -0.5, 1],
  [-45.8, 12.6, 1.2, 1.1],
  [-46.6, 18.6, 2.8, 1.05],
  [-50.2, 9.6, -1.0, 1.15],
  [-51.5, 15.2, 0.3, 1.15],
];
