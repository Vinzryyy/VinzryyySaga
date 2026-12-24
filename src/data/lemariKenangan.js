/**
 * Lemari Kenangan: benda kecil di garis waktu show Eli, tiga untuk tiap
 * kostum batch pertama dan dua untuk batch kedua. Kinjirareta Futari dan
 * Himawari baru satu, karena baru satu show yang lagu unitnya tercatat. Setiap fakta berasal dari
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
  { id: 'mawar-natal', set: 'manatsu', show: 160, nama: 'Mawar Natal', letak: [84, 90], cerita: 'Pertama kali Eli membawakan Manatsu no Christmas Rose. Ia terus membawakannya selama lebih dari empat tahun.' },
  { id: 'lonceng', set: 'manatsu', show: 230, nama: 'Lonceng Emas', letak: [15, 90], cerita: 'Kali ke-24, dan untuk pertama kalinya Eli di tengah lagu ini, bersama Kathrina, Lyn, dan Callie.' },
  { id: 'bola-salju', set: 'manatsu', show: 338, nama: 'Bola Salju', letak: [84, 90], cerita: 'Kali ke-45 dan yang terakhir di catatan kami. Di empat show terakhirnya dengan lagu ini, Eli selalu di tengah.' },
  { id: 'gembok', set: 'rkj', show: 188, nama: 'Gembok Hati', letak: [15, 90], cerita: 'Pertama kali Eli membawakan lagu tentang larangan jatuh cinta ini, bersama Sisca dan Oniel.' },
  { id: 'kunci', set: 'rkj', show: 306, nama: 'Kunci Kecil', letak: [84, 90], cerita: 'Kali ke-28, dan untuk pertama kalinya Eli di tengah lagu ini, bersama Daisy dan Greesel.' },
  { id: 'boneka-kelinci', set: 'rkj', show: 344, nama: 'Boneka Kelinci', letak: [15, 90], cerita: 'Show #EliNoDoubutsuen, seminggu sesudah ulang tahun Eli. Doubutsuen artinya kebun binatang.' },
  { id: 'kartu-kenalan', set: 'ntmu-isshou', show: 241, nama: 'Kartu Kenalan', letak: [84, 90], cerita: 'Pertama kali Eli membawakan Nice To Meet You, di show bernama #RamuneRefilled.' },
  { id: 'kue', set: 'ntmu-isshou', show: 257, nama: 'Kue Ulang Tahun', letak: [15, 90], cerita: 'Show #Eli23Journey, dua hari sesudah ulang tahun Eli, bersama Muthe, Lia, Indira, dan Adel.' },
  { id: 'foto-berlima', set: 'ntmu-isshou', show: 291, nama: 'Foto Berlima', letak: [84, 90], cerita: 'Kali ke-19 dan yang terakhir di catatan kami. Eli di tengah, bersama Adel, Greesel, Indah, dan Lia.' },
  { id: 'piano', set: 'ame-no-pianist', show: 325, nama: 'Piano Mungil', letak: [15, 90], cerita: 'Pertama kali Eli membawakan Ame no Pianist, bersama Marsha dan Raisha.' },
  { id: 'partitur', set: 'ame-no-pianist', show: 357, nama: 'Partitur Hujan', letak: [84, 90], cerita: 'Kali kesepuluh Eli membawakan lagu ini, belum genap delapan bulan sejak yang pertama.' },
  { id: 'lampu-bulan', set: 'ame-no-pianist', show: 383, nama: 'Lampu Bulan', letak: [15, 90], cerita: 'Show pertama Eli sebagai member Team Dream, bersama Marsha dan Lyn. Lampunya untuk mimpi yang baru.' },
  { id: 'dua-cangkir', set: 'sahabat-atau-cinta', show: 360, nama: 'Dua Cangkir', letak: [84, 90], cerita: 'Show pertama Eli di setlist Pertaruhan Cinta, berduet bersama Kathrina. Cangkirnya dua, untuk dua sahabat.' },
  { id: 'syal', set: 'sahabat-atau-cinta', show: 370, nama: 'Syal Berdua', letak: [15, 90], cerita: 'Pertama kali Eli membawakan duet ini bersama Christy, di show terakhirnya tahun 2025.' },
  { id: 'mahkota', set: 'sahabat-atau-cinta', show: 390, nama: 'Mahkota Ulang Tahun', letak: [84, 90], cerita: 'Show ulang tahun Eli sendiri, dan ia membawakan duet ini lagi bersama Christy.' },
  { id: 'perahu', set: 'kinjirareta', show: 384, nama: 'Perahu Danau', letak: [15, 90], cerita: 'Shonichi Dream Bakudan, berduet bersama Greesel. Di lagunya, dua orang pergi ke danau yang sunyi.' },
  { id: 'kipas', set: 'junjou-shugi', show: 19, nama: 'Kipas Merah', letak: [15, 90], cerita: 'Pertama kali Eli membawakan Junjou Shugi, unit song pertamanya di setlist Pajama Drive.' },
  { id: 'bantal', set: 'junjou-shugi', show: 49, nama: 'Bantal Piama', letak: [84, 90], cerita: 'Kali kesepuluh dan yang terakhir di catatan kami, di setlist yang judulnya berarti jalan-jalan naik mobil pakai piama.' },
  { id: 'kotak-cat', set: 'ai-no-iro', show: 62, nama: 'Kotak Cat Air', letak: [15, 90], cerita: 'Pertama kali Eli membawakan Ai no Iro, dan awal dari 37 show berturut-turut dengan lagu ini. Iro artinya warna.' },
  { id: 'bunga-matahari', set: 'himawari', show: 99, nama: 'Bunga Matahari', letak: [84, 90], cerita: 'Satu-satunya show Eli dengan Himawari di catatan kami, di hari yang sama dengan show ke-100-nya.' },
  { id: 'balon-seratus', set: 'ai-no-iro', show: 100, nama: 'Balon Seratus', letak: [15, 90], cerita: 'Show ke-100 Eli. Lagu unitnya Ai no Iro, yang paling sering ia bawakan: 74 kali.' },
  { id: 'mawar-biru', set: 'blue-rose', show: 164, nama: 'Mawar Biru', letak: [84, 90], cerita: 'Pertama kali Eli membawakan Blue Rose, di setlist Seishun Girls.' },
  { id: 'sabuk', set: 'blue-rose', show: 235, nama: 'Sabuk Gesper', letak: [15, 90], cerita: 'Kali kedelapan dan yang terakhir di catatan kami, bersama Feni, Gracia, dan Lulu.' },
  { id: 'kaca-pembesar', set: 'onna-no-ko', show: 175, nama: 'Kaca Pembesar', letak: [84, 90], cerita: 'Pertama kali Eli membawakan lagu tentang indra keenam ini. Kaca pembesarnya untuk yang firasatnya tajam.' },
  { id: 'lampu-sorot', set: 'onna-no-ko', show: 219, nama: 'Lampu Sorot', letak: [15, 90], cerita: 'Kali kedua belas dan yang terakhir di catatan kami, bersama Muthe, Flora, Lulu, dan Freya.' },
  { id: 'daun-gugur', set: 'kareha', show: 282, nama: 'Daun Gugur', letak: [84, 90], cerita: 'Pertama kali Eli berdiri sendirian di panggung untuk lagu ini. Kareha artinya daun yang gugur.' },
  { id: 'jam-stasiun', set: 'kareha', show: 321, nama: 'Jam Stasiun', letak: [15, 90], cerita: 'Kali kesembilan dan yang terakhir di catatan kami. Kesembilannya solo, semuanya di tahun 2024.' },
];
