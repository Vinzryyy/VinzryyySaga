/**
 * Peta — Teks dan data tiap petak untuk kartu pratinjau.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */

// Petak metadata buat preview modal — click petak → modal show first,
// "Lanjut" button → actual navigate. Menghindari accidental navigation
// + kasih konteks dulu sebelum user pindah halaman.
export const PETA_PETAK_INFO = {
  omikuji: {
    id: 'omikuji',
    name: 'Rak Omikuji',
    eyebrow: 'Kertas harian dari Arme',
    longDesc:
      'Di sudut kuil kecil kota, kertas-kertas omikuji bergoyang di tali bambu. Arme menyimpan kotaknya di sini: satu kertas semangat untuk tiap pengunjung, setiap hari.',
    cta: 'Tarik kertas hari ini',
    route: '/mini-games/omikuji',
    accent: '#c7a0d6',
  },
  gerbang: {
    id: 'gerbang',
    name: 'Gerbang',
    eyebrow: 'Pintu Masuk Kota',
    longDesc:
      'Gerbang di tepi padang. Dulu, setiap orang yang lewat sini bawa cerita masuk ke kota. Sekarang, cuma angin yang lewat — bawa debu, bawa sisa lagu yang gak selesai dinyanyiin.',
    cta: 'Lewati gerbang',
    route: '/armeniacaTown',
    accent: '#f4a060',
  },
  lorong: {
    id: 'lorong',
    name: 'Konstelasi Perjalanan',
    eyebrow: 'Lorong Masuk',
    longDesc:
      'Jalan setapak ke pusat kota. Di tanahnya, batu-batu yang dulu rame diinjak. Di langitnya, konstelasi yang gak pernah padam — perjalanan satu jiwa, dipatri jadi bintang.',
    cta: 'Masuki lorong',
    route: '/armeniacaTown/r1',
    accent: '#fff5c8',
  },
  pohon: {
    id: 'pohon',
    name: 'Pohon Terakhir',
    eyebrow: 'Pohon Kebaikan',
    longDesc:
      'Di tengah kota, satu pohon aprikot yang menolak mati. Akarnya nahan tanah, dahannya nahan langit. Setiap orang yang nyiramnya, ikut nahan dunia ini dari hilang.',
    cta: 'Siram pohon ini',
    route: '/26',
    accent: '#7aa858',
  },
  // Telaga punya 3 varian copy karena 3 state — pilih varian di handler
  // berdasarkan telagaState computed dari count.
  telagaLocked: {
    id: 'telaga',
    name: 'Telaga Harapan',
    eyebrow: 'Belum terbuka',
    longDesc:
      'Telaga di barat ini belum bisa diakses. Pintunya nungguin 4.000 kebaikan terkumpul di Pohon. Sampai saat itu — kita semua sama-sama nungguin.',
    cta: 'Siram di /26',
    route: '/26',
    accent: '#9aa0a8',
  },
  telagaDrought: {
    id: 'telaga',
    name: 'Telaga Harapan',
    eyebrow: 'Telaga kering',
    longDesc:
      'Telaga ini dulu penuh teratai — setiap bunga, satu harapan. Sekarang dasarnya retak, banknya kering. Tapi harapan-harapan itu belum hilang. Mereka cuma nungguin air kembali.',
    cta: 'Lewati telaga',
    route: '/armeniacaTown/r3',
    accent: '#e0c098',
  },
  telagaRestored: {
    id: 'telaga',
    name: 'Telaga Harapan',
    eyebrow: 'Telaga pulih',
    longDesc:
      'Air kembali. Teratai mekar lagi, satu per satu, seperti yang dulu. Setiap kuncup yang buka — satu harapan yang akhirnya disampaikan. Dunia ini hidup lagi, karena kalian.',
    cta: 'Masuki telaga',
    route: '/armeniacaTown/r3',
    accent: '#a8c8e0',
  },
  // Perpustakaan punya 3 varian copy karena 3 state — pilih varian di
  // handler berdasarkan arsipState computed dari count.
  arsipLocked: {
    id: 'arsip',
    name: 'Perpustakaan',
    eyebrow: 'Belum terbuka',
    longDesc:
      'Perpustakaan kota di timur ini masih terkunci. Pintunya nungguin 5.000 kebaikan terkumpul di Pohon. Sampai saat itu — halaman-halamannya tertidur dulu.',
    cta: 'Siram di /26',
    route: '/26',
    accent: '#9aa0a8',
  },
  arsipDrought: {
    id: 'arsip',
    name: 'Perpustakaan',
    eyebrow: 'Setengah runtuh',
    longDesc:
      'Perpustakaan kota — sebagian rak masih berdiri, sebagian halaman masih bisa dibaca. Atapnya jebol di pojok, dindingnya ambruk di satu sisi. Tapi seseorang menyelamatkan apa yang tersisa. Yang tertinggal, menunggu siapa saja yang mau membaca.',
    cta: 'Masuki perpustakaan',
    route: '/armeniacaTown/r2',
    accent: '#c8a060',
  },
  arsipRestored: {
    id: 'arsip',
    name: 'Perpustakaan',
    eyebrow: 'Rak berdiri lagi',
    longDesc:
      'Rak berdiri lagi. Kertas balik ke tempat. Atap tetap jebol — luka itu sengaja ditinggal, biar yang baca di sini ingat: ini bukan ruangan yang utuh dari awal. Ini ruangan yang bertahan.',
    cta: 'Masuki perpustakaan',
    route: '/armeniacaTown/r2',
    accent: '#e8d4a8',
  },
  // Menara Jam (r4) — 3 varian copy mirror Telaga/Perpustakaan. State
  // dipilih di handler berdasarkan menaraState computed dari count.
  menaraLocked: {
    id: 'menara',
    name: 'Menara Jam',
    eyebrow: 'Belum terbuka',
    longDesc:
      'Menara jam di utara kota ini masih ambruk. Kolomnya tergeletak, dialnya pecah di tanah. Pintunya nungguin 3.000 kebaikan terkumpul di Pohon — sebelum ada yang mau benerin, kota belum bisa inget jam berapa sekarang.',
    cta: 'Siram di /26',
    route: '/26',
    accent: '#9aa0a8',
  },
  menaraDrought: {
    id: 'menara',
    name: 'Menara Jam',
    eyebrow: 'Jam separuh jalan',
    longDesc:
      'Menara jam udah ngadeg lagi — tapi jarum menitnya masih hilang, bel-nya masih bisu. Cuma jarum hour yang gerak akurat. Bandul di bawah dial nungguin event Eli terdekat. Kota mulai inget jam berapa sekarang, walau setengah-setengah.',
    cta: 'Masuki menara',
    route: '/armeniacaTown/r4',
    accent: '#c8a060',
  },
  menaraRestored: {
    id: 'menara',
    name: 'Menara Jam',
    eyebrow: 'Jam pulih',
    longDesc:
      'Dua jarum lengkap, dial bersih, kaca patri di belakangnya nyala lembut. Bel hourly chime berdentang halus tiap jam. Almanak Kota di base menara — daftar tanggal-tanggal milestone perjalanan Eli — bisa dibaca lagi. Kota inget waktu, dan ingatannya jalan tiap detik.',
    cta: 'Masuki menara',
    route: '/armeniacaTown/r4',
    accent: '#e8d4a8',
  },
  // Panggung Terbuka (r5) — 3 varian copy mirror Telaga/Arsip/Menara.
  // State dipilih di handler berdasarkan panggungState computed dari count.
  panggungLocked: {
    id: 'panggung',
    name: 'Panggung Terbuka',
    eyebrow: 'Belum terbuka',
    longDesc:
      'Anfiteater di sisi tenggara kota ini masih reruntuhan. Kursi-kursinya tumpang tindih, panggungnya ambruk, spotlight-nya tergeletak di tanah. Pintunya nungguin 4.500 kebaikan terkumpul di Pohon — sebelum ada yang mau nyusun kursinya balik, panggung ini belum bisa cerita lagi.',
    cta: 'Siram di /26',
    route: '/26',
    accent: '#9aa0a8',
  },
  panggungDrought: {
    id: 'panggung',
    name: 'Panggung Terbuka',
    eyebrow: 'Panggung sepi',
    longDesc:
      'Kursi udah disusun balik di semicircle — tapi panggungnya masih sepi. Spotlight tergantung di pole, tapi belum nyala. Tirai sobek setengah, masih bisa goyang pelan kalau angin lewat. Kerasa kayak nungguin: ada yang berani naik panggung dulu, atau ada penonton yang berani duduk di depan.',
    cta: 'Masuki panggung',
    route: '/armeniacaTown/r5',
    accent: '#c8a060',
  },
  panggungRestored: {
    id: 'panggung',
    name: 'Panggung Terbuka',
    eyebrow: 'Lampu nyala',
    longDesc:
      'Satu spotlight, satu panggung. Audience-nya sengaja ditinggal kosong di belakang — biar tiap orang yang masuk ke sini bisa duduk di mana aja. Tirai utuh, papan stage di-polish. Yang penting bukan siapa yang nonton; yang penting cerita-cerita itu masih dipentasin.',
    cta: 'Masuki panggung',
    route: '/armeniacaTown/r5',
    accent: '#e8d4a8',
  },
};
