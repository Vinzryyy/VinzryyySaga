/**
 * Dari Sanggar ke Panggung Terakhir, mengikuti Kereta Kenangan: sepuluh papan
 * konser di pulau bab tahunnya (Sorot 2021, Langit 2022–2024, Mimpi 2025–2026)
 * dan Panggung Terakhir di ujung rel. Jalan Tur (sepuluh ikon kota) mengitari
 * pulau utama. Modul murni (tanpa React/three); modelnya scripts/blender/kisah_eli.py.
 *
 * Tiap papan konser yang dibuka memberi satu cahaya lightstick; dua yang
 * pertama dari sanggar dan teater. Cahaya itu yang menyalakan Panggung Terakhir.
 *
 * Sumber acara: Wikipedia bahasa Indonesia, "Daftar konser dan acara JKT48"
 * (susunan anggota tiap acara), ditambah IDN Times untuk Laleilmanino & Friends
 * dan Manado. Yang tercatat adalah susunan penampil, jadi kalimatnya "tercatat".
 * Tidak ada kutipan Eli di sini.
 */
import { PAPAN_KOTA } from './papanKota';
import { JALUR, PANGGUNG } from '../tanah';
import { getKisahRead, markKisahRead } from './kisahRead';

const WIKI = '\n\nSumber: Wikipedia, Daftar konser dan acara JKT48';
const IDN = '\n\nSumber: IDN Times';

/** Titik terdekat di sebuah jalan, untuk arah hadap papan. */
function hadapJalan(ids, x, z) {
  let best = null;
  for (const [px, pz] of JALUR.filter((J) => ids.includes(J.id)).flatMap((J) => J.pts)) {
    const d = Math.hypot(px - x, pz - z);
    if (!best || d < best.d) best = { d, px, pz };
  }
  return Math.atan2(best.px - x, best.pz - z);
}

// ------------------------------------------------------------ Jalan Konser

/** Tiap konser ada di pulau bab tahunnya, jadi keretalah yang mengurutkan ceritanya. */
const K = (id, pulau, iso, nama, atas, tempat, teks, x, z, src = WIKI) => ({ id: `konser-${id}`, pulau, iso, nama, atas, tempat, teks, x, z, src, rotY: hadapJalan(['sabit', 'akhir'], x, z) });

export const KONSER = [
  K('rh2021', 'sorot', '2021-09-04', 'Request Hour 2021', 'Tanpa penonton', 'Teater JKT48, Jakarta',
    'Konser tanpa penonton di gedung teater. Eli membawakan "Petak Umpet Romansa" sendirian, dan lagunya berakhir di peringkat 12.', -15.1, 32.61, WIKI + ', dan tweet @H_EliJKT48 · 4 September 2021'),
  K('heaven', 'langit', '2022-08-06', 'HEAVEN', 'Ulang tahun ke-10', 'Istora Senayan, Jakarta',
    'Konser ulang tahun JKT48 yang ke-10. Nama Eli tercatat di susunan penampilnya.', -26.55, 23.34),
  K('flying-high', 'langit', '2022-12-17', 'Flying High', 'Ulang tahun ke-11', 'Marina Convention Center, Semarang',
    'Konser ulang tahun ke-11, kali ini di Semarang. Satu hari sebelumnya genap empat tahun sejak debut Eli di teater.', -30.11, 23.63),
  K('summer-fest', 'langit', '2023-07-02', 'Summer Festival', 'Musim panas 2023', 'Tennis Outdoor Senayan, Jakarta',
    'Konser musim panas di lapangan terbuka. Seminggu kemudian Summer Tour membawa Eli pulang ke Bandung.', -33.23, 20.71),
  K('flowerful', 'langit', '2023-12-17', 'FLOWERFUL', 'Ulang tahun ke-12', 'Graha UNESA, Surabaya',
    'Konser ulang tahun ke-12. Tiga tahun kemudian, di gedung yang sama, ada "Ayo Senyumlah".', -34.9, 17.3),
  K('wonderland', 'langit', '2024-12-15', 'Wonderland', 'Ulang tahun ke-13', 'Arena Indonesia, Jakarta',
    'Konser ulang tahun ke-13, bersamaan dengan pengumuman hasil pemilihan member. Eli berada di peringkat 22.', -32.5, 15.29),
  K('full-house', 'mimpi', '2025-07-26', 'FULL HOUSE', 'Konser 2025', 'Istora Senayan, Jakarta',
    'Kembali ke Istora Senayan, tiga tahun sesudah HEAVEN. Nama Eli tercatat di susunan penampilnya.', -34.1, 11.5),
  K('laleilmanino', 'mimpi', '2025-10-30', 'Laleilmanino & Friends', 'Bintang tamu', 'Istora Senayan, Jakarta',
    'Konser Laleilmanino bersama teman-temannya. Eli satu dari tujuh member JKT48 yang ikut tampil.', -31.5, 12.2, IDN),
  K('first-snow', 'mimpi', '2025-12-20', 'The First Snow', 'Ulang tahun ke-14', 'ICE BSD, Tangerang',
    'Konser ulang tahun ke-14 di ICE BSD. Nama Eli tercatat di susunan penampilnya.', -36.2, 0.1),
  K('rh2026', 'mimpi', '2026-06-13', 'Request Hour 2026', 'Lagu pilihan penggemar', 'Tennis Indoor Senayan, Jakarta',
    'Request Hour lagi, lima tahun sesudah "Petak Umpet Romansa". Yang dulu tanpa penonton, sekarang ada yang datang.', -35.7, -1.8),
];

