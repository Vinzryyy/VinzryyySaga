/* Isi tiap bagian Wrapped: kalimat, warna air, dan letak kamera. Angkanya dihitung dari data (lib/wrapped2026.js), bukan ditulis di sini. */
import { ACARA_SAMPAI, RUMAH } from '../../data/perjalanan2026.js';
import { isiSinggah, rentang } from '../../lib/perjalanan.js';
import { jamLive as hitungJam } from '../../lib/wrapped2026.js';
import { DUYUNG_Y, KERANG_X, KOPER_X, WARNA, WARNA_LAIN } from './tetapan.js';

export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const KUNCI = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];

export const angka = (n) => n.toLocaleString('id-ID');
export const tanggal = (t, denganTahun = true) => {
  const [y, m, d] = t.split('-');
  return `${+d} ${BULAN[m - 1]}${denganTahun ? ` ${y}` : ''}`;
};
/** '2026-07-24' → '24 Jul' */
export const pendek = (t) => tanggal(t, false).replace(/ (\S{3})\S*/, ' $1');
export const pukul = (jam) => `jam ${jam.replace(':', '.')}`;
export const lamanya = (menit) => {
  if (menit == null) return 'Lamanya tidak tercatat';
  const j = Math.floor(menit / 60);
  const m = menit % 60;
  return [j && `${j} jam`, (m || !j) && `${m} menit`].filter(Boolean).join(' ');
};

/** Catatan di keterangan sisik. */
const CATATAN = {
  '2026-01-08': 'Show pertama di 2026',
  '2026-02-08': 'Center di unit song Usotsuki na Dachou',
  '2026-02-15': 'Show ulang tahun Freya',
  '2026-02-16': 'Show ulang tahun Trisha',
  '2026-03-28': 'Show ulang tahun Olla',
  '2026-04-04': 'Show ulang tahun Indah',
  '2026-04-10': 'Show pertama di Team Dream',
  '2026-04-18': 'Hari pertama Dream Bakudan',
  '2026-06-29': 'Di Surabaya',
  '2026-06-30': 'Di Surabaya',
  '2026-07-01': 'Di Surabaya',
  '2026-07-06': 'Di Yogyakarta',
  '2026-07-07': 'Di Yogyakarta',
  '2026-07-08': 'Di Yogyakarta',
  '2026-12-03': 'Hari Eli mengumumkan kelulusan',
};
export const catatan = (show) => CATATAN[show.tgl] ?? '';
/** Show pada hari pengumuman kelulusan; sisiknya menyala di bagian malam. */
export const HARI_PENGUMUMAN = '2026-12-03';

/**
 * Lima pencapaian Eli di 2026, masing-masing dengan lagunya, di tombol 1 sampai
 * 5: single baru, lalu empat lagu REVOICE urut tanggal. Hanya lagu dari dua
 * itu yang masuk ke sini.
 * depan, angka, satuan: tulisan di layar HP; capai dan cerita: di sebelahnya.
 * cuplikan: 30 detik resmi dari Apple Music.
 * video: video resminya, diputar di pemutar YouTube dari detik `dari` sampai
 * `sampai`. Suaranya sengaja tidak diambil dari sana: rekamannya milik JKT48.
 */
