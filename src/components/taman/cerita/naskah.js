/**
 * Naskah cerita «Tas Pos yang Ketinggalan» (docs/naskah-tas-pos.md). Hanya teks:
 * keadaan ceritanya di tasPos.js, tampilannya di CeritaHud.jsx.
 *
 * Adegan = daftar langkah:
 *   [siapa, kalimat]          satu kalimat
 *   { pilih: [[teks, langkah[]], …] }  jawaban pemain, lalu langkah lanjutannya
 *                             (kosong = adegan selesai; nomor jawabannya ikut disimpan)
 *   { surat: 'id' }           surat dibuka, satu baris tiap ditekan
 *   { lonceng: true }         lima lonceng disentuh sampai kabut di belakangnya terangkat
 *   { tirai | geser | akhir: true }  bagian adegan penutup (AkhirCerita.jsx)
 *   { tulis: true }           pemain menulis surat ketujuh
 *   { rangkai: true }         kertas lentera dipilih, dipasang, lalu dinyalakan
 *   { aduk: true }            selai diaduk sampai meletup kecil-kecil
 *   { sambung: true }         dua potongan amplop digeser sampai bertemu
 * Semua kalimat tetap (bukan dirangkai). Tidak ada yang bercerita tentang Eli.
 */
export const PETUGAS = 'Petugas stasiun kota';
export const PENYAPU = 'Penyapu halaman';
export const NENEK = 'Nenek di bangku';
export const CERITA = 'Tetangga yang bercerita';
export const DENGAR = 'Tetangga yang mendengar';
export const PENJUAL = 'Penjual selai';
export const PENIMBA = 'Penimba sumur';
export const PEMBUAT = 'Pembuat lentera';
const SUARA = 'Suara dari dalam';
export const SATE = 'Penjual sate bakar';
/** Kertas lentera (urutan = getTas().warna). */
export const KERTAS = [
  { nama: 'Merah.', warna: '#ec5a40' },
  { nama: 'Krem.', warna: '#ffe6b4' },
  { nama: 'Biru muda.', warna: '#96d2ea' },
  { nama: 'Oranye.', warna: '#ff9a3a' },
];
/** Label stoples pilihan pemain (urutan = getTas().label). */
export const LABEL = ['Terang sekali.', 'Mendung, tapi hangat.', 'Seperti baru sampai.'];

/** Ketujuh surat. `siap` = penerimanya sudah bisa ditemui di versi ini. */
// Tiga cerita yang bisa dibawa pulang dari pantai, dan jawabannya di sumur.
const DIAM_SEBENTAR = [PENIMBA, 'Coba diam sebentar. Nah. Itu dia.', 'lonceng'];
const CERITAKAN = {
  pilih: [
    ['Talinya sudah tua, tapi masih kuat.', [[PENIMBA, 'Dulu saya yang mengikat talinya. Ternyata simpul saya bagus juga.'], DIAM_SEBENTAR]],
    ['Bunyinya kecil, tapi tidak berhenti.', [[PENIMBA, 'Memang begitu bunyinya. Kecil saja, tapi tidak pernah berhenti.'], DIAM_SEBENTAR]],
    ['Dari sana, kotanya kelihatan.', [[PENIMBA, 'Berarti dari sini pun, sebenarnya kami saling lihat.'], DIAM_SEBENTAR]],
  ],
};
const BUKA_SUMUR = [
  [PENIMBA, 'Dalamnya? Dua belas tarikan. Kalau habis hujan, sebelas.'],
  [PENIMBA, 'Isinya apa, ya?'],
  { surat: 'sumur' },
  [PENIMBA, 'Lonceng itu. Saya sering dengar denting waktu menimba. Saya kira ember.'],
];

