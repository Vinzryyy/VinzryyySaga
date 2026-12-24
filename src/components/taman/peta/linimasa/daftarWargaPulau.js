/**
 * Warga empat pulau bab (Tunas, Sorot, Langit Biru, Mimpi): siapa, di mana,
 * sedang apa, dan apa katanya. Modul murni; yang menggambar WargaPulau.jsx.
 * Koordinat dunia; titik berdiri dipilih bebas dari tanaman, papan dan rel
 * (dijaga warga-pulau.test.js), jalur pejalan mengikuti SETAPAK.
 *
 * Semua tokoh umum dan karangan: tidak ada keluarga, teman, atau kenangan
 * Eli yang dikarang lewat mulut mereka.
 *
 * jam: [mulai, selesai] WIB (selesai boleh lewat 24). hp: ikut tampil di HP.
 * teman: yang sesekali ditengok (duduk bersebelahan).
 * regu: yang seregu bergerak serempak atau mengobrol bergiliran.
 */
import { LANDMARKS, STATIONS, stationToWorld } from './layout';
import { TARI_MIMPI } from './tariMimpi';
import { diBukit, diPanggung } from './sorotTata';
import { LANTAI, TEATER, diMuka } from './tunasTata';
import { LANTAI_AULA, diAula, diHalte } from './tunasSibuk';

const L = Object.fromEntries(LANDMARKS.map((o) => [o.id, [o.x, o.z]]));
const KAIN = [TARI_MIMPI.x, TARI_MIMPI.z];
const PELATIH = [-4.95, 29.88];
const TENGAH = [LANTAI.x, LANTAI.z]; // lantai latihan

const KULIT = ['#e8c8a8', '#d8b08a', '#c99a72', '#e2bd98', '#b8845c'];
const HITAM = '#1d1712';
const COKELAT = '#3a2418';

