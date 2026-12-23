/**
 * Penumpang dan kondektur Kereta Kenangan: siapa, duduk di mana, sedang apa,
 * dan apa katanya. Modul murni; yang menggambar Penumpang.jsx.
 * Letak memakai bingkai gerbong (scripts/blender/kereta.py): x ke jendela,
 * z sepanjang gerbong, arah 1 = menghadap +z.
 *
 * Bangku yang bersandar di z 0,86 menghadap ke belakang selalu kosong di dua
 * sisi: itu tempat duduk pengunjung (KURSI di PetaWalk.jsx).
 *
 * Isi gerbong berganti menurut tujuannya (ISI): tumbuh, ramai, sepi, pamit.
 * Tidak dijelaskan lewat kalimat; yang di Mimpi adalah anak Bandung, remaja
 * Tunas dan penonton Sorot yang sudah lebih besar.
 *
 * Semua tokoh umum dan karangan: tidak ada keluarga, teman, atau kenangan
 * Eli yang dikarang lewat mulut mereka.
 */
export const LANTAI_GERBONG = 0.3;
/** Tinggi dudukan dari lantai gerbong, setelah bantalan tertekan. */
export const DUDUKAN = 0.186;
/** Panggul di depan sandaran; sandaran bangku di z 0,21 / 0,86 / 1,465. */
const MAJU = 0.105;
/** Badan di gerbong sedikit dikecilkan: kabinnya sempit dan dilihat dari dekat. */
export const KECIL = 0.84;
const kursi = (sisi, sandar, arah) => ({ x: sisi * 0.25, z: sandar + arah * MAJU, arah });

const KULIT = ['#e8c8a8', '#d8b08a', '#c99a72', '#e2bd98', '#b8845c'];
const HITAM = '#1d1712';