export const SURAT = [
  {
    id: 'daun',
    amplop: 'Untuk yang setiap hari merapikan daun, padahal tahu besok jatuh lagi.',
    ke: 'kampung-sapu',
    keNama: 'Penyapu halaman',
    siap: true,
    baris: [
      'Kalau kamu membaca ini, berarti halamannya sudah penuh daun.',
      'Jangan disapu dulu semuanya. Sisakan sedikit di bawah pohon, biar kelihatan ada yang menunggu.',
      'Dari sebelah rumahmu, yang selalu pura-pura tidak dengar kamu menyapu jam lima pagi.',
    ],
  },
  {
    id: 'bangku',
    amplop: 'Untuk yang bangkunya menghadap Gerbang.',
    ke: 'kota-bangku',
    keNama: 'Nenek di bangku',
    siap: true,
    baris: [
      'Bu, bangkunya jangan dipindah.',
      'Kalau saya pulang nanti, saya mau lewat Gerbang dan pura-pura tidak lihat Ibu.',
      'Biar Ibu bilang, “Saya hafal mukamu,” seperti biasa.',
      'Dari anak yang dulu gambarnya paling jelek.',
    ],
  },
  {
    id: 'sebelah',
    amplop: 'Untuk dua orang yang selalu duduk bersebelahan.',
    ke: 'kampung-obrol-a',
    keNama: 'Dua tetangga',
    siap: true,
    baris: [
      'Kalian berdua pasti sedang berebut siapa yang membaca duluan.',
      'Baca bersama saja. Yang kiri baca keras-keras, yang kanan membetulkan.',
      'Saya titip bangku kampung. Kalau kalian pindah duduk, bangkunya bisa bingung.',
      'Dari yang rumahnya di seberang, dan tiap malam ikut dengar cerita kalian gratis.',
    ],
  },
  {
    id: 'selai',
    amplop: 'Untuk tangan yang baunya aprikot, walau sudah dicuci dua kali.',
    ke: 'jual-selai',
    keNama: 'Penjual selai',
    siap: true,
    baris: [
      'Stoples terakhir saya bawa pergi. Maaf, tidak bilang.',
      'Isinya saya habiskan sedikit-sedikit, supaya pulangnya tidak terasa jauh.',
      'Stoplesnya kosong sekarang. Boleh diisi lagi?',
      'Dari yang selalu beli satu, lalu kembali karena lupa bayar.',
    ],
  },
  {
    id: 'sumur',
    amplop: 'Untuk yang tahu dalamnya sumur, tanpa pernah mengukurnya.',
    ke: 'kota-sumur',
    keNama: 'Penimba sumur',
    siap: true,
    baris: [
      'Waktu kecil kita menggantung lonceng angin di pantai, ingat?',
      'Katamu, selama masih kedengaran dari sumur, berarti belum ada yang benar-benar pergi.',
      'Tolong dengarkan untuk saya.',
    ],
  },
  {
    id: 'lentera',
    amplop: 'Untuk yang membuat malam kami tidak gelap.',
    ke: 'pembuat-lentera',
    keNama: 'Pembuat lentera',
    siap: true,
    // Satu baris satu tangan: ditulis orang yang berbeda-beda.
    tangan: true,
    baris: [
      'Kami tulis ini waktu kamu ke dapur mengambil teh. Jangan marah.',
      'Kamu yang mengantar semua surat, tapi tidak pernah dapat satu pun. Kami baru sadar malam ini.',
      'Jam lima pagi, langkahmu yang membangunkan saya menyapu.',
      'Sepatumu berisik. Kami sengaja tidak bilang, supaya tahu kamu sudah lewat.',
      'Kalau surat-surat ini telat, tidak apa-apa. Kami juga pasti telat pulang.',
      'Dari satu kampung.',
    ],
  },
  // Terbuka sesudah enam surat lain sampai; isinya ditulis pemain.
  { id: 'kosong', amplop: '', ke: 'pembuat-lentera', keNama: 'Orang berikutnya yang turun dari kereta', siap: true },
];

const SERAH = [
  [PETUGAS, 'Di tiap amplop masih ada satu kalimat yang terbaca. Mulai dari situ saja.'],
  [PETUGAS, 'Tidak usah buru-buru. Suratnya sudah terbiasa menunggu.'],
];

