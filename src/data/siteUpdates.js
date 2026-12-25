/**
 * "Baru di Armeniaca" — what changed on the site, written by hand for
 * visitors (not a commit log). Add one line when a change is worth a
 * returning fan's attention; skip fixes nobody would notice.
 *
 * { date: 'YYYY-MM-DD', title, text, to, icon }
 *
 * REVOICE is the exception: it has one line, for Eli's newest episode,
 * made from ELI_PROJECTS. Adding the next episode there replaces it, so
 * an older REVOICE line expires on its own instead of piling up.
 */
import { ELI_PROJECTS } from './eliProfile';

const ORDINAL = ['pertama', 'kedua', 'ketiga', 'keempat', 'kelima', 'keenam', 'ketujuh', 'kedelapan', 'kesembilan', 'kesepuluh'];
const dayMonth = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** The REVOICE line: Eli's newest episode in `projects`, or null when there is none. */
export const revoiceUpdate = (projects = ELI_PROJECTS) => {
  const project = projects.find((p) => p.id === 'revoice');
  const episodes = project?.episodes || [];
  if (!episodes.length) return null;
  const newest = episodes.reduce((a, b) => (b.date > a.date ? b : a));
  const nth = ORDINAL[episodes.length - 1] || `ke-${episodes.length}`;
  return {
    date: newest.date,
    title: `REVOICE: ${newest.song}`,
    text: `Episode ${nth} Eli di JKT48 Vocal Project "REVOICE", tayang ${dayMonth.format(new Date(`${newest.date}T00:00:00Z`))}.${episodes.length > 1 ? ' Tonton bersama episode sebelumnya di Diskografi.' : ''}`,
    to: `/profile#project-${project.id}`,
    icon: 'ri-mic-2-line',
  };
};

