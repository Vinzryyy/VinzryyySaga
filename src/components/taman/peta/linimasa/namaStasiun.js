/**
 * Dari Helisma menjadi Eli, lalu kembali ke namanya: papan nama kecil di tiap
 * stasiun pulau, kalimat Eli di perjalanan kereta, dan kartu Kisahnya.
 *
 * Modul murni (tanpa React/three). Aturan: kalimat bertanda kutip persis
 * seperti tweet @H_EliJKT48 dan selalu bertanggal (WIB); selebihnya suara
 * Armeniaca. Cerita keluarga tidak dipakai.
 */
import { ISLANDS, STATIONS, STATION_SPEC, stationToWorld } from './layout';

/** Nama yang dipakai Eli di bab itu. Kota tidak punya papan nama. */
export const NAMA_ELI = {
  bandung: { nama: 'Helisma', bab: 'Prolog' },
  tunas: { nama: 'Eli', bab: 'Bab I' },
  sorot: { nama: 'Eli JKT48', bab: 'Bab II' },
  langit: { nama: 'Eli JKT48', bab: 'Bab III' },
  mimpi: { nama: 'Eli JKT48', bab: 'Bab IV' },
  // Diganti hanya setelah hari kelulusannya. "Perhentian berikutnya" tetap kosong.
  senja: { nama: 'Eli JKT48', bab: 'Terminal Senja' },
};

/** Satu kalimat per perjalanan, kunci `dari>ke`. Mimpi > Senja sengaja hening. */
export const KALIMAT = {
  'kota>bandung': { teks: 'Setiap pulang sekolah aku suka bgt buat pulang paling cepet', tanggal: '25 Oktober 2026' },
  'bandung>tunas': { teks: 'sampai jumpa bsk diteater yah', tanggal: '29 Desember 2018' },
  'tunas>sorot': { teks: 'Helisma~ aku sayang km', tanggal: '14 November 2019' },
  'sorot>langit': { teks: 'suatu saat nanti ketemu idola aku sebagai idol juga', tanggal: '2 Oktober 2022' },
  'langit>mimpi': { teks: 'sudah menjadi tempat untuk aku bisa terus bermimpi', tanggal: '17 Desember 2024' },
  'tunas>bandung': { teks: 'selalu tunggu Eli pulang yah', tanggal: '9 Juli 2023' },
};

const SRC = (d) => `\n\nDari tweet @H_EliJKT48 · ${d}`;
export const KISAH_NAMA = {
  sanggar: {
    name: 'Grup Idol Pertamanya',
    eyebrow: 'Prolog · Pulau Bandung',
    longDesc:
      'Dulu, setiap pulang sekolah, Helisma ingin cepat sampai rumah supaya bisa segera ke sanggar. Ia belajar koreo baru, ikut jam tambahan, dan mengintip koreo kelas senior supaya bisa ikut menari di sana.\n\nBertahun-tahun kemudian ia mengingatnya sambil tertawa: menari jaipong ramai-ramai waktu itu rasanya seperti "lagi jadi anggota idol grup".' +
      SRC('25 Oktober 2026'),
    accent: '#8fd0a8',
  },
  nama: {
    name: 'Nama yang Terlupa',
    eyebrow: 'Bab I · Pulau Tunas',
    longDesc:
      'Suatu hari di tahun 2019, seorang staf memanggil "HELISMA". Eli menengok ke kanan dan kiri, mencari orangnya. Baru setelah staf itu menatapnya, ia sadar: "lupa nama lahir kebiasaan di pggl eli".\n\nNama barunya sudah terasa seperti rumah. Nama lamanya tidak ke mana-mana, hanya menunggu.' +
      SRC('1 April 2019'),
    accent: '#a8c0ff',
  },
  folder: {
    name: 'Folder Khusus',
    eyebrow: 'Bab I · Pulau Tunas',
    longDesc:
      'Di bulan-bulan pertamanya di JKT48, Eli membaca review dari penggemar, menyimpan tangkapan layarnya satu per satu, lalu mengingat-ingat isinya. Semuanya masuk ke satu folder khusus.\n\nBaginya, banyak review berarti banyak orang yang memperhatikan dan mendukungnya untuk berkembang.' +
      SRC('10 dan 29 Desember 2018'),
    accent: '#a8c0ff',
  },
  impian: {
    name: 'Satu Impian',
    eyebrow: 'Bab II · Pulau Sorot',
    longDesc:
      'Siang itu ia deg-degan. Di Request Hour 2021, Eli membawakan "Petak Umpet Romansa" sendirian, lalu menulis pendek: "Satu impian terwujudkan".\n\nMalamnya hasilnya keluar: peringkat 12. Ia menyebutnya "kita", bukan "aku", dan mengajak penggemarnya bersinar bersama seterusnya.' +
      SRC('4 September 2021'),
    accent: '#ff9ec0',
  },
  sebagai: {
    name: 'Sebagai Eli JKT48',
    eyebrow: 'Bab III · Pulau Langit Biru',
    longDesc:
      'Juli 2023, rangkaian Summer Tour membawanya kembali ke Bandung. Setelah semuanya selesai, ia menulis: "Aku gatau kapan lagi bisa balik ke Bandung sebagai Eli Jkt48".\n\nIa berterima kasih pada kotanya, dan berharap bisa terus membawa nama Mojang Bandung dengan baik.\n\nNama itu ada waktunya. Bandung tidak ke mana-mana.' +
      SRC('9 Juli 2023'),
    accent: '#d8a8ff',
  },
  cinta: {
    name: 'Cinta Pertama',
    eyebrow: 'Bab IV · Pulau Mimpi',
    longDesc:
      'Lewat "Ayo Senyumlah", Eli bertemu lagi dengan sesuatu yang ia kenal jauh sebelum JKT48: tari yang dulu membuatnya buru-buru pulang sekolah. Ia menyebutnya "my first love".\n\nSempat terpikir untuk kembali, tapi skripsinya sudah menunggu. Tidak apa-apa, tulisnya, semoga nanti dipertemukan di waktu yang tepat.\n\nPulau pertama dan pulau terakhir ternyata menyimpan tarian yang sama.' +
      SRC('25 Oktober 2026'),
    accent: '#ff9080',
  },
};