export const ADEGAN = {
  pembuka: [
    [PETUGAS, 'Eh, sebentar. Kamu baru turun, ya?'],
    [PETUGAS, 'Tas ini ikut kereta pertama. Bolak-balik terus, tidak pernah ada yang mengambil.'],
    [PETUGAS, 'Isinya surat. Kena hujan sekali, alamatnya luntur semua.'],
    [PETUGAS, 'Saya tidak bisa meninggalkan peron. Kamu jalan ke kota, kan?'],
    {
      pilih: [
        ['Biar aku antar.', SERAH],
        ['Aku baru sampai, belum kenal siapa-siapa.', [[PETUGAS, 'Nah, justru itu. Ini cara paling cepat untuk kenal.'], ...SERAH]],
      ],
    },
  ],
  petugasTamat: [[PETUGAS, 'Tasnya sudah pulang, ya? Bagus. Sekarang saya yang kesepian.']],
  penutup: [
    { tirai: true },
    [NENEK, 'Bangkunya saya bawa ke sini. Sekali ini saja.'],
    [SATE, 'Yang gosong punya saya. Jangan diambil.'],
    [CERITA, 'Jadi begini ceritanya, waktu itu—'],
    [DENGAR, 'Bukan begitu ceritanya.'],
    [PENIMBA, 'Sst. Dengar. Dentingnya sampai ke sini.', 'lonceng'],
    [PENJUAL, 'Labelnya siapa yang menulis? Tulisannya bagus.'],
    [PENYAPU, 'Daunnya jatuh ke meja. Biar saja. Besok saya sapu.'],
    [PEMBUAT, 'Surat terakhir sudah diantar. Terlambat sekali.'],
    [PEMBUAT, 'Tapi semuanya sampai.'],
    { geser: true },
    [NENEK, 'Kenapa masih berdiri? Itu kursimu.'],
    { pilih: [['Duduk.', [{ akhir: true }]]] },
  ],
  petugas: [[PETUGAS, 'Masih ada yang belum sampai? Santai saja. Kereta juga sering telat.']],
  daun: [
    [PENYAPU, 'Surat? Buat saya?'],
    [PENYAPU, 'Coba lihat. “Merapikan daun, padahal tahu besok jatuh lagi.” Ya, ini saya.'],
    { surat: 'daun' },
    [PENYAPU, 'Jam lima pagi. Saya kira waktu itu semua orang masih tidur.'],
    [PENYAPU, 'Kamu mau mengantar yang lain juga? Dengar, ya. Petunjuknya bukan nama, tapi kebiasaan.'],
    [PENYAPU, 'Jadi jangan cari orangnya. Cari apa yang dia lakukan tiap hari.'],
  ],
  kacamata: [
    [NENEK, 'Wah, amplopnya. Saya kenal lipatannya, tapi hurufnya kecil sekali.'],
    [NENEK, 'Kacamata saya di rumah. Di atas meja, atau di dekat radio, atau di dalam kaleng biskuit.'],
    [NENEK, 'Tolong ambilkan, ya. Pintunya tidak dikunci. Di sini tidak ada yang perlu dikunci.'],
  ],
  kacamataMalam: [
    [NENEK, 'Masuk, masuk. Malam-malam begini kok masih mengantar.'],
    [NENEK, 'Hurufnya kecil sekali. Tolong carikan kacamata saya dulu. Pasti masih di ruangan ini.'],
  ],
  kacamataLagi: [[NENEK, 'Belum ketemu? Coba di atas meja. Atau dekat radio. Atau di kaleng biskuit.']],
  bangku: [
    [NENEK, 'Di pot? Pantas. Tadi pagi saya periksa ada kutunya atau tidak.'],
    [NENEK, 'Aduh, tetap kecil. Kamu saja yang baca, ya. Pelan-pelan.'],
    { surat: 'bangku' },
    [NENEK, 'Yang gambarnya paling jelek itu sekarang jualan sate.'],
    [NENEK, 'Tiap pagi lewat depan saya, menunduk. Saya kira punya utang.'],
    [NENEK, 'Besok saya sapa duluan.'],
  ],
  sobek: [
    [CERITA, 'Sobek! Sini, saya pegang yang kiri. Kamu yang kanan.'],
    [DENGAR, 'Kenapa saya selalu yang kanan?'],
    [CERITA, 'Karena kamu selalu duduk di kanan.'],
    [DENGAR, 'Itu karena kamu duluan duduk di kiri.'],
    [CERITA, 'Tolong, ya. Ada lem di laci rumah kami. Sekalian lihat fotonya, biar kamu tahu siapa yang benar.'],
  ],
  sobekLagi: [
    [CERITA, 'Lemnya di laci rumah kami. Laci yang di tengah.'],
    [DENGAR, 'Tumben benar.'],
  ],
  sebelah: [
    { sambung: true },
    { surat: 'sebelah' },
    [CERITA, 'Kamu lihat fotonya? Aku yang di kiri. Dari dulu aku yang bercerita.'],
    [DENGAR, 'Dan dari dulu ceritanya itu-itu juga.'],
    [CERITA, 'Terus kenapa masih didengar?'],
    [DENGAR, 'Akhirnya selalu kamu ganti sedikit. Aku penasaran.'],
  ],
  lengket: [
    [PENJUAL, 'Kelihatan sekali ya baunya, sampai ke amplop.'],
    [PENJUAL, 'Sebentar, tangan saya lengket. Kalau saya pegang, suratnya ikut jadi selai.'],
    [PENJUAL, 'Begini saja. Bantu saya masak satu panci, nanti kita baca sama-sama.'],
    [PENJUAL, 'Petik tiga aprikot di taman timur. Pilih yang lepas sendiri waktu disentuh.'],
  ],
  lengketLagi: [[PENJUAL, 'Tiga aprikot dari taman timur. Pilih yang lepas sendiri waktu disentuh.']],
  keDapur: [[PENJUAL, 'Nah, itu warnanya. Pancinya di dapur saya, di kampung. Masuk saja, saya menyusul.']],
  selai: [
    { aduk: true },
    [PENJUAL, 'Sekarang tangan saya bersih. Mana suratnya?'],
    { surat: 'selai' },
    [PENJUAL, 'Oh. Dia.'],
    [PENJUAL, 'Stoples pertama yang hari ini, buat dia. Tolong tulis labelnya. Cuacanya apa hari ini?'],
    { pilih: LABEL.map((t) => [t, []]) },
  ],
  sumur: [
    ...BUKA_SUMUR,
    [PENIMBA, 'Saya tidak bisa meninggalkan sumur lama-lama. Kamu mau melihatnya untuk saya? Pantai timur laut.'],
    [PENIMBA, 'Tidak usah dibawa ke sini. Ceritakan saja.'],
  ],
  // Loncengnya sudah pernah ditemukan waktu menjelajah: langsung bercerita.
  sumurSudah: [...BUKA_SUMUR, [PENIMBA, 'Kamu sudah pernah ke sana? Ceritakan, ceritakan.'], CERITAKAN],
  sumurLagi: [[PENIMBA, 'Pantai timur laut. Pelan-pelan saja, loncengnya tidak ke mana-mana.']],
  sumurCerita: [[PENIMBA, 'Sudah dari sana? Ceritakan, ceritakan.'], CERITAKAN],
  lonceng: [{ lonceng: true }],
  ketuk: [
    [SUARA, 'Kalau mau pesan lentera, taruh saja kertasnya di bawah pintu.'],
    {
      pilih: [
        [
          'Aku mengantar surat.',
          [
            [SUARA, 'Surat?'],
            [SUARA, 'Tasnya. Tasnya yang bagaimana?'],
            { pilih: [['Kulit, talinya disambung tali rami.', []]] },
          ],
        ],
      ],
    },
  ],
  kosong: [
    [PEMBUAT, 'Yang itu memang kosong. Setiap berangkat saya bawa satu.'],
    [PEMBUAT, 'Selalu ada orang yang baru datang, dan belum ada yang bisa menulis untuknya. Belum ada yang kenal.'],
    [PEMBUAT, 'Jadi biasanya saya minta orang yang datang sebelum dia untuk menulis.'],
    [PEMBUAT, 'Kali ini, kamu.'],
    { tulis: true },
  ],
  lentera: [
    [PEMBUAT, 'Tali rami itu saya yang menyambung.'],
    [PEMBUAT, 'Dulu saya yang mengantar surat di kota ini. Malam terakhir, semua orang menulis untuk tetangganya.'],
    [PEMBUAT, 'Ada satu orang yang lama sekali menulisnya. Saya tunggu. Keretanya tidak.'],
    [PEMBUAT, 'Tasnya berangkat, saya tidak. Waktu akhirnya saya pulang, saya tidak berani mengaku.'],
    [PEMBUAT, 'Jadi saya nyalakan lampu mereka saja, tiap malam.'],
    [PEMBUAT, 'Kalau suratnya tidak sampai, setidaknya jalannya terang.'],
    {
      pilih: [
        [
          'Suratnya sudah sampai. Tinggal punyamu.',
          [
            [PEMBUAT, 'Punya saya? Tidak mungkin. Saya yang mengumpulkan semuanya. Tidak ada yang untuk saya.'],
            { surat: 'lentera' },
            [PEMBUAT, 'Ini tulisan semuanya. Yang miring ini pasti anak sate.'],
            [PEMBUAT, 'Mereka sudah tahu bakal telat.'],
            [PEMBUAT, 'Tolong bantu saya satu hal. Rumah yang paling gelap di jalan ini, rumah saya sendiri.'],
            [PEMBUAT, 'Pilih kertasnya. Saya pasangkan di depan.'],
            { rangkai: true },
          ],
        ],
      ],
    },
  ],
};

