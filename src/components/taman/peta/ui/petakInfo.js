/**
 * Peta — Teks dan data tiap petak untuk kartu pratinjau.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */

// Petak metadata buat preview modal — click petak → modal show first,
// "Lanjut" button → actual navigate. Menghindari accidental navigation
// + kasih konteks dulu sebelum user pindah halaman.
// `alasan` = kenapa tempat itu ada di situ (lihat linimasa/papanKota.js).
export const PETA_PETAK_INFO = {
  omikuji: {
    id: 'omikuji',
    name: 'Rak Omikuji',
    eyebrow: 'Kertas harian dari Arme',
    longDesc:
      'Di sudut kuil kecil kota, kertas-kertas omikuji bergoyang di tali bambu. Arme menyimpan kotaknya di sini: satu kertas semangat untuk tiap pengunjung, setiap hari.',
    alasan: 'Raknya di jalan dari jembatan merah ke Pohon, supaya yang baru menyeberang bisa mampir dulu.',
    cta: 'Tarik kertas hari ini',
    route: '/mini-games/omikuji',
    accent: '#c7a0d6',
  },
  gerbang: {
    id: 'gerbang',
    name: 'Gerbang',
    eyebrow: 'Pintu Masuk Kota',
    longDesc:
      'Gerbang di tepi padang. Dulu, setiap orang yang lewat sini bawa cerita masuk ke kota. Sempat lama cuma angin yang lewat. Sekarang orang-orang datang lagi, dan ceritanya ikut masuk.',
    alasan: 'Pasar dibuka tepat di belakangnya, supaya yang baru datang langsung disambut ramai.',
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
    alasan: 'Jalannya lurus dari Gerbang ke Pohon, jadi semua yang datang memulai dari sini.',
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
    alasan: 'Pohon ini yang bertahan lebih dulu. Kotanya tumbuh lagi mengelilinginya, jadi jalan-jalannya bertemu di sini.',
    cta: 'Siram pohon ini',
    route: '/26',
    accent: '#7aa858',
  },
  telaga: {
    id: 'telaga',
    name: 'Telaga Harapan',
    eyebrow: 'Telaga pulih',
    longDesc:
      'Air kembali. Teratai mekar lagi, satu per satu, seperti yang dulu. Setiap kuncup yang buka — satu harapan yang akhirnya disampaikan. Dunia ini hidup lagi, karena kalian.',
    alasan: 'Letaknya di sisi yang tenang, jauh dari pasar, supaya harapan bisa ditulis pelan-pelan.',
    cta: 'Masuki telaga',
    route: '/armeniacaTown/r3',
    accent: '#a8c8e0',
  },
  arsip: {
    id: 'arsip',
    name: 'Perpustakaan',
    eyebrow: 'Rak berdiri lagi',
    longDesc:
      'Rak berdiri lagi. Kertas balik ke tempat. Atap tetap jebol — luka itu sengaja ditinggal, biar yang baca di sini ingat: ini bukan ruangan yang utuh dari awal. Ini ruangan yang bertahan.',
    alasan: 'Berseberangan dengan Telaga: di sana harapan dititipkan, di sini yang sudah terjadi disimpan.',
    cta: 'Masuki perpustakaan',
    route: '/armeniacaTown/r2',
    accent: '#e8d4a8',
  },
  menara: {
    id: 'menara',
    name: 'Menara Jam',
    eyebrow: 'Jam pulih',
    longDesc:
      'Dua jarum lengkap, dial bersih, kaca patri di belakangnya nyala lembut. Bel hourly chime berdentang halus tiap jam. Almanak Kota di base menara — daftar tanggal-tanggal milestone perjalanan Eli — bisa dibaca lagi. Kota inget waktu, dan ingatannya jalan tiap detik.',
    alasan: 'Berdiri segaris dengan Gerbang dan Pohon, jadi menaranya kelihatan sejak orang masuk.',
    cta: 'Masuki menara',
    route: '/armeniacaTown/r4',
    accent: '#e8d4a8',
  },
  panggung: {
    id: 'panggung',
    name: 'Panggung Terbuka',
    eyebrow: 'Lampu nyala',
    longDesc:
      'Satu spotlight, satu panggung. Audience-nya sengaja ditinggal kosong di belakang — biar tiap orang yang masuk ke sini bisa duduk di mana aja. Tirai utuh, papan stage di-polish. Yang penting bukan siapa yang nonton; yang penting cerita-cerita itu masih dipentasin.',
    alasan: 'Dekat pasar dan Gerbang, karena panggung butuh orang yang lewat lalu berhenti menonton.',
    cta: 'Masuki panggung',
    route: '/armeniacaTown/r5',
    accent: '#e8d4a8',
  },
};