const HARIAN = [
  {
    id: 'kereta-nenek', nama: 'Nenek', ...kursi(1, 0.21, 1), gaya: 'pangku', tua: true, hp: true,
    kata: ['Duduk saja, Nak. Kursi di depanku memang kosong dari tadi.', 'Aku selalu pilih dekat jendela. Pulaunya sama, tapi cahayanya tidak pernah sama.', 'Dulu aku naik kereta sambil buru-buru. Sekarang keretanya kubiarkan membawaku.'],
    sapa: 'Pelan-pelan saja lihatnya. Pemandangannya tidak lari, kok.',
    spec: { body: 'ramping', outfit: 'kebaya', top: '#7c4250', accent: '#e6d3b4', bottom: '#5a3a2e', skin: KULIT[1], hair: '#d8d4ce', hairStyle: 'bun', gear: ['glasses', 'scarf'], scarf: '#e6d3b4', seed: 301 },
  },
  {
    id: 'kereta-mahasiswa', nama: 'Mahasiswa', ...kursi(-1, 0.21, 1), gaya: 'silang', hp: true, irama: true,
    kata: ['Eh, maaf, lagunya kekencangan, ya?', 'Aku turun di stasiun mana saja yang kelihatannya seru. Itu rencananya.', 'Bagian paling enak: waktu relnya belok dan lautnya muncul.'],
    sapa: 'Bentar lagi lautnya kelihatan. Siap-siap, ya.',
    spec: { body: 'ramping', outfit: 'shirt', hoodie: true, top: '#4f7fa8', bottom: '#2f3542', skin: KULIT[2], hair: HITAM, hairStyle: 'spiky', gear: ['headphones'], shoes: '#f0f0f0', seed: 302 },
  },
  {
    id: 'kereta-ibu', nama: 'Ibu', ...kursi(1, 1.465, -1), gaya: 'pangku', teman: 'kereta-anak', hp: true,
    kata: ['Anakku sudah tanya sepuluh kali, kapan sampainya.', 'Bekalnya sudah habis sebelum keretanya jalan.'],
    spec: { body: 'dewasa', outfit: 'dress', longSkirt: true, top: '#7f9a78', skin: KULIT[3], hair: HITAM, hairStyle: 'hijab', hijab: '#e9d3bf', shoes: '#4a3a30', seed: 303 },
  },
  {
    id: 'kereta-anak', nama: 'Anak kecil', ...kursi(1, 0.86, 1), gaya: 'topang', teman: 'kereta-ibu', ayun: true, hp: true,
    kata: ['Kak, tadi asapnya bentuknya kucing!', 'Kalau sudah besar aku mau jadi masinis. Atau kucing.'],
    spec: { body: 'bocah', outfit: 'shirt', longSleeve: false, shorts: true, top: '#f2c84a', accent: '#ffffff', pattern: 'bands', bottom: '#4a6a9a', skin: KULIT[3], hair: HITAM, hairStyle: 'curly', shoes: '#e05a4a', seed: 304 },
  },
  {
    id: 'kereta-pembaca', nama: 'Pembaca buku', ...kursi(1, -0.86, 1), gaya: 'pangku', baca: true, hp: true,
    kata: ['Tinggal dua bab. Semoga keretanya agak pelan.', 'Tokohnya juga sedang naik kereta. Aneh, ya, rasanya.'],
    spec: { body: 'remaja', outfit: 'shirt', top: '#8a6ac0', bottom: '#3a4a6a', skin: KULIT[0], hair: '#5a3420', hairStyle: 'bob', gear: ['book', 'glasses'], book: '#c8503a', shoes: '#e8e4da', seed: 305 },
  },
  {
    id: 'kereta-bapak', nama: 'Bapak pulang kerja', ...kursi(-1, 1.465, -1), gaya: 'lipat', tidur: true,
    kata: ['Hm? Oh. Belum sampai, kan?', 'Tolong bangunkan kalau sudah terminal, ya. Terima kasih.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#8fa0ae', bottom: '#4a4036', skin: KULIT[2], hair: '#4a4440', hairStyle: 'cropped', beard: 'kumis', shoes: '#2a211c', seed: 306 },
  },
  {
    id: 'kereta-sahabat-a', nama: 'Dua sahabat', ...kursi(-1, -0.86, 1), gaya: 'condong', teman: 'kereta-sahabat-b',
    kata: ['Kami janji naik kereta ini bareng sejak lulus sekolah. Baru jadi hari ini.'],
    spec: { body: 'ramping', outfit: 'shirt', top: '#d99ab8', bottom: '#4a4a5a', skin: KULIT[0], hair: '#3a2418', hairStyle: 'pony', shoes: '#f0f0f0', seed: 307 },
  },
  {
    id: 'kereta-sahabat-b', nama: 'Dua sahabat', ...kursi(-1, -0.21, -1), gaya: 'pangku', teman: 'kereta-sahabat-a',
    kata: ['Fotonya sudah tiga puluh. Yang bagus baru satu, tapi satu itu bagus sekali.'],
    spec: { body: 'dewasa', outfit: 'shirt', jacket: '#5a7a5a', top: '#f0ead8', bottom: '#3a4250', skin: KULIT[4], hair: HITAM, hairStyle: 'wavy', shoes: '#6a4a34', seed: 308 },
  },
];

/** Tempat duduk: depan = seberang pengunjung (dua sisi), lalu makin jauh. */
const DEPAN = [kursi(1, 0.21, 1), kursi(-1, 0.21, 1)];
const UJUNG = [kursi(1, 1.465, -1), kursi(-1, 1.465, -1)];
const JAUH = [kursi(1, -0.86, 1), kursi(-1, -0.86, 1), kursi(-1, -0.21, -1), kursi(1, 0.86, 1)];

// Tiga orang yang tumbuh bersama jalurnya: kulit, rambut, dan warna khasnya tetap.
const PENARI = { skin: KULIT[1], hair: HITAM, scarf: '#ef7f9c' };
const PELATIH = { skin: KULIT[0], hair: '#3a2418', top: '#7fb0c8' };
const PENONTON = { skin: KULIT[4], hair: HITAM, hijab: '#f0c1cf' };