export const LAGU = [
  {
    depan: 'ke-', angka: '28', satuan: 'single JKT48', capai: 'Ikut di single ke-28 JKT48', cerita: 'Rilis 24 Oktober, dan Eli ada di MV-nya.',
    judul: 'Ayo Senyumlah', tgl: '2026-10-24', muda: '#ffc9ad', tua: '#ff7a45',
    cuplikan: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/7d/d8/0b/7dd80b17-51c4-e9a5-546d-e03b24c0dc55/mzaf_10794125711375961754.plus.aac.p.m4a', tautan: 'https://music.apple.com/id/album/ayo-senyumlah/6824481936?i=6824481938', keras: 0.39, mv: 'U1BDaJkCRKQ',
  },
  {
    depan: 'ke-', angka: '400', satuan: 'show teater', capai: 'Show teater ke-400', cerita: '24 Juli, di Cara Meminum Ramune. Bulan berikutnya, lagu REVOICE pertamanya rilis.',
    judul: 'Refrain Penuh Harapan', bareng: 'Greesel, Lulu, dan Lyn', tgl: '2026-08-10', muda: '#8ff3ea', tua: '#0fc9c0', video: 'RXKk4zeYqO0', dari: 33, sampai: 65,
  },
  {
    angka: '5', satuan: 'stasiun TV', capai: 'Tampil di lima stasiun TV', cerita: 'HUT Indosiar, RCTI, GTV, dan MNCTV, lalu SCTV Awards.',
    judul: 'Bersama Kamu, Pelangi, dan Mentari', bareng: 'Cynthia dan Nachia', tgl: '2026-09-14', muda: '#ffd49b', tua: '#ff9d2e', video: 'mZVRckK7jd8', dari: 54, sampai: 86,
  },
  {
    angka: '15', satuan: 'tahun JKT48', capai: 'Konser 15 tahun JKT48', cerita: '19 Desember di Surabaya. Lagu ini dibawakan di sana, bareng semua member REVOICE.',
    judul: 'Seesaw Game Penuh Air Mata', bareng: 'Oniel, Freya, dan Lulu', tgl: '2026-10-12', muda: '#d5c4ff', tua: '#a17dff', video: 'Ga4I7zNLIGE', dari: 0, sampai: 34,
  },
  {
    angka: '4', satuan: 'lagu REVOICE', capai: 'Empat lagu di REVOICE', cerita: 'Sampai Desember, proyek vokal JKT48 ini merilis sepuluh lagu. Eli nyanyi di empat.',
    judul: 'Value Milikku Saja', bareng: 'Cynthia, Ella, Greesel, dan Lyn', tgl: '2026-11-30', muda: '#ffb3d5', tua: '#ff4f9e', video: 'rCYh6NPAGzE', dari: 16, sampai: 50,
  },
];
const yt = (id) => `[YouTube](https://www.youtube.com/watch?v=${id})`;
/** Lagunya, siapa yang bareng Eli, dan asal cuplikannya, dengan tautannya. */
export const asalLagu = (l) =>
  l.video ? `Lagunya ${l.judul}, bareng ${l.bareng}. Cuplikan dari video resmi JKT48 di ${yt(l.video)}`
    : `Lagunya ${l.judul}. Cuplikan 30 detik resmi dari [Apple Music](${l.tautan}), MV-nya di ${yt(l.mv)}`;
export const gagalLagu = (l) => `Cuplikannya gagal dimuat. Periksa internetmu, atau buka di ${l.video ? yt(l.video) : `[Apple Music](${l.tautan})`}`;

/**
 * Foto Eli yang bisa dipilih pengunjung untuk gelembung duyungnya, urut tanggal
 * mulai dari yang tampil lebih dulu. muka: letak wajahnya di foto, dari kiri atas.
 */
export const FOTO_GELEMBUNG = [
  { n: 'laut', muka: [0.5, 0.35], ket: 'Juni', lihat: 'Eli tersenyum lebar dengan baju pelaut biru, rambutnya oranye.' },
  { n: 'jafair', muka: [0.53, 0.38], ket: 'Jakarta Fair, 25 Juni', lihat: 'Eli mengedipkan mata dengan gaun kotak-kotak biru.' },
  { n: 'jul', muka: [0.51, 0.45], ket: 'meet and greet Yogyakarta, 5 Juli', lihat: 'Eli menjulurkan peace ke kamera, rambutnya pakai pita macan.' },
  { n: 'agu', muka: [0.66, 0.6], ket: 'HUT RCTI 37, 23 Agustus', lihat: 'Eli bernyanyi di panggung berwarna pink dan biru.' },
  { n: 'sep', muka: [0.56, 0.29], ket: 'Vidio Sports Festival, 27 September', lihat: 'Eli tersenyum sambil mengepalkan tangan, rompinya merah.' },
  { n: 'okt', muka: [0.53, 0.36], ket: 'HUT MNCTV 35, Oktober', lihat: 'Eli menaruh jari di dagu, gaunnya merah muda tua.' },
  { n: 'nov', muka: [0.55, 0.36], ket: 'mini tour Manado, 14 November', lihat: 'Eli bernyanyi sambil tertawa, dilihat dari samping.' },
  { n: 'sctv', muka: [0.48, 0.36], ket: 'SCTV Awards, 20 November', lihat: 'Eli bernyanyi, bajunya kotak-kotak merah dan emas.' },
  { n: 'feb', muka: [0.62, 0.56], ket: '11 Februari', lihat: 'Eli melambaikan tangan ke kamera.' },
  { n: 'mar', muka: [0.39, 0.32], ket: '5 Maret', lihat: 'Eli di panggung, rambutnya merah dan rompinya hijau berkilau.' },
  { n: 'apr', muka: [0.52, 0.36], ket: 'Belitung, 26 April', lihat: 'Eli bernyanyi sambil melambai ke penonton.' },
];

