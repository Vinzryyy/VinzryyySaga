/**
 * Omikuji Lembayung — a once-a-day paper slip from Arme (reports/Omikuji
 * Lembayung keren dan viral.md). This file is the whole box: 100 numbered
 * slips with a fixed rank each, the pools the other lines are drawn from,
 * and the Eli facts on the chips.
 *
 * DRAFT COPY. Written by Claude from the style guide in
 * research_notes/Omikuji Lembayung keren dan viral/copy_craft.md and the fan
 * vocabulary in fan_vernacular.md. The site owner reads and edits every line
 * before launch; src/lib/__tests__/omikuji.test.js keeps the limits below.
 *
 * House rules for every line (the test checks lengths and the banned words):
 *   - Arme speaks, never Eli. Eli appears only as fact (song titles from
 *     the show log, items she told about herself in her lives, with source).
 *   - Suggest, never predict: no "pasti", no "kamu akan", no promised news.
 *   - Nothing that reads as gambling (hoki, menang, jackpot, gacha…), no
 *     "jimat", no "bencana" as a joke, no romance, no ranking of members.
 *   - Arme line ≤ 40 characters, fan lines ≤ 33, pantun lines ≤ 34.
 *   - Fans say chant/MIX (not "call"), verif/apply/war, -in verbs.
 *
 * Ranks follow the Sensō-ji box: 17 of 100 slips are 大吉 or better, and the
 * floor is 末吉 ("keberuntungan datang belakangan") instead of 凶.
 */

export const OMIKUJI_LAUNCH = '2026-12-17'; // 15 tahun JKT48; see the report's timing section
export const OMIKUJI_PATH = '/mini-games/omikuji';

/**
 * Dated editions (WIB days, inclusive): a stamp on the slip and the card,
 * Arme's greeting, and the edition's name in the share line. The soft
 * launch carries the 15th anniversary; the new year is the main push
 * (see the report's timing section). Nothing else changes: same box,
 * same odds.
 */
export const EDITIONS = [
  {
    id: 'limabelas', from: '2026-12-17', to: '2026-12-20', name: 'Edisi 15 Tahun', stamp: '15', stampSub: 'TAHUN',
    greeting: 'Edisi 15 Tahun JKT48! Kertasnya pakai cap khusus.', note: 'Cap edisi 15 Tahun JKT48 · Ayo senyumlah!',
  },
  {
    id: 'tahunbaru', from: '2026-12-31', to: '2027-01-18', name: 'Edisi Tahun Baru', stamp: '2027', stampSub: 'BARU',
    greeting: 'Edisi Tahun Baru! Kertasnya pakai cap 2027.', note: 'Cap edisi Tahun Baru 2027',
    hour: 'dawn', // the table stands before the year's first sunrise
  },
];
/** From this day, a visitor's first slip of the year says so. */
export const FIRST_OF_YEAR = '2027-01-01';

/** Things to find in the Buku Omikuji: cosmetic, never a reward. */
export const BADGES = [
  { id: 'daidai', name: 'Lencana 大大吉', desc: 'Menarik kertas di puncak tangga.', tier: 'daidai' },
  { id: 'sabar', name: 'Kertas Paling Sabar', desc: 'Menarik 末吉, keberuntungan yang datang belakangan.', tier: 'sue' },
  { id: 'duyung', name: 'Edisi Putri Duyung', desc: 'Menemukan kertas turquoise yang cuma satu di kotak.', no: 3 },
  { id: 'mibun', name: 'Belum Ditentukan', desc: 'Menemukan satu-satunya kertas di luar tangga.', no: 50 },
];

/** Ladder from the floor up; 吉凶未分 sits off the ladder. */
export const LADDER = ['sue', 'sho', 'chu', 'kichi', 'dai', 'daidai'];