const BANDUNG = [
  {
    id: 'bandung-penari', nama: 'Anak berselendang', ...DEPAN[0], gaya: 'topang', ayun: true, hp: true, bawa: 'selendang', warna: PENARI.scarf,
    kata: ['Ini selendangku sendiri! Bukan pinjaman lagi.', 'Aku sudah hafal sampai hitungan delapan. Habis itu aku berputar saja.'],
    sapa: 'Kak, kalau keretanya cepat, aku tidak telat latihan, kan?',
    spec: { body: 'bocah', outfit: 'kebaya', top: '#f3d6a2', bottom: '#8a4a3a', ...PENARI, hairStyle: 'bun', gear: ['scarf'], shoes: '#6a4a34', seed: 311 },
  },
  {
    id: 'bandung-ibu', nama: 'Ibu', ...DEPAN[1], gaya: 'pangku', teman: 'bandung-penari', hp: true, bawa: 'tas', warna: '#8a5630',
    kata: ['Tiap sore begini. Pulang sekolah, ganti baju, langsung minta diantar.', 'Capek? Tidak. Lihat saja mukanya.'],
    sapa: 'Dari tadi tangannya menari terus. Biarkan saja, ya.',
    spec: { body: 'dewasa', outfit: 'dress', longSkirt: true, top: '#6f8f86', skin: KULIT[1], hair: HITAM, hairStyle: 'hijab', hijab: '#e9d3bf', shoes: '#4a3a30', seed: 312 },
  },
  {
    id: 'bandung-kakek', nama: 'Kakek pembuat angklung', ...JAUH[0], gaya: 'pangku', tua: true, hp: true,
    kata: ['Bambu yang bagus itu ditunggu, bukan dicari.', 'Satu angklung cuma satu nada. Makanya harus ramai-ramai.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#5a4a6a', bottom: '#3a342e', skin: KULIT[2], hair: '#d8d4ce', hairStyle: 'cropped', gear: ['peci', 'glasses'], hatColor: '#1d1712', seed: 313 },
  },
  {
    id: 'bandung-siswa', nama: 'Anak sekolah', ...UJUNG[0], gaya: 'silang', hp: true, bawa: 'tas', warna: '#3c566b',
    kata: ['PR-nya kukerjakan di kereta saja. Meja kecilnya pas.'],
    spec: { body: 'remaja', outfit: 'shirt', longSleeve: false, top: '#f4f1ea', bottom: '#3c4f78', skin: KULIT[3], hair: HITAM, hairStyle: 'cropped', shoes: '#22202a', seed: 314 },
  },
];