// ------------------------------------------------------------ Panggung Terakhir

const PF = { x: Math.sin(PANGGUNG.rotY), z: Math.cos(PANGGUNG.rotY) };
/** Koordinat lokal panggung (+z ke penonton) ke dunia. */
export const panggungToWorld = (lx, lz) => ({ x: PANGGUNG.x + PF.z * lx + PF.x * lz, z: PANGGUNG.z - PF.x * lx + PF.z * lz });
/** Model panggung digeser ke belakang supaya penonton muat di depannya. */
export const PANGGUNG_Z = -1.5;

/** (x, z) tertutup lantai panggung atau panggung bundarnya? */
export function dibawahPanggung(x, z) {
  const dx = x - PANGGUNG.x;
  const dz = z - PANGGUNG.z;
  const lx = PF.z * dx - PF.x * dz;
  const lz = PF.x * dx + PF.z * dz;
  return (Math.abs(lx) < 3.3 && lz > -3.4 && lz < 0.2) || Math.hypot(lx, lz - 0.25) < 1.15;
}

const AKHIR = panggungToWorld(-2.55, 3.1);
export const KONSER_AKHIR = {
  id: 'konser-ayo-senyumlah', iso: '2026-12-19', nama: 'Ayo Senyumlah', atas: 'Ulang tahun ke-15', tempat: 'Graha UNESA, Surabaya',
  teks: 'Konser ulang tahun ke-15, dan di daftar penampilnya ada tanda kecil di samping nama Eli: terakhir. Malam itu Eli ikut membawakan "Sampai Musim Semi Tiba" bersama Indah, Nachia, dan Lily.\n\nMikrofon di tengah panggung ini sengaja dibiarkan sendiri.',
  src: '\n\nSumber: Wikipedia, Daftar konser dan acara JKT48, dan IDN Times', ...AKHIR, rotY: PANGGUNG.rotY,
};

// ------------------------------------------------------------ Jalan Tur

const T = (id, nama, ikon, x, z, acara, src = WIKI) => ({ id: `kota-${id}`, nama, ikon, x, z, acara, src, rotY: hadapJalan(['tur'], x, z) });

