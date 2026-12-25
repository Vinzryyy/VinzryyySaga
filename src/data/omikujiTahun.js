/**
 * Keberuntungan 2027 — the once-a-year paper of Omikuji Lembayung: which
 * months bloom on your branch, what Arme says about the year, and three small
 * plans for it. The number, its rank and its photo of Eli are the daily
 * box's own (data/omikuji.js); only the words here are new.
 *
 * DRAFT COPY by Claude, under the same house rules as data/omikuji.js, for
 * the site owner to read and edit: Arme speaks, never Eli; suggest, never
 * predict; nothing that reads as gambling, no romance. Nothing here says
 * where or whether Eli performs in 2027. src/lib/__tests__/omikujiTahun.test.js
 * keeps the lengths and the banned words.
 */

export const YEAR = 2027;
export const YEAR_PATH = '/mini-games/omikuji/2027';
/** The address people can type, printed on the story card. */
export const YEAR_SHORT = '/2027';
/** Until this WIB day the site invites to it; the paper itself stays open. */
export const YEAR_UNTIL = '2027-01-31';

export const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** A blossom is a bud, half open or in full bloom. */
export const BUD = 0;
export const HALF = 1;
export const FULL = 2;
export const BLOOM_NAMES = ['masih kuncup', 'setengah mekar', 'mekar penuh'];

/**
 * How many months bloom, by rank: [full, half], the rest are buds. 末吉
 * ("datang belakangan") opens towards the end of the year, with a month more
 * or less of each; 中吉 takes turns.
 */
export const BLOOMS = {
  daidai: [12, 0],
  dai: [6, 4],
  kichi: [5, 4],
  chu: [4, 4],
  sho: [3, 6],
  sue: [4, 3],
  mibun: [0, 0],
};

/** What Arme says about the whole year. */
export const YEAR_ARME = {
  daidai: ['Satu tahun mekar semua. Arme sampai bengong.', 'Rantingnya penuh! Arme kehabisan vas.'],
  dai: ['Rantingmu ramai! Nikmati satu-satu, ya.', 'Tahun yang wangi. Bagi-bagi ke teman, ya.', 'Arme cari vas yang lebih besar dulu.'],
  kichi: [
    'Banyak yang mekar, sisanya menyusul.', 'Tahun yang enak buat mulai hal baru.',
    'Ada bunga, ada kuncup. Pas, nggak bosan.', 'Siram sedikit tiap hari, tengok sesekali.',
  ],
  chu: ['Mekarnya gantian. Selalu ada yang ditunggu.', 'Ada bulan ramai, ada bulan rebahan.', 'Setengah mekar itu juga sudah cantik.'],
  sho: ['Bunganya kecil-kecil, wanginya tetap sampai.', 'Senang yang kecil, dikumpulin jadi banyak.', 'Satu bunga cukup buat alasan senyum.'],
  sue: ['Mekarnya belakangan. Sabar, pemandangannya bagus.', 'Awal tahun isi tenaga dulu, ya.', 'Yang mekar terakhir biasanya paling difoto.'],
  mibun: ['Kertas paling jarang! Ceritanya kamu yang tulis.'],
};

/** One line for a month, by how far its blossom is open. */
export const MONTH_LINES = [
  [
    'Bulan rebahan. Arme yang jaga.',
    'Nggak harus produktif. Minum dulu.',
    'Kumpulin tenaga, jangan kumpulin tab.',
    'Selimut, teh hangat, lagu pelan.',
    'Nabung dulu: uang, tenaga, senyum.',
    'Boleh bilang capek. Arme dengerin.',
    'Lewat pelan-pelan, sambil ngemil.',
    'Akarnya lagi kerja. Kelihatannya aja diam.',
    'Libur dari drama, sebulan aja.',
    'Hujan? Bagus, rantingnya minum.',
    'Belum waktunya. Nggak apa-apa.',
    'Peluk boneka, matikan notif.',
  ],
  [
    'Setengah dulu. Setengahnya jalan-jalan.',
    'Pelan juga sampai. Cek playlist-mu.',
    'Siram pakai tidur cukup.',
    'Pilih satu saja, yang lain nanti.',
    'Santai. Rencana\u00a0B juga rencana.',
    'Beresin meja, kepala ikut lega.',
    'Nonton dari rumah pun jadi.',
    'Satu langkah, lalu camilan.',
    'Tanya kabar teman yang lama diam.',
    'Bawa payung, bawa senyum.',
    'Coba menu baru. Satu suap dulu.',
    'Catat yang lucu, baca pas capek.',
  ],
  [
    'Bulan bagus buat ketemu teman nobar.',
    'Rencana yang ditunda? Coba di sini.',
    'Foto yang banyak, ceritain nanti.',
    'Boleh berisik. Arme ikut chant.',
    'Kabar baik? Kirim duluan.',
    'Pakai baju favorit, nggak usah nunggu.',
    'Ajak orang baru, pulang bawa cerita.',
    'Nyanyi keras-keras. Di kamar juga boleh.',
    'Yang susah, kerjain di bulan ini.',
    'Traktir diri sendiri sekali, ya.',
    'Tulis tiga hal yang bikin kamu senang.',
    'Jangan cuma scroll. Berangkat!',
  ],
];

/** Days that come back every year, from data/eliProfile.js: they hold for 2027 whatever happens. */
export const MONTH_DATES = {
  5: '15 Juni, ulang tahun Eli.',
  8: '29 September, sembilan tahun sejak Eli lulus audisi JKT48.',
  11: '16 Desember, sembilan tahun sejak debut teater Eli.',
};

/** Three small plans, one from each pool. */
export const PLAN_LABELS = { mulai: 'Mulai', jaga: 'Jaga', lepas: 'Lepas' };
export const PLANS = {
  mulai: [
    'Hafalin satu chant sampai lancar.',
    'Ajak satu teman baru nonton.',
    'Tulis jurnal tiap habis nonton.',
    'Cetak foto, bukan cuma di HP.',
    'Jalan pagi, biar kuat antre.',
    'Belajar satu resep camilan nobar.',
    'Nabung receh buat tiket.',
    'Kenalan dengan fans sebelahmu.',
    'Putar lagu yang jarang didengar.',
    'Nonton sampai encore selesai.',
    'Bikin karya kecil buat oshi.',
    'Rapiin galeri, satu folder dulu.',
  ],
  jaga: [
    'Teman nobar yang itu-itu juga.',
    'Jam tidur, walau live-nya malam.',
    'Suara, buat chant lagu terakhir.',
    'Kebiasaan bilang terima kasih.',
    'Dompet, sebelum lihat merch.',
    'Komentar baik di tiap postingan.',
    'Lightstick, baterainya juga.',
    'Kuota, buat live dadakan.',
    'Badan: makan dulu, antre nanti.',
    'Rahasia teman, aman di kamu.',
    'Jatah libur, buat diri sendiri.',
    'Foto-foto lama dan ceritanya.',
  ],
  lepas: [
    'Rasa bersalah kalau absen nonton.',
    'Drama timeline.',
    'Tab war yang sudah sold out.',
    'Banding-bandingin koleksi.',
    'Debat setlist jam dua pagi.',
    'Screenshot yang sudah 40 ribu.',
    'Kebiasaan lupa minum.',
    'Takut salah gerakan lightstick.',
    'Gengsi buat nyapa duluan.',
    'Nunda tidur demi satu video lagi.',
    'Kesal karena tiket nggak dapat.',
    'Notif grup yang sudah seribu.',
  ],
};
