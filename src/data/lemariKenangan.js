/**
 * Lemari Kenangan: sembilan benda kecil di garis waktu show Eli (versi
 * percobaan: tiga kostum, tiga benda). Setiap fakta berasal dari
 * public/data/eli-show-log.json atau cerita kostum di data/lemari.js, dan
 * diuji di lib/__tests__/lemariKenangan.test.js. Bendanya simbol yang
 * digambar Armeniaca, bukan barang milik Eli.
 *
 *   show   nomor show (kolom `no` di catatan show)
 *   letak  tempatnya di bingkai Eli, dalam persen [kiri, atas]
 */
export const KENANGAN = [
  { id: 'bola-tenis', set: 'wimbledon', show: 8, nama: 'Bola Tenis', letak: [15, 90], cerita: 'Hari pertama Eli membawakan Wimbledon e Tsureteitte. Baru show kedelapannya, dua bulan sesudah debut di teater.' },
  { id: 'handuk', set: 'wimbledon', show: 16, nama: 'Handuk Kecil', letak: [84, 89], cerita: 'Sembilan show pertamanya dengan lagu ini berturut-turut, semuanya dalam waktu kurang dari sebulan.' },
  { id: 'karcis-kereta', set: 'wimbledon', show: 58, nama: 'Karcis Kereta', letak: [15, 90], cerita: 'Lagunya tentang naksir diam-diam di kereta ke sekolah. Ini kali ke-31, dan yang terakhir di catatan kami.' },
  { id: 'botol-ramune', set: 'usotsuki-na-dachou', show: 137, nama: 'Botol Ramune', letak: [84, 88], cerita: 'Show pertama Eli di setlist Ramune no Nomikata, sekaligus awal dari 23 show berturut-turut dengan Usotsuki na Dachou.' },
  { id: 'pita-center', set: 'usotsuki-na-dachou', show: 294, nama: 'Pita Center', letak: [15, 89], cerita: 'Lebih dari tiga tahun kemudian Eli kembali ke lagu ini, dan kali ini berdiri di tengah, bersama Marsha dan Ella.' },
  { id: 'tiket-surabaya', set: 'usotsuki-na-dachou', show: 300, nama: 'Tiket Surabaya', letak: [84, 90], cerita: 'Show ke-300 Eli, di Teater Sementara Surabaya, bersama Fiony dan Ella.' },
  { id: 'payung', set: 'manazashi-sayonara', show: 309, nama: 'Payung Biru', letak: [15, 88], cerita: 'Duet Manazashi Sayonara yang pertama, bersama Adel. Lagunya berlatar hujan, jadi payungnya kami taruh di sini.' },
  { id: 'gelang-kembar', set: 'manazashi-sayonara', show: 375, nama: 'Gelang Kembar', letak: [84, 90], cerita: 'Empat show dalam sembilan hari, keempatnya duet bersama Indah. Ini yang keempat.' },
  { id: 'buket', set: 'manazashi-sayonara', show: 400, nama: 'Buket Bunga', letak: [15, 89], cerita: 'Show ke-400. Setlistnya Ramune no Nomikata, sama dengan show ke-300 dua tahun sebelumnya.' },
];