/** Urut dari kota kelahiran, lalu menurut kunjungan pertamanya, berakhir di Surabaya. */
export const KOTA = [
  T('bandung', 'Bandung', 'Gedung Sate', -13.07, 9.06, [
    ['2000', 'Kota kelahiran Helisma'],
    ['9 Jul 2023', 'Summer Tour, Cihampelas Walk'],
    ['30 Nov 2025', 'Menyapa Bandung lagi'],
  ], '\n\nSumber: Wikipedia, Daftar konser dan acara JKT48, dan tweet @H_EliJKT48 · 30 November 2025'),
  T('jogja', 'Jogja', 'Tugu Jogja', -5.14, 9.92, [
    ['17 Nov 2018', 'Pengumuman pemilihan single ke-20, Sleman City Hall'],
    ['30 Jun 2022', '10th Anniversary Tour'],
    ['27 Jun 2024', 'Teater sementara'],
    ['8 Jul 2025', 'ALL IN TOUR'],
  ]),
  T('jakarta', 'Jakarta', 'Monas', 5.53, 11.86, [
    ['16 Des 2018', 'Debut di Teater JKT48, fX Sudirman'],
    ['4 Sep 2021', 'Request Hour 2021'],
    ['6 Agu 2022', 'HEAVEN'],
    ['2 Jul 2023', 'Summer Festival'],
    ['15 Des 2024', 'Wonderland'],
    ['26 Jul 2025', 'FULL HOUSE'],
    ['30 Okt 2025', 'Laleilmanino & Friends'],
    ['13 Jun 2026', 'Request Hour 2026'],
  ]),
  T('makassar', 'Makassar', 'Kapal pinisi', 12.38, 9.05, [['19 Okt 2019', 'JKT48 Circus, Trans Studio Mall']]),
  T('balikpapan', 'Balikpapan', 'Beruang madu', 15.79, 3.49, [['27 Okt 2019', 'JKT48 Circus, The Plaza Balikpapan']]),
  T('semarang', 'Semarang', 'Lawang Sewu', 15.8, -2.79, [
    ['1 Jul 2022', '10th Anniversary Tour, Mal Ciputra'],
    ['17 Des 2022', 'Flying High'],
    ['11 Jul 2023', 'Summer Tour, Tentrem Mall'],
    ['5 Jul 2025', 'ALL IN TOUR'],
  ]),
  T('solo', 'Solo', 'Panggung Sanggabuwana', 13.18, -9.73, [['14 Jul 2023', 'Summer Tour, The Park Mall Solo Baru']]),
  T('tangerang', 'Tangerang', 'ICE BSD', 7.99, -14.06, [
    ['11 Mei 2024', 'Meet & Greet Spring Has Come'],
    ['28 Sep 2024', 'Meet & Greet Road to Sousenkyo'],
    ['8 Feb 2025', 'Meet & Greet single ke-26'],
    ['25 Okt 2025', 'Sister Reunion bersama AKB48'],
    ['20 Des 2025', 'The First Snow'],
    ['23 Mei 2026', 'Meet & Greet Love Dream Passion'],
    ['24 Okt 2026', 'Meet & Greet Ayo Senyumlah'],
  ]),
  T('manado', 'Manado', 'Ikan dan karang Bunaken', 2.1, -15.73, [['14 Nov 2026', 'Mini Tour Ayo Senyumlah, Megamall Manado']], IDN),
  T('surabaya', 'Surabaya', 'Suro dan Boyo', -4.89, -15.15, [
    ['8 Des 2018', 'Saka Agari Handshake Festival, Tunjungan Plaza'],
    ['16–17 Des 2023', 'FLOWERFUL, Graha UNESA'],
    ['2024', 'Teater sementara'],
    ['12 Jul 2025', 'ALL IN TOUR'],
    ['19–20 Des 2026', 'Ayo Senyumlah, Graha UNESA'],
  ]),
];

/** Papan arah: [tulisan di papan atas (+x lokal), papan bawah (-x lokal)]. */
export const PENUNJUK = [
  { id: 'jembatan', x: -15.54, z: 5.45, rotY: 2.89, teks: ['Panggung Terakhir', 'Jalan Tur'] },
  { id: 'sabit', x: -6.81, z: 35.04, rotY: hadapJalan(['sabit'], -6.81, 35.04), teks: ['Teater', 'Jalan Konser'] },
];

/** Yang makan tempat di tanah: [x, z, jari-jari], untuk pohon dan rumput. */
export const BENDA_KONSER = [
  ...KONSER.map((k) => [k.x, k.z, 0.45]),
  ...KOTA.map((k) => [k.x, k.z, 0.6]),
  ...PENUNJUK.map((p) => [p.x, p.z, 0.25]),
  [PANGGUNG.x, PANGGUNG.z, 5],
  [PAPAN_KOTA.x, PAPAN_KOTA.z, 0.45],
];
export const dekatKonser = (x, z, pad = 0) => BENDA_KONSER.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < (r + pad) ** 2);

// ------------------------------------------------------------ cahaya