/** Tulisan saat kamera naik di atas kampung. */
export const AKHIR = ['Tas pos sekarang digantung di stasiun.', 'Kalau kamu lewat, isinya selalu satu amplop.'];
/** Layar menulis surat ketujuh. */
export const TULIS = {
  judul: 'Untuk orang berikutnya yang turun dari kereta',
  contoh: ['Selamat datang. Jalan pelan-pelan saja.', 'Mulai dari yang menyapu halaman.', 'Bangkunya masih ada yang kosong.'],
  masuk: 'Masukkan ke amplop',
  nanti: 'Nanti dulu',
  ket: 'Surat ini disimpan di perangkatmu saja.',
  // Diucapkan pembuat lentera bila amplopnya dibiarkan kosong.
  kosong: [PEMBUAT, 'Tidak apa-apa. Amplop kosong juga surat. Artinya, "Isi sendiri, ya."'],
};
/** Kalimat tambahan warga sesudah suratnya sampai: surat → { warga: kalimat }. */
export const SESUDAH = {
  daun: { 'kampung-sapu': 'Yang di bawah pohon itu jangan diinjak. Itu bukan lupa.' },
  bangku: {
    'kota-bangku': 'Saya hafal mukamu. Kamu yang bacanya pelan dan jelas itu.',
    'jual-sate': 'Beliau tadi menyapa saya duluan. Satenya sampai gosong satu.',
  },
  sebelah: { 'kampung-obrol-a': 'Kemarin kami coba tukar tempat. Bertahan dua menit.' },
  selai: { 'jual-selai': 'Orangnya sudah datang ambil stoples. Lupa bayar lagi. Syukurlah.' },
  sumur: { 'kota-sumur': 'Dua belas tarikan, dan satu denting. Sekarang hitungannya lengkap.' },
  lentera: { 'pembuat-lentera': 'Tadi ada yang mengetuk, bilang terima kasih. Saya sampai lupa cara menjawabnya.' },
};