const WRITTEN = [
  {
    date: '2026-12-27',
    title: 'Hanbok merah di Lemari Eli',
    text: 'Atasan Hanbok Merah berpita, dan Rok Ekor Hitam yang pendek di depan dan panjang di belakang. Keduanya bisa dipadukan dengan baju lain, atau langsung lengkap di Setelan Hanbok Malam.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-26',
    title: '12 setelan baru di Lemari Eli',
    text: 'Sekali ketuk langsung lengkap: zoo keeper, hari pertama kerja, Jumat batik, koboi biru, kelas balet, dan lainnya.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-26',
    title: 'Seragam zoo keeper di Lemari Eli',
    text: 'Seragam, Topi Safari, Boots Karet, dan Ember Pakan berisi wortel dan pisang.',
    to: '/mini-games/lemari',
    icon: 'ri-footprint-line',
  },
  {
    date: '2026-12-26',
    title: 'Baju kantoran di Lemari Eli',
    text: 'Kemeja Kantor, Blus Pita Satin, Batik Jumat, Rompi Kantor, Blazer Panjang, Celana Bahan, Rok Span Midi, dan Kartu Pegawai.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-air-line',
  },
  {
    date: '2026-12-26',
    title: 'Kilas tren 2020–2025 di Lemari Eli',
    text: 'Dua barang untuk tiap tahun: dari Setelan Gradasi dan Setelan Velour, sampai Rok Balon, Jaket Barn, dan Boots Koboi.',
    to: '/mini-games/lemari',
    icon: 'ri-history-line',
  },
  {
    date: '2026-12-26',
    title: 'Gaya 2026 di Lemari Eli',
    text: 'Kardigan Mentega, Rompi Argyle, Blus Polkadot, Jaket Kerah Tinggi, Celana Barrel, Celana Capri, Atasan Peplum, dan Rok Renda Tumpuk.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-26',
    title: 'Baju kasual di Lemari Eli',
    text: 'Overall Denim, Kemeja Kotak, Jins Longgar, Jersey Basket, dan Tank Top Lucu yang gambarnya beda di tiap warna. Ada juga laci Setelan: sepuluh padanan siap pakai.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-26',
    title: 'Baju tradisional Indonesia di Lemari Eli',
    text: 'Baju Bodo, Baju Kurung Minang, Kebaya Bali, Kebaya Encim, Baju Dayak, Kebaya Ulos, dan Busana Aceh, dengan Suntiang, Bunga Kamboja, dan Ikat Kepala Dayak.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-26',
    title: 'Dua belas barang baru di Lemari Eli',
    text: 'Gaun Putri Duyung, Kebaya Modern, Piyama Beruang, Gaun Majalah Putri, jaket kulit dan boots motor, Kaos Loreng, Rok Panjang Tebal, Celana Basket, Kupluk, Gelang Tumpuk, dan layangan.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-26',
    title: 'Gaun bangsawan di Lemari Eli',
    text: 'Gaun Inggris dari zaman Regency sampai Victoria, busana istana Korea dari Goguryeo sampai Joseon, dan gaya Eropa: dirndl, gaun Paris, gaun putri, trench coat. Ada juga tiga topi pet, dan Kostum kini punya laci sendiri.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-25',
    title: 'Cek keberuntunganmu di 2027',
    text: 'Menurut takhayul, tapi jangan dipercaya. Tiap bulan ada satu, dari kejatuhan cicak sampai semanggi daun empat, dan Arme selalu punya jawabannya. Satu kertas untuk setahun, dengan satu foto Eli.',
    to: '/mini-games/omikuji/2027',
    icon: 'ri-flower-line',
  },
  {
    date: '2026-12-25',
    title: 'Natal di Lemari Eli',
    text: 'Gaun Santa, kostum rusa, dan kostum Sinterklas lengkap dengan janggutnya. Ada juga gaya Korea: setelan tweed, jaket bulu, bomber, leg warmer, dan hanbok bunga aprikot.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-25',
    title: 'HP Gyaru Eli',
    text: 'HP lipat berpita macan yang didandani seperti outfit Eli di Jogja, dengan satu permata untuk tiap show teaternya. Tulis sesuatu untuk Eli di balik tutup baterainya, lalu simpan gambarnya.',
    to: '/mini-games/hp-gyaru',
    icon: 'ri-smartphone-line',
  },
  {
    date: '2026-12-24',
    title: 'Omikuji Lembayung, meja baru',
    text: 'Tiap hari satu takhayul datang ke meja Arme. Kocok kotaknya, buka laci nomormu, dan kertasnya bilang kamu mujur atau apes. Patungnya lalu masuk ke rakmu, dan tiap laci menyimpan satu foto Eli.',
    to: '/mini-games/omikuji',
    icon: 'ri-file-paper-2-line',
  },
  {
    date: '2026-12-24',
    title: 'Ke mana saja Eli di 2026',
    text: 'Delapan kota, semua show dan acaranya, dan jarak antarkotanya di satu peta. Gulir daftarnya, duyungnya ikut berenang. Di Eli 2026 Wrapped, petanya jadi laut tiga dimensi.',
    to: '/rekap-2026',
    icon: 'ri-map-2-line',
  },
  {
    date: '2026-12-24',
    title: 'Lemari Eli makin lucu',
    text: 'Enam kostum panggung baru, 47 muka Eli, colek pipi Eli, dan stiker. Simpan gayamu sebagai photobooth.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-24',
    title: 'Eli 2026 Wrapped',
    text: 'Setahun Eli dari dasar laut: satu sisik duyung untuk tiap show, satu mutiara untuk tiap live, koper penuh stiker, dan musik di tiap bagian. Tandai show yang kamu tonton, lalu simpan gambarnya.',
    to: '/wrapped-2026',
    icon: 'ri-sparkling-2-line',
  },
  {
    date: '2026-12-22',
    title: 'Perjalanan panggung Eli',
    text: 'Semua show teater Eli sejak debut dalam satu garis, dengan tanda di setiap show ke-100. Angkanya bertambah sendiri setiap kali Eli tampil.',
    to: '/',
    icon: 'ri-mic-line',
  },
  {
    date: '2026-12-20',
    title: 'Malam Lentera usai',
    text: 'Siraman kalian menyalakan 27.924 lentera, dan kelima belas lentera besarnya menyala. Lima belas momen Eli masih bisa dibuka di sana.',
    to: '/malam-lentera',
    icon: 'ri-sparkling-2-line',
  },
  {
    date: '2026-12-17',
    title: 'Omikuji Lembayung',
    text: 'Satu kertas semangat sehari dari Arme. Buka kertasmu, temukan lagu unit dan satu fakta Eli dari live-nya, lalu ikat di tali atau simpan.',
    to: '/mini-games/omikuji',
    icon: 'ri-file-paper-2-line',
  },
  {
    date: '2026-12-07',
    title: 'Lentera Harapan',
    text: 'Tulis harapan untuk lembaran baru Eli di Terminal Senja, ArmeniacaTown. Kalau kamu setuju, harapanmu ikut dikirim untuk petal book Eli.',
    to: '/armeniacaTown',
    icon: 'ri-quill-pen-line',
  },
  {
    date: '2026-12-07',
    title: 'Lemari Eli layar penuh',
    text: 'Ruang gantinya kini satu layar penuh, dengan 25 baju harian baru.',
    to: '/mini-games/lemari',
    icon: 'ri-t-shirt-line',
  },
  {
    date: '2026-12-06',
    title: 'Kereta Kenangan',
    text: 'ArmeniacaTown dibangun ulang, dan kini punya stasiun: naik keretanya untuk menyusuri perjalanan Eli dari pulau ke pulau.',
    to: '/armeniacaTown',
    icon: 'ri-map-2-line',
  },
  {
    date: '2026-12-03',
    title: 'Foto Bareng',
    text: 'Photobox online untuk 2–4 penggemar dari HP masing-masing: gabung pakai kode, hitung mundur bareng, semua dapat strip yang sama.',
    to: '/photostrip/bareng',
    icon: 'ri-camera-line',
  },
  {
    date: '2026-12-03',
    title: 'Kapan Ini? & Top 10 Lagu Eli',
    text: 'Tebak bulan dan tahun satu foto arsip setiap hari, atau pilih lagu unit satu per satu sampai Top 10 versimu terbentuk.',
    to: '/mini-games',
    icon: 'ri-calendar-check-line',
  },
  {
    date: '2026-12-03',
    title: 'Kabar kelulusan Eli',
    text: 'Eli mengumumkan kelulusannya di pertunjukan Cara Meminum Ramune, 3 Desember 2026. Ringkasannya ada di Berita, dan momennya sudah masuk Perjalanan Eli.',
    to: '/news/eli-umumkan-kelulusan',
    icon: 'ri-graduation-cap-line',
  },
  {
    date: '2026-11-24',
    title: 'Ringkasan mingguan',
    text: 'Seminggu live Eli dalam satu halaman: berapa kali live, menit terlama, kata favorit penonton, dan momen dari Eli Notes.',
    to: '/rekap-live/minggu',
    icon: 'ri-calendar-2-line',
  },
  {
    date: '2026-11-24',
    title: 'Momen privat tidak dicatat',
    text: 'Kalau Eli bilang "kita-kita aja yang tau ya" atau "jangan diklip", bagian live itu dilewati di Eli Notes dan Rekap Live.',
    to: '/eli-notes',
    icon: 'ri-lock-line',
  },
  {
    date: '2026-11-24',
    title: 'Status M&G per sesi',
    text: 'Jadwal kini menampilkan sesi M&G dan 2-Shot Eli lengkap dengan status sold out atau tersedia.',
    to: '/schedule',
    icon: 'ri-ticket-2-line',
  },
  {
    date: '2026-11-24',
    title: 'Linimasa: 400 show theater',
    text: 'Eli mencapai show ke-400 pada 24 Juli 2026 di "Ramune no Nomikata".',
    to: '/profile#timeline',
    icon: 'ri-medal-line',
  },
  {
    date: '2026-11-24',
    title: 'Beranda baru',
    text: 'Rekap live, Eli Notes, dan kata hari ini kini ada di satu tempat.',
    to: '/',
    icon: 'ri-home-heart-line',
  },
  {
    date: '2026-11-24',
    title: 'Linimasa: MV "Ayo Senyumlah"',
    text: 'Momen terbaru Eli di single ke-28 JKT48.',
    to: '/profile#timeline',
    icon: 'ri-film-line',
  },
  {
    date: '2026-11-24',
    title: 'Arcade Mini Games',
    text: 'Daftar "Hari ini" dan semua game dalam satu halaman.',
    to: '/mini-games',
    icon: 'ri-gamepad-line',
  },
  {
    date: '2026-11-23',
    title: 'Binder Koleksi ArmePack',
    text: 'Susun kartu per set, ambil hadiah set, tukar kartu dobel jadi buah.',
    to: '/armepack',
    icon: 'ri-book-3-line',
  },
  {
    date: '2026-11-23',
    title: 'Rekap Live',
    text: 'Ringkasan setiap live Eli yang terbit sendiri setelah live selesai.',
    to: '/rekap-live',
    icon: 'ri-bar-chart-2-line',
  },
  {
    date: '2026-11-23',
    title: 'Eli Notes & Tebak Momen',
    text: 'Catatan kecil dari live Eli, lengkap dengan kuis tebak harinya.',
    to: '/eli-notes',
    icon: 'ri-sticky-note-line',
  },
  {
    date: '2026-11-22',
    title: 'Album Momen & Cerita Penggemar',
    text: 'Momen penting dalam satu album, dan cerita dari sesama fans.',
    to: '/momen',
    icon: 'ri-gallery-line',
  },
];

/** Newest first; on the same day the REVOICE line comes first. */
export const SITE_UPDATES = [revoiceUpdate(), ...WRITTEN].filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));
