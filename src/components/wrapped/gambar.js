/* Alamat dan ukuran semua gambar Wrapped. Fotonya dari arsip Armeniaca: hanya digunting (dan diberi tepi putih), isinya tidak diubah.
   Petanya dihitung dari data/petaIndonesia.js: bukan foto satelit, dan bukan peta orang lain. */

import { GAMBAR_PEMBUKA } from './pembuka.js';

const BERKAS = import.meta.glob('../../assets/wrapped/*.webp', { eager: true, query: '?url', import: 'default' });
const alamat = (nama) => BERKAS[`../../assets/wrapped/${nama}.webp`];
const denganUkuran = (awalan, daftar) =>
  Object.fromEntries(Object.entries(daftar).map(([nama, [w, h]]) => [nama, { g: alamat(`${awalan}-${nama}`), w, h }]));

export const GAMBAR = {
  logo: '/logo-armeniaca-760.webp',
  // gambar diam selama 3D-nya diunduh
  pembuka: Object.fromEntries(Object.entries(GAMBAR_PEMBUKA).map(([nama, berkas]) => [nama, alamat(berkas)])),
  // Eli di gelembung duyungnya
  duyung: denganUkuran('duyung', { laut: [822, 822], gaya: [927, 927] }),
  // duyungnya tanpa latar, untuk browser tanpa 3D: hasil gambar mesin yang sama
  rata: denganUkuran('rata', { laut: [1100, 1103], gaya: [1100, 1103] }),
  // latar gambar story untuk browser tanpa 3D: g dengan foto pertama, kosong untuk foto lain. x, y, r: letak foto di gelembungnya; kembang: kembang di tepinya
  kartu: { g: alamat('kartu-rata'), kosong: alamat('kartu-kosong'), x: 446, y: 386, r: 347, kembang: [211, 162, 71] },
  // foto lain untuk gelembung di bagian pertama; daftarnya di isi.js
  gelembung: denganUkuran('gelembung', { feb: [860, 860], mar: [860, 860], apr: [860, 860], jafair: [860, 860], jul: [860, 860], agu: [740, 740], sep: [860, 860], okt: [860, 860], nov: [860, 860], sctv: [860, 860] }),
  // Eli yang keluar dari HP dan kerang
  foto: denganUkuran('eli', { ungu: [900, 1364], jafair: [780, 1170], live: [672, 1152] }),
  // foto di layar HP; Mei dan Desember belum ada di arsip
  bulan: Object.fromEntries(['jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov'].map((b) => [b, alamat(`bulan-${b}`)])),
  // peta laut di bagian samudra: warna tanah (dekat: Jawa sampai Manado, jauh: sekelilingnya), jarak ke pantai, dalamnya laut
  peta: Object.fromEntries(['dekat', 'jauh', 'pantai', 'dalam'].map((n) => [n, alamat(`peta-${n}`)])),
  // stiker koper: enam foto, delapan tulisan (t-)
  stiker: denganUkuran('stiker', {
    belitung: [574, 700],
    gtv: [524, 700],
    jogja: [616, 686],
    manado: [462, 700],
    mnctv: [1134, 820],
    sctv: [527, 700],
    't-belitung': [505, 480],
    't-blokm': [401, 480],
    't-empatratus': [471, 480],
    't-jogja': [387, 480],
    't-kosong': [609, 480],
    't-manado': [480, 480],
    't-senyum': [480, 480],
    't-surabaya': [785, 480],
  }),
};