// ------------------------------------------------------------ letak

// Di samping jalan keluar stasiun, menghadap orang yang baru turun: [x, z]
// di bingkai lokal stasiun (layout.js STATION_SPEC).
const LETAK = {
  bandung: [-1.3, -2.4],
  tunas: [1.8, -1.6],
  sorot: [-0.8, -2.4],
  langit: [0.9, -2.9],
  mimpi: [0.9, -3.1],
  senja: [0.9, -1.2],
};
const KISAH_DI = { bandung: 'sanggar', tunas: 'nama', sorot: 'impian', langit: 'sebagai', mimpi: 'cinta' };

export const PAPAN_NAMA = STATIONS.filter((S) => LETAK[S.id]).map((S) => {
  const [lx, lz] = LETAK[S.id];
  const back = Math.min(...S.feet.map((f) => f[2]));
  const p = stationToWorld(S, lx, lz);
  const to = stationToWorld(S, STATION_SPEC[S.id].exit ?? 0, back);
  return {
    id: `nama-${S.id}`,
    island: S.island,
    x: p.x,
    z: p.z,
    rotY: Math.atan2(to.x - p.x, to.z - p.z),
    atas: S.name,
    besar: NAMA_ELI[S.id].nama,
    bawah: S.terminal ? '' : NAMA_ELI[S.id].bab,
    kisah: KISAH_DI[S.id] ?? null,
  };
});

// Papan "Folder Khusus" di tanah lapang Pulau Tunas, menghadap tengah pulau.
const TUNAS = ISLANDS.find((I) => I.id === 'tunas');
const FOLDER = { x: -4.38, z: 27.03 };
PAPAN_NAMA.push({
  id: 'folder',
  island: 'tunas',
  ...FOLDER,
  rotY: Math.atan2(TUNAS.x - FOLDER.x, TUNAS.z - FOLDER.z),
  atas: 'Desember 2018',
  besar: 'Folder Khusus',
  bawah: 'Kisah',
  kisah: 'folder',
});

/** Ajakan mode jalan untuk papan yang punya kartu. */
export const NAMA_LANDMARKS = PAPAN_NAMA.filter((P) => P.kisah).map((P) => ({
  id: `kisah-${P.kisah}`,
  label: `Baca: ${KISAH_NAMA[P.kisah].name}`,
  x: P.x,
  z: P.z,
  radius: 1.1,
  lini: true,
}));
