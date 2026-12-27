/**
 * Warga Pulau Bandung: siapa, di mana, sedang apa, dan apa katanya.
 * Modul murni; yang menggambar WargaBandung.jsx. Koordinat lokal pulau
 * (bandung.js). Semua tokoh umum dan karangan: tidak ada keluarga, teman,
 * atau kenangan Eli yang dikarang lewat mulut mereka.
 *
 * jam: [mulai, selesai] WIB saat ia ada di pulau (selesai boleh lewat 24).
 */
import { PADANG } from './selatan';
import { KIOS, PERAHU, RINDANG, gangDi } from './timur';
import { WARUNG, ANAK_TARI, ANAK_BOLA, PIKNIK, LAPANGAN, titikLingkar, ANGKOT, FALL_X, GEROBAK, MEJA_KOPI, PAVILION, REL_Z, TARI, TITIAN, bandungH } from './bandung';

/** Titik (mx, mz) di bingkai model Blender yang dipasang di T dengan putaran T.r. */
export function diModel(T, mx, mz) {
  const a = (T.r || 0) + Math.PI;
  return [T.x + mx * Math.cos(a) + mz * Math.sin(a), T.z - mx * Math.sin(a) + mz * Math.cos(a)];
}
const MEJA = MEJA_KOPI.map(([x, z]) => ({ x, z, r: x }));
const STASIUN = { x: TARI.x, z: REL_Z + 1.15, r: 0 };

/** Pemetik teh berdiri di teras ke-k, di belakang barisan tehnya. */
function diTeras(x, k) {
  let z = 0.7;
  while (z < 4.4 && bandungH(x, z) < 0.33 * k + 0.1) z += 0.02;
  return [x, z + 0.24];
}

const KULIT = ['#e8c8a8', '#d8b08a', '#c99a72', '#e2bd98'];