/** Stiker di koper, urut tanggal: [judul, kalimat]. Dari keterangan foto arsip dan linimasa konser di situs ini. */
export const KOPER = {
  't-belitung': ['Belitung', '26 April, di panggung Spectaphoria.'],
  belitung: ['Spectaphoria Belitung', '26 April.'],
  't-blokm': ['Ulang tahun di Blok M', '15 Juni. Enam layar di tiga pilar MRT, dan Eli datang berfoto di depannya.'],
  't-surabaya': ['Surabaya', 'Tiga show teater, 29 Juni sampai 1 Juli. Besoknya meet and greet.'],
  jogja: ['Meet and greet Yogyakarta', '5 Juli, rambutnya pakai pita macan.'],
  't-jogja': ['Yogyakarta', 'Meet and greet 5 Juli, lalu tiga show teater.'],
  't-empatratus': ['Show teater ke-400', '24 Juli, Cara Meminum Ramune.'],
  gtv: ['HUT GTV Amazing 24', '9 Oktober.'],
  mnctv: ['HUT MNCTV 35', '21 Oktober.'],
  manado: ['Mini tour Manado', '14 November, di Megamall.'],
  't-manado': ['Manado', '14 November, Ayo Senyumlah Mini Tour.'],
  sctv: ['SCTV Awards', '20 November.'],
  't-senyum': ['Konser Ayo Senyumlah', '19 Desember, di Graha UNESA. Di daftar penampilnya, nama Eli diberi tanda: terakhir.'],
  't-kosong': ['Show terakhir', 'Tempat ini disisakan.'],
};

/** Tulisan untuk satu perpindahan kota di petanya: [dari ke mana, kapan dan untuk apa]. */
export const ketRuas = ({ dari, ke, singgah: s }, nama) => [
  `${nama[dari]} ke ${nama[ke]}`,
  `${ke === RUMAH ? rentang(s.dari) : rentang(s.dari, s.sampai)}, ${isiSinggah(s)}`,
];
/** Tulisan untuk satu kota: jaraknya dari Jakarta, lalu semua yang terjadi di sana. */
export const ketKota = (k) =>
  k.id === RUMAH ? [`${k.show} show teater, ${k.acara.length} acara lain`]
    : [`${angka(k.km)} km dari Jakarta`, ...k.singgah.map((s) => `${rentang(s.dari, s.sampai)}, ${isiSinggah(s)}`)];

/**
 * Rekap tiap bulan. momen: [tanggal, kejadian]; foto: tanggal foto dan uraiannya
 * untuk pembaca layar. Kejadiannya dari log show dan arsip foto Armeniaca,
 * pengumuman JKT48, dan berita.
 */