export const TIERS = {
  daidai: { id: 'daidai', slug: 'daidaikichi', kanji: '大大吉', name: 'Keberuntungan luar biasa', read: 'dai-dai-kichi', sticker: 'sparkling', up: true, rare: true },
  dai: { id: 'dai', slug: 'daikichi', kanji: '大吉', name: 'Keberuntungan besar', read: 'dai-kichi', sticker: 'thumbup', up: true },
  kichi: { id: 'kichi', slug: 'kichi', kanji: '吉', name: 'Beruntung', read: 'kichi', sticker: 'lightstick', up: true },
  chu: { id: 'chu', slug: 'chukichi', kanji: '中吉', name: 'Cukup beruntung', read: 'chū-kichi', sticker: 'laugh' },
  sho: { id: 'sho', slug: 'shokichi', kanji: '小吉', name: 'Beruntung kecil', read: 'shō-kichi', sticker: 'pat', low: true },
  sue: { id: 'sue', slug: 'suekichi', kanji: '末吉', name: 'Keberuntungan datang belakangan', read: 'sue-kichi', sticker: 'sleep', low: true },
  mibun: { id: 'mibun', slug: 'mibun', kanji: '吉凶未分', name: 'Belum ditentukan', read: 'kikkyō mibun', sticker: 'question', rare: true, offLadder: true },
};