export const WARGA = [
  ...ANAK_BOLA.map((di, i) => ({
    id: `bola-${'ab'[i]}`,
    nama: i ? 'Penangkap bola' : 'Pelempar bola',
    di,
    hadap: ANAK_BOLA[1 - i],
    gaya: i ? 'lemparB' : 'lemparA',
    jam: [7, 19.5],
    kata: i ? ['Kalau jatuh ke rel, yang melempar yang ambil.', 'Eh, jangan dilempar dulu, aku lagi ngomong!'] : ['Satu, dua, tangkap!', 'Rekor kami dua puluh tiga kali tanpa jatuh.'],
    spec: { body: 'bocah', outfit: 'shirt', top: i ? '#5a86c0' : '#f0b04a', bottom: i ? '#6a5a4a' : '#3f5a7a', shorts: true, longSleeve: false, skin: KULIT[i * 2], hair: '#241a14', hairStyle: i ? 'bob' : undefined, shoes: '#e8e2d4' },
  })),
  ...ANAK_TARI.map((di, i) => ({
    id: `rampak-${'abc'[i]}`,
    nama: ['Penari kecil', 'Yang paling hafal', 'Yang baru ikut'][i],
    di,
    hadap: [LAPANGAN.x - 2.2, LAPANGAN.z - 0.6],
    gaya: 'rampak',
    jam: [7, 21],
    kata: [
      ['Kami lagi latihan tari rampak. Tangannya harus barengan.', 'Nyalakan bulatannya, dong. Nanti kendangnya bunyi.'],
      ['Dengar kendangnya dulu, baru gerak. Jangan kebalik.', 'Yang dari sanggar itu, dengar, kan?'],
      ['Aku baru hafal sampai ketukan ketiga.', 'Kalau lupa, aku lihat yang di sebelah.'],
    ][i],
    spec: { body: 'bocah', outfit: 'dress', top: ['#c8323f', '#e0a63a', '#c8323f'][i], longSleeve: false, accent: '#fff1d8', pattern: 'flowers', skin: KULIT[(i * 2 + 1) % 4], hair: '#1f1610', hairStyle: ['bun', 'twin', 'bun'][i], hairPin: '#ffd27a', socks: '#ffffff', shoes: '#8a3a2a' },
  })),
  {
    id: 'piknik',
    nama: 'Ibu yang piknik',
    di: diModel(PIKNIK, 0.5, 0.28),
    hadap: diModel(PIKNIK, -0.4, -0.2),
    duduk: 0.2,
    gaya: 'makan',
    jam: [7, 19.5],
    kata: ['Bekalnya tiga. Yang makan nanti lima.', 'Anginnya dari laut. Anak-anak betah.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#7f9f6a', bottom: '#4a4038', skin: KULIT[1], hair: '#2c1e18', hairStyle: 'bun', shoes: '#5a3a2a' },
  },
  {
    id: 'batagor',
    nama: 'Mang Batagor',
    di: diModel(GEROBAK, 0.27, -0.46),
    hadap: diModel(GEROBAK, 0.27, 1.4),
    pijak: 0.24, // berdiri di peti kayu: gerobaknya tinggi
    gaya: 'masak',
    jam: [6, 23.5],
    kata: ['Batagor, Neng, A! Masih panas, baru diangkat.', 'Bumbu kacangnya diulek sendiri, dari subuh.', 'Makan dulu, jalan-jalannya nanti. Keretanya sering lewat, kok.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#e9e2d0', bottom: '#4a5568', apron: '#b8402f', longSleeve: false, skin: KULIT[2], hair: '#241a14', gear: ['headband'], shoes: '#3a2c22' },
  },
  {
    id: 'jajan-a',
    nama: 'Mahasiswa lapar',
    di: diModel(GEROBAK, -0.45, 0.72),
    hadap: diModel(GEROBAK, 0.5, 0.6),
    duduk: 0.212,
    gaya: 'makan',
    jam: [9, 23],
    kata: ['Tadi niatnya cuma beli satu porsi.', 'Ini porsi ketiga.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#3f6f8f', bottom: '#2f3542', longSleeve: false, skin: KULIT[1], hair: '#1d1712', gear: ['glasses'], shoes: '#e8e4da' },
  },
  {
    id: 'jajan-b',
    nama: 'Temannya',
    di: diModel(GEROBAK, 0.5, 0.7),
    hadap: diModel(GEROBAK, -0.45, 0.72),
    duduk: 0.212,
    gaya: 'makan',
    jam: [9, 21.5],
    kata: ['Aku yang bayar, dia yang nambah.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#e0a93f', bottom: '#5a4a6a', skin: KULIT[0], hair: '#2c1e18', hairStyle: 'bun', shoes: '#b8553f' },
  },
  {
    id: 'sopir',
    nama: 'Sopir angkot',
    di: [ANGKOT.x - 1.02, ANGKOT.z + 0.32],
    hadap: [-3, -3.1],
    gaya: 'panggil',
    jam: [5.5, 23],
    kata: ['Kota, Tunas! Kota, Tunas! Masih kosong, langsung berangkat!', '"Langsung"-nya nunggu penuh dulu, ya.', 'Klaksonnya boleh dicoba. Asal jangan pas saya lagi ngopi.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#5f8f5a', bottom: '#4a4038', skin: KULIT[2], hair: '#2a211b', gear: ['scarf'], scarf: '#e9e2d0', shoes: '#4a3424' },
  },
  {
    id: 'ngopi-a',
    nama: 'Penulis di meja kopi',
    di: diModel(MEJA[0], 0.34, 0),
    hadap: diModel(MEJA[0], -0.34, 0),
    duduk: 0.264,
    gaya: 'baca',
    jam: [7, 23],
    kata: ['Aku datang buat menulis satu halaman.', 'Sampai sekarang yang habis baru kopinya.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#8a5a6a', bottom: '#3a3f4e', skin: KULIT[0], hair: '#3a2a1e', gear: ['book', 'beret'], hatColor: '#5b3a4a', book: '#3f5a7a' },
  },
  {
    id: 'ngopi-b',
    nama: 'Dua sahabat',
    di: diModel(MEJA[1], 0.34, 0),
    hadap: diModel(MEJA[1], -0.34, 0),
    duduk: 0.264,
    gaya: 'ngobrol',
    jam: [10, 22.5],
    kata: ['Kami janjian di sini tiap minggu, dari zaman sekolah.', 'Ceritanya itu-itu juga. Tetap saja lama.'],
    spec: { body: 'dewasa', outfit: 'dress', top: '#d9849a', accent: '#fff1e2', pattern: 'dots', skin: KULIT[0], hair: '#2c1c14', hairStyle: 'bob', shoes: '#7a3b3b' },
  },
  {
    id: 'ngopi-c',
    nama: 'Dua sahabat',
    di: diModel(MEJA[1], -0.34, 0),
    hadap: diModel(MEJA[1], 0.34, 0),
    duduk: 0.264,
    gaya: 'ngobrol',
    jam: [10, 22.5],
    kata: ['Dia bilang "sebentar lagi pulang" dari dua jam yang lalu.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#4f8f8a', bottom: '#3f3a4a', skin: KULIT[1], hair: '#1f1712', hairStyle: 'long', shoes: '#4a3424' },
  },
  {
    id: 'petugas',
    nama: 'Petugas stasiun',
    di: [STASIUN.x + 1.06, STASIUN.z - 0.24],
    hadap: [STASIUN.x - 0.6, REL_Z],
    gaya: 'jaga',
    jam: [4.5, 24.5],
    kata: ['Selamat datang di Stasiun Bandung, pemberhentian pertama.', 'Berikutnya Pulau Tunas. Dari sini ceritanya mulai naik panggung.', 'Berdiri di belakang garis kuning, ya.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#2f4a6a', bottom: '#26303f', cuff: '#d9b46a', skin: KULIT[1], hair: '#1d1712', gear: ['beret'], hatColor: '#26303f', shoes: '#1f1a18' },
  },
  {
    id: 'penumpang',
    nama: 'Penumpang',
    di: diModel(STASIUN, 1.32, -0.14),
    hadap: [STASIUN.x - 1.4, REL_Z],
    duduk: 0.209,
    gayaDuduk: 'silang',
    gaya: 'tunggu',
    jam: [5, 23],
    kata: ['Aku mau lihat Pulau Sorot. Katanya panggungnya terang sekali.', 'Tapi dari jendela sebelah kiri, Bandung juga susah ditinggal.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#c96f4a', bottom: '#4a4a5a', skin: KULIT[3], hair: '#33241a', hairStyle: 'pony', gear: ['scarf'], scarf: '#e9d8a6', shoes: '#5a3a2a' },
  },
  {
    id: 'angklung',
    nama: 'Guru angklung',
    di: diModel(PAVILION, 0.86, -0.52),
    hadap: diModel(PAVILION, 0.1, 0.9),
    gaya: 'angklung',
    jam: [8, 22],
    kata: ['Satu angklung cuma punya satu nada.', 'Makanya tidak bisa dimainkan sendirian. Harus saling dengar.', 'Coba sentuh dari yang paling kecil.'],
    spec: { body: 'lansia', outfit: 'robe', top: '#6a4a3a', accent: '#d9b46a', pattern: 'flowers', obi: '#3a2a22', skin: KULIT[2], hair: '#d8d2c8', hairStyle: 'cropped', gear: ['glasses'] },
  },
  {
    id: 'teh-a',
    nama: 'Pemetik teh',
    di: diTeras(-2.7, 1),
    hadap: [-3.1, -4],
    gaya: 'petik',
    jam: [5.5, 17.5],
    kata: ['Yang dipetik cuma pucuknya. Sisanya biar tumbuh lagi.', 'Pagi-pagi kabutnya turun sampai sini. Dingin, tapi enak.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#c2504a', bottom: '#4a4038', skin: KULIT[2], hair: '#241a14', hairStyle: 'bun', gear: ['caping', 'bundle'], bag: '#b8854c', shoes: '#4a3a2a' },
  },
  {
    id: 'teh-b',
    nama: 'Pemetik teh',
    di: diTeras(-3.8, 2),
    hadap: [-3.4, -4],
    gaya: 'petik',
    jam: [5.5, 17.5],
    kata: ['Dari atas sini, keretanya kelihatan seperti mainan.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#4a6a9a', bottom: '#3f3a34', skin: KULIT[1], hair: '#241a14', hairStyle: 'bun', gear: ['caping', 'bundle'], bag: '#a87848', shoes: '#4a3a2a' },
  },
  {
    id: 'menari',
    nama: 'Anak kecil',
    di: [TARI.x + 2.02, TARI.z - 0.42],
    hadap: [TARI.x, TARI.z],
    gaya: 'menari',
    jam: [6, 20.5],
    kata: ['Aku lagi ngikutin selendangnya.', 'Tangannya begini… terus kakinya begini… eh, kebalik.', 'Besok aku ke sini lagi. Sampai hafal.'],
    spec: { body: 'bocah', outfit: 'dress', top: '#f0b04a', longSleeve: false, accent: '#fff4dc', pattern: 'flowers', skin: KULIT[0], hair: '#2a1c14', hairStyle: 'twin', hairPin: '#d8485a', socks: '#ffffff', shoes: '#b8402f' },
  },
  {
    id: 'layangan',
    nama: 'Anak layangan',
    di: [-5.05, -7.55],
    hadap: [-7.4, -9.6],
    gaya: 'layangan',
    jam: [7, 18.2],
    kata: ['Jangan dipegang benangnya, lagi tinggi!', 'Anginnya dari gunung. Kalau sore paling bagus.'],
    spec: { body: 'bocah', outfit: 'shirt', top: '#4f9ac0', bottom: '#c08a4a', shorts: true, longSleeve: false, skin: KULIT[2], hair: '#1d1712', shoes: '#d8d2c4' },
  },
  {
    id: 'balon',
    nama: 'Penjual balon',
    di: [0.3, -6.95],
    hadap: [0.3, -5],
    gaya: 'balon',
    jam: [15, 18.5],
    kata: ['Balonnya, Dik, Kak! Yang merah paling cepat pamit.', 'Saya cuma jualan sore. Kalau siang, balonnya kepanasan.', 'Pegang yang erat. Kalau lepas, ya sudah, dadah saja.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#e9c46a', bottom: '#4a4f6a', skin: KULIT[2], hair: '#2a211b', gear: ['beret'], hatColor: '#c2504a', shoes: '#3a2c22' },
  },
  {
    id: 'kakek',
    nama: 'Kakek di bangku',
    di: [-5.3, -5.52],
    hadap: [-3.2, -4.95],
    duduk: 0.23,
    gayaDuduk: 'topang',
    gaya: 'tunggu',
    jam: [6, 21],
    kata: ['Tiap sore saya duduk di sini. Panggung itu tidak pernah benar-benar kosong.', 'Dengar saja kendangnya.'],
    spec: { body: 'lansia', outfit: 'shirt', top: '#8f8a6a', bottom: '#4a4238', skin: KULIT[1], hair: '#e2ddd2', hairStyle: 'cropped', gear: ['glasses'], shoes: '#3a2c22' },
  },
];