const ceritaBulan = (lagi, terakhir) => [
  {
    judul: 'Januari dibuka enam show',
    momen: [[8, 'Show pertama 2026, Pertaruhan Cinta'], [9, 'Mulai empat show duet dengan Indah'], [10, 'Konser Raya Indosiar 31']],
    foto: ['10 Januari', 'Eli bernyanyi dengan jas biru berpita merah.'],
  },
  {
    judul: 'Februari, Eli jadi center',
    momen: [[8, 'Center di Usotsuki na Dachou'], [15, 'Show ulang tahun Freya'], [16, 'Show ulang tahun Trisha'], [21, 'Mulai show Ramadan, juga 22 dan 28 Februari']],
    foto: ['11 Februari', 'Eli melambaikan tangan ke kamera dari dekat.'],
  },
  {
    judul: 'Maret, dua kali naik teater',
    momen: [[5, 'Show Ramadan: The Challengers'], [7, 'Psychology Project bareng Team Dream'], [28, 'Show ulang tahun Olla']],
    foto: ['5 Maret', 'Eli berambut merah di panggung, bajunya hitam putih dan turquoise.'],
  },
  {
    judul: 'April, Eli masuk Team Dream',
    momen: [[1, 'Team Dream resmi jalan'], [10, 'Show pertama bareng tim barunya'], [18, 'Hari pertama Dream Bakudan'], [26, 'Spectaphoria Belitung']],
    foto: ['18 April', 'Eli mengangkat satu tangan sambil tersenyum ke samping.'],
  },
  { judul: 'Mei isinya Dream Bakudan', momen: [[10, 'Dream Bakudan, juga 21 dan 30 Mei'], [23, 'Meet and greet Love Dream Passion']] },
  {
    judul: 'Juni berangkat ke Surabaya',
    momen: [[7, 'O’Live Milk CFD di Sudirman'], [13, 'Lagu peringkat 8 dan 12 di Request Hour'], [15, 'Ulang tahun Eli, layarnya di Blok M'], [25, 'Jakarta Fair, besoknya Pesta Cinta'], [29, 'Mulai tiga show di Surabaya']],
    foto: ['25 Juni', 'Eli mengedipkan mata dengan gaun kotak-kotak biru.'],
  },
  {
    judul: 'Juli paling ramai',
    momen: [[2, 'Meet and greet Surabaya'], [5, 'Meet and greet Yogyakarta'], [6, 'Mulai tiga show di Yogyakarta'], [24, 'Show teater ke-400']],
    foto: ['5 Juli', 'Eli menjulurkan peace ke kamera, rambutnya pakai pita macan.'],
  },
  {
    judul: 'Agustus, Eli mulai REVOICE',
    momen: [[8, 'Workshop dance bareng Bae Yoon Jung'], [10, 'REVOICE: Refrain Penuh Harapan'], [15, 'BTV Semesta Berpesta'], [23, 'HUT RCTI 37'], [29, 'Dua hari berturut-turut di teater']],
    foto: ['23 Agustus', 'Eli bernyanyi dengan gaun putih di panggung berwarna pink dan biru.'],
  },
  {
    judul: 'September ramai lagi',
    momen: [[14, 'REVOICE: Bersama Kamu, Pelangi, dan Mentari'], [20, 'Syuting MV Ayo Senyumlah'], [27, 'Vidio Sports Festival']],
    foto: ['27 September', 'Eli tersenyum sambil mengepalkan tangan, rompinya merah.'],
  },
  {
    judul: 'Oktober, dua kali di TV',
    momen: [[9, 'HUT GTV Amazing 24'], [12, 'REVOICE: Seesaw Game Penuh Air Mata'], [21, 'HUT MNCTV 35'], [24, 'Single Ayo Senyumlah rilis']],
    foto: ['21 Oktober', 'Eli mengedipkan satu mata, kacamata hitamnya di atas kepala.'],
  },
  {
    judul: 'November ke Manado dan Bali',
    momen: [[5, 'YouTube Music Night'], [14, 'Mini tour Manado'], [20, 'SCTV Awards'], [27, 'Moshi Moshi Fest, besoknya Healix di Bali'], [30, 'REVOICE: Value Milikku Saja']],
    foto: ['14 November', 'Eli bernyanyi sambil tertawa di panggung Manado.'],
  },
  {
    judul: lagi ? 'Desember belum selesai' : 'Desember menutup tahun ini',
    momen: [
      [3, 'Eli mengumumkan kelulusannya'],
      [19, 'Konser 15 tahun JKT48 di Surabaya'],
      lagi
        ? [+lagi.tgl.slice(8), `${lagi.setlist}${lagi.jam ? `, ${pukul(lagi.jam)}` : ''}`]
        : [+terakhir.tgl.slice(8), `${terakhir.setlist}, show terakhir tahun ini`],
    ],
  },
];

/** Jam sahur selama Ramadan 2026 (19 Februari sampai 20 Maret): live yang dimulai jam 1 sampai sebelum jam 5 pagi. */
const jamSahur = ({ tgl, jam }) => tgl >= '2026-02-19' && tgl <= '2026-03-20' && jam >= '01:00' && jam < '05:00';