// One line from Arme per slip, by rank. Numbers were spread over the box
// once (fixed seed) and stay fixed, so "No. 37" always means the same slip.
const ARME = {
  daidai: {
    3: 'Lentera kota nyala buat kertas ini.',
    58: 'Langit sepakat: hari ini kamu duluan.',
  },
  dai: {
    4: 'Hari baik buat nyanyi. Di kamar mandi.',
    12: 'Hati tenang, sinyal kencang.',
    21: 'Lebih seru dari nonton? Nonton lagi.',
    25: 'Kamu tokoh utama hari ini. Serius.',
    37: 'Sinyal penuh, baterai penuh, hati penuh.',
    42: 'Datang tepat waktu. Pulang bawa cerita.',
    68: 'Senyum dulu. Sisanya ikut senyum.',
    71: 'Baju favorit? Pakai hari ini.',
    77: 'Kertas bagus. Jangan buat bungkus cilok.',
    80: 'Langkahmu ringan. Sepatunya juga.',
    89: 'Hari ini boleh berisik. Sedikit.',
    90: 'Notif dibuka pelan, senyum panjang.',
    92: 'Semangatmu kelihatan dari sini. Silau.',
    96: 'Pesan baik, kirim sekarang.',
    100: 'Kopi pagi pas di lidah. Mulai dari situ.',
  },
  kichi: {
    1: 'Kata Menara Jam: tidur jam sepuluh.',
    2: 'Bawa botol, bawa bekal, bawa sabar.',
    14: 'Hari adem. Camilan di tas, siap.',
    18: 'Air putih dulu, drama nanti.',
    19: 'Hari biasa yang enak. Itu langka, lho.',
    27: 'Telaga tenang. Kamu boleh santai.',
    28: 'Playlist berantakan? Beresin satu.',
    29: 'Cilok hangat, hati hangat.',
    32: 'Ada lagu baru di kepalamu? Sambut.',
    38: 'Beresin meja, pikiran ikut rapi.',
    41: 'Langit sore lagi bagus. Foto, yuk.',
    45: 'Bekal terbaik hari ini: ubi rebus.',
    46: 'Satu tawa kecil cukup buat hari ini.',
    47: 'Lightstick-mu kangen dinyalakan.',
    55: 'Makan siang dulu, scroll timeline nanti.',
    56: 'Show favorit? Putar ulang, boleh.',
    57: 'Sapa teman lama. Cukup satu stiker.',
    64: 'Pakai wangi favoritmu hari ini.',
    65: 'Tulis daftar kecil. Coret satu.',
    72: 'Soy milk tea dulu, baru mikir.',
    73: 'Tidur cukup bikin pagi lebih jernih.',
    74: 'Senyum ke cermin. Cerminnya balas.',
    75: 'Lagu lama, rasa baru. Coba putar.',
    76: 'Payung di tas, hati tenang.',
    81: 'Kirim stiker lucu ke grup nobar.',
    83: 'Hari ini cocok buat cerita receh.',
    91: 'Minum teh hangat, pelan-pelan aja.',
    93: 'Sepatu andalan hari ini: boots.',
    95: 'Arme simpan satu lentera buatmu.',
    98: 'Lagu favorit, volume secukupnya.',
  },
  chu: {
    9: 'Debat setlist? Ngalah. Kamu tetap benar.',
    13: 'Lagu nyangkut? Anggap aja tamu.',
    16: 'Setengah cerah. Bawa jaket tipis.',
    17: 'Pelan dulu, gas nanti.',
    22: 'Setengah semangat? Isi pakai camilan.',
    34: 'Grup chat ramai? Baca pas lagi santai.',
    40: 'Ke warung pun bisa jadi petualangan.',
    51: 'Kerjaan kecil dulu. Yang besar ikut.',
    52: 'Menara Jam agak telat. Kamu jangan.',
    63: 'Video sains dulu, tidur kemudian.',
    78: 'Charger di tas, drama di rumah.',
    86: 'Notif boleh nunggu. Makanmu jangan.',
    88: 'Lightstick tidur dulu. Kamu juga.',
    94: 'Kopi setengah gelas. Cukup.',
    97: 'Rencana B siap? Simpan di saku.',
  },
  sho: {
    5: 'Situasi genting: baterai tinggal 5%.',
    7: 'Langkah kecil dulu. Misalnya ke dapur.',
    10: 'Mendung sebentar. Lentera tetap ada.',
    11: 'Peringatan dini: kuota menipis.',
    26: 'Kalau capek, duduk. Itu juga gerak.',
    33: 'Kopinya pahit? Tambah creamer.',
    35: 'Scroll secukupnya, sisanya tidur.',
    36: 'Hari ini cukup jadi penonton.',
    39: 'Info penting: camilan habis. Beli lagi.',
    44: 'Pelan-pelan, kertasnya nggak lari.',
    53: 'Dinosaurus pun dulu cuma telur.',
    54: 'Jangan lupa makan. Arme ingetin.',
    67: 'Cuaca hati: berawan, boleh berteduh.',
    70: 'Volume dikecilin, hati dilegain.',
    84: 'Latihan bilang nggak apa-apa.',
    85: 'Lampu redup, pikiran ikut rehat.',
    87: 'Ancaman serius: tab browser kebanyakan.',
    99: 'Kertas kecil, pelukan besar.',
  },
  sue: {
    6: 'Keberuntunganmu lagi antre. Santai.',
    8: 'Kertasmu lagi istirahat. Kamu juga, ya.',
    15: 'Bintang muncul satu-satu. Sabar, ya.',
    20: 'Titip harapanmu di tali. Arme jagain.',
    23: 'Hari latihan sabar. Besok kertas baru.',
    24: 'Bunga aprikot belum mekar. Tunggu.',
    30: 'Ikat kertas ini. Sisanya biar Arme.',
    31: 'Hari tenang, nggak harus ramai.',
    43: 'Loading 99%. Tunggu sebentar lagi.',
    48: 'Lentera kecil tetap kelihatan dari jauh.',
    49: 'Hari ini cukup bertahan. Itu hebat.',
    59: 'Piyama paling lucu, tidur paling awal.',
    60: 'Kertas ini malu-malu. Nggak apa-apa.',
    61: 'Antre lama? Bawa camilan yang banyak.',
    62: 'Rehat dulu. Kota biar Arme yang jaga.',
    66: 'Mode hemat daya: aktif sampai besok.',
    69: 'Hari mendung, playlist mellow. Pas.',
    79: 'Arme temani dari tali omikuji.',
    82: 'Nunggu itu capek. Arme temani, ya.',
  },
  mibun: {
    50: 'Arme juga belum tahu. Seru, kan?',
  },
};

/** The rare edition slips get their own look, pantun and item. */
const SPECIAL = { 3: 'mermaid' };

export const SLIPS = Object.entries(ARME)
  .flatMap(([tier, lines]) => Object.entries(lines).map(([no, arme]) => ({
    no: Number(no), tier, arme, ...(SPECIAL[no] ? { special: SPECIAL[no] } : {}),
  })))
  .sort((a, b) => a.no - b.no);

/**
 * Fan-life lines, three per slip (one from each pool). `up` lines go on
 * 吉 and better, `soft` lines on 中吉 and below, `any` on all.
 */
export const LINE_LABELS = { tiket: 'War tiket', nonton: 'Nonton', oshi: 'Oshi' };