/** Didapat di dalam Gedung Teater (pages/TamanTeater.jsx), sesudah tirainya terbuka. */
export const CAHAYA_TEATER = 'teater-debut';
/** Didapat di dalam Sanggar Tari (pages/TamanSanggar.jsx), sesudah latihannya selesai. */
export const CAHAYA_SANGGAR = 'sanggar-latihan';
/** Yang memberi cahaya, urut perjalanan: sanggar, teater, sepuluh konser. */
export const CAHAYA = [CAHAYA_SANGGAR, CAHAYA_TEATER, ...KONSER.map((k) => k.id)];
export const jumlahCahaya = (read = getKisahRead()) => CAHAYA.reduce((n, id) => n + (read.has(id) ? 1 : 0), 0);

/** Tandai kartu terbaca; jumlah cahaya bila baru bertambah, selain itu 0. */
export function ambilCahaya(id) {
  if (!CAHAYA.includes(id) || getKisahRead().has(id)) return 0;
  markKisahRead(id);
  return jumlahCahaya();
}
const PULAU = { sorot: 'Pulau Sorot', langit: 'Pulau Langit Biru', mimpi: 'Pulau Mimpi' };
/** Tempat cahaya berikutnya yang belum diambil, menurut urutan perjalanan. */
function berikutnya(read) {
  const id = CAHAYA.find((q) => !read.has(q));
  if (id === CAHAYA_SANGGAR) return 'di dalam Sanggar Tari, Pulau Bandung';
  if (id === CAHAYA_TEATER) return 'di dalam Gedung Teater, Pulau Tunas';
  return `di ${PULAU[KONSER.find((k) => k.id === id).pulau]}`;
}
/** Kabar singkat saat cahaya bertambah: [judul, teks]. */
export function kabarCahaya(id, n, read = getKisahRead()) {
  if (n === CAHAYA.length) return ['Semua cahaya terkumpul', 'Panggung Terakhir menunggu di ujung rel, Pulau Mimpi.'];
  if (id === CAHAYA_SANGGAR) return ['Lightstick dari sanggar', 'Cahayanya masih redup. Naik kereta, bawa ke teater di Pulau Tunas.'];
  if (id === CAHAYA_TEATER) return ['Lightstick menyala', '16 Desember 2018, hari debutnya.'];
  return [`Cahaya ke-${n}`, `${CAHAYA.length - n} lagi. Berikutnya ${berikutnya(read)}.`];
}

export const NYALA_ID = 'panggung-terakhir';
let mulai = 0;
const pendengar = new Set();
/** Kapan pertunjukan cahaya terakhir dimulai (ms performance.now; 0 = belum di kunjungan ini). */
export const getMulai = () => mulai;
export const subscribeMulai = (fn) => {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
};
/** Nyalakan Panggung Terakhir dengan cahaya yang sudah dibawa. Jumlahnya, 0 bila belum ada. */
export function nyalakanPanggung(now = performance.now()) {
  const n = jumlahCahaya();
  if (!n) return 0;
  mulai = now;
  markKisahRead(NYALA_ID);
  for (const fn of pendengar) fn();
  return n;
}

// ------------------------------------------------------------ kartu dan ajakan

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const tanggalPanjang = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${BULAN[m - 1]} ${y}`;
};

/** Isi kartu untuk id konser-… atau kota-…, null bila tidak ada. */
export function kartuKonser(id) {
  const k = id === KONSER_AKHIR.id ? KONSER_AKHIR : KONSER.find((q) => q.id === id);
  if (k) return { name: k.nama, eyebrow: `${tanggalPanjang(k.iso)} · ${k.tempat}`, longDesc: k.teks + k.src, accent: '#f2a9b8' };
  const c = KOTA.find((q) => q.id === id);
  if (!c) return null;
  return { name: c.nama, eyebrow: `Jalan Tur · ${c.ikon}`, longDesc: c.acara.map(([t, a]) => `${t}: ${a}`).join('\n') + c.src, accent: '#e0a83a' };
}

const NYALA_DI = panggungToWorld(0, 3.6);
export const KONSER_LANDMARKS = [
  ...[...KONSER, KONSER_AKHIR].map((k) => ({ id: k.id, label: `Baca: ${k.nama}`, x: k.x, z: k.z, radius: 1.25, lini: true })),
  ...KOTA.map((k) => ({ id: k.id, label: `Lihat ${k.nama}`, x: k.x, z: k.z, radius: 1.5, lini: true })),
  { id: NYALA_ID, label: 'Nyalakan Panggung Terakhir', x: NYALA_DI.x, z: NYALA_DI.z, radius: 1.5, lini: true },
];