/**
 * Yang berjalan: titik bolak-balik [x, z] dengan singgah [x, z, detik, hadapX, hadapZ].
 * Jalur diuji selalu di tempat yang bisa dipijak.
 */
export const PEJALAN = [
  {
    id: 'belanja',
    nama: 'Ibu belanja',
    jam: [7, 21.5],
    laju: 0.3,
    rute: [[-4.9, -2.95], [-3.55, -2.2, 6, -3.8, -1.2], [-2.7, -2.75], [-1.75, -2.2, 5, -2, -1.2], [0.1, -2.95], [2.6, -3.1], [4.35, -2.95], [4.6, -2.35, 6, 3.6, -1.2]],
    kata: ['Cari benang merah, pulangnya bawa kain tiga warna.', 'Jalan ini memang begitu. Niatnya sebentar.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#9a6a9a', bottom: '#4a3f52', skin: KULIT[0], hair: '#2c1e18', hairStyle: 'bob', gear: ['basket'], fruit: '#d8485a', shoes: '#5a3a3a' },
  },
  {
    id: 'pelajar',
    nama: 'Anak sekolah',
    jam: [6, 20],
    laju: 0.42,
    rute: [[5.0, -3.35], [2.2, -3.4, 4, 1.0, -4.7], [0.2, -3.3], [-2.2, -3.35], [-3.2, -3.35, 7, TARI.x, TARI.z], [-4.6, -3.3]],
    kata: ['Pulang sekolah lewat sini terus, biar bisa lihat panggungnya.', 'Ada jejak kaki kecil di jalan. Kamu lihat juga, kan?'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#f3efe6', bottom: '#6a7f9a', longSleeve: false, skin: KULIT[1], hair: '#1f1712', gear: ['backpack'], bag: '#d0663e', shoes: '#2a2a2e' },
  },
  {
    id: 'titian',
    nama: 'Pelancong',
    jam: [6.5, 22.5],
    laju: 0.28,
    rute: [[2.45, -6.5], [1.1, -6.28], [0.25, TITIAN.z], [FALL_X + 0.1, TITIAN.z, 9, FALL_X, -2], [-1.22, TITIAN.z - 0.05, 4, TARI.x, TARI.z]],
    kata: ['Dari titian ini air terjunnya pas di tengah.', 'Kalau malam, lenteranya hanyut lewat di bawah kaki.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#6f8a5a', bottom: '#5a4a3a', skin: KULIT[3], hair: '#3a2a1e', gear: ['backpack'], bag: '#4a6a6a', shoes: '#5a4030' },
  },
];

PEJALAN.push(
  {
    id: 'lari',
    nama: 'Pelari pagi',
    jam: [5.5, 21],
    laju: 0.62,
    // Trotoar luar sisi Gedung Sate, bolak-balik.
    rute: Array.from({ length: 9 }, (_, i) => titikLingkar(-1.05 + i * 0.25, 0.58)),
    kata: ['Target saya sepuluh putaran. Ini baru yang kedua. Jangan bilang siapa-siapa.', 'Kalau angkotnya ngetem, saya yang menang.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#e2704f', bottom: '#2f3542', shorts: true, longSleeve: false, skin: KULIT[1], hair: '#1d1712', gear: ['headband'], shoes: '#f2efe8' },
  },
  {
    id: 'taman',
    nama: 'Pelukis taman',
    jam: [7, 22],
    laju: 0.24,
    rute: [0.62, 0.95, 1.3, 1.62, 1.95, 2.3, 2.6].map((t, i) => [LAPANGAN.x + Math.cos(t) * 1.08, LAPANGAN.z + Math.sin(t) * 1.08, ...(i % 3 ? [] : [7, LAPANGAN.x, LAPANGAN.z])]),
    kata: ['Saya hitung bulatan di menaranya. Enam. Selalu enam.', 'Coba nyalakan semuanya. Air mancurnya suka ikut-ikutan.'],
    spec: { body: 'dewasa', outfit: 'dress', top: '#6a9a8a', accent: '#f4e6c8', pattern: 'flowers', skin: KULIT[3], hair: '#33241a', hairStyle: 'bob', gear: ['beret'], hatColor: '#a24e38', shoes: '#4a3424' },
  },
  {
    id: 'braga',
    nama: 'Pencari lukisan',
    jam: [9, 23],
    laju: 0.3,
    rute: [[-4.7, -2.3], [-2.9, -2.45], [-0.4, -2.05, 5, 0.9, -1.2], [0.6, -3.05], [3.2, -3.1], [4.5, -2.1, 8, 4.62, -1.3]],
    kata: ['Yang gambar jalan hujan itu bagus. Tapi temboknya sudah penuh.', 'Di Braga, jalan pelan itu wajar.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#d8c07a', bottom: '#4a5568', skin: KULIT[0], hair: '#2c1e18', gear: ['glasses', 'backpack'], bag: '#7a4a5a', shoes: '#3a2c22' },
  },
);

// ------------------------------------------------------------ Bandung Timur (timur.js)

const PENJUAL = Object.fromEntries(PERAHU.map((p) => [p.id, { di: diModel(p, -0.56, 0), hadap: [p.x, -2.7], duduk: 0.176, jam: [6, 22] }]));
WARGA.push(
  {
    id: 'apung-buah',
    nama: 'Penjual buah di perahu',
    ...PENJUAL.buah,
    kata: ['Yang ini jeruk, yang itu juga jeruk, tapi yang itu lebih manis.', 'Tokonya bisa pindah kalau ombaknya mau.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#2f7f86', bottom: '#3a4038', apron: '#efe4c8', skin: KULIT[2], hair: '#2a211b', hairStyle: 'bun', shoes: '#5a3a2a' },
  },
  {
    id: 'apung-jajan',
    nama: 'Penjual kukusan',
    ...PENJUAL.jajan,
    kata: ['Tunggu sebentar, kukusannya belum mau dibuka.', 'Makannya di dermaga saja. Perahunya cuma muat aku sama dagangan.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#5a7f9a', bottom: '#3a3f4e', apron: '#e9e2d0', longSleeve: false, skin: KULIT[1], hair: '#1f1712', gear: ['headband'], shoes: '#3a2c22' },
  },
  {
    id: 'apung-bunga',
    nama: 'Penjual bunga di perahu',
    ...PENJUAL.bunga,
    kata: ['Bebeknya langganan. Belum pernah beli, sih.', 'Bunga di perahu lebih awet. Mungkin karena jalan-jalan terus.'],
    spec: { body: 'dewasa', outfit: 'dress', top: '#8b5fa0', accent: '#f4e6c8', pattern: 'flowers', skin: KULIT[0], hair: '#33241a', hairStyle: 'bob', shoes: '#5a3a3a' },
  },
  {
    id: 'kios-bunga',
    nama: 'Penjaga Kios Kembang',
    di: [KIOS.x - 1.12, KIOS.z + 0.42],
    hadap: [KIOS.x - 0.6, KIOS.z + 2.4],
    gaya: 'tunggu',
    jam: [6, 22.5],
    kata: ['Kalau bingung pilih yang mana, pilih yang bikin kamu berhenti tadi.', 'Pohon-pohon ini sudah besar waktu saya masih kecil.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#4f7f6a', bottom: '#4a3f52', apron: '#e2b04e', skin: KULIT[3], hair: '#2c1e18', hairStyle: 'bun', shoes: '#5a4030' },
  },
  {
    id: 'bebek',
    nama: 'Anak yang menghitung bebek',
    di: [22.3, -3.58],
    hadap: [21.7, -4.5],
    gaya: 'tunggu',
    jam: [7, 19.5],
    kata: ['Tadi empat. Sekarang empat lagi. Mereka tidak pernah telat.', 'Yang paling kecil selalu ketinggalan, tapi selalu ditunggu.'],
    spec: { body: 'bocah', outfit: 'shirt', top: '#e2b04e', bottom: '#3f5a7a', shorts: true, longSleeve: false, skin: KULIT[1], hair: '#241a14', shoes: '#e8e2d4' },
  },
);
WARGA.push(
  {
    id: 'kampung-cat',
    nama: 'Tukang cat kampung',
    di: gangDi(-1.32, 0.46),
    hadap: gangDi(-1.32, 2),
    gaya: 'tunggu',
    jam: [6, 21],
    kata: ['Yang ini mau dicat biru. Yang punya rumah maunya kuning. Jadi hijau.', 'Catnya sisa sedikit, sayang kalau dibuang. Akhirnya satu gang kena semua.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#e8e2d4', bottom: '#4f6f8f', apron: '#d9a441', longSleeve: false, skin: KULIT[2], hair: '#1f1712', gear: ['headband'], shoes: '#5a4030' },
  },
  {
    id: 'kampung-tetangga',
    nama: 'Tetangga paling tahu',
    di: gangDi(1.32, -0.46),
    hadap: gangDi(0.9, 2),
    gaya: 'tunggu',
    jam: [5.5, 22],
    kata: ['Rumah ungu masak sayur asem. Rumah hijau pasti sebentar lagi mampir.', 'Jemuran di sini cepat kering. Yang lama itu ngobrolnya.'],
    spec: { body: 'dewasa', outfit: 'dress', top: '#c9566a', accent: '#fff1d8', pattern: 'flowers', skin: KULIT[1], hair: '#2c1e18', hairStyle: 'bun', shoes: '#5a3a3a' },
  },
  {
    id: 'stroberi',
    nama: 'Penjaga kebun stroberi',
    di: [16.05, 5.6],
    hadap: [18, 5.6],
    gaya: 'tunggu',
    jam: [5.5, 20],
    kata: ['Petik yang merahnya sampai ke ujung. Yang putih, biarkan tidur dulu.', 'Nanti tumbuh lagi. Stroberi itu tidak pendendam.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#6f9a4f', bottom: '#4a4038', apron: '#efe4c8', skin: KULIT[2], hair: '#2a211b', hairStyle: 'bob', gear: ['basket'], fruit: '#d8323a', shoes: '#5a4030' },
  },
);
const rindangDi = (s, d) => {
  const p = RINDANG.find((q) => q.s >= s);
  return [p.x + p.uz * d, p.z - p.ux * d];
};
PEJALAN.push(
  {
    id: 'rindang',
    nama: 'Penyuka jalan kaki',
    jam: [6, 22],
    laju: 0.3,
    rute: [1.4, 2.6, 3.8, 5, 6.2, 7.4, 8.6, 9.8, 11, 12.2].map((s, i) => [...rindangDi(s, 0.22), ...(i === 3 ? [6, KIOS.x, KIOS.z] : [])]),
    kata: ['Sebetulnya ada jalan yang lebih cepat. Tapi yang ini teduh.', 'Kalau siang begini, separuh kota pindah ke bawah pohon.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#b8553f', bottom: '#5a4a3a', skin: KULIT[2], hair: '#3a2a1e', gear: ['backpack'], bag: '#4a6a6a', shoes: '#f2efe8' },
  },
  {
    id: 'kampung-pulang',
    nama: 'Anak yang baru dari menara',
    jam: [7, 19.5],
    laju: 0.34,
    rute: [[13, 9.5], gangDi(-2.9, 0), gangDi(-1.4, -0.05), gangDi(0, 0.12), gangDi(1.4, 0.12), gangDi(2.9, 0), [18.4, 14.4], [19.1, 13], [19.1, 11.2, 8, 20.4, 12]],
    kata: ['Dari atas, rumahku kelihatan kecil. Jemurannya tetap kelihatan.', 'Aku sudah naik enam kali hari ini. Turunnya juga enam.'],
    spec: { body: 'bocah', outfit: 'shirt', top: '#e8785e', bottom: '#3f5a7a', shorts: true, longSleeve: false, skin: KULIT[1], hair: '#241a14', gear: ['backpack'], bag: '#e2b04e', shoes: '#e8e2d4' },
  },
  {
    id: 'dermaga',
    nama: 'Pembeli yang belum memutuskan',
    jam: [7, 21.5],
    laju: 0.26,
    rute: [[19.9, -2.98], [21.1, -3.0, 7, 21.1, -3.7], [22.1, -2.98], [23.6, -2.98], [24.7, -3.0, 8, 24.7, -3.7], [26, -2.98]],
    kata: ['Aku sudah tiga kali bolak-balik. Tetap mau semuanya.', 'Dermaganya bunyi kalau diinjak. Aku suka.'],
    spec: { body: 'dewasa', outfit: 'dress', top: '#5f8fb0', accent: '#fff1d8', skin: KULIT[0], hair: '#2c1e18', hairStyle: 'bob', gear: ['basket'], fruit: '#e0a63a', shoes: '#8a5a4a' },
  },
);

// Bandung Selatan: padang layang-layang, bukit teh, dan peron kereta cepat.
WARGA.push(
  {
    id: 'layangan-b',
    nama: 'Pemain layangan',
    di: [PADANG.x, PADANG.z],
    hadap: [PADANG.x - 2.3, PADANG.z - 1.9],
    gaya: 'layangan',
    jam: [6.5, 18.2],
    kata: ['Di sini lapang, benangnya tidak nyangkut pohon.', 'Kalau mau lihat semuanya sekaligus, naik ke bukit itu.'],
    spec: { body: 'bocah', outfit: 'shirt', top: '#e0a63a', bottom: '#3f5a7a', shorts: true, longSleeve: false, skin: KULIT[0], hair: '#241a14', hairStyle: 'bob', shoes: '#e8e2d4' },
  },
  ...[[21.0, 22.7, 23.0, 21.2], [18.05, 28.25, 20.7, 27.3]].map(([x, z, hx, hz], i) => ({
    id: `teh-${'cd'[i]}`,
    nama: 'Pemetik teh',
    di: [x, z],
    hadap: [hx, hz],
    gaya: 'petik',
    jam: [5.5, i ? 17.5 : 19.5],
    kata: i ? ['Bukitnya kelihatan landai. Tanya kakiku kalau sore.', 'Pucuk paling enak yang baru kena matahari.'] : ['Barisnya melingkar, jadi tidak ada ujungnya. Selesai ya kalau sudah sore.', 'Dingin begini tehnya malah wangi.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: ['#c86a52', '#6d8fc0'][i], bottom: '#4a4038', skin: KULIT[2 - i], hair: '#2a211b', hairStyle: 'bun', gear: ['caping', 'bundle'], bag: '#b8854c', shoes: '#5a4030' },
  })),
  {
    id: 'peron-cepat',
    nama: 'Petugas peron',
    di: [7.75, 18.8],
    hadap: [8.4, 17.6],
    gaya: 'tunggu',
    jam: [5, 23.5],
    kata: ['Tunggu di belakang garis kuning, ya. Keretanya tidak lama.', 'Ke Pulau Tunas sebentar saja. Baru duduk, sudah sampai.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#2f4a6a', bottom: '#23303e', accent: '#c5202b', skin: KULIT[1], hair: '#1d1712', shoes: '#20242a' },
  },
);
PEJALAN.push({
  id: 'putaran',
  nama: 'Pejalan sore',
  jam: [6, 20.5],
  laju: 0.32,
  rute: [[14.2, 20.0], [15.4, 19.05], [17.4, 20.3], [19.4, 21.7], [20.4, 23.4], [22.0, 24.9], [22.9, 26.8, 7, 26, 27.5], [22.0, 28.5], [20.7, 27.6, 9, 12, 20]],
  kata: ['Dari puncak, kampung dan menaranya kelihatan semua.', 'Aku ke sini naik kereta cepat. Pulangnya jalan kaki lewat hutan pinus.'],
  spec: { body: 'dewasa', outfit: 'shirt', top: '#7a9a6a', bottom: '#4a5260', skin: KULIT[3], hair: '#2a1f18', gear: ['backpack'], bag: '#c0603a', shoes: '#e2ddd0' },
});

// Pasar kain dan pojok sarapan (tempatMuter.js).
WARGA.push(
  {
    id: 'kain-penjahit',
    nama: 'Penjahit',
    di: [15.5, -4.6],
    hadap: [15.9, -6.4],
    gaya: 'tunggu',
    jam: [6, 22.5],
    kata: ['Raba dulu kainnya. Mata suka tertipu, jari tidak.', 'Sekarang saya sudah jarang ketiduran di angkot. Jarang, bukan tidak pernah.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#28456f', bottom: '#4a4038', apron: '#e8dcc0', skin: KULIT[2], hair: '#4a4038', hairStyle: 'bun', gear: ['glasses'], shoes: '#5a4030' },
  },
  {
    id: 'kain-jual',
    nama: 'Penjual kain',
    di: [17.7, -3.16],
    hadap: [17.7, -5],
    gaya: 'jaga',
    jam: [7, 21.5],
    kata: ['Yang merah itu tinggal dua meter. Kalau tiga, harus cari temannya dulu.', 'Boleh ditawar. Boleh juga dipuji, saya senang dua-duanya.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#d99a2b', bottom: '#4a5568', skin: KULIT[1], hair: '#241a14', shoes: '#3a2c22' },
  },
  {
    id: 'sarapan-ibu',
    nama: 'Penjual kupat tahu',
    di: [28.25, 18.5],
    hadap: [30.5, 18.9],
    gaya: 'tunggu',
    jam: [4.5, 21],
    kata: ['Bumbu kacangnya jangan diaduk dulu. Dilihat dulu sebentar.', 'Yang datang paling pagi dapat kerupuk lebih.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#b8553f', bottom: '#4a4038', apron: '#f3ead2', skin: KULIT[1], hair: '#2c1e18', hairStyle: 'bun', shoes: '#5a3a2a' },
  },
  {
    id: 'sarapan-mie',
    nama: 'Penjual mie kocok',
    di: [26.72, 19.3],
    hadap: [28.6, 19.3],
    gaya: 'jaga',
    jam: [5, 21],
    kata: ['Mie kocok itu dikocoknya di saringan, bukan di mangkuk. Banyak yang salah sangka.', 'Kuahnya dari semalam. Saya juga.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#2f6f86', bottom: '#3a3f4e', apron: '#e9e2d0', longSleeve: false, skin: KULIT[2], hair: '#1f1712', gear: ['headband'], shoes: '#3a2c22' },
  },
);

// ------------------------------------------------------------ Braga sehabis hujan, jajanan hangat, warung puncak

/** Tungku surabi di taman barat, menghadap ujung Jalan Asia Afrika. */
export const SURABI = { x: -7.3, z: -0.75, r: Math.PI };
WARGA.push(
  {
    id: 'pengamen',
    nama: 'Pengamen Braga',
    di: [-0.45, -1.74],
    hadap: [-0.75, -4],
    gaya: 'gitar',
    jam: [9, 23.5],
    kata: ['Lagunya buatan sendiri. Judulnya belum ada, sudah tiga tahun.', 'Kalau habis hujan begini, suaranya lebih enak. Jalannya ikut mendengarkan.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#4a5f4c', bottom: '#33384a', skin: KULIT[2], hair: '#1f1712', gear: ['beret', 'scarf'], hatColor: '#5a3f33', scarf: '#c9a05a', shoes: '#3a2c22' },
  },
  {
    id: 'pelukis',
    nama: 'Pelukis Braga',
    di: [3.95, -1.95],
    hadap: [4.05, -1.3],
    gaya: 'lukis',
    jam: [8, 21],
    kata: ['Yang susah itu bukan bangunannya. Yang susah itu pantulannya di jalan.', 'Hujan berhenti, saya mulai. Nanti hujan lagi, saya lanjut dari ingatan.'],
    spec: { body: 'lansia', outfit: 'shirt', top: '#d8cdb4', bottom: '#4a4038', apron: '#7a8f94', skin: KULIT[1], hair: '#d8d2c8', gear: ['beret', 'glasses'], hatColor: '#2f3a4a', shoes: '#3a2c22' },
  },
  {
    id: 'teduh-a',
    nama: 'Yang menunggu reda',
    di: [-2.55, -1.87],
    hadap: [-2.3, -4],
    gaya: 'tunggu',
    jam: [6, 23],
    kata: ['Sudah reda dari tadi, sebenarnya. Tapi enak di sini.', 'Bandung kalau habis hujan itu wanginya beda.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#b0503f', bottom: '#3f4658', skin: KULIT[0], hair: '#2c1e18', hairStyle: 'bob', gear: ['scarf'], scarf: '#e9d8b0', shoes: '#4a3424' },
  },
  {
    id: 'teduh-b',
    nama: 'Yang lupa bawa payung',
    di: [-2.02, -1.87],
    hadap: [-2.5, -4],
    gaya: 'ngobrol',
    jam: [6, 23],
    kata: ['Tadi pagi cerah. Aku percaya. Salahku.', 'Kalau mau pulang, tunggu hujannya bosan dulu.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#5f7f9f', bottom: '#4a4038', skin: KULIT[3], hair: '#241a14', gear: ['backpack'], bag: '#c98a3f', shoes: '#e8e2d4' },
  },
  {
    id: 'surabi',
    nama: 'Ambu Surabi',
    di: [SURABI.x, SURABI.z + 0.42],
    hadap: [SURABI.x, SURABI.z - 2],
    duduk: 0.2,
    gaya: 'kipas',
    jajan: ['surabi'],
    jam: [5, 23],
    kata: ['Ini, yang baru matang. Tungkunya masih tanah liat, jadi pinggirnya garing.', 'Apinya dikipas pelan. Kalau buru-buru, bawahnya gosong, atasnya masih mimpi.'],
    spec: { body: 'dewasa', outfit: 'tunic', top: '#7a4f7f', bottom: '#4a3a32', apron: '#efe4c8', skin: KULIT[2], hair: '#3a2f2a', hairStyle: 'bun', shoes: '#5a3a2a' },
  },
  {
    id: 'warung-puncak',
    nama: 'Akang Warung Puncak',
    di: [WARUNG.x - 0.1, WARUNG.z - 0.53],
    hadap: [WARUNG.x - 0.1, WARUNG.z + 3],
    gaya: 'kipas',
    jajan: ['jagung', 'bandrek'],
    jam: [4, 27.9],
    kata: ['Sudah naik sejauh ini, masa tidak makan? Nih, masih hangat.', 'Bandreknya dari jahe. Dinginnya langsung minta maaf.', 'Malam-malam lampu kotanya bagus. Banyak yang ke sini cuma buat diam.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#8a3f35', bottom: '#33384a', apron: '#e9e2d0', skin: KULIT[2], hair: '#1f1712', gear: ['beret'], hatColor: '#3a3a3f', shoes: '#3a2c22' },
  },
  {
    id: 'puncak-tamu',
    nama: 'Yang duduk diam',
    di: [WARUNG.x - 0.4, WARUNG.z + 0.44],
    hadap: [WARUNG.x - 0.7, WARUNG.z + 6],
    duduk: 0.2,
    gaya: 'tunggu',
    jam: [15, 24.5],
    kata: ['Aku menghitung lampu di seberang. Selalu lupa sampai mana.', 'Jauh juga ya, Jakarta. Dari sini kelihatan dekat.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#6f7f5a', bottom: '#3a3f4e', skin: KULIT[1], hair: '#2c1e18', hairStyle: 'pony', gear: ['scarf'], scarf: '#d98a4a', shoes: '#4a3424' },
  },
);
PEJALAN.push({
  id: 'cuanki',
  nama: 'Mang Cuanki',
  jam: [6, 23.5],
  laju: 0.3,
  jajan: ['cuanki'],
  gaya: 'pikul',
  // Memikul dagangannya bolak-balik di Jalan Braga dan Asia Afrika.
  rute: [[-7.0, -2.7, 9, -7.7, -2.7], [-4.95, -2.62], [-1.1, -2.6, 8, -0.5, -1.9], [0.45, -2.75, 6, 0.95, -1.4]],
  kata: ['Cuanki, Neng, A! Cari uang jalan kaki, makanya namanya begitu.', 'Kotak depan kuahnya, kotak belakang mangkuknya. Kalau kebalik, saya jalannya miring.'],
  spec: { body: 'dewasa', outfit: 'shirt', top: '#e2c48c', bottom: '#4a4f5a', longSleeve: false, skin: KULIT[2], hair: '#1d1712', gear: ['caping'], shoes: '#3a2c22' },
});

/** Di HP cukup yang memberi hidup paling terasa. */
export const RINGAN = new Set(['pengamen', 'pelukis', 'surabi', 'warung-puncak', 'cuanki', 'batagor', 'jajan-a', 'sopir', 'ngopi-b', 'ngopi-c', 'petugas', 'angklung', 'menari', 'layangan', 'belanja', 'balon', 'lari', 'rampak-a', 'rampak-c', 'ngopi-a', 'kakek', 'piknik', 'apung-buah', 'apung-jajan', 'apung-bunga', 'kios-bunga', 'rindang', 'kampung-tetangga', 'stroberi', 'teh-c', 'peron-cepat', 'putaran', 'kain-penjahit', 'sarapan-ibu', 'kampung-cat', 'kampung-pulang']);
/** Warga di Bandung Timur: digambar saat bagian itu yang dekat. */
export const diTimur = (w) => (w.di ?? w.rute[0])[0] > 14.8;

/** Warga di Bandung Selatan (selatan.js). */
export const diSelatan = (w) => (w.di ?? w.rute[0])[1] > 15.5;

export const adaPada = ([a, b], jam) => (jam >= a && jam < b) || jam + 24 < b;

/** Letak layang-layang relatif anaknya. */
export const LAYANG = { x: -2.3, y: 3.9, z: -1.9 };
