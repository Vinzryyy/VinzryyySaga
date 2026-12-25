/**
 * Keberuntungan 2027 — the once-a-year paper of Omikuji Lembayung, read from
 * superstitions: twelve months on a branch, one superstition for each
 * (data/omikujiOmens.js), what Arme says about the year, a charm against bad
 * luck and a taboo. The number, its rank and its photo of Eli are the daily
 * box's own (data/omikuji.js); only the words here are new.
 *
 * DRAFT COPY by Claude, under the same house rules as data/omikuji.js, for
 * the site owner to read and edit: Arme speaks, never Eli; a joke, never a
 * prediction; nothing that reads as gambling, no romance. Nothing here says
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
  daidai: ['Semua bulan mekar. Cicaknya ikut tepuk tangan.', 'Kucing hitam lewat, eh, malah bawa bunga.'],
  dai: ['Tahun ini cicak jatuh pun minta maaf dulu.', 'Mujurnya banyak. Bagi-bagi ke teman, ya.', 'Arme cari vas yang lebih besar dulu.'],
  kichi: [
    'Banyak mujurnya. Sialnya cuma numpang lewat.', 'Kejatuhan cicak? Anggap aja disapa.',
    'Ada mujur, ada apes dikit. Pas, nggak bosan.', 'Siram rantingnya, jangan cicaknya.',
  ],
  chu: ['Mujur sama apesnya gantian, kayak jadwal piket.', 'Ada bulan mujur, ada bulan rebahan.', 'Kucing hitamnya netral. Arme sudah tanya.'],
  sho: ['Mujur kecil-kecil, dikumpulin jadi banyak.', 'Nemu koin di jalan juga namanya mujur.', 'Satu bunga cukup buat alasan senyum.'],
  sue: ['Mujurnya belakangan. Sabar, lagi kena macet.', 'Awal tahun isi tenaga dulu, ya.', 'Yang mekar terakhir biasanya paling difoto.'],
  mibun: ['Kertas paling jarang! Takhayulnya aja bingung.'],
};

/** Days worth knowing. Eli's come back every year (data/eliProfile.js), so they hold for 2027 whatever happens; the 13th of August is the year's only Friday the 13th. */
export const MONTH_DATES = {
  5: '15 Juni, ulang tahun Eli.',
  7: '13 Agustus, satu-satunya Jumat tanggal 13 di 2027.',
  8: '29 September, sembilan tahun sejak Eli lulus audisi JKT48.',
  11: '16 Desember, sembilan tahun sejak debut teater Eli.',
};

/** Arme's own superstitions, one of each on a paper: what keeps bad luck away, and what is not done. */
export const TIP_LABELS = { ward: 'Penangkal', taboo: 'Pamali' };
export const TIPS = {
  ward: [
    'Bangun, minum dulu, baru buka HP.',
    'Kaki kanan duluan. Kiri nyusul.',
    'Cas HP dan lightstick dari malam.',
    'Bawa dua tisu, satu buat orang.',
    'Taruh kunci di tempat yang sama.',
    'Dengar satu lagu sampai habis.',
    'Bilang makasih ke abang ojek.',
    'Setrika baju nobar dari semalam.',
    'Datang lebih awal, senyum duluan.',
    'Simpan camilan di tas. Selalu.',
    'Cek cuaca dulu, baru cek outfit.',
    'Tidur sebelum jam dua belas.',
  ],
  taboo: [
    'Spoiler setlist ke yang mau nonton.',
    'Nunda tidur demi satu video lagi.',
    'Bilang lima menit, datang sejam.',
    'Baca komentar sebelum sarapan.',
    'Pinjam lightstick, lupa balikin.',
    'Bilang gampang sebelum dicoba.',
    'Makan mi di atas kasur.',
    'Numpuk cucian sampai jadi gunung.',
    'Nyanyi kencang pas semua diam.',
    'Banding-bandingin koleksi orang.',
    'Lupa makan gara-gara antre.',
    'Nyimpan screenshot sampai 40 ribu.',
  ],
};