/** Benda yang bisa dilihat di Rumah Nenek. */
export const BENDA_NENEK = {
  meja: { ajak: 'Lihat meja', kata: 'Dua cangkir. Yang satu masih kosong, tapi sudah dilap.', sesudah: 'Dua cangkir. Sekarang dua-duanya terisi.' },
  radio: { ajak: 'Dengarkan radio', kata: 'Masih menyala pelan. Siarannya cuma laporan cuaca.' },
  kaleng: { ajak: 'Buka kaleng biskuit', kata: 'Isinya benang, kancing, dan gunting. Tentu saja bukan biskuit.' },
  gambar: { ajak: 'Lihat gambar-gambar', kata: 'Gambar Gerbang, dari banyak tangan. Di semuanya ada titik kecil di bangku.' },
  jahit: { ajak: 'Lihat mesin jahit', kata: 'Bajunya belum selesai. Kancingnya pasti yang ada di kaleng biskuit.' },
  pot: { ajak: 'Lihat tanaman', kata: 'Kacamatanya ada di pot, menggantung di daun. Mungkin tanamannya mau membaca juga.', belum: 'Ada kacamata menggantung di daun. Pemiliknya pasti sedang mencari.', sesudah: 'Daunnya baru disiram. Potnya sudah tidak memegang apa-apa.' },
};

