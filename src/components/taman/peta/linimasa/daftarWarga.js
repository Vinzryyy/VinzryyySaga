/**
 * Warga Pulau Bandung: siapa, di mana, sedang apa, dan apa katanya.
 * Modul murni; yang menggambar WargaBandung.jsx. Koordinat lokal pulau
 * (bandung.js). Semua tokoh umum dan karangan: tidak ada keluarga, teman,
 * atau kenangan Eli yang dikarang lewat mulut mereka.
 *
 * jam: [mulai, selesai] WIB saat ia ada di pulau (selesai boleh lewat 24).
 */
import { ANAK_TARI, ANAK_BOLA, PIKNIK, LAPANGAN, titikLingkar, ANGKOT, FALL_X, GEROBAK, MEJA_KOPI, PAVILION, REL_Z, TARI, TITIAN, bandungH } from './bandung';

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
    kata: ['Bekalnya tiga. Yang makan nanti lima.', 'Keretanya lewat persis di belakang. Anak-anak betah.'],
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
    // Trotoar luar sisi utara, bolak-balik.
    rute: Array.from({ length: 9 }, (_, i) => titikLingkar(-2.55 + i * 0.255, 0.58)),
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

/** Di HP cukup yang memberi hidup paling terasa. */
export const RINGAN = new Set(['batagor', 'jajan-a', 'sopir', 'ngopi-b', 'ngopi-c', 'petugas', 'angklung', 'menari', 'layangan', 'belanja', 'balon', 'lari', 'rampak-a', 'rampak-c', 'ngopi-a', 'kakek', 'piknik']);

export const adaPada = ([a, b], jam) => (jam >= a && jam < b) || jam + 24 < b;

/** Letak layang-layang relatif anaknya. */
export const LAYANG = { x: -2.3, y: 3.9, z: -1.9 };
