/**
 * Penutup di Terminal Senja, "Perhentian Berikutnya": jejak kecil itu berhenti
 * di tepi laut, pengunjung melepas satu lentera, lalu semua pulau yang pernah
 * dilewati menyala bergiliran. Papan perhentian berikutnya tetap kosong:
 * tanggal kelulusannya belum diumumkan, dan alasannya tidak ditebak.
 */
import { BANDUNG } from './bandung';
import { ISLAND_BY_ID, TERRACE, TERRACE_ITEMS } from './layout';
import { buatJejak, buatTelapak, diStasiun, tenang, titik } from './jejakBersama';

const st = diStasiun('senja');
const T = TERRACE_ITEMS;
const ux = Math.sin(T.floor.rotY); // ke arah matahari terbenam
const uz = Math.cos(T.floor.rotY);
/** Titik di teras: maju ke arah senja, geser ke kanannya. */
export const diTeras = (maju, geser = 0) => [TERRACE.x + ux * maju + uz * geser, TERRACE.z + uz * maju - ux * geser];
export const TEPI = diTeras(1.62, -0.62);
/** Lentera cerita berangkat dari atas pagar laut. */
export const LEPAS = diTeras(2.1, -0.62);
/** Papan tujuan yang sengaja kosong, tergantung di peron (stasiun_pulau.py). */
export const PAPAN_KOSONG = st(-1.2, 0.05);

const pulau = (id) => ({ x: ISLAND_BY_ID[id].x, z: ISLAND_BY_ID[id].z });
/** Pulau yang menyala bergiliran, menurut urutan perjalanan. */
export const NYALA_PULAU = [
  { id: 'kota', nama: 'Kota Armeniaca', x: 0, z: 0, warna: '#ffd9a0', nada: 262 },
  { id: 'bandung', nama: 'Pulau Bandung', x: BANDUNG.x, z: BANDUNG.z, warna: '#a8c0ff', nada: 294 },
  { id: 'tunas', nama: 'Pulau Tunas', ...pulau('tunas'), warna: '#b6f0a0', nada: 330 },
  { id: 'sorot', nama: 'Pulau Sorot', ...pulau('sorot'), warna: '#ff9ab8', nada: 392 },
  { id: 'langit', nama: 'Pulau Langit Biru', ...pulau('langit'), warna: '#c8b0ff', nada: 440 },
  { id: 'mimpi', nama: 'Pulau Mimpi', ...pulau('mimpi'), warna: '#ffb09a', nada: 523 },
];

export const LANGKAH_SENJA = [
  { id: 'tiba', ...titik(st(0.4, 0.02)), r: 0.95, judul: 'Terminal Senja', teks: 'Rel berakhir di sini. Jejak kecilnya masih berjalan sedikit lagi.' },
  { id: 'umum', x: -33.6, z: 4.72, r: 0.55, via: [[-31.25, 3.85], [-32.9, 4.1]], judul: '3 Desember 2026', teks: 'Kelulusannya diumumkan, di setlist yang sama dengan pertunjukan ke-300 dan ke-400.', butuh: tenang },
  { id: 'ujung', ...titik(TEPI), r: 0.5, via: [[-35.15, 5.25]], judul: 'Tepi laut', teks: 'Jejaknya berhenti di sini. Lepaskan satu lentera untuk perjalanannya.', butuh: tenang },
  { id: 'lepas', ...titik(TEPI), r: 3, via: null, judul: 'Terima kasih', teks: 'Untuk semua langkah, dari sanggar kecil sampai ke sini. Sekarang lihat ke belakang.', butuh: (s) => tenang(s) && s.lepas },
  { id: 'menyala', ...titik(TEPI), r: 5, via: null, judul: 'Semua pulau menyala', teks: 'Setiap tempat yang pernah dilewatinya menyala bergiliran. Tidak ada yang ditinggalkan gelap.', butuh: (s) => tenang(s) && s.pulau >= NYALA_PULAU.length },
  { id: 'papan', ...titik(st(-1.2, -1.0)), r: 0.6, via: [[-35.15, 5.25], [-33.6, 4.72], [-32.9, 4.1]], teksBawah: true, judul: 'Perhentian berikutnya', teks: 'Papannya masih kosong, menunggu ia sendiri yang menulisnya.', butuh: tenang },
];
export const telapakSenja = () => buatTelapak(LANGKAH_SENJA);

const J = buatJejak(LANGKAH_SENJA, { lepas: false, pulau: 0 });
export const getSenja = J.get;
export const setSenja = J.set;
export const subscribeSenja = J.subscribe;
export const resetSenja = J.reset;
export const sampaiSenja = J.sampai;
export const lewatSenja = J.lewat;
/** Ajakan melepas lentera tampil hanya di sela dua perhentian itu. */
export const bolehLepas = (s = J.get()) => s.at === 2 && !s.lepas;
export const malamSenja = (s = J.get()) => !s.usai && s.lepas;
export const tamatSenja = (s = J.get()) => s.at === LANGKAH_SENJA.length - 1;