/** Benda yang bisa dilihat di Rumah Dua Tetangga. */
export const BENDA_TETANGGA = {
  kiri: { ajak: 'Lihat jam dinding', kata: 'Tiga jam dinding. Tidak ada yang jamnya sama.' },
  kanan: { ajak: 'Lihat jam meja', kata: 'Satu jam meja. Tepat.' },
  karpet: { ajak: 'Lihat karpet', kata: 'Bekas dua kursi, berdekatan. Karpetnya sudah menyerah membentuk lekuk.' },
  foto: { ajak: 'Lihat foto', kata: 'Dua anak kecil di bangku kampung. Yang di kiri sedang bercerita. Yang di kanan sedang tertawa.' },
  laci: { ajak: 'Buka laci', kata: 'Lem kertas, hampir habis. Di tutupnya tertulis “PUNYA KITA”, dua katanya beda tulisan.', kosong: 'Tinggal karet gelang, dan kunci yang tidak ada gemboknya.' },
};

/** Kabar tiap aprikot yang dipetik. */
export const PETIK = ['Satu. Langsung lepas.', 'Dua. Ini agak malu-malu.', 'Tiga. Cukup untuk satu panci kecil.'];
/** Kata warga tentang rumah gelap, sesudah tiga surat sampai dan sebelum lenteranya menyala. */
export const PETUNJUK = {
  'kota-sapu': 'Lentera di jalan ini selalu diisi minyak tiap malam. Saya tidak pernah lihat siapa orangnya.',
  'jual-dango': 'Rumah gelap di jalan barat itu? Ada orangnya. Dangonya saya taruh di depan pintu, paginya tinggal tusuk.',
};
/** Benda yang bisa dilihat di Bengkel Lentera. */
export const BENDA_BENGKEL = {
  kerangka: { ajak: 'Lihat kerangka bambu', kata: 'Semuanya sudah jadi, tinggal dinyalakan.', sesudah: 'Yang ini untuk pesanan berikutnya. Sudah ada kertas di bawah pintu.' },
  kertas: { ajak: 'Lihat tumpukan kertas', kata: 'Merah, krem, biru muda. Yang oranye paling tipis tumpukannya.' },
  topi: { ajak: 'Lihat topi di paku', kata: 'Topi pengantar surat. Bersih, seperti dipakai kemarin.' },
  jendela: { ajak: 'Intip celah jendela', kata: 'Dari celahnya kelihatan jalan menuju stasiun.' },
};
/** Yang terlihat di pantai, menurut banyaknya lonceng yang sudah disentuh (0–5). */
export const DENTING = [
  'Lima lonceng, satu tali. Sentuh pelan-pelan.',
  'Yang satu ini masih nyaring.',
  'Talinya sudah tua. Simpulnya masih rapi.',
  'Bunyinya kecil, tapi selalu ada yang menyusul.',
  'Kabutnya mulai naik. Ada atap di kejauhan.',
  'Dari sini kotanya kelihatan. Sumurnya di balik pohon besar itu.',
];
/** Kata penjual selai selama panci diaduk. */
export const ADUK = {
  cepat: 'Pelan. Ini selai, bukan lomba.',
  bagus: 'Nah, begitu. Dengar bunyinya? Kalau sudah meletup kecil-kecil, dia sudah mau.',
};
/** Benda yang bisa dilihat di Dapur Selai. */
export const BENDA_DAPUR = {
  panci: { ajak: 'Lihat panci', kata: 'Pancinya masih kosong. Tungkunya sudah menyala duluan.', sesudah: 'Masih meletup pelan. Sendoknya dibiarkan bekerja sendiri.' },
  stoples: { ajak: 'Lihat rak stoples', kata: 'Labelnya bukan tanggal, tapi cuaca. “Mendung sedikit.” “Terang sekali.” “Hujan, tapi enak.”' },
  jendela: { ajak: 'Lihat ke jendela', kata: 'Dari sini kelihatan siapa saja yang lewat. Mungkin itu sebabnya pancinya di sini.' },
  resep: { ajak: 'Baca buku resep', kata: 'Halamannya kosong semua kecuali satu: “Tunggu.”' },
};