const TUNAS = [
  {
    id: 'tunas-gugup', nama: 'Remaja bertas latihan', ...DEPAN[0], gaya: 'pangku', hp: true, bawa: 'tas', warna: '#d99ab8',
    kata: ['Lima, enam, tujuh... aduh, tadi sampai mana?', 'Tasnya berat. Isinya sepatu, handuk, sama deg-degan.'],
    sapa: 'Ini pertama kalinya aku ke sini sendirian. Kelihatan, ya?',
    spec: { body: 'remaja', outfit: 'shirt', hoodie: true, bottom: '#3a3f50', ...PELATIH, hairStyle: 'pony', shoes: '#f0f0f0', seed: 321 },
  },
  {
    id: 'tunas-teman', nama: 'Remaja yang menghafal', ...DEPAN[1], gaya: 'pangku', irama: true, hp: true,
    kata: ['Lagunya sudah kuputar empat puluh kali. Kakiku tetap punya pendapat sendiri.', 'Kalau lupa gerakannya, senyum saja. Itu kata pelatihku.'],
    sapa: 'Sst, lagi menghafal. Bagian reff-nya susah.',
    spec: { body: 'ramping', outfit: 'shirt', top: '#e9c65a', bottom: '#4a4a5a', skin: KULIT[2], hair: HITAM, hairStyle: 'bob', gear: ['headphones'], shoes: '#f0f0f0', seed: 322 },
  },
  {
    id: 'tunas-ayah', nama: 'Ayah yang mengantar', ...UJUNG[1], gaya: 'lipat', tidur: true, hp: true,
    kata: ['Hm? Sudah sampai? Oh, belum. Anakku duduk di depan, katanya malu.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#8fa0ae', bottom: '#4a4036', skin: KULIT[0], hair: '#4a4440', hairStyle: 'cropped', beard: 'kumis', shoes: '#2a211c', seed: 323 },
  },
  {
    id: 'tunas-pekerja', nama: 'Pekerja pagi', ...JAUH[0], gaya: 'pangku', baca: true,
    kata: ['Kota ini bangunnya pagi sekali. Aku masih belajar mengimbanginya.'],
    spec: { body: 'dewasa', outfit: 'shirt', top: '#dfe4e8', jacket: '#4a5568', bottom: '#2f3542', skin: KULIT[3], hair: HITAM, hairStyle: 'wavy', gear: ['book'], book: '#3a6a8a', shoes: '#22202a', seed: 324 },
  },
  {
    id: 'tunas-perantau', nama: 'Perantau', ...JAUH[1], gaya: 'dagu', bawa: 'tas', warna: '#8a5630', hp: true,
    kata: ['Kamarku kecil, tapi jendelanya menghadap gedung-gedung. Lumayan buat berkhayal.'],
    spec: { body: 'ramping', outfit: 'shirt', top: '#7a9a6a', bottom: '#3a342e', skin: KULIT[4], hair: HITAM, hairStyle: 'curly', shoes: '#6a4a34', seed: 325 },
  },
];

const penonton = (id, tempat, kata, spec, lain = {}) => ({
  id, nama: 'Penonton', ...tempat, gaya: 'pangku', sorak: true, kata, ...lain,
  spec: { outfit: 'shirt', bottom: '#2f3542', shoes: '#f0f0f0', gear: ['stick'], ...spec },
});
const SOROT = [
  penonton('sorot-hijab', DEPAN[0], ['Baterainya sudah kuganti dua kali. Yang lama masih penuh, sih.', 'Aku datang sendirian, tapi nanti di sana tidak akan sendirian.'], { body: 'ramping', top: '#e88aa4', ...PENONTON, hairStyle: 'hijab', stick: '#ff86ab', seed: 331 }, { nama: 'Penonton berlightstick', hp: true, sapa: 'Mau nonton juga? Asyik! Ayo latihan dulu, satu, dua!' }),
  penonton('sorot-kacamata', DEPAN[1], ['Suaraku sudah habis minggu lalu. Hari ini pakai tangan saja.', 'Barisan belakang juga kelihatan, kok. Yang penting ikut menyala.'], { body: 'dewasa', top: '#4f7fa8', skin: KULIT[2], hair: HITAM, hairStyle: 'spiky', gear: ['stick', 'glasses'], stick: '#8fd0ff', seed: 332 }, { hp: true, sapa: 'Satu gerbong isinya mau ke tempat yang sama. Seru, ya!' }),
  penonton('sorot-kakak', UJUNG[0], ['Adikku yang minta ikut. Sekarang aku yang lebih hafal lagunya.'], { body: 'ramping', top: '#f2c84a', skin: KULIT[3], hair: '#3a2418', hairStyle: 'wavy', stick: '#ffd76a', seed: 333 }, { hp: true }),
  penonton('sorot-adik', JAUH[3], ['Punyaku yang paling terang! Lihat!'], { body: 'bocah', top: '#8a6ac0', skin: KULIT[3], hair: '#3a2418', hairStyle: 'pony', stick: '#c79bff', seed: 334 }, { gaya: 'topang', ayun: true, hp: true }),
  penonton('sorot-a', JAUH[0], ['Kami bikin spanduknya semalaman. Hurufnya miring sedikit.'], { body: 'remaja', top: '#e05a4a', skin: KULIT[0], hair: HITAM, hairStyle: 'bob', stick: '#ff86ab', seed: 335 }, { hp: true }),
  penonton('sorot-b', JAUH[1], ['Tiketnya kupegang terus dari rumah. Takut terbang.'], { body: 'kekar', top: '#5a7a5a', skin: KULIT[2], hair: HITAM, hairStyle: 'cropped', stick: '#9af0b4', seed: 336 }),
  penonton('sorot-c', JAUH[2], ['Habis konser biasanya susah tidur. Kupingku masih bernyanyi.'], { body: 'dewasa', top: '#f0ead8', jacket: '#3a4250', skin: KULIT[4], hair: HITAM, hairStyle: 'curly', stick: '#ffd76a', seed: 337 }),
  penonton('sorot-d', UJUNG[1], ['Aku tidak ikut teriak, tapi lampuku paling rajin.'], { body: 'ramping', top: '#7fa08a', skin: KULIT[1], hair: HITAM, hairStyle: 'pony', stick: '#8fd0ff', seed: 338 }),
];

