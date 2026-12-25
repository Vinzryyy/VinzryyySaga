/**
 * The superstitions: one a day at the omikuji table (lib/omikuji.js), and one
 * a month on the paper for 2027 (data/omikujiTahun.js). What happens, who
 * says what about it, and how it ends: [badly, so-so, well]. The rank of the
 * day's paper decides which, or how far that month's blossom is open.
 *
 * DRAFT COPY by Claude for the site owner to read and edit. The beliefs are
 * real and well known: "dulu" from Indonesia, "jepang" from Japan, "orang"
 * from all over. The three "wota" ones are the fans' own joke, made up here.
 * The endings are Arme's, never Eli's. Nothing about death, faith or romance.
 *
 * Each has a ceramic figure: assets/omikuji/omen/<id>.webp on paper, and
 * assets/omikuji/figure/<id>.webp in the light of the table and the shelf.
 */

/** Who says so. */
export const SAYERS = { dulu: 'Kata orang dulu', jepang: 'Kata orang Jepang', orang: 'Kata orang', wota: 'Kata wota' };

export const OMENS = {
  butterfly: {
    name: 'Kupu-kupu masuk rumah', by: 'dulu', says: 'bakal ada tamu',
    ends: ['Tamunya cuma numpang ngecas.', 'Tamunya nanya password wifi.', 'Tamunya bawa martabak.'],
  },
  gecko: {
    name: 'Kejatuhan cicak', by: 'dulu', says: 'bakal kena sial',
    ends: ['Keramas dulu, baru cerita.', 'Sialnya cuma lima detik.', 'Yang kaget cicaknya. Kamu aman.'],
  },
  cat: {
    name: 'Kucing hitam lewat', by: 'orang', says: 'itu pertanda sial',
    ends: ['Dia duduk di kursimu. Relakan.', 'Dia ada urusan lain. Santai.', 'Dia mampir, minta dielus.'],
  },
  rabbit: {
    name: 'Kuping berdenging', by: 'dulu', says: 'ada yang ngomongin kamu',
    ends: ['Itu alarm. Bangun.', 'Itu grup chat, sudah 999+.', 'Kamu lagi dipuji di grup sebelah.'],
  },
  palm: {
    name: 'Telapak tangan gatal', by: 'dulu', says: 'mau dapat uang',
    ends: ['Itu nyamuk.', 'Dapat kembalian. Dua ribu.', 'Ada uang di saku jaket lama.'],
  },
  lash: {
    name: 'Bulu mata jatuh', by: 'dulu', says: 'ada yang kangen',
    ends: ['Yang kangen cucian piring.', 'Yang kangen kurir paket.', 'Teman lama ngajak ketemu.'],
  },
  umbrella: {
    name: 'Buka payung di dalam rumah', by: 'orang', says: 'itu bawa sial',
    ends: ['Pas hujan, payungnya ketinggalan.', 'Vasnya goyang, tapi selamat.', 'Begitu keluar, hujan. Kamu siap.'],
  },
  clippers: {
    name: 'Potong kuku malam-malam', by: 'dulu', says: 'itu pamali',
    ends: ['Satu kuku hilang. Keinjak besok.', 'Nyalain lampu dulu, ya.', 'Rapi. Siap buat dadah-dadah.'],
  },
  pillow: {
    name: 'Duduk di atas bantal', by: 'dulu', says: 'nanti bisulan',
    ends: ['Disuruh berdiri sama Ibu.', 'Kamu aman, bantalnya kempes.', 'Empuk. Nggak kenapa-kenapa.'],
  },
  rice: {
    name: 'Makan nggak habis', by: 'dulu', says: 'nasinya nangis',
    ends: ['Nasinya nangis. Arme ikut.', 'Sisa tiga butir. Dikit lagi.', 'Kamu nambah. Nasinya terharu.'],
  },
  rooster: {
    name: 'Bangun kesiangan', by: 'dulu', says: 'rezekinya dipatok ayam',
    ends: ['Ayamnya sudah kenyang.', 'Disisain separuh sama ayamnya.', 'Ayamnya juga kesiangan.'],
  },
  whistle: {
    name: 'Bersiul malam-malam', by: 'dulu', says: 'nanti ada yang datang',
    ends: ['Yang datang satpam.', 'Yang datang tetangga, ikut nyanyi.', 'Yang datang abang nasi goreng.'],
  },
  chili: {
    name: 'Cabai dan bawang ditusuk lidi', by: 'dulu', says: 'hujannya nggak jadi',
    ends: ['Hujan. Cabainya jadi sambal.', 'Gerimis. Cabainya kurang pedas.', 'Cerah sampai acara selesai.'],
  },
  star: {
    name: 'Lihat bintang jatuh', by: 'orang', says: 'cepat bikin permintaan',
    ends: ['Itu pesawat.', 'Baru bilang ‘semoga’, sudah lewat.', 'Sempat minta dua.'],
  },
  frog: {
    name: 'Simpan katak kecil di tas', by: 'jepang', says: 'biar pulang selamat',
    ends: ['Muter tiga kali dulu, baru sampai.', 'Selamat, tapi sandalnya ketuker.', 'Selamat, dan dapat tempat duduk.'],
  },
  tea: {
    name: 'Batang teh berdiri di cangkir', by: 'jepang', says: 'harimu bakal mujur',
    ends: ['Itu ampas.', 'Miring sedikit. Masih dihitung.', 'Tegak! Foto dulu, baru minum.'],
  },
  clover: {
    name: 'Nemu semanggi daun empat', by: 'orang', says: 'bakal mujur',
    ends: ['Itu kemangi. Cocok buat pecel lele.', 'Daunnya tiga setengah. Sah.', 'Nemu dua. Satu buat temanmu.'],
  },
  bird: {
    name: 'Kejatuhan kotoran burung', by: 'orang', says: 'malah mujur',
    ends: ['Mujur, kamu bawa tisu.', 'Kena topi, bukan rambut.', 'Meleset. Mujurnya dua kali.'],
  },
  sandal: {
    name: 'Lempar sandal ke atas', by: 'jepang', says: 'kalau jatuhnya tegak, besok cerah',
    ends: ['Nyangkut di genteng.', 'Miring. Mendung, tetap berangkat.', 'Tegak. Besok cerah!'],
  },
  coin: {
    name: 'Nemu koin di jalan', by: 'orang', says: 'mujur seharian',
    ends: ['Itu tutup botol.', 'Lima ratus. Disimpan, ya.', 'Dua koin. Pas buat parkir.'],
  },
  thirteen: {
    name: 'Ketemu angka 13', by: 'orang', says: 'itu angka sial',
    ends: ['Lantai 13, lift-nya mati.', 'Kursi 13. Pemandangannya oke.', 'Antrean 13, dipanggil duluan.'],
  },
  cow: {
    name: 'Habis makan langsung rebahan', by: 'jepang', says: 'nanti jadi sapi',
    ends: ['Jadinya masuk angin.', 'Baru sampai tahap menguap.', 'Sapi yang tidurnya nyenyak.'],
  },
  broom: {
    name: 'Nyapu malam-malam', by: 'dulu', says: 'rezekinya ikut kesapu',
    ends: ['Nemu kecoak. Kecoaknya terbang.', 'Nemu earphone. Sebelah doang.', 'Yang kesapu debu. Kamarmu wangi.'],
  },
  song: {
    name: 'Nunggu satu lagu kesukaan', by: 'wota', says: 'malah nggak dibawain',
    ends: ['Dibawain pas kamu ke toilet.', 'Yang dibawain kesukaan temanmu.', 'Dibawain pas encore!'],
  },
  ticket: {
    name: 'Bilang “nonton sekali aja”', by: 'wota', says: 'nanti keterusan',
    ends: ['Dompetmu sudah tahu duluan.', 'Sekali seminggu maksudnya.', 'Keterusan senangnya.'],
  },
  socks: {
    name: 'Pakai kaus kaki yang sama', by: 'wota', says: 'biar nontonnya lancar',
    ends: ['Sudah bolong di jempol.', 'Kiri sama kanan beda warna.', 'Lancar. Kakinya juga hangat.'],
  },
  teru: {
    name: 'Gantung teru-teru bozu', by: 'jepang', says: 'besoknya cerah',
    ends: ['Hujan. Dia yang kehujanan.', 'Mendung, tapi dia sudah usaha.', 'Cerah. Dia minta dipajang terus.'],
  },
  mirror: {
    name: 'Cermin pecah', by: 'orang', says: 'sial tujuh tahun',
    ends: ['Kakimu aman. Cerminnya nggak.', 'Cuma retak. Selfie jadi dua.', 'Ditawar, jadi tujuh detik.'],
  },
  fox: {
    name: 'Hujan tapi cerah', by: 'jepang', says: 'ada rubah lagi nikahan',
    ends: ['Kamu kehujanan, nggak diundang.', 'Kamu cuma lewat depan tendanya.', 'Kamu kebagian kuenya.'],
  },
  bag: {
    name: 'Naruh tas di lantai', by: 'orang', says: 'nanti uangnya kabur',
    ends: ['Uangnya sudah kabur duluan.', 'Kaburnya cuma ke warung sebelah.', 'Uangnya betah di dalam.'],
  },
};