export const LINES = {
  tiket: [
    { t: 'Cek poin dulu, baru apply.', tone: 'any' },
    { t: 'Cek status verif sebelum panik.', tone: 'any' },
    { t: 'Belum verif? Bukan salahmu, kok.', tone: 'soft' },
    { t: 'Sinyal aman dulu, baru gas war.', tone: 'up' },
    { t: 'Samain email akun sebelum war.', tone: 'any' },
    { t: 'Bayar dulu, teriaknya nanti.', tone: 'up' },
    { t: 'Kehabisan? Streaming juga sah.', tone: 'soft' },
    { t: 'Apply santai, refresh secukupnya.', tone: 'any' },
    { t: 'Sold out? Tarik napas dulu.', tone: 'soft' },
    { t: 'Istirahat dulu, alarm udah nyala.', tone: 'soft' },
    { t: 'Nggak ikut war hari ini? Santai.', tone: 'soft' },
    { t: 'Usaha dulu, sisanya rahasia.', tone: 'any' },
    { t: 'Alarm war udah nyala? Cek lagi.', tone: 'up' },
    { t: 'Kuota aman, baru buka web.', tone: 'any' },
    { t: 'Charger dekat, war jadi tenang.', tone: 'up' },
    { t: 'Verif? Simpan kode tiketnya.', tone: 'up' },
    { t: 'Apply bareng, saling ingetin.', tone: 'any' },
    { t: 'Cek jadwal dari akun resmi, ya.', tone: 'any' },
    { t: 'Tiket aman? Jangan lupa dibawa.', tone: 'up' },
  ],
  nonton: [
    { t: 'Simpan suara buat encore.', tone: 'up' },
    { t: 'Hafalin chant lagu pembuka.', tone: 'any' },
    { t: 'Cek tas, lightstick suka ngumpet.', tone: 'any' },
    { t: 'Cas lightstick, cas dirimu juga.', tone: 'any' },
    { t: 'Lagu mellow? Simpan MIX-nya.', tone: 'any' },
    { t: 'Fans far atau near, sama serunya.', tone: 'any' },
    { t: 'Nonton dari rumah juga theateran.', tone: 'soft' },
    { t: 'Encore belum? Tahan pulangnya.', tone: 'up' },
    { t: 'Putar ulang show lama, seru juga.', tone: 'soft' },
    { t: 'Selimut, teh hangat, nonton lagi.', tone: 'soft' },
    { t: 'Ajak satu teman nobar.', tone: 'any' },
    { t: 'Lepas layar 20 detik. Kedip.', tone: 'soft' },
    { t: 'Bawa minum, chant butuh tenaga.', tone: 'up' },
    { t: 'Datang lebih awal, antre santai.', tone: 'up' },
    { t: 'Nobar pakai camilan, makin seru.', tone: 'any' },
    { t: 'Volume pas, tetangga tenang.', tone: 'soft' },
    { t: 'Lightstick mati? Senyum aja.', tone: 'soft' },
    { t: 'Tepuk tangan sampai lampu nyala.', tone: 'up' },
    { t: 'Pulang malam? Kabari orang rumah.', tone: 'any' },
    { t: 'Catat setlist hari ini di HP.', tone: 'any' },
  ],
  oshi: [
    { t: 'Siapin topik VC, selain cuaca.', tone: 'any' },
    { t: 'Latihan pose 2S di depan cermin.', tone: 'up' },
    { t: 'Tulis ucapan STS dari sekarang.', tone: 'up' },
    { t: 'Grogi pas MnG? Senyum dulu aja.', tone: 'any' },
    { t: 'Save fotonya, terus tidur, ya.', tone: 'any' },
    { t: 'Bantu project fanbase semampunya.', tone: 'any' },
    { t: 'Like dulu, komentar baik nanti.', tone: 'any' },
    { t: 'Puji pilihan setlist temanmu.', tone: 'any' },
    { t: 'Dukung dari rumah juga dihitung.', tone: 'soft' },
    { t: 'Tulis satu pesan baik buat oshi.', tone: 'soft' },
    { t: 'Doain yang baik buat oshi.', tone: 'soft' },
    { t: 'Satu like juga sampai, kok.', tone: 'soft' },
    { t: 'Buka galeri, pilih satu kenangan.', tone: 'any' },
    { t: 'Repost karya fans, kasih kredit.', tone: 'any' },
    { t: 'Komentar yang baik aja, ya.', tone: 'soft' },
    { t: 'Simpan fancam favorit di galeri.', tone: 'any' },
    { t: 'Cerita ke teman kenapa kamu suka.', tone: 'any' },
    { t: 'Kirim surat fans, tulis tangan.', tone: 'up' },
    { t: 'Hafalin jikoshoukai oshimu.', tone: 'up' },
  ],
};