const LANGIT = [
  {
    id: 'langit-lampu', nama: 'Penonton yang pulang sendiri', ...DEPAN[0], gaya: 'pangku', hp: true,
    kata: ['Dulu gerbong ini penuh. Sekarang aku bisa pilih kursi mana saja.', 'Sepi juga enak. Aku jadi dengar suara relnya.'],
    sapa: 'Lautnya tenang hari ini.',
    spec: { body: 'ramping', outfit: 'shirt', top: '#8fa8c4', bottom: '#2f3542', skin: KULIT[2], hair: HITAM, hairStyle: 'wavy', shoes: '#e8e4da', seed: 341 },
  },
  {
    id: 'langit-penulis', nama: 'Penulis surat', ...DEPAN[1], gaya: 'pangku', baca: true, hp: true,
    kata: ['Suratnya sudah tiga halaman. Yang ingin kubilang sebenarnya cuma satu kalimat.', 'Yang masih ada di sini, biasanya memang ingin tinggal.'],
    sapa: 'Tidak apa-apa pelan. Aku juga belum selesai.',
    spec: { body: 'dewasa', outfit: 'dress', longSkirt: true, top: '#a89ac8', skin: KULIT[0], hair: '#3a2418', hairStyle: 'bun', gear: ['book', 'glasses'], book: '#e8dcc0', shoes: '#4a3a30', seed: 342 },
  },
  {
    id: 'langit-nelayan', nama: 'Penjaga mercusuar', ...JAUH[0], gaya: 'lipat', hp: true,
    kata: ['Lampunya tetap kunyalakan walau tidak ada kapal. Siapa tahu.'],
    spec: { body: 'kekar', outfit: 'shirt', top: '#e4ddcc', overall: '#4a6080', bottom: '#4a6080', skin: KULIT[4], hair: '#8a8680', hairStyle: 'cropped', gear: ['beret'], hatColor: '#33465e', beard: 'kumis', seed: 343 },
  },
];