/**
 * Which one comes to the daily table, from the launch day on, then all over
 * again: everyone gets the same one on the same day. The first round is laid
 * out by the calendar: a favourite song on 28 December (a show day), a wish
 * on New Year's Eve, a lucky cup of tea on 1 January, sleeping in the day
 * after, thirteen on the 13th.
 */
export const OMEN_DAYS = [
  'rabbit', 'coin', 'fox', 'socks', 'bird', 'clippers', 'teru', 'bag', 'butterfly', 'gecko',
  'umbrella', 'song', 'cat', 'palm', 'star', 'tea', 'rooster', 'cow', 'clover', 'whistle',
  'chili', 'pillow', 'frog', 'ticket', 'lash', 'rice', 'mirror', 'thirteen', 'broom', 'sandal',
];

/** The black cat on the 2027 table: when it comes by, when you are back from reading, and one more for every stroke. */
export const CAT_LINES = {
  comes: { t: 'Kucing hitam lewat' },
  stays: { t: 'Dia masih di sini' },
  taps: ['Katanya, kamu yang lewat', 'Dia cuma bawa lonceng', 'Elus lagi, dia nggak keberatan', 'Sudah, nanti dia ketagihan'].map((t) => ({ t })),
};

/** These three tell tomorrow's weather: one is enough on a paper. */
export const WEATHER = ['chili', 'sandal', 'teru'];