/**
 * Pantun kilat (karmina): the slip's poem, like the waka on a shrine slip.
 * The second line shows after a tap on "Cakep!", the way a live audience
 * answers a pantun.
 */
export const PANTUN = {
  daidai: [['Lentera nyala, bintang berbinar,', 'kertas langka? Pamer sebentar.']],
  dai: [
    ['Kopi hangat, sinyal kuat,', 'isi data pelan, tapi tepat.'],
    ['Lightstick kejepit, tas sempit,', 'hari ini boleh berisik sedikit.'],
    ['Bulan bulat di atas kota,', 'hafalin chant, tiap kata.'],
  ],
  kichi: [
    ['Baterai penuh, kuota aman,', 'nonton bareng? Ajak teman.'],
    ['Teh manis di gelas besar,', 'hari biasa juga bisa segar.'],
    ['Roti hangat, selai stroberi,', 'jangan lupa makan pagi.'],
    ['Daun jatuh di tepi telaga,', 'theateran dari rumah juga.'],
  ],
  chu: [
    ['Burung pipit di atas tiang,', 'lagu nyangkut? Putar ulang.'],
    ['Beli cilok di depan sekolah,', 'debat setlist? Mending ngalah.'],
    ['Lentera nyala, bintang berbinar,', 'show selesai? Minum yang segar.'],
  ],
  sho: [
    ['Hujan reda, langit lapang,', 'nonton dari rumah juga senang.'],
    ['Lampu redup, jendela ditutup,', 'tidur dulu, scroll-nya cukup.'],
  ],
  sue: [
    ['Antre bakso, mangkuk berjajar,', 'yang enak memang butuh sabar.'],
    ['Bulan sabit belum purnama,', 'tunggu sebentar, kita bersama.'],
    ['Lentera nyala, bintang berbinar,', 'tiket belum dapat? Tetap sabar.'],
  ],
  mibun: [['Kertas putih, belum ditulis,', 'hari ini kamu yang melukis.']],
};

export const PANTUN_SPECIAL = {
  mermaid: ['Ombak tenang, cangkang bersinar,', 'kertas langka? Pamer sebentar.'],
};

/**
 * "Benda" chip: light things Eli told about herself in her lives, each
 * checked against the transcript at its timestamp on 3 Dec 2026 (data from
 * the ClaudeVideo live-recap research set). Written as fact with its source;
 * never as words in Eli's mouth. No family, school, health, location,
 * relationships or religion.
 */