const MIMPI = [
  {
    id: 'mimpi-penari', nama: 'Penari', ...DEPAN[0], gaya: 'silang', hp: true, bawa: 'selendang', warna: PENARI.scarf,
    kata: ['Selendang ini sudah ikut aku sejak kakiku belum sampai ke lantai kereta.', 'Sekarang hitungannya sudah lewat dari delapan.'],
    sapa: 'Dulu aku duduk di kursi ini juga. Rasanya kursinya mengecil.',
    spec: { body: 'ramping', outfit: 'kebaya', top: '#f3d6a2', bottom: '#8a4a3a', ...PENARI, hairStyle: 'bun', gear: ['scarf'], shoes: '#6a4a34', seed: 351 },
  },
  {
    id: 'mimpi-pelatih', nama: 'Pelatih muda', ...DEPAN[1], gaya: 'pangku', hp: true, bawa: 'tas', warna: '#d99ab8',
    kata: ['Tasnya masih yang dulu. Deg-degannya sekarang punya murid-muridku.', 'Kalau mereka lupa gerakannya, kubilang: senyum saja.'],
    sapa: 'Pertama kali ke pulau ini? Aku juga pernah gemetar di kereta ini.',
    spec: { body: 'dewasa', outfit: 'shirt', jacket: '#3f5f78', bottom: '#3a3f50', ...PELATIH, hairStyle: 'pony', shoes: '#f0f0f0', seed: 352 },
  },
  {
    id: 'mimpi-ibu', nama: 'Ibu berlightstick', ...UJUNG[0], gaya: 'pangku', hp: true, teman: 'mimpi-anak', sorak: true,
    kata: ['Lightstick-nya masih menyala. Yang memegang saja yang tambah umur.'],
    spec: { body: 'dewasa', outfit: 'dress', longSkirt: true, top: '#e88aa4', ...PENONTON, hairStyle: 'hijab', gear: ['stick'], stick: '#ff86ab', shoes: '#4a3a30', seed: 353 },
  },
  {
    id: 'mimpi-anak', nama: 'Anaknya', ...JAUH[3], gaya: 'topang', ayun: true, hp: true, teman: 'mimpi-ibu',
    kata: ['Kata Ibu, lampunya jangan dimatikan dulu.'],
    spec: { body: 'bocah', outfit: 'shirt', longSleeve: false, shorts: true, top: '#9ad0c0', bottom: '#4a6a9a', skin: KULIT[4], hair: HITAM, hairStyle: 'curly', shoes: '#e05a4a', seed: 354 },
  },
  {
    id: 'mimpi-pembaca', nama: 'Pembaca buku', ...JAUH[0], gaya: 'pangku', baca: true, hp: true,
    kata: ['Bab terakhirnya sengaja kubaca pelan-pelan.'],
    spec: { body: 'remaja', outfit: 'shirt', top: '#8a6ac0', bottom: '#3a4a6a', skin: KULIT[0], hair: '#5a3420', hairStyle: 'bob', gear: ['book', 'glasses'], book: '#c8503a', shoes: '#e8e4da', seed: 355 },
  },
];

/** Ke Terminal Senja: orang yang sama, semuanya membawa lentera dan hampir tidak bicara. */
const diamSaja = (p, id, tempat, kata, hp = true) => ({ id: `senja-${id}`, nama: p.nama, ...tempat, gaya: 'pangku', tua: p.tua, hening: true, hp, bawa: 'lentera', kata: [kata], spec: { ...p.spec, gear: (p.spec.gear ?? []).filter((g) => !['stick', 'book', 'headphones'].includes(g)) } });
const SENJA = [
  diamSaja(MIMPI[0], 'penari', DEPAN[0], '(Ia tersenyum, lalu kembali memandang lenteranya.)'),
  diamSaja(MIMPI[1], 'pelatih', DEPAN[1], '(Ia mengangguk pelan.)'),
  diamSaja(HARIAN[0], 'nenek', JAUH[0], 'Lihatnya pelan-pelan saja, Nak.'),
  diamSaja(LANGIT[2], 'mercusuar', JAUH[1], '(Ia menjaga apinya dengan telapak tangan.)', false),
  diamSaja(MIMPI[2], 'ibu', UJUNG[0], '(Ia membetulkan letak lentera anaknya.)'),
  diamSaja(MIMPI[3], 'anak', JAUH[3], '(Berbisik) Punyaku tidak padam.'),
  diamSaja(SOROT[1], 'penonton', UJUNG[1], '(Ia mengangkat lenteranya sedikit, seperti dulu mengangkat lightstick.)', false),
];

/** Isi gerbong menurut tujuan. */
export const ISI = { kota: HARIAN, bandung: BANDUNG, tunas: TUNAS, sorot: SOROT, langit: LANGIT, mimpi: MIMPI, senja: SENJA };
export const PENUMPANG = HARIAN;

// ------------------------------------------------------------ kondektur