export const WARGA_PULAU = [
  // ------------------------------------------------------------ Tunas: berlatih
  {
    id: 'tunas-pelatih', pulau: 'tunas', nama: 'Pelatih tari', di: PELATIH, saatDebut: { di: [-4.3, 30.95], hadap: L.theater, gaya: 'tepuk' }, hadap: TENGAH, gaya: 'latihan', regu: 'latihan', jam: [6, 22], hp: true,
    kata: ['Satu, dua, tiga, empat! Bahunya jangan tegang.', 'Salah langkah tidak apa-apa. Yang penting langkah berikutnya tetap jalan.', 'Ulang dari awal, ya. Pelan dulu, baru pakai musik.'],
    kataDebut: ['Lampunya menyala semua. Itu hasil langkah-langkah kecil tadi.', 'Malam ini aku menonton dari belakang saja. Mereka sudah tidak butuh hitunganku.'],
    spec: { body: 'ramping', outfit: 'shirt', top: '#f0ead8', jacket: '#3f7f8f', bottom: '#2f3542', skin: KULIT[1], hair: HITAM, hairStyle: 'pony', hairPin: '#f0c860', shoes: '#f0f0f0', seed: 61 },
  },
  {
    id: 'tunas-murid-a', pulau: 'tunas', nama: 'Murid baru', di: [-5.72, 30.12], saatDebut: { hadap: L.theater, gaya: 'tepuk' }, hadap: TENGAH, gaya: 'latihan', regu: 'latihan', jam: [6, 21.5], hp: true,
    kata: ['Kakiku sudah hafal. Tanganku yang belum.', 'Besok aku mau datang lebih pagi.'],
    kataDebut: ['Suatu hari aku juga mau berdiri di dalam sana.'],
    spec: { body: 'remaja', outfit: 'shirt', hoodie: true, top: '#d99ab8', bottom: '#4a4a5a', skin: KULIT[0], hair: COKELAT, hairStyle: 'braid', shoes: '#f0f0f0', seed: 62 },
  },
  {
    id: 'tunas-murid-b', pulau: 'tunas', nama: 'Murid ceria', di: [-5.8, 30.7], saatDebut: { hadap: L.theater, gaya: 'lompat' }, hadap: TENGAH, gaya: 'latihan', regu: 'latihan', jam: [6, 21.5],
    kata: ['Aku ketinggalan setengah ketukan, tapi senyumku tepat waktu!'],
    kataDebut: ['Dengar itu? Orang-orang sudah memanggil dari dalam!'],
    spec: { body: 'bocah', outfit: 'shirt', longSleeve: false, shorts: true, top: '#f2c84a', accent: '#ffffff', pattern: 'bands', bottom: '#4a6a9a', skin: KULIT[4], hair: HITAM, hairStyle: 'curly', shoes: '#e05a4a', seed: 63 },
  },
  {
    id: 'tunas-murid-c', pulau: 'tunas', nama: 'Murid pendiam', di: [-4.16, 30.05], saatDebut: { di: [-4.55, 31.4], hadap: L.theater, gaya: 'tepuk' }, hadap: TENGAH, gaya: 'latihan', regu: 'latihan', jam: [6, 21.5],
    kata: ['...tujuh, delapan. Eh, maaf, aku sedang menghitung.'],
    kataDebut: ['Aku berhenti menghitung. Malam ini didengarkan saja.'],
    spec: { body: 'remaja', outfit: 'dress', longSkirt: true, top: '#7fa08a', skin: KULIT[3], hair: HITAM, hairStyle: 'hijab', hijab: '#e8d6c0', shoes: '#f0f0f0', seed: 64 },
  },
  {
    id: 'tunas-sapu', pulau: 'tunas', nama: 'Penjaga teater', di: [-5.5, 31.95], hadap: [-5.9, 31.6], gaya: 'sapu', jam: [5, 20], hp: true,
    kata: ['Panggung boleh berdebu semalam. Paginya harus kinclong lagi.', 'Lampunya kunyalakan sebelum magrib. Biar yang datang tahu, di sini ada yang menunggu.'],
    kataDebut: ['Kursinya sudah kulap satu per satu. Silakan masuk.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#6a7a4a', bottom: '#4a4036', gear: ['broom', 'cap'], hatColor: '#8a4a34', beard: 'kumis', skin: KULIT[2], hair: '#4a4440', hairStyle: 'cropped', seed: 65 },
  },
  {
    id: 'tunas-siram', pulau: 'tunas', nama: 'Perawat pohon', di: [-3.4, 33.9], hadap: [-3.83, 34.16], gaya: 'siram', jam: [5.5, 18.5],
    kata: ['Pohon ini dulu setinggi lututku.', 'Disiram sedikit saja, tapi tiap hari. Pohon tidak suka buru-buru.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#e8dcc0', overall: '#5a7a5a', bottom: '#5a7a5a', gear: ['bucket', 'ladle', 'brim'], hatColor: '#c8a25a', skin: KULIT[1], hair: COKELAT, hairStyle: 'bob', seed: 66 },
  },
  {
    id: 'tunas-baca', pulau: 'tunas', nama: 'Kutu buku', di: [-2.68, 30.86], hadap: [-2.4, 31.5], gaya: 'baca', lesehan: 'sila', jam: [8, 21],
    kata: ['Sst. Tokohnya baru saja sampai di stasiun.'],
    spec: { body: 'bocah', outfit: 'shirt', top: '#8a6ac0', bottom: '#3a4a6a', gear: ['book', 'glasses'], book: '#c8503a', skin: KULIT[0], hair: '#5a3420', hairStyle: 'spiky', shoes: '#e8e4da', seed: 67 },
  },
  {
    id: 'tunas-bakso', pulau: 'tunas', nama: 'Penjual bakso', di: [-2.2, 29.93], hadap: [-2.05, 31.3], gaya: 'panggil', jam: [9, 23],
    kata: ['Baksonya masih panas. Duduk dulu, latihannya kan sudah.', 'Yang pulang latihan paling malam biasanya kuberi kuah lebih.', 'Kuahnya kumasak dari pagi. Yang enak memang tidak bisa buru-buru.'],
    kataDebut: ['Malam ini ramai betul. Semoga kuahnya cukup sampai pertunjukan selesai.'],
    spec: { body: 'kekar', outfit: 'shirt', longSleeve: false, top: '#c9d4dc', bottom: '#3a3f4a', gear: ['cap'], hatColor: '#2f6f9c', beard: 'kumis', skin: KULIT[4], hair: HITAM, hairStyle: 'cropped', seed: 68 },
  },

  // ------------------------------------------------------------ Sorot: menonton
  {
    id: 'sorot-a', pulau: 'sorot', nama: 'Penonton paling depan', di: diPanggung(-0.55, 1.62), hadap: L.panggung, gaya: 'sorak', regu: 'sorak', jam: [9, 24], hp: true,
    kata: ['Aku datang dari subuh. Tempat ini sudah kutandai dengan sandal.', 'Panggungnya masih kosong. Aku latihan soraknya dulu!'],
    spec: { body: 'kekar', outfit: 'shirt', hoodie: true, top: '#4a6a9a', bottom: '#33343e', gear: ['stick'], stick: '#ff9a3c', beard: 'janggut', skin: KULIT[4], hair: HITAM, hairStyle: 'curly', seed: 71 },
  },
  {
    id: 'sorot-b', pulau: 'sorot', nama: 'Temannya', di: diPanggung(-1.12, 1.6), hadap: L.panggung, gaya: 'sorak', regu: 'sorak', jam: [9, 24], hp: true,
    kata: ['Ayunnya ke kiri dulu, baru kanan. Kalau kebalik, kita tabrakan.'],
    spec: { body: 'ramping', outfit: 'shirt', top: '#d99ab8', jacket: '#6a4a7a', bottom: '#e8e0d0', gear: ['stick', 'glasses'], stick: '#8ad0ff', skin: KULIT[3], hair: HITAM, hairStyle: 'hijab', hijab: '#6a4a7a', hairPin: '#f0c860', shoes: '#f0f0f0', seed: 72 },
  },
  {
    id: 'sorot-c', pulau: 'sorot', nama: 'Anak yang baru pertama menonton', di: diPanggung(0.62, 1.7), hadap: L.panggung, gaya: 'lompat', regu: 'sorak', jam: [9, 21],
    kata: ['Dari sini kelihatan! Kalau lompat!'],
    spec: { body: 'bocah', outfit: 'shirt', shorts: true, longSleeve: false, top: '#e86a4a', bottom: '#3a5a8a', gear: ['stick'], stick: '#ff7ab0', skin: KULIT[2], hair: COKELAT, hairStyle: 'spiky', shoes: '#f0f0f0', seed: 73 },
  },
  {
    id: 'sorot-d', pulau: 'sorot', nama: 'Bapaknya', di: diPanggung(1.12, 1.98), hadap: L.panggung, gaya: 'tepuk', regu: 'sorak', jam: [9, 21],
    kata: ['Katanya cuma mengantar. Ternyata aku yang hafal semua soraknya.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#8a5a34', accent: '#e0c088', pattern: 'batik', bottom: '#3a3432', beard: 'kumis', skin: KULIT[2], hair: HITAM, hairStyle: 'cropped', seed: 74 },
  },
  {
    id: 'sorot-e', pulau: 'sorot', nama: 'Penonton santai', di: diBukit(1.57, 0.42), hadap: L.panggung, gaya: 'sorak', regu: 'sorak', jam: [12, 24],
    kata: ['Dari belakang justru enak. Lautan cahayanya kelihatan semua.'],
    spec: { body: 'dewasa', outfit: 'dress', top: '#e8e0ec', accent: '#c86a8a', pattern: 'flowers', gear: ['stick', 'cap'], hatColor: '#c86a8a', stick: '#b6f08a', skin: KULIT[0], hair: '#5a3420', hairStyle: 'wavy', shoes: '#f0f0f0', seed: 75 },
  },
  {
    id: 'sorot-foto', pulau: 'sorot', nama: 'Tukang foto', di: diPanggung(-1.0, 2.35), hadap: L.panggung, gaya: 'foto', jam: [8, 23], hp: true,
    kata: ['Sebentar, tunggu angin. Nah, kelopaknya masuk bingkai.', 'Foto yang bagus itu sering datang setelah kameranya diturunkan.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#3a8a8a', bottom: '#4a4a50', gear: ['camera', 'cap'], hatColor: '#e0a03a', skin: KULIT[2], hair: HITAM, hairStyle: 'cropped', seed: 76 },
  },
  {
    id: 'sorot-kru', pulau: 'sorot', nama: 'Kru panggung', di: diPanggung(1.75, 1.05), hadap: L.panggung, gaya: 'jaga', jam: [7, 24],
    kata: ['Baut ketiga dari kiri suka longgar. Sudah kukencangkan dua kali.', 'Kalau tidak ada yang sadar aku di sini, berarti semuanya berjalan lancar.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#2f3038', bottom: '#2a2a30', gear: ['headphones', 'sling'], hatColor: '#50505a', accent: '#f0a03c', bag: '#5a4a3a', skin: KULIT[1], hair: HITAM, hairStyle: 'short', seed: 77 },
  },

  // ------------------------------------------------------------ Langit Biru: lapang
  {
    id: 'langit-mercu', pulau: 'langit', nama: 'Penjaga mercusuar', di: [-30.44, 18.24], hadap: [-29.3, 17.9], gaya: 'jaga', jam: [4, 25], hp: true,
    kata: ['Lampunya berputar pelan. Kapal tidak butuh terang yang tergesa.', 'Sudah tiga puluh tahun aku naik tangga itu. Tangganya yang makin panjang.'],
    cerita: 'langit',
    bab: [
      ['api', ['Ah, apinya sudah di tanganmu. Jalan pelan saja, angin di sini suka iseng.', 'Lampu di atas sudah lama tidak kunyalakan sendiri. Aku menunggu yang mengantar apinya.']],
      ['mercusuar', ['Pintunya tidak dikunci. Dari dulu juga tidak pernah.', 'Naiklah. Lututku titip salam untuk anak tangganya.']],
      ['jawab', ['Kau lihat? Mereka tidak pernah pergi. Mereka cuma menunggu ada yang kelihatan.', 'Malam ini aku bisa tidur. Lampunya sudah ada yang menjaga.']],
    ],
    spec: { body: 'lansia', outfit: 'shirt', top: '#e8e0d0', jacket: '#2f4a6a', bottom: '#3a3a44', gear: ['cap'], hatColor: '#24364e', beard: 'janggut', skin: KULIT[1], hair: '#d8d4cc', hairStyle: 'cropped', seed: 81 },
  },
  {
    id: 'langit-barista', pulau: 'langit', nama: 'Penjaga kedai teh', di: [-26.07, 20.15], hadap: [-27, 19.6], gaya: 'panggil', jam: [7, 22], hp: true,
    kata: ['Mari, tehnya baru diseduh. Ada melati, ada yang pahit.', 'Kursi yang menghadap laut kosong satu, tuh.'],
    cerita: 'langit',
    bab: [
      ['api', ['Taruh dulu apinya di meja, tehnya biar hangat dua kali.']],
      ['jawab', ['Para nelayan minta dibuatkan teh banyak-banyak. Malam ini mereka pulang semua.']],
    ],
    spec: { body: 'dewasa', outfit: 'kebaya', top: '#c8506a', skirt: '#6a4028', skirtAccent: '#e0b878', skirtPattern: 'batik', skin: KULIT[2], hair: HITAM, hairStyle: 'bun', hairPin: '#f0c860', seed: 82 },
  },
  {
    id: 'langit-obrol-a', pulau: 'langit', nama: 'Kawan lama', di: [-28.08, 19.66], hadap: [-26.96, 19.85], gaya: 'ngobrol', regu: 'kedai', jam: [8, 22.5],
    kata: ['Dia bilang lima menit lagi. Itu setengah jam yang lalu.', 'Biarlah. Tehnya juga belum habis.'],
    cerita: 'langit',
    bab: [
      ['jawab', ['Dia akhirnya datang. Katanya tadi cuma ikut arah lampu.']],
    ],
    spec: { body: 'ramping', outfit: 'shirt', top: '#d8e0e8', jacket: '#5a6a4a', bottom: '#5a4a3a', gear: ['sling'], skin: KULIT[0], hair: '#5a3420', hairStyle: 'wavy', seed: 83 },
  },
  {
    id: 'langit-obrol-b', pulau: 'langit', nama: 'Kawan yang banyak cerita', di: [-26.96, 19.85], hadap: [-28.08, 19.66], gaya: 'ngobrol', regu: 'kedai', jam: [8, 22.5],
    kata: ['Jadi begini ceritanya. Eh, sampai mana tadi?'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#c8a03c', accent: '#8a5a24', pattern: 'checks', bottom: '#3a4a5a', beard: 'janggut', skin: KULIT[1], hair: COKELAT, hairStyle: 'short', seed: 84 },
  },
  {
    id: 'langit-lukis', pulau: 'langit', nama: 'Pelukis langit', di: [-29.77, 13.39], hadap: [-30.6, 12.4], gaya: 'baca', jam: [6, 19],
    kata: ['Birunya ganti terus. Baru dicampur, sudah beda lagi.', 'Yang ini kuberi judul "Hampir". Karena memang hampir.'],
    cerita: 'langit',
    bab: [
      ['puncak', ['Akhirnya ada kuning di lukisanku. Selama ini biru semua.']],
    ],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#ebe4d2', overall: '#4f6f9a', bottom: '#4f6f9a', gear: ['beret', 'book'], hatColor: '#8a3a4a', book: '#e8d8b0', skin: KULIT[3], hair: COKELAT, hairStyle: 'bob', seed: 85 },
  },
  {
    id: 'langit-regang', pulau: 'langit', nama: 'Pelari pagi', di: [-26.08, 13.73], hadap: [-25, 12.6], gaya: 'regang', jam: [5, 20],
    kata: ['Keliling pulau sudah dua kali. Yang kedua sambil jalan, sih.'],
    spec: { body: 'dewasa', outfit: 'shirt', shorts: true, longSleeve: false, top: '#3fae9a', bottom: '#2f3542', gear: ['headband'], bandColor: '#f0c84a', skin: KULIT[4], hair: HITAM, hairStyle: 'curly', shoes: '#f06a4a', seed: 86 },
  },
  {
    id: 'langit-lihat', pulau: 'langit', nama: 'Pemandang awan', di: [-27.8, 15.7], hadap: [-28.8, 15.4], gaya: 'langit', lesehan: 'rebah', jam: [7, 24], hp: true,
    kata: ['Itu kereta. Bukan, itu ikan. Sekarang jadi kereta lagi.'],
    cerita: 'langit',
    bab: [
      ['puncak', ['Itu bintang. Bukan, itu perahu. Eh, dua-duanya menyala.']],
    ],
    spec: { body: 'remaja', outfit: 'shirt', top: '#f0ead8', jacket: '#c8483c', bottom: '#3a4a6a', gear: ['headphones'], accent: '#f0c84a', skin: KULIT[0], hair: HITAM, hairStyle: 'spiky', shoes: '#f0f0f0', seed: 87 },
  },
  {
    id: 'langit-nelayan', pulau: 'langit', nama: 'Istri nelayan', di: [-31.75, 15.4], hadap: [-36, 12.4], gaya: 'jaga', jam: [4, 25], hp: true,
    kata: ['Suamiku melaut dari subuh. Kalau malam, dia cari lampu, bukan cari pulau.', 'Dulu dari sini kelihatan tujuh perahu. Tujuh-tujuhnya kuhafal namanya.'],
    cerita: 'langit',
    bab: [
      ['api', ['Itu untuk mercusuar? Syukurlah. Perahunya sudah lama menunggu dipanggil pulang.']],
      ['jawab', ['Lima, enam, tujuh. Lengkap. Itu yang paling jauh, itu suamiku.']],
    ],
    spec: { body: 'dewasa', outfit: 'kebaya', top: '#4f8a94', skirt: '#7a4632', skirtAccent: '#e8c890', skirtPattern: 'batik', skin: KULIT[2], hair: HITAM, hairStyle: 'hijab', hijab: '#f0e2c8', gear: ['basket'], seed: 88 },
  },

  // ------------------------------------------------------------ Mimpi: perayaan
  {
    id: 'mimpi-anak-a', pulau: 'mimpi', nama: 'Penari kecil', di: [-33.6, 3.4], hadap: KAIN, gaya: 'kain', regu: 'kain', jam: [7, 21], hp: true,
    kata: ['Aku ikuti kainnya. Kalau dia naik, aku naik!'],
    cerita: 'mimpi',
    bab: [
      ['latihan', ['Kakak-kakak itu sedang belajar, ya? Aku juga mau, tapi habis ini!']],
      ['menari', ['Semuanya ikut! Kainnya sampai bingung mau mengikuti siapa!']],
    ],
    spec: { body: 'bocah', outfit: 'dress', top: '#e0566a', accent: '#ffe6b0', pattern: 'flowers', longSleeve: false, skin: KULIT[1], hair: HITAM, hairStyle: 'twin', hairPin: '#f0c84a', socks: '#ffffff', shoes: '#b83a4a', seed: 91 },
  },
  {
    id: 'mimpi-anak-b', pulau: 'mimpi', nama: 'Kakaknya', di: [-31.6, 1.6], hadap: KAIN, gaya: 'kain', regu: 'kain', jam: [7, 21],
    kata: ['Dia duluan yang menari. Aku cuma menemani. Tapi seru juga.'],
    cerita: 'mimpi',
    bab: [
      ['menari', ['Tadi aku yang menemani dia. Sekarang satu pulau yang menemani.']],
    ],
    spec: { body: 'remaja', outfit: 'shirt', top: '#f4ead0', overall: '#7a5a9a', bottom: '#7a5a9a', longSleeve: false, skin: KULIT[1], hair: HITAM, hairStyle: 'braid', hairPin: '#f0c84a', shoes: '#f0f0f0', seed: 92 },
  },
  {
    id: 'mimpi-ibu', pulau: 'mimpi', nama: 'Ibu mereka', di: [-32.2, 1.3], hadap: KAIN, gaya: 'tepuk', regu: 'kain', jam: [7, 21], hp: true,
    kata: ['Dari tadi belum mau pulang. Ya sudah, satu putaran lagi.'],
    cerita: 'mimpi',
    bab: [
      ['menari', ['Satu putaran lagi, kataku tadi. Sekarang aku yang tidak mau berhenti.']],
    ],
    spec: { body: 'dewasa', outfit: 'dress', longSkirt: true, top: '#4f7f9a', skin: KULIT[1], hair: HITAM, hairStyle: 'hijab', hijab: '#e8a08a', seed: 93 },
  },
  {
    id: 'mimpi-bunga', pulau: 'mimpi', nama: 'Tukang bunga', di: [-33.2, 9], hadap: [-33.8, 8.2], gaya: 'siram', jam: [5.5, 19],
    kata: ['Yang merah untuk sambutan, yang ungu untuk pamitan.', 'Bunga tidak tahu hari apa ini. Dia mekar saja.'],
    cerita: 'mimpi',
    bab: [
      ['kenal', ['Tiga anak itu ikut kamu? Bagus. Tunas baru memang perlu ada yang menyiram.']],
    ],
    spec: { body: 'lansia', outfit: 'kebaya', top: '#7a9a5a', skirt: '#3f3a5a', skirtAccent: '#c8b8e0', skirtPattern: 'batik', gear: ['bucket', 'ladle', 'caping'], skin: KULIT[2], hair: '#c8c4bc', hairStyle: 'bun', seed: 94 },
  },
  {
    id: 'mimpi-dua-a', pulau: 'mimpi', nama: 'Penumpang kereta', di: [-31.82, 6.2], hadap: [-35.6, 7.5], teman: [-31.82, 5.67], gaya: 'ngobrol', regu: 'penumpang', lesehan: 'sila', jam: [6, 24], hp: true,
    kata: ['Kereta berikutnya saja, ya? Senjanya belum selesai.'],
    cerita: 'senja',
    bab: [
      ['ujung', ['Kami tidak jadi naik kereta. Ada yang mau melepas lentera, katanya.']],
      ['lepas', ['Lihat yang di seberang itu! Pulaunya menyala satu-satu!']],
    ],
    spec: { body: 'ramping', outfit: 'shirt', hoodie: true, top: '#e8b04a', bottom: '#5a4a6a', skin: KULIT[3], hair: '#4a2a1c', hairStyle: 'bob', shoes: '#f0f0f0', seed: 95 },
  },
  {
    id: 'mimpi-dua-b', pulau: 'mimpi', nama: 'Teman seperjalanannya', di: [-31.82, 5.67], hadap: [-35.6, 7.0], teman: [-31.82, 6.2], gaya: 'ngobrol', regu: 'penumpang', lesehan: 'lututSatu', sisi: -1, jam: [6, 24], hp: true,
    kata: ['Kamu bilang begitu juga di tiga kereta sebelumnya.'],
    cerita: 'senja',
    bab: [
      ['lepas', ['Untung kita tidak naik kereta yang tadi. Yang sebelumnya juga.']],
    ],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#e8e8e0', jacket: '#4a5a7a', bottom: '#3a3a44', gear: ['glasses'], skin: KULIT[2], hair: HITAM, hairStyle: 'spiky', seed: 96 },
  },
  {
    id: 'mimpi-musik', pulau: 'mimpi', nama: 'Remaja berheadphone', di: [-32.38, 7.52], hadap: [-31.2, 6.9], gaya: 'irama', jam: [9, 24.5],
    kata: ['Hah? Oh, maaf, tidak dengar. Lagunya lagi di bagian bagus.'],
    spec: { body: 'remaja', outfit: 'shirt', hoodie: true, top: '#6a9a8a', bottom: '#33343e', gear: ['headphones'], accent: '#ff7ab0', skin: KULIT[4], hair: HITAM, hairStyle: 'curly', shoes: '#f0f0f0', seed: 97 },
  },
  {
    id: 'mimpi-kakek', pulau: 'mimpi', nama: 'Kakek penunggu senja', di: [-28.6, 1.4], hadap: [-29.8, 1.6], gaya: 'jaga', jam: [15, 20],
    kata: ['Tiap sore aku ke sini. Mataharinya yang datang terlambat, bukan aku.'],
    cerita: 'senja',
    bab: [
      ['umum', ['Matahari tenggelam tiap hari. Tidak ada yang pernah bilang itu kabar buruk.']],
    ],
    spec: { body: 'lansia', outfit: 'shirt', top: '#8a5a34', accent: '#e0c088', pattern: 'batik', bottom: '#3a3432', gear: ['peci'], beard: 'kumis', skin: KULIT[2], hair: '#d8d4cc', hairStyle: 'cropped', seed: 98 },
  },
];

/** Bolak-balik di jalan setapak: [x, z, singgah (detik), hadap x, hadap z]. */
export const PEJALAN_PULAU = [
  {
    id: 'tunas-surat', pulau: 'tunas', nama: 'Pengantar surat', laju: 0.36, jam: [6, 20], hp: true,
    rute: [[-8.66, 30.32, 2, -7.75, 29.74], [-6.03, 31.26], [-4.22, 31.71], [-5.4, 33.27], [-6.0, 33.46], [-6.6, 33.62], [-7.0, 33.71], [-7.7, 33.83, 5, -8.01, 34.28]],
    kata: ['Surat untuk Aula Belajar. Tebal sekali, pasti isinya kabar baik.', 'Aku hafal semua papan di pulau ini. Kakiku yang baca duluan.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#e08a3c', bottom: '#3f4a5a', gear: ['cap', 'sling'], hatColor: '#b8542c', bag: '#6a4a30', skin: KULIT[2], hair: HITAM, hairStyle: 'short', seed: 101 },
  },
  {
    id: 'sorot-keliling', pulau: 'sorot', nama: 'Pengunjung baru', laju: 0.31, jam: [8, 23], hp: true,
    rute: [[-20.98, 28.7, 6, -14.7, 29.7], [-20.88, 27.85], [-21.0, 27.08], [-21.41, 26.26], [-22.03, 26.84], [-22.34, 26.41, 5, -22.88, 26.29]],
    kata: ['Aku baca papannya satu-satu. Biar terasa jalannya sejauh apa.'],
    spec: { body: 'dewasa', outfit: 'dress', top: '#5a7ac0', jacket: null, accent: '#e8ecf8', pattern: 'dots', gear: ['backpack'], bag: '#e0a03a', skin: KULIT[0], hair: COKELAT, hairStyle: 'pony', socks: '#ffffff', shoes: '#c8503a', seed: 102 },
  },
  {
    id: 'langit-teh', pulau: 'langit', nama: 'Pembeli teh', laju: 0.33, jam: [7, 22],
    rute: [[-27.49, 20.11, 7, -27.26, 21.32], [-28.06, 18.86], [-28.99, 18.75], [-28.87, 20.05], [-30.37, 19.68], [-30.95, 18.77], [-31.1, 16.28, 6, -31.61, 16.08]],
    kata: ['Teh dari kedai, diminum dekat mercusuar. Itu resepku.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#a8c0d8', jacket: '#7a4a3a', bottom: '#4a4a50', beard: 'kumis', gear: ['brim'], hatColor: '#6a5a4a', skin: KULIT[1], hair: '#4a4440', hairStyle: 'cropped', seed: 103 },
  },
  {
    id: 'langit-jalan', pulau: 'langit', nama: 'Pejalan pulau', laju: 0.35, jam: [6, 23], hp: true,
    rute: [[-28.91, 14.83, 5, -29.1, 14.31], [-28.81, 17.28], [-28.99, 18.75], [-28.87, 20.05, 5, -29.05, 20.57]],
    kata: ['Langitnya lapang sekali hari ini. Rasanya ingin jalan sedikit lagi.'],
    cerita: 'langit',
    bab: [
      ['api', ['Kamu juga sedang membawa sesuatu, ya? Hati-hati, jalannya menurun sedikit.']],
    ],
    spec: { body: 'dewasa', outfit: 'dress', longSkirt: true, top: '#8a7ab8', skin: KULIT[3], hair: HITAM, hairStyle: 'hijab', hijab: '#d8c8f0', gear: ['sling'], bag: '#c88a4a', seed: 104 },
  },
  {
    id: 'mimpi-tamu', pulau: 'mimpi', nama: 'Tamu dari jauh', laju: 0.35, jam: [6, 24], hp: true,
    rute: [[-31.78, 8.6, 2, -30.5, 8.4], [-32.32, 8.14], [-34.6, 9.05, 5, -34.93, 9.49], [-34.6, 8.72], [-34.1, 8.6], [-33.95, 8.3], [-33.95, 7.7], [-34.5, 3.7], [-34.45, 2.81, 5, -34.88, 2.48], [-34.07, 1.57], [-32.88, 0.63, 5, -33.03, 0.1]],
    kata: ['Dari Stasiun Kota sampai ujung rel. Akhirnya sampai juga.', 'Pulaunya paling jauh, tapi rasanya paling dekat.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#e8e0c8', jacket: '#8a5a3a', bottom: '#4a5a4a', gear: ['backpack', 'camera'], bag: '#4a7a6a', skin: KULIT[4], hair: HITAM, hairStyle: 'curly', seed: 105 },
  },
];

/** Penonton yang datang saat malam debut (jejakTunas.js, malamDebut). */
const PINTU = diMuka(TEATER, 0, 0.7);
export const ANTRE_DEBUT = [
  { p: [-0.95, 1.08], nama: 'Penonton pertama', gaya: 'sorak', kata: ['Aku di antrean paling depan. Dari sore!'], spec: { body: 'remaja', outfit: 'shirt', hoodie: true, top: '#7ac0a8', bottom: '#34384a', gear: ['stick'], stick: '#ff8ab0', skin: KULIT[2], hair: HITAM, hairStyle: 'bob', seed: 111 } },
  { p: [-1.42, 1.1], nama: 'Yang membawa bunga', gaya: 'sorak', kata: ['Malam pertama itu cuma sekali. Makanya aku datang.'], spec: { body: 'dewasa', outfit: 'dress', top: '#e88a9c', gear: ['stick'], stick: '#ffd27a', skin: KULIT[0], hair: COKELAT, hairStyle: 'pony', shoes: '#f0f0f0', seed: 112 } },
  { p: [-1.9, 1.2], nama: 'Yang ikut temannya', gaya: 'sorak', kata: ['Awalnya cuma menemani. Sekarang aku yang deg-degan.'], spec: { body: 'dewasa', outfit: 'shirt', top: '#4f6fb0', jacket: '#2c3348', bottom: '#5a5048', gear: ['stick', 'glasses'], stick: '#8ad0ff', skin: KULIT[4], hair: HITAM, hairStyle: 'short', seed: 113 } },
  { p: [0.95, 1.35], nama: 'Pemegang karcis', gaya: 'sorak', kata: ['Karcisnya kusimpan di saku dalam. Sudah kucek empat kali.'], spec: { body: 'kekar', outfit: 'shirt', top: '#f0b04a', bottom: '#3c4a3a', gear: ['stick', 'cap'], stick: '#ff9a3c', hatColor: '#b04038', skin: KULIT[1], hair: HITAM, hairStyle: 'cropped', seed: 114 } },
  { p: [-1.0, 1.58], nama: 'Yang datang dari jauh', gaya: 'sorak', kata: ['Dua kali ganti bus. Sepadan.'], spec: { body: 'ramping', outfit: 'shirt', top: '#5a8a6a', jacket: '#e8dcc0', bottom: '#38404e', gear: ['stick'], stick: '#b6f08a', skin: KULIT[2], hair: HITAM, hairStyle: 'wavy', seed: 115 } },
  { p: [0.8, 1.82], nama: 'Bapak yang mengantar', gaya: 'tepuk', kata: ['Anak saya di antrean depan. Saya jaga payungnya saja.'], spec: { body: 'lansia', outfit: 'shirt', top: '#a8b8c8', bottom: '#4a443c', gear: ['glasses'], beard: 'kumis', skin: KULIT[3], hair: '#8a8a88', hairStyle: 'short', seed: 116 } },
  { p: [-1.47, 1.56], nama: 'Yang membawa kamera', gaya: 'foto', kata: ['Satu saja yang bagus. Sisanya kuingat sendiri.'], spec: { body: 'remaja', outfit: 'shirt', top: '#d8c24a', bottom: '#3a4a6a', gear: ['camera'], skin: KULIT[0], hair: COKELAT, hairStyle: 'spiky', seed: 117 } },
].map(({ p, ...w }, i) => ({ ...w, id: `tunas-antre-${'abcdefg'[i]}`, pulau: 'tunas', di: diMuka(TEATER, ...p), hadap: PINTU, regu: 'antre', jam: [0, 24], hp: i < 3, debut: true }));

/** Yang berlatih di Aula Belajar (gerakannya: tunasSibuk.js, abaCermin). */
export const MURID_CERMIN = [
  { p: [-0.47, -0.33], ke: [-0.2, 1], nama: 'Kakak kelas', hp: true, kata: ['Jangan lihat kaki. Lihat cermin.', 'Berdiri di tanda silang, lalu ikuti aku.'], spec: { body: 'ramping', outfit: 'shirt', top: '#e86a5a', bottom: '#2c3140', skin: KULIT[2], hair: HITAM, hairStyle: 'pony', hairPin: '#ffffff', shoes: '#f0f0f0', seed: 131 } },
  { p: [0.52, -0.27], ke: [0.4, 1], nama: 'Murid paling pagi', kata: ['Aku datang sebelum lampunya dinyalakan.'], spec: { body: 'remaja', outfit: 'shirt', top: '#6ab0c8', bottom: '#3c3c48', skin: KULIT[0], hair: COKELAT, hairStyle: 'bob', shoes: '#f0f0f0', seed: 132 } },
].map(({ p, ke, ...w }, i) => ({ ...w, id: `tunas-cermin-${'ab'[i]}`, pulau: 'tunas', di: diAula(...p), hadap: diAula(...ke), alas: LANTAI_AULA, gaya: 'cermin', regu: 'cermin', jam: [7, 22] }));

/** Yang berteduh di halte selama hujan. */
export const PETEDUH = [
  { p: [-0.4, 0.1], nama: 'Yang berteduh', gaya: 'ngobrol', hp: true, kata: ['Sebentar lagi juga reda. Katanya begitu dari tadi.'], spec: { body: 'dewasa', outfit: 'shirt', top: '#f0e6d0', bottom: '#4a5468', gear: ['sling'], bag: '#7a4a34', skin: KULIT[1], hair: HITAM, hairStyle: 'short', seed: 133 } },
  { p: [0.32, 0.12], nama: 'Yang lupa payung', gaya: 'ngobrol', kata: ['Payungnya ada. Di rumah.'], spec: { body: 'ramping', outfit: 'dress', top: '#7a9a5a', skin: KULIT[3], hair: COKELAT, hairStyle: 'braid', shoes: '#e8e4da', seed: 134 } },
].map(({ p, ...w }, i) => ({ ...w, id: `tunas-teduh-${'ab'[i]}`, pulau: 'tunas', di: diHalte(...p), hadap: diHalte(p[0], 2), alas: 0.06, regu: 'teduh', jam: [0, 24], basah: true }));

/** Penonton yang memenuhi undakan selama panggungnya menyala (jejakSorot.js, adaPenonton). */
export const PENONTON_SOROT = [
  { p: [1.22, -0.72], nama: 'Penonton baris atas', kata: ['Dari atas sini, semuanya kelihatan.'], spec: { body: 'remaja', outfit: 'shirt', top: '#c8506a', bottom: '#2f3548', gear: ['stick'], stick: '#ff8ab0', skin: KULIT[1], hair: HITAM, hairStyle: 'pony', seed: 121 } },
  { p: [1.22, 0.75], nama: 'Yang membawa kipas', kata: ['Kipasnya kubuat semalaman.'], spec: { body: 'dewasa', outfit: 'dress', top: '#6a86c8', gear: ['stick'], stick: '#8ad0ff', skin: KULIT[0], hair: COKELAT, hairStyle: 'wavy', shoes: '#f0f0f0', seed: 122 } },
  { p: [1.57, -0.4], nama: 'Yang hafal semua lagu', kata: ['Bagian ini, tepuknya tiga kali.'], spec: { body: 'kekar', outfit: 'shirt', hoodie: true, top: '#3f4a5e', bottom: '#4a4038', gear: ['stick', 'cap'], hatColor: '#c8503a', stick: '#ffd27a', skin: KULIT[4], hair: HITAM, hairStyle: 'short', seed: 123 } },
  { p: [1.57, -0.78], nama: 'Yang datang sendirian', kata: ['Datang sendirian, pulang punya teman.'], spec: { body: 'ramping', outfit: 'shirt', top: '#e8dcc8', jacket: '#4a6a5a', bottom: '#3a3a44', gear: ['stick', 'glasses'], stick: '#fff0d8', skin: KULIT[2], hair: HITAM, hairStyle: 'bob', seed: 124 } },
  { p: [1.57, 0.8], nama: 'Ibu di baris tengah', kata: ['Anakku di depan. Aku cukup dari sini.'], spec: { body: 'dewasa', outfit: 'dress', longSkirt: true, top: '#a8607a', gear: ['stick'], stick: '#ff9a3c', skin: KULIT[3], hair: HITAM, hairStyle: 'hijab', hijab: '#e8d0b0', seed: 125 } },
  { p: [1.92, -0.5], nama: 'Yang ikut berteriak', kata: ['Suaraku habis. Tidak apa-apa.'], spec: { body: 'remaja', outfit: 'shirt', top: '#f0b04a', bottom: '#34506a', gear: ['stick'], stick: '#b6f08a', skin: KULIT[0], hair: '#5a3420', hairStyle: 'spiky', seed: 126 } },
  { p: [1.92, 0.5], nama: 'Yang menahan haru', kata: ['Lampunya terang sekali. Mataku jadi berair.'], spec: { body: 'dewasa', outfit: 'shirt', top: '#8a78b8', bottom: '#4a4a50', gear: ['stick'], stick: '#d8a8ff', skin: KULIT[1], hair: COKELAT, hairStyle: 'cropped', seed: 127 } },
].map(({ p: [d, a], ...w }, i) => ({ ...w, id: `sorot-tribun-${'abcdefg'[i]}`, pulau: 'sorot', di: diBukit(d, a), hadap: L.panggung, gaya: 'sorak', regu: 'sorak', jam: [0, 24], hp: i % 2 === 0, konser: true }));

/** Yang ikut menari di sekeliling selendang saat cerita Mimpi sampai di puncaknya (jejakMimpi.js, senjaMimpi). */
export const PENARI_MIMPI = [
  { a: 0.35, nama: 'Penumpang yang turun', kata: ['Keretaku berangkat lima menit lagi. Biar saja.'], spec: { body: 'dewasa', outfit: 'shirt', top: '#d8b04a', bottom: '#3a4a6a', skin: KULIT[1], hair: HITAM, hairStyle: 'short', shoes: '#f0f0f0', seed: 151 } },
  { a: 1.0, nama: 'Yang baru pertama ke sini', kata: ['Aku tidak hafal gerakannya. Tidak ada yang menegur juga.'], spec: { body: 'ramping', outfit: 'dress', top: '#5aa08a', accent: '#f4ead0', pattern: 'flowers', skin: KULIT[0], hair: COKELAT, hairStyle: 'wavy', shoes: '#c8503a', seed: 152 } },
  { a: 5.95, nama: 'Nenek penari', kata: ['Selendangnya sama seperti punyaku dulu. Kakinya juga masih ingat.'], spec: { body: 'lansia', outfit: 'kebaya', top: '#b8506a', skirt: '#4a3a2a', skirtAccent: '#e0c088', skirtPattern: 'batik', skin: KULIT[2], hair: '#c8c4bc', hairStyle: 'bun', hairPin: '#f0c860', seed: 153 } },
].map(({ a, ...w }, i) => ({ ...w, id: `mimpi-tari-${'abc'[i]}`, pulau: 'mimpi', di: [KAIN[0] + Math.sin(a) * 1.3, KAIN[1] + Math.cos(a) * 1.3], hadap: KAIN, gaya: 'kain', regu: 'kain', jam: [0, 24], hp: i === 2, tari: true }));

/**
 * Penjaga di peron tiap stasiun pulau: memanggil kereta dan menanyakan tujuan
 * (stasiun: id-nya). Kota dan Bandung sudah punya petugas sendiri.
 */
const PENJAGA = [
  ['tunas', 'tunas', [1.24, -0.2], ['Sudah selesai latihannya? Sebentar, keretanya kupanggil.'], { body: 'dewasa', skin: KULIT[2], hair: HITAM, hairStyle: 'bob', seed: 121 }],
  ['sorot', 'sorot', [1.64, -0.08], ['Habis konser biasanya ramai. Sebentar, keretanya kupanggil.'], { body: 'kekar', skin: KULIT[4], hair: HITAM, hairStyle: 'cropped', beard: 'kumis', seed: 122 }],
  ['langit', 'langit', [1.64, -0.08], ['Dari sini lautnya kelihatan terus. Sebentar, keretanya kupanggil.'], { body: 'ramping', skin: KULIT[0], hair: COKELAT, hairStyle: 'pony', seed: 123 }],
  ['mimpi', 'mimpi', [1.7, -0.08], ['Jangan lupa barang bawaannya. Sebentar, keretanya kupanggil.'], { body: 'dewasa', skin: KULIT[3], hair: HITAM, hairStyle: 'cropped', gear: ['beret', 'glasses'], seed: 124 }],
  ['senja', 'mimpi', [1.5, 0], ['Dari ujung jalur pun selalu ada jalan pulang. Sebentar, keretanya kupanggil.'], { body: 'lansia', skin: KULIT[1], hair: '#d8d4cc', hairStyle: 'cropped', seed: 125 }],
];
/** Kalimat seseorang sekarang: baris `bab` terakhir yang sudah dilewati ceritanya, atau `kata`. */
export const kataKini = (def, lewat) => def.bab?.filter(([id]) => lewat(def.cerita, id)).at(-1)?.[1] ?? def.kata;
export const PENJAGA_STASIUN = PENJAGA.map(([id, pulau, p, kata, spec]) => {
  const S = STATIONS.find((q) => q.id === id);
  const w = (x, z) => Object.values(stationToWorld(S, x, z));
  return {
    id: `penjaga-${id}`, stasiun: id, pulau, nama: 'Penjaga stasiun', di: w(...p), hadap: w(0.3, 0.32), gaya: 'jaga', jam: [0, 24], hp: true, kata,
    spec: { outfit: 'shirt', top: '#2f4a6a', bottom: '#26303f', cuff: '#d9b46a', gear: ['beret'], hatColor: '#26303f', shoes: '#1f1a18', ...spec },
  };
});