export const ITEMS = [
  { id: 'dino', name: 'Boneka dinosaurus', src: 'Eli suka dinosaurus dalam bentuk apa pun · live SHOWROOM, 2 Apr 2021' },
  { id: 'pikachu', name: 'Boneka Pikachu', src: 'Eli cerita boneka Pikachu jadi teman tidurnya sejak kecil · live IDN, 2 Jun 2026' },
  { id: 'dreamcatcher', name: 'Dreamcatcher', src: 'Dreamcatcher disebut Eli sebagai role model idolnya · live IDN, 4 Mei 2025' },
  { id: 'ubi', name: 'Ubi cilembu', src: 'Eli bilang suka semua jenis ubi, disebut di 31 live · misalnya live IDN, 7 Mei 2026' },
  { id: 'pulpen', name: 'Pulpen warna-warni', src: 'Eli suka alat tulis warna-warni · live IDN, 12 Mei 2025' },
  { id: 'creamer', name: 'Teh susu pakai creamer', src: 'Menurut Eli, kopi dan teh susu paling enak pakai creamer · live SHOWROOM, 6 Mar 2024' },
  { id: 'sains', name: 'Video sains', src: 'Eli suka nonton video sains di YouTube, kadang sebelum tidur · live IDN, 26 Nov 2026' },
  { id: 'blindbox', name: 'Gantungan blind box', src: 'Eli lebih suka blind box yang bisa dibawa ke mana-mana daripada action figure · live IDN, 2 Mei 2025' },
  { id: 'wangi', name: 'Lilin wangi', src: 'Eli suka wangi floral yang nggak terlalu manis, juga lilin wangi di kamarnya · live IDN, 7 Sep 2026' },
  { id: 'teddy', name: 'Piyama teddy bear', src: 'Eli suka piyama bertema teddy bear · live IDN, 22 Jul 2026' },
  { id: 'blastoise', name: 'Gambar Blastoise', src: 'Eli suka Blastoise gara-gara main Pokemon Unite · live IDN, 2 Mei 2026' },
  { id: 'soymilk', name: 'Soy milk tea', src: 'Eli bilang suka banget soy milk tea · live IDN, 6 Okt 2025' },
  { id: 'pistachio', name: 'Cokelat Dubai pistachio', src: 'Eli suka cokelat Dubai pistachio; dia lebih suka rasa yang nggak terlalu manis · live IDN, 10 Agu 2026' },
  { id: 'boots', name: 'Boots', src: 'Eli suka pakai boots, termasuk di bandara · live IDN, 10 Agu 2026' },
  { id: 'anjing', name: 'Foto anjing lucu', src: 'Eli menyebut dirinya dog person · live IDN, 20 Mei 2026' },
  { id: 'hamtaro', name: 'Stiker Hamtaro', src: 'Eli lebih suka Hamtaro dibanding Shinchan · live IDN, 15 Sep 2026' },
  { id: 'makeup', name: 'Kotak make up', src: 'Eli cerita make up yang dia bawa sendiri beratnya sekitar 3 kilo · live IDN, 17 Des 2025' },
  { id: 'layangan', name: 'Layangan', src: 'Eli cerita waktu kecil suka berebut layangan · live IDN, 10 Agu 2026' },
];

export const ITEM_SPECIAL = {
  mermaid: { id: 'mermaid', name: 'Ekor putri duyung', src: 'Eli pernah cerita pengin punya ekor putri duyung warna turquoise · live SHOWROOM, 6 Mar 2024' },
};

/**
 * "Lagu" chip: unit songs Eli performed, with times performed from
 * public/data/eli-show-log.json (titles only, no audio or lyrics). Songs
 * performed at most twice are rare. Left out: one title whose spelling in
 * the log looks wrong, and one with "Cinta" in it (no romance on slips).
 */
export const SONGS = [
  { title: 'Ai no Iro', count: 74 },
  { title: 'Usotsuki na Dachou', count: 52 },
  { title: 'Renai Kinshi Jourei', count: 49 },
  { title: 'Manatsu no Christmas Rose', count: 45 },
  { title: 'Ame no Doubutsuen', count: 20 },
  { title: 'Nice To Meet You', count: 19 },
  { title: 'Ame no Pianist', count: 14 },
  { title: 'Onna no Ko no Dairokkan', count: 12 },
  { title: 'Junjou Shugi', count: 10 },
  { title: 'Temodemo no Namida', count: 9 },
  { title: 'Kareha no Station', count: 9 },
  { title: 'Blue Rose', count: 8 },
  { title: 'Manazashi Sayonara', count: 6 },
  { title: "Kagami no Naka no Jeanne d'Arc", count: 4 },
  { title: 'Omoide Ijou', count: 2 },
  { title: 'Himawari', count: 1 },
  { title: 'Kinjirareta Futari', count: 1 },
];
export const RARE_SONG_MAX = 2;

/**
 * "Jam live" chip: when Eli usually starts an IDN live (230 archived lives
 * with a start time in the title). A plain fact, never a "lucky hour".
 */
export const LIVE_HOURS = [
  { h: '20', n: 31 }, { h: '22', n: 31 }, { h: '21', n: 28 }, { h: '19', n: 26 }, { h: '18', n: 23 },
  { h: '23', n: 19 }, { h: '17', n: 15 }, { h: '16', n: 12 }, { h: '15', n: 11 }, { h: '00', n: 11, late: true },
];
export const LIVE_HOURS_TOTAL = 230;
