/* Isi tiap bagian Wrapped: kalimat, warna air, dan letak kamera. Angkanya dihitung dari data (lib/wrapped2026.js), bukan ditulis di sini. */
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

const APEL = 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview';
/**
 * Sembilan lagu dari tahun Eli, urut tanggal, di tombol 1 sampai 9. siapa: baris
 * kedua di layar HP. cuplikan: 30 detik resmi dari Apple Music, rekaman tahun
 * `rilis` (alamatnya disalin dari data/lemari.js); lagu: berkas penuh di situs
 * ini; video: video resminya di YouTube. Rekaman di Apple Music belum tentu
 * dinyanyikan Eli, jadi asalnya selalu ditulis.
 */
export const LAGU = [
  { judul: ['Sang Pianis', 'Hujan'], tgl: '2026-04-10', siapa: 'Show pertama di Team Dream', cerita: 'Unit song di show pertama Eli bareng Team Dream', rilis: 2020, cuplikan: `${APEL}211/v4/1e/53/76/1e537688-7321-9ff9-fc7c-20b61849ea03/mzaf_10011476502933517106.plus.aac.p.m4a`, tautan: 'https://music.apple.com/id/album/sang-pianis-hujan-ame-no-pianist/1673233912?i=1673234172', muda: '#b3dbff', tua: '#4ea2f5' },
  { judul: ['Dua Orang yang', 'Terlarang'], tgl: '2026-04-18', siapa: 'Duet Eli dan Greesel', cerita: 'Mulai hari ini jadi duet Eli dan Greesel di Dream Bakudan', rilis: 2020, cuplikan: `${APEL}211/v4/0d/68/70/0d6870cb-c042-723c-0f72-d8224a889418/mzaf_4756847846399892378.plus.aac.p.m4a`, tautan: 'https://music.apple.com/id/album/kinjirareta-futari-dua-orang-yang-terlarang/1707288847?i=1707289179', muda: '#ffc1c6', tua: '#f7606f', keras: 0.44 },
  { judul: ['By-U'], tgl: '2026-06-15', siapa: 'Hadiah dari komunitas', cerita: 'Hadiah ulang tahun Eli dari komunitas', lagu: '/byUmusic/By-U%20-%20Putri%20Helisma%20(16%20BIT).mp3', tautan: '/byu-music', muda: '#ffeb9c', tua: '#f5bd1b', keras: 0.75 },
  { judul: ['Sahabat atau', 'Cinta'], tgl: '2026-06-21', siapa: 'Di show ulang tahun Eli', cerita: 'Duet yang Eli bawakan di show ulang tahunnya', rilis: 2025, cuplikan: `${APEL}221/v4/50/59/90/50599052-01a7-a2ab-7272-4af4e5e0932e/mzaf_14823116958183249264.plus.aac.p.m4a`, tautan: 'https://music.apple.com/id/album/sahabat-atau-cinta/1844370935?i=1844371470', muda: '#bdf3c6', tua: '#3fc474', keras: 0.62 },
  { judul: ['Refrain Penuh', 'Harapan'], tgl: '2026-08-10', bareng: 'Greesel, Elly, dan Lulu', video: 'RXKk4zeYqO0', muda: '#8ff3ea', tua: '#0fc9c0' },
  { judul: ['Bersama Kamu,', 'Pelangi, dan Mentari'], tgl: '2026-09-14', bareng: 'Cynthia dan Nachia', video: 'mZVRckK7jd8', muda: '#ffd49b', tua: '#ff9d2e' },
  { judul: ['Seesaw Game', 'Penuh Air Mata'], tgl: '2026-10-12', bareng: 'Oniel, Freya, dan Lulu', video: 'Ga4I7zNLIGE', muda: '#d5c4ff', tua: '#a17dff' },
  { judul: ['Ayo Senyumlah'], tgl: '2026-10-24', siapa: 'Single JKT48 ke-28', cerita: 'Single ke-28 JKT48 rilis, dan Eli tampil di MV-nya', rilis: 2026, cuplikan: `${APEL}221/v4/7d/d8/0b/7dd80b17-51c4-e9a5-546d-e03b24c0dc55/mzaf_10794125711375961754.plus.aac.p.m4a`, tautan: 'https://music.apple.com/id/album/ayo-senyumlah/6824481936?i=6824481938', muda: '#ffc9ad', tua: '#ff7a45', keras: 0.49 },
  { judul: ['Value', 'Milikku Saja'], tgl: '2026-11-30', bareng: 'Cynthia, Ella, Greesel, dan Elly', video: 'rCYh6NPAGzE', muda: '#ffb3d5', tua: '#ff4f9e' },
];
export const judulLagu = (l) => l.judul.join(' ');
export const tonton = (l) => `https://www.youtube.com/watch?v=${l.video}`;
/** Asal suaranya, dengan tautannya. */
export const asalLagu = (l) =>
  l.video ? `Video resmi JKT48 di [YouTube](${tonton(l)})`
    : l.lagu ? `Lagu penuh, dari [halaman By-U](${l.tautan})`
      : `Cuplikan 30 detik rekaman resmi JKT48 tahun ${l.rilis}, dari [Apple Music](${l.tautan})`;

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
    momen: [[8, 'Center di Usotsuki na Dachou'], [15, 'Show ulang tahun Freya'], [16, 'Show ulang tahun Trisha']],
    foto: ['11 Februari', 'Eli melambaikan tangan ke kamera dari dekat.'],
  },
  {
    judul: 'Maret, sekali naik teater',
    momen: [[7, 'Psychology Project bareng Team Dream'], [28, 'Show ulang tahun Olla, setelah jeda 40 hari']],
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
    momen: [[13, 'Lagu peringkat 8 dan 12 di Request Hour'], [15, 'Ulang tahun Eli, layarnya di Blok M'], [25, 'Jakarta Fair'], [29, 'Mulai tiga show di Surabaya']],
    foto: ['25 Juni', 'Eli mengedipkan mata dengan gaun kotak-kotak biru.'],
  },
  {
    judul: 'Juli paling ramai',
    momen: [[2, 'Meet and greet Surabaya'], [5, 'Meet and greet Yogyakarta'], [6, 'Mulai tiga show di Yogyakarta'], [24, 'Show teater ke-400']],
    foto: ['5 Juli', 'Eli menjulurkan peace ke kamera, rambutnya pakai pita macan.'],
  },
  {
    judul: 'Agustus, Eli mulai REVOICE',
    momen: [[8, 'Workshop dance bareng Bae Yoon Jung'], [10, 'REVOICE: Refrain Penuh Harapan'], [23, 'HUT RCTI 37'], [29, 'Dua hari berturut-turut di teater']],
    foto: ['23 Agustus', 'Eli bernyanyi dengan gaun putih di panggung berwarna pink dan biru.'],
  },
  {
    judul: 'September ramai lagi',
    momen: [[14, 'REVOICE: Bersama Kamu, Pelangi, dan Mentari'], [20, 'Syuting MV Ayo Senyumlah'], [26, 'Vidio Sports Festival, dua hari']],
    foto: ['27 September', 'Eli tersenyum sambil mengepalkan tangan, rompinya merah.'],
  },
  {
    judul: 'Oktober, dua kali di TV',
    momen: [[9, 'HUT GTV Amazing 24'], [12, 'REVOICE: Seesaw Game Penuh Air Mata'], [21, 'HUT MNCTV 35'], [24, 'Single Ayo Senyumlah rilis']],
    foto: ['21 Oktober', 'Eli mengedipkan satu mata, kacamata hitamnya di atas kepala.'],
  },
  {
    judul: 'November ke Manado',
    momen: [[14, 'Mini tour Manado'], [20, 'SCTV Awards'], [30, 'REVOICE: Value Milikku Saja']],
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
  const { lagi, semua, obrolan: { budhe, malam, live: jumlahRekaman } } = data;
  const show = data.show.map((s) => ({ ...s, warna: WARNA[s.setlist] ?? WARNA_LAIN, b: +s.tgl.slice(5, 7) - 1 }));
  const n = show.length;
  const peringkat = Object.keys(WARNA)
    .map((nama) => [nama, show.filter((s) => s.setlist === nama).length, WARNA[nama]])
    .sort((a, b) => b[1] - a[1]);
  const perBulan = BULAN.map((_, i) => show.filter((s) => s.b === i));
  const cerita = ceritaBulan(lagi, show[n - 1]);

  const terlama = data.live.reduce((a, x) => ((x.lama ?? 0) > (a.lama ?? 0) ? x : a));
  const live = data.live.map((x) => ({ ...x, hitam: jamSahur(x), emas: x === terlama }));
  const jamLive = Math.floor(live.reduce((a, x) => a + (x.lama ?? 0), 0) / 60);
  const sahur = live.filter((x) => x.hitam).length;
  const sumberLive = `Live dari catatan [JKT48 Live](${data.liveSumber})${data.liveTambahan ? ' dan [Rekap Live](/rekap-live)' : ''} sampai ${tanggal(data.liveSampai, false)}`;

  /*
   * musik: musik latarnya (musik.js); duyung: foto Eli di gelembung duyungnya, dengan laut: warna airnya [atas,
   * tengah, dasar, matahari], pirus: seberapa toska pantulannya, surya: letak
   * mataharinya, dalam: seberapa gelap air di belakang tulisannya; f: foto Eli yang keluar; air: [muda, tua]; lewat: warna di tengah jalan ke
   * bagian berikutnya; lcd: warna layar HP; buka: bukaan HP dalam derajat;
   * kecil: tulisan di layar kecilnya; pc dan hp: { kotak: ukuran yang harus
   * muat, t: titik yang dilihat, az dan el: arah kamera, putar: putaran HP }.
   */
  const babak = [
    {
      musik: 'laut', duyung: 'laut', judul: ['eli 2026', 'wrapPed'], tombol: 'Mulai dengan musik', tanpa: 'Tanpa musik', kredit: 'Foto Armeniaca, Juni 2026',
      laut: { warna: ['#5fdbda', '#0a7596', '#042a50', '#fffbe8'], pirus: 0, surya: [0.42, 0.74], dalam: 0.42 },
      lihat: 'Eli tersenyum lebar di dalam gelembung yang memakai ekor duyung turquoise. Rambutnya oranye panjang, bajunya biru dengan kerah pelaut.',
      t: `“Yaallah kapan aku jadi mermaid???” tulis [Eli di X tahun 2023](https://x.com/H_EliJKT48/status/1712098381336867172). Sekarang ekornya ada, dari ${semua.length} sisik. Satu sisik satu show, yang pink show tahun ini.`,
      air: ['#a4f5ee', '#2cc6cc'], pasir: '#ffc6dc', gelap: '#c58fbe', buka: 0, kecil: [String(n), 'show'],
      pc: { kotak: [13.6, 14.6], t: [1.7, DUYUNG_Y - 2.4, 0], az: 0, el: 2, putar: 5 },
      hp: { kotak: [12.3, 14.3], t: [1.25, DUYUNG_Y - 2.4, 0], az: 0, el: 2, putar: 3 },
    },
    {
      musik: 'panggung', sisik: 1, hitungMaju: 1, h: `${n} kali naik panggung teater`, tombol: 'Lanjut',
      t: `Paling banyak sejak 2021. Warna sisiknya menurut setlist. Sentuh satu untuk lihat tanggalnya.${lagi ? ` Yang masih bening itu ${tanggal(lagi.tgl, false)}.` : ''}`,
      rata: 'Paling banyak sejak 2021. Warna sisiknya menurut setlist.',
      air: ['#ffd9ea', '#ff9ccb'], pasir: '#ffc0da', gelap: '#c58fbe', buka: 0, kecil: [String(n), 'show'],
      pc: { kotak: [9.6, 14.6], t: [0.55, 1.2, 5.45], az: 0, el: 64, putar: 7 },
      hp: { kotak: [7.6, 13.4], t: [0, 1.2, 5.75], az: 0, el: 67, putar: 0 },
    },
    {
      musik: 'setlist', setlist: 1, h: `${peringkat[0][0]} paling sering`, tombol: 'Lanjut',
      t: `${peringkat[0][1]} dari ${n} show, padahal setlist ini baru mulai 18 April. Enam di antaranya di Surabaya dan Yogyakarta.`,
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
      t: 'Surabaya 29 Juni sampai 1 Juli, lalu Yogyakarta 6 sampai 8 Juli. Satu bintang satu show. Selain show teater, Eli juga tampil di Belitung dan Manado.',
      rata: 'Surabaya 29 Juni sampai 1 Juli, lalu Yogyakarta 6 sampai 8 Juli. Selain show teater, Eli juga tampil di Belitung dan Manado.',
      air: ['#ffeccb', '#ffad6b'], lewat: ['#ffdff0', '#e2a4ee'], pasir: '#ffcfe0', gelap: '#cf8f9f', lcd: ['#fff1d6', '#ffb877'], buka: 107, kecil: ['6', 'show'],
      pc: { kotak: [12.2, 13.9], t: [0, 6.35, 0.4], az: 2, el: 8, putar: -4 },
      hp: { kotak: [9.5, 15.4], t: [0, 5.75, 0.4], az: 0, el: 6, putar: 0 },
    },
    {
      musik: 'koper', koper: 1, h: 'Koper Eli penuh tahun ini', tombol: 'Lanjut', kredit: 'Foto Armeniaca, April sampai November 2026',
      t: 'Ada stiker kota, panggung TV, sampai show ke-400. Sentuh untuk baca, <span class="tetikus">geser</span><span class="jari">tahan lalu geser</span> untuk memindahkan. Satu tempat sengaja dikosongkan.',
      rata: 'Ada stiker kota, panggung TV, sampai show ke-400. Satu tempat sengaja dikosongkan.',
      air: ['#d3ecff', '#74b8ff'], pasir: '#ffd0e2', gelap: '#b99ac6', buka: 107, kecil: ['6', 'show'],
      pc: { kotak: [12.8, 16.2], t: [KOPER_X, 7.25, 0.6], az: 5, el: 6, putar: 0 },
      hp: { kotak: [10.7, 14.4], t: [KOPER_X, 6.75, 0.6], az: 1, el: 5, putar: 0 },
    },
    {
      musik: 'santai', lagu: 1, h: 'Soundtrack Eli 2026', tombol: 'Lanjut',
      t: 'Lagu unitnya, single baru, empat dari REVOICE, dan satu hadiah dari komunitas. Tekan nomornya untuk memutar.',
      air: ['#f6d8ff', '#cf8bff'], pasir: '#ffe9a6', gelap: '#c9a07f', buka: 107, rendah: 1, kecil: [String(LAGU.length), 'lagu'],
      pc: { kotak: [8.4, 14.7], t: [0.2, 4.65, 1.9], az: 3, el: 33, putar: -7 },
      hp: { kotak: [6.0, 10.1], t: [0, 6.1, -1.4], az: 0, el: 15, putar: 0 },
    },
    {
      musik: 'mutiara', f: 'live', mutiara: 1, h: `Eli live ${live.length} kali`, tombol: 'Lanjut', kredit: `${sumberLive}. Foto Armeniaca, 23 Agustus 2026`,
      lihat: 'Eli tersenyum dengan gaun putih, satu tangannya memegang mikrofon.',
      t: `Digabung ada ${jamLive} jam lebih. Satu mutiara satu live. Yang emas paling lama, ${lamanya(terlama.lama)}, dan ${sahur} yang hitam live jam sahur.`,
      air: ['#b9fff6', '#12b9c6'], pasir: '#ffdcc4', gelap: '#c79a9c', buka: 107, kecil: [String(live.length), 'live'],
      pc: { kotak: [14.6, 15.4], t: [KERANG_X, 6.35, 0], az: -3, el: 13, putar: 0 },
      hp: { kotak: [12.4, 14.8], t: [KERANG_X, 6.55, 0], az: 0, el: 13, putar: 0 },
    },
    {
      musik: 'budhe', f: 'jafair', sebut: 1, h: `“Budhe” ada di ${angka(budhe.komentar)} komentar`, tombol: 'Lanjut', kredit: 'Foto Armeniaca, Jakarta Fair, 25 Juni 2026',
      lihat: 'Eli mengangkat dua jari sambil membuka mulut, gaunnya kotak-kotak biru.',
      t: `Itu dari ${jumlahRekaman} live Eli yang terekam 24 November sampai 23 Desember, dengan ${budhe.ejaan} cara menulis. Yang terpanjang pakai ${budhe.e} huruf e, melingkar di sini. Sentuh gelembungnya.`,
      rata: `Itu dari ${jumlahRekaman} live Eli yang terekam 24 November sampai 23 Desember, dengan ${budhe.ejaan} cara menulis. Yang terpanjang pakai ${budhe.e} huruf e.`,
      air: ['#ffe3ef', '#ff93c2'], pasir: '#b9f2ec', gelap: '#8f9fc4', lcd: ['#ffe9f2', '#ff9ccb'], buka: 107, kecil: [String(budhe.e), 'huruf e'],
      pc: { kotak: [13.6, 13.7], t: [0, 6.3, 0.4], az: 3, el: 8, putar: 3 },
      hp: { kotak: [9.6, 15.4], t: [0, 5.7, 0.4], az: 0, el: 6, putar: 0 },
    },
    {
      musik: 'malam', sisik: 1, malam: 1, h: 'Malam 3 Desember', tombol: 'Lanjut',
      t: `Hari itu Eli mengumumkan kelulusannya. Malamnya Eli live sampai lewat jam satu. Di bagian yang terekam, ${malam.orang} orang menulis ${angka(malam.komentar)} komentar. Satu titik cahaya di sini satu orang.`,
      rata: `Hari itu Eli mengumumkan kelulusannya. Malamnya Eli live sampai lewat jam satu. Di bagian yang terekam, ${malam.orang} orang menulis ${angka(malam.komentar)} komentar.`,
      air: ['#0b3a5e', '#041029'], pasir: '#1b4a72', gelap: '#5a6fae', buka: 0, kecil: ['3', 'Desember'],
      pc: { kotak: [10.4, 13.6], t: [0.5, 1.1, 5.3], az: -4, el: 57, putar: -9 },
      hp: { kotak: [7.8, 13.0], t: [0, 1.1, 5.5], az: 0, el: 56, putar: -4 },
    },
    {
      musik: 'ekor', duyung: 'gaya', ekor: 1, h: `${semua.length} sisik sejak 2018`, tombol: 'Lanjut', kredit: 'Foto Armeniaca, HUT GTV Amazing 24, 9 Oktober 2026',
      laut: { warna: ['#ffd2a0', '#e0607e', '#3d1650', '#fff3d6'], pirus: 0.85, surya: [0.52, 0.7], dalam: 0.22 },
      lihat: 'Eli tersenyum dan menaruh dua jari di samping matanya, di dalam gelembung yang memakai ekor duyung turquoise. Bajunya bergaris merah, putih, dan biru.',
      t: `Ini semua show teater Eli, mulai ${tanggal(semua[0].tgl)}. Yang pink tahun 2026, yang mutiara show ke-1, 100, 200, 300, dan 400. Sentuh atau usap sisiknya.${lagi ? ` Yang bening di pinggangnya itu ${tanggal(lagi.tgl, false)}.` : ''}`,
      rata: `Ini semua show teater Eli, mulai ${tanggal(semua[0].tgl)}. Yang pink tahun 2026.`,
      air: ['#ffe3ef', '#ff93c2'], pasir: '#ffd0e2', gelap: '#b99ac6', buka: 0, kecil: ['3', 'Desember'],
      pc: { kotak: [13.6, 14.6], t: [1.7, DUYUNG_Y - 2.4, 0], az: 0, el: 2, putar: -9 },
      hp: { kotak: [12.3, 14.3], t: [1.25, DUYUNG_Y - 2.4, 0], az: 0, el: 2, putar: -4 },
    },
    {
      musik: 'kamu', sisik: 1, kamu: 1, h: 'Kamu nonton yang mana?', tombol: 'Lanjut',
      t: 'Sentuh sisik show yang kamu tonton, atau <button type="button" class="buka-daftar">pilih dari daftar</button>. Jumlahnya ikut masuk ke gambar Wrapped.',
      rata: 'Tandai show yang kamu tonton, <button type="button" class="buka-daftar">pilih dari daftar</button>.',
      air: ['#c9fff8', '#45d6d2'], pasir: '#a8efe7', gelap: '#7fa9bd', buka: 0, kecil: ['0', 'kamu nonton'],
      pc: { kotak: [9.2, 14.6], t: [0.45, 1.2, 5.45], az: 0, el: 68, putar: 5 },
      hp: { kotak: [7.5, 13.2], t: [0, 1.2, 5.75], az: 0, el: 70, putar: 0 },
    },
    {
      musik: 'penutup', kartu: 1, h: 'Simpan Wrapped Eli', tombol: 'Simpan gambar', kredit: 'Foto Armeniaca, Juni 2026. Musik latarnya dibuat dengan kode, khusus untuk halaman ini',
      t: `Ukurannya pas untuk story. Angkanya sampai ${tanggal(data.hariIni)}${lagi ? `, jadi show ${tanggal(lagi.tgl, false)} belum terhitung` : ''}.`,
      rata: 'Gambarnya belum bisa dibuat di sini. Coba buka halaman ini di browser atau perangkat lain.',
      air: ['#ffe6cf', '#ff96bd'], pasir: '#ffd9c0', gelap: '#c98f9a', buka: 107, rendah: 1, kecil: [String(n), 'show'],
      pc: { kotak: [7.6, 11.6], t: [0.1, 6.3, -1], az: -3, el: 12, putar: 7 },
      hp: { kotak: [6.0, 10.1], t: [0, 6.1, -1.4], az: 0, el: 14, putar: 0 },
    },
  ];

  /** Empat angka di gambar yang bisa disimpan: [angka, [baris satu, baris dua]]. */
  const angkaKartu = [
    [String(n), ['kali naik', 'panggung teater']],
    [String(peringkat[0][1]), ['kali', peringkat[0][0]]],
    [String(live.length), ['kali live,', `${jamLive} jam lebih`]],
    ['6', ['show di luar', 'Jakarta']],
  ];

  return { show, semua, lagi, total: n + (lagi ? 1 : 0), peringkat, perBulan, cerita, live, babak, angkaKartu, obrolan: data.obrolan };
};