/** Berdiri di lorong belakang; mendatangi pengunjung sampai z DEKAT. */
export const KONDEKTUR = {
  id: 'kereta-kondektur', nama: 'Kondektur', x: 0, pos: -0.42, dekat: 0.27, laju: 0.5,
  kata: ['Pegangan kalau berdiri, ya. Relnya suka berkelok.', 'Kereta ini tua, tapi belum pernah lupa jalan pulang.'],
  spec: { body: 'dewasa', outfit: 'shirt', top: '#2c3f5c', bottom: '#222b3a', cuff: '#d9b46a', gear: ['cap'], hatColor: '#222b3a', skin: KULIT[1], hair: HITAM, hairStyle: 'cropped', shoes: '#1f1a18', seed: 300 },
};
/** Kalimat perjalanan (PetaWalkHud) dibaca dulu; baru kondektur datang. */
export const MULAI = 6;
const SAPA = 3;
const LUBANGI = 1.3;
const PAMIT = 3.6;
const JALAN = (KONDEKTUR.dekat - KONDEKTUR.pos) / KONDEKTUR.laju;
/** Perjalanan yang lebih pendek dari ini: kondektur tidak sempat memeriksa karcis. */
export const LAMA_KARCIS = MULAI + 2 * JALAN + SAPA + LUBANGI + PAMIT + 0.5;

/** Yang ia katakan sesudah melubangi, menurut bab tujuannya. */
const PAMITAN = {
  bandung: 'Lubang pertama. Biasanya ini yang paling diingat.',
  tunas: 'Pegang yang erat. Perjalanannya baru mulai.',
  sorot: 'Hari ini ramai. Titip pegangan ke sebelah, ya.',
  langit: 'Hari ini longgar. Duduk di mana saja boleh.',
  mimpi: 'Banyak wajah lama hari ini. Aku masih ingat semuanya.',
};
/** ke = id tujuan, nama = nama stasiunnya, sisa = bab yang belum dilubangi sesudah ini, lama = sudah pernah dilubangi. */
export function ucapKondektur({ ke, nama, sisa, lama }) {
  const minta = ke === 'senja' ? 'Karcisnya.' : `Permisi, karcisnya. Ke ${nama}, ya?`;
  if (ke === 'senja') return { minta, pamit: sisa ? `Masih ada ${sisa} bab yang belum kamu singgahi. Keretanya menunggu.` : 'Sudah penuh. Karcisnya disimpan saja. Buat kenang-kenangan.' };
  if (lama || !PAMITAN[ke]) return { minta, pamit: ke === 'kota' ? 'Pulang dulu, ya. Relnya tidak ke mana-mana.' : 'Sudah pernah ke sana, rupanya. Selamat datang kembali.' };
  return { minta, pamit: PAMITAN[ke] };
}

/**
 * Apa yang dikerjakan kondektur pada detik t perjalanan selama `dur`:
 * { z, jalan (−1/0/1), layani, lubangi 0..1, ucap }.
 */
export function kerjaKondektur(t, dur, { nama, minta, pamit, hening = false }) {
  const K = KONDEKTUR;
  const tiba = !hening && dur - t < 4.2 && t > 1 ? `Sebentar lagi ${nama}. Periksa lagi barang bawaannya, ya.` : null;
  const diam = { z: K.pos, jalan: 0, layani: false, lubangi: 0, ucap: tiba };
  if (dur < LAMA_KARCIS) return diam;
  let u = t - MULAI;
  if (u < 0) return { ...diam, ucap: null };
  if (u < JALAN) return { ...diam, z: K.pos + u * K.laju, jalan: 1, ucap: null };
  u -= JALAN;
  if (u < SAPA) return { ...diam, z: K.dekat, layani: true, ucap: minta };
  u -= SAPA;
  if (u < LUBANGI) return { ...diam, z: K.dekat, layani: true, lubangi: Math.sin((u / LUBANGI) * Math.PI), ucap: null };
  u -= LUBANGI;
  if (u < PAMIT) return { ...diam, z: K.dekat, layani: true, ucap: pamit };
  u -= PAMIT;
  if (u < JALAN) return { ...diam, z: K.dekat - u * K.laju, jalan: -1, ucap: null };
  return diam;
}