/** Data dari lib/wrapped2026.js → semua yang ditampilkan. */
export const buatIsi = (data) => {
  const { lagi, semua, perjalanan, obrolan: { budhe, malam, live: jumlahRekaman } } = data;
  const show = data.show.map((s) => ({ ...s, warna: WARNA[s.setlist] ?? WARNA_LAIN, b: +s.tgl.slice(5, 7) - 1 }));
  const n = show.length;
  const peringkat = Object.keys(WARNA)
    .map((nama) => [nama, show.filter((s) => s.setlist === nama).length, WARNA[nama]])
    .sort((a, b) => b[1] - a[1]);
  const ramadan = show.filter((s) => s.no < 0).length;
  const plusRamadan = ramadan ? `, termasuk ${ramadan} show Ramadan` : '';
  const perBulan = BULAN.map((_, i) => show.filter((s) => s.b === i));
  const cerita = ceritaBulan(lagi, show[n - 1]);

  const kotaTerjauh = perjalanan.kota.reduce((a, k) => (k.km > a.km ? k : a));

  const terlama = data.live.reduce((a, x) => ((x.lama ?? 0) > (a.lama ?? 0) ? x : a));
  const live = data.live.map((x) => ({ ...x, hitam: jamSahur(x), emas: x === terlama }));
  const jamLive = hitungJam(live);
  const sumberLive = `Live dari catatan [JKT48 Live](${data.liveSumber})${data.liveTambahan ? ' dan [Rekap Live](/rekap-live)' : ''} sampai ${tanggal(data.liveSampai, false)}`;

  /*
   * musik: musik latarnya (musik.js); duyung: foto Eli di gelembung duyungnya, dengan laut: warna airnya [atas,
   * tengah, dasar, matahari], pirus: seberapa toska pantulannya, surya: letak
   * mataharinya, dalam: seberapa gelap air di belakang tulisannya; f: foto Eli yang keluar; air: [muda, tua]; lewat: warna di tengah jalan ke
   * bagian berikutnya; lcd: warna layar HP; buka: bukaan HP dalam derajat;
   * samudra: petanya punya kamera sendiri (samudra.js), jadi tanpa pc dan hp;
   * kecil: tulisan di layar kecilnya; pc dan hp: { kotak: ukuran yang harus
   * muat, t: titik yang dilihat, az dan el: arah kamera, putar: putaran HP }.
   */
  const babak = [
    {
      musik: 'laut', duyung: 'laut', judul: ['eli 2026', 'wrapPed'], tombol: 'Mulai dengan musik', tanpa: 'Tanpa musik', kredit: 'Foto Armeniaca, Juni 2026',
      laut: { warna: ['#5fdbda', '#0a7596', '#042a50', '#fffbe8'], pirus: 0, surya: [0.42, 0.74], dalam: 0.42 },
      lihat: 'Eli tersenyum lebar di dalam gelembung yang memakai ekor duyung turquoise. Rambutnya oranye panjang, bajunya biru dengan kerah pelaut.',
      t: `“Yaallah kapan aku jadi mermaid???” tulis [Eli di X tahun 2023](https://x.com/H_EliJKT48/status/1712098381336867172). Sekarang ekornya sudah ada: ${semua.length} sisik, satu untuk tiap show teater.`,
      air: ['#a4f5ee', '#2cc6cc'], pasir: '#ffc6dc', gelap: '#c58fbe', buka: 0, kecil: [String(n), 'show'],
      pc: { kotak: [13.6, 14.6], t: [1.7, DUYUNG_Y - 2.4, 0], az: 0, el: 2, putar: 5 },
      hp: { kotak: [12.3, 14.3], t: [1.25, DUYUNG_Y - 2.4, 0], az: 0, el: 2, putar: 3 },
    },
    {
      musik: 'panggung', sisik: 1, hitungMaju: 1, h: `${n} kali naik panggung teater`, tombol: 'Lanjut',
      t: `Paling banyak sejak 2021${plusRamadan}. Satu kerang satu show, sentuh untuk lihat tanggalnya.`,
      rata: `Paling banyak sejak 2021${plusRamadan}.`,
      air: ['#ffd9ea', '#ff9ccb'], pasir: '#ffc0da', gelap: '#c58fbe', buka: 0, kecil: [String(n), 'show'],
      pc: { kotak: [9.6, 14.6], t: [0.55, 1.2, 5.45], az: 0, el: 64, putar: 7 },
      hp: { kotak: [7.6, 13.4], t: [0, 1.2, 5.75], az: 0, el: 67, putar: 0 },
    },
    {
      musik: 'setlist', setlist: 1, h: `${peringkat[0][0]} paling sering`, tombol: 'Lanjut',
      t: `${peringkat[0][1]} dari ${n} show, padahal baru mulai 18 April.`,
      air: ['#e6d9ff', '#b294ff'], pasir: '#c9f3ee', gelap: '#8fa6cf', buka: 107, rendah: 1, kecil: [String(n), 'show'],
      pc: { kotak: [8.2, 13.0], t: [0.1, 6.5, -0.6], az: 2, el: 12, putar: -7 },
      hp: { kotak: [6.0, 10.1], t: [0, 6.1, -1.4], az: 0, el: 14, putar: 0 },
    },
    {
      musik: 'dering', bulan: 1, h: cerita[6].judul, tombol: 'Lanjut', kredit: ' ',
      air: ['#c9fff8', '#45d6d2'], pasir: '#ffe0b8', gelap: '#c99a8f', buka: 107, rendah: 1, kecil: ['8', 'Juli'],
      pc: { kotak: [8.4, 14.7], t: [0.2, 4.65, 1.9], az: -2, el: 33, putar: 7 },
      hp: { kotak: [6.0, 10.1], t: [0, 6.1, -1.4], az: 0, el: 15, putar: 0 },
    },
    {
      musik: 'kota', f: 'ungu', kota: 1, h: 'Enam show di luar Jakarta dalam 10 hari', tombol: 'Lanjut', kredit: 'Foto Armeniaca, Surabaya, 30 Juni 2026',
      lihat: 'Eli memegang mikrofon, bajunya ungu dengan atasan krem, di panggung Surabaya.',
      t: 'Tiga di Surabaya, tiga di Yogyakarta. Tahun ini Eli juga tampil di Belitung, Manado, dan Bali.',
      air: ['#ffeccb', '#ffad6b'], lewat: ['#ffdff0', '#e2a4ee'], pasir: '#ffcfe0', gelap: '#cf8f9f', lcd: ['#fff1d6', '#ffb877'], buka: 107, kecil: ['6', 'show'],
      pc: { kotak: [12.2, 13.9], t: [0, 6.35, 0.4], az: 2, el: 8, putar: -4 },
      hp: { kotak: [9.5, 15.4], t: [0, 5.75, 0.4], az: 0, el: 6, putar: 0 },
    },
    {
      musik: 'samudra', samudra: 1, h: `Kalau berenang, ${angka(perjalanan.km)} km`, tombol: 'Lanjut', kredit: `Acara menurut catatan Armeniaca sampai ${tanggal(ACARA_SAMPAI)}, daftarnya di [Rekap 2026](/rekap-2026)`,
      laut: { warna: ['#a8e6ee', '#1688a8', '#063a63', '#fff6df'], pirus: 0.15, surya: [-0.4, 0.74], dalam: 0.86 },
      t: `Itu jarak lurus antarkota, urut tanggal Eli tampil. Paling jauh ${kotaTerjauh.nama}, ${angka(kotaTerjauh.km)} km dari Jakarta.`,
      air: ['#9fe9ee', '#1f9fbb'], pasir: '#ffcfe0', gelap: '#b99ac6', buka: 107, kecil: ['6', 'show'],
    },
    {
      musik: 'koper', koper: 1, h: 'Koper Eli penuh tahun ini', tombol: 'Lanjut', kredit: 'Foto Armeniaca, April sampai November 2026',
      t: `Ada ${perjalanan.undangan} acara off air dan TV di luar teater. Satu tempat sengaja dikosongkan. Sentuh stikernya untuk baca, <span class="tetikus">geser</span><span class="jari">tahan lalu geser</span> untuk memindahkan.`,
      rata: `Ada ${perjalanan.undangan} acara off air dan TV di luar teater. Satu tempat sengaja dikosongkan.`,
      air: ['#d3ecff', '#74b8ff'], pasir: '#ffd0e2', gelap: '#b99ac6', buka: 107, kecil: ['6', 'show'],
      pc: { kotak: [12.8, 16.2], t: [KOPER_X, 7.25, 0.6], az: 5, el: 6, putar: 0 },
      hp: { kotak: [10.7, 14.4], t: [KOPER_X, 6.75, 0.6], az: 1, el: 5, putar: 0 },
    },
    {
      musik: 'santai', lagu: 1, h: 'Soundtrack Eli 2026', tombol: 'Lanjut',
      t: 'Lima pencapaian, lima lagu. Tekan nomornya untuk ganti.',
      air: ['#f6d8ff', '#cf8bff'], pasir: '#ffe9a6', gelap: '#c9a07f', buka: 107, rendah: 1, kecil: [String(LAGU.length), 'lagu'],
      pc: { kotak: [8.4, 14.7], t: [0.2, 4.65, 1.9], az: 3, el: 33, putar: -7 },
      hp: { kotak: [6.0, 10.1], t: [0, 6.1, -1.4], az: 0, el: 15, putar: 0 },
    },
    {
      musik: 'mutiara', f: 'live', mutiara: 1, h: `Eli live ${live.length} kali`, tombol: 'Lanjut', kredit: `${sumberLive}. Foto Armeniaca, 23 Agustus 2026`,
      lihat: 'Eli tersenyum dengan gaun putih, satu tangannya memegang mikrofon.',
      t: `Digabung ada ${jamLive} jam lebih. Satu mutiara satu live, dan yang emas paling lama: ${lamanya(terlama.lama)}.`,
      air: ['#b9fff6', '#12b9c6'], pasir: '#ffdcc4', gelap: '#c79a9c', buka: 107, kecil: [String(live.length), 'live'],
      pc: { kotak: [14.6, 15.4], t: [KERANG_X, 6.35, 0], az: -3, el: 13, putar: 0 },
      hp: { kotak: [12.4, 14.8], t: [KERANG_X, 6.55, 0], az: 0, el: 13, putar: 0 },
    },
    {
      musik: 'budhe', f: 'jafair', sebut: 1, h: `“Budhe” ada di ${angka(budhe.komentar)} komentar`, tombol: 'Lanjut', kredit: `Dihitung dari ${jumlahRekaman} live yang terekam, 24 November sampai 23 Desember. Foto Armeniaca, Jakarta Fair, 25 Juni 2026`,
      lihat: 'Eli mengangkat dua jari sambil membuka mulut, gaunnya kotak-kotak biru.',
      t: `Itu baru dari ${jumlahRekaman} live, dengan ${budhe.ejaan} cara menulis. Yang terpanjang pakai ${budhe.e} huruf e, melingkar di sini.`,
      rata: `Itu baru dari ${jumlahRekaman} live, dengan ${budhe.ejaan} cara menulis. Yang terpanjang pakai ${budhe.e} huruf e.`,
      air: ['#ffe3ef', '#ff93c2'], pasir: '#b9f2ec', gelap: '#8f9fc4', lcd: ['#ffe9f2', '#ff9ccb'], buka: 107, kecil: [String(budhe.e), 'huruf e'],
      pc: { kotak: [13.6, 13.7], t: [0, 6.3, 0.4], az: 3, el: 8, putar: 3 },
      hp: { kotak: [9.6, 15.4], t: [0, 5.7, 0.4], az: 0, el: 6, putar: 0 },
    },
    {
      musik: 'malam', sisik: 1, malam: 1, h: 'Malam 3 Desember', tombol: 'Lanjut',
      t: `Hari itu Eli mengumumkan kelulusannya. Malamnya, sedikitnya ${malam.orang} orang menulis di live-nya. Satu titik cahaya satu orang.`,
      rata: `Hari itu Eli mengumumkan kelulusannya. Malamnya, sedikitnya ${malam.orang} orang menulis di live-nya.`,
      air: ['#0b3a5e', '#041029'], pasir: '#1b4a72', gelap: '#5a6fae', buka: 0, kecil: ['3', 'Desember'],
      pc: { kotak: [10.4, 13.6], t: [0.5, 1.1, 5.3], az: -4, el: 57, putar: -9 },
      hp: { kotak: [7.8, 13.0], t: [0, 1.1, 5.5], az: 0, el: 56, putar: -4 },
    },
    {
      musik: 'ekor', duyung: 'gaya', ekor: 1, h: `${semua.length} sisik sejak 2018`, tombol: 'Lanjut', kredit: 'Jumlah show menurut hitungan resmi JKT48. Foto Armeniaca, HUT GTV Amazing 24, 9 Oktober 2026',
      laut: { warna: ['#ffd2a0', '#e0607e', '#3d1650', '#fff3d6'], pirus: 0.85, surya: [0.52, 0.7], dalam: 0.22 },
      lihat: 'Eli tersenyum dan menaruh dua jari di samping matanya, di dalam gelembung yang memakai ekor duyung turquoise. Bajunya bergaris merah, putih, dan biru.',
      t: `Satu sisik satu show teater. Yang pink tahun ini${lagi ? `, yang pucat menunggu ${tanggal(lagi.tgl, false)}` : ''}. Usap ekornya untuk lihat tanggalnya.`,
      rata: 'Satu sisik satu show teater. Yang pink tahun ini.',
      air: ['#ffe3ef', '#ff93c2'], pasir: '#ffd0e2', gelap: '#b99ac6', buka: 0, kecil: ['3', 'Desember'],
      pc: { kotak: [13.6, 14.6], t: [1.7, DUYUNG_Y - 2.4, 0], az: 0, el: 2, putar: -9 },
      hp: { kotak: [12.3, 14.3], t: [1.25, DUYUNG_Y - 2.4, 0], az: 0, el: 2, putar: -4 },
    },
    {
      musik: 'kamu', sisik: 1, kamu: 1, h: 'Kamu nonton yang mana?', tombol: 'Lanjut',
      t: 'Jumlahnya ikut masuk ke gambarmu. Bisa juga langsung sentuh kerangnya.',
      rata: 'Jumlahnya ikut masuk ke gambarmu.',
      air: ['#c9fff8', '#45d6d2'], pasir: '#a8efe7', gelap: '#7fa9bd', buka: 0, kecil: ['0', 'kamu nonton'],
      pc: { kotak: [9.2, 14.6], t: [0.45, 1.2, 5.45], az: 0, el: 68, putar: 5 },
      hp: { kotak: [7.5, 13.2], t: [0, 1.2, 5.75], az: 0, el: 70, putar: 0 },
    },
    {
      musik: 'penutup', kartu: 1, h: 'Simpan Wrapped Eli', tombol: 'Simpan gambar', kredit: 'Foto Armeniaca, Juni 2026. Musik latarnya dibuat dengan kode, khusus untuk halaman ini',
      t: lagi ? `Show berikutnya ${tanggal(lagi.tgl, false)}. Sampai ketemu di teater.` : 'Terima kasih sudah melihat sampai akhir.',
      air: ['#ffe6cf', '#ff96bd'], pasir: '#ffd9c0', gelap: '#c98f9a', buka: 107, rendah: 1, kecil: [String(n), 'show'],
      pc: { kotak: [7.6, 11.6], t: [0.1, 6.3, -1], az: -3, el: 12, putar: 7 },
      hp: { kotak: [6.0, 10.1], t: [0, 6.1, -1.4], az: 0, el: 14, putar: 0 },
    },
  ];

  /** Kalimat yang ikut waktu tautannya dibagikan. */
  const ajakan = `${n} show teater, ${live.length} live, dan ekor duyung dari ${semua.length} sisik. Show Eli mana yang kamu datangi?`;

  /** Empat angka di gambar yang bisa disimpan: [angka, [baris satu, baris dua]]. */
  const angkaKartu = [
    [String(n), ['kali naik', 'panggung teater']],
    [String(peringkat[0][1]), ['kali', peringkat[0][0]]],
    [String(live.length), ['kali live,', `${jamLive} jam lebih`]],
    [String(perjalanan.kota.length), [`kota, ${angka(perjalanan.km)} km`, 'kalau berenang']],
  ];

  return { show, semua, lagi, total: n + (lagi ? 1 : 0), peringkat, perBulan, cerita, live, perjalanan, babak, angkaKartu, ajakan, obrolan: data.obrolan };
};
