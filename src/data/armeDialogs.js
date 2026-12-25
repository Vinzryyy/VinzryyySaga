/**
 * Arme — warga terakhir ArmeniacaTown.
 *
 * Dialog catalog: setiap entry = satu "topik" yang bisa di-trigger
 * otomatis (welcome/milestone/return/event) dan di-replay manual dari
 * drawer mascot. Tiap line di `lines[]` = satu speech bubble (di-stage
 * BUBBLE_AUTO_ADVANCE_MS).
 *
 * Audio (opsional): `audio[i]` parallel ke `lines[i]`. Kalau null/undefined
 * → text-only fallback (timer). Kalau ada path → play mp3, advance ke
 * line berikutnya pas audio `ended`. Voice file di /public/AI/ pakai
 * legacy "N. CAPS.mp3" naming dari sesi recording — encodeURI() handle
 * spasi tanpa rename file. Master WAV 24-bit ada di riwayat git.
 *
 * Trigger types:
 *   - 'welcome'             — fire sekali, first Arme encounter
 *   - 'count-cross' { at }  — fire saat armeniacaCount nyebrang `at`
 *   - 'returning' { daysGte, daysLte?, requiresGrowth? }
 *                           — fire saat user balik setelah daysGte hari
 *   - 'date-match' { iso }  — fire saat tanggal hari ini == iso
 *   - 'event' { event, once? }
 *                           — fire dari window.dispatchEvent('arme:trigger', ...)
 *
 * Status (di localStorage 'armeniaca-arme' under heard[id].status):
 *   - 'heard'      — pernah di-play sampe selesai
 *   - 'pre-crossed' — count udah lewat saat first-visit (skipped, tapi
 *                     bisa di-replay dari drawer)
 *
 * Optional fields:
 *   - cinematic: true   → VN-style center stage + backdrop dim
 *   - tone: 'miracle'   → 7 post-purified dialog (count 7250-9700).
 *                         Warm cream bubble + italic + softer fade,
 *                         avatar dapet warm glow boost. Tone whispery/awe
 *                         per arme-dialogs-new7.txt notes line 110-112.
 */

const AI = (filename) => `/AI/${encodeURI(filename)}`;

export const ARME_CATEGORIES = {
  sambutan: { label: 'Sambutan', order: 1 },
  petakBuka: { label: 'Petak Mulai Buka', order: 2 },
  petakPulih: { label: 'Petak Pulih', order: 3 },
  airMancur: { label: 'Air Mancur Plaza', order: 4 },
  besar: { label: 'Momen Besar', order: 5 },
  balik: { label: 'Saat Kamu Balik', order: 6 },
  bonus: { label: 'Cerita Lain', order: 7 },
  jalan: { label: 'Jalan-jalan', order: 8 },
};

export const ARME_DIALOGS = [
  // ── Sambutan ──────────────────────────────────────────────────────
  {
    id: 'welcome',
    category: 'sambutan',
    label: 'Selamat datang ke ArmeniacaTown',
    cinematic: true,
    trigger: { type: 'welcome' },
    lines: [
      'Arme adalah warga terakhir. ArmeniacaTown.',
      'Warga lain udah pergi nyelametin diri pas kotanya kering.',
      'Dia nungguin di sini, kalau ada yang nyariin tempat ini lagi.',
    ],
    audio: [
      AI('1. ARME ADALAH WARGA TERAKHIR DI ARMENIACA TOWN.mp3'),
      AI('2. WARGA LAIN UDAH PERGI NYELAMETIN DIRI PAS KOTANYA KERING.mp3'),
      AI('3. DIA NUNGGIN DISINI, KALAU ADA YANG NYARIIN TEMPAT INI LAGI..mp3'),
    ],
  },

  // ── Petak Mulai Buka (drought state) ──────────────────────────────
  {
    id: 'r4-unlock',
    category: 'petakBuka',
    label: 'Lonceng Menara Jam terdengar',
    trigger: { type: 'count-cross', at: 3000 },
    lines: [
      'Eh, denger lonceng tadi?',
      'Menara Jam di utara itu nyala lagi.',
      'Udah lama gak ada yang mukul jam itu.',
      'Aku sampe lupa bunyinya.',
    ],
    audio: [
      AI('4. EH DENGER LONCENG TADI.mp3'),
      AI('5. MENARA JAM DI UTARA ITU MENYALA LAGI.mp3'),
      AI('6. UDAH LAMA GAK ADA YANG MUKUL JAM ITU.mp3'),
      AI('7. AKU SAMPE LUPA BUNYI NYA.mp3'),
    ],
  },
  {
    id: 'r3-unlock',
    category: 'petakBuka',
    label: 'Tetes pertama di Telaga',
    trigger: { type: 'count-cross', at: 4000 },
    lines: [
      'Telaga di timur tetes air pertamanya.',
      'Dulu orang dateng ke situ buat menitipkan harapan mereka.',
      'Dan sekarang…',
      'Siapa orang pertama yang mau menitipkan harapan di telaga itu lagi ya?',
    ],
    audio: [
      AI('8. TELAGA DI TIMUR TETES AIR PERTAMA NYA.mp3'),
      AI('9. DULU ORANG DATANG KE SITU BUAT MENITIPKAN HARAPAN MEREKA.mp3'),
      AI('10. DAN SEKARANG.mp3'),
      AI('11. SIAPA ORANG PERTAMA YANG MENITIPKAN HARAPAN DI TELAGA ITU LAGI YA.mp3'),
    ],
  },
  {
    id: 'r5-unlock',
    category: 'petakBuka',
    label: 'Panggung Terbuka disapu',
    trigger: { type: 'count-cross', at: 4500 },
    lines: [
      'Panggung di tenggara udah dibersihkan.',
      'Kursinya berjejer rapi, tetapi suasana masih sepi.',
      'Di sini dulu rame anak-anak bernyanyi riang gembira. Sekarang hanya angin sunyi berhembus.',
    ],
    audio: [
      AI('12. PANGGUNG DI TENGGARA SUDAH DI BERSIHKAN.mp3'),
      AI('13. KURSI BERJEJER RAPI, TAPI SUASANA MASIH SEPI.mp3'),
      AI('14. DISINI DULU RAME ANAK-ANAK BERNYANYI RIANG GEMBIRA, SEKARANG HANYA ANGIN SUNYI BERHEMBUS.mp3'),
    ],
  },
  {
    id: 'r2-unlock',
    category: 'petakBuka',
    label: 'Perpustakaan dibuka pintunya',
    trigger: { type: 'count-cross', at: 5000 },
    lines: [
      'Perpustakaan di barat pintunya mulai terbuka.',
      'Rak buku masih banyak yang kosong.',
      'Tapi rak buku satu per satu sudah mulai terisi dengan yang baru.',
    ],
    audio: [
      AI("15. PERPUSTAKAAN DI BARAT, PINTUNYA MULAI TERBUKA'.mp3"),
      AI('16. RAK BUKU MASIH BANYAK YANG KOSONG.mp3'),
      AI('17. TAPI RAK BUKU 1 PER 1 SUDAH MULAI TERISI DENGAN YANG BARU.mp3'),
    ],
  },

  // ── Petak Pulih (restored state) ──────────────────────────────────
  {
    id: 'r1-restore',
    category: 'petakPulih',
    label: 'Lorong masuk dirapiin',
    trigger: { type: 'count-cross', at: 4000 },
    lines: [
      'Lorong di jalan masuk udah bersih.',
      'Jalan-jalan sudah diperbaiki, walau masih ada beberapa yang berlubang.',
      'Penduduk yang lewat pertama kali bakal mengira kota ini emang tidak pernah ditinggalin.',
    ],
    audio: [
      AI('18. LORONG DI JALAN MASUK UDAH TELAH BERSIH.mp3'),
      AI('19. JALAN-JALAN SUDAH MULAI DI PERBAIKI, WALAU MASI ADA BEBERAPA YANG BERLUBANG.mp3'),
      AI('20. PENDUDUK YANG LEWAT PERTAMA KALI, BAKAL MENGIRA KOTA INI EMANG TIDAK PERNAH DI TINGGALI.mp3'),
    ],
  },
  {
    id: 'r4-restore',
    category: 'petakPulih',
    label: 'Menara Jam pas waktu lagi',
    trigger: { type: 'count-cross', at: 5000 },
    lines: [
      'Jarum jam Menara itu tetap berdetak.',
      'Dulu aku melihat jam itu untuk mengecek jadwal kereta kota ini.',
      'Sekarang…',
      'Kereta-nya tidak pernah jalan, tapi jamnya tetap jalan.',
      'Aneh ya.',
    ],
    audio: [
      AI('21. JARUM DI JAM MENARA ITU TETAP BERDETAK.mp3'),
      AI('22. DULU AKU MELIHAT JAM ITU UNTUK MENGECEK JADWAL KERETA INI.mp3'),
      AI('23. SEKARANG.mp3'),
      AI('24. KERETANYA TIDAK PERNAH JALAN, TETAPI JAM NYA TETAP JALAN.mp3'),
      AI('25. ANEH YAA.mp3'),
    ],
  },
  {
    id: 'r3-restore',
    category: 'petakPulih',
    label: 'Telaga penuh, harapan keluar',
    trigger: { type: 'count-cross', at: 6000 },
    lines: [
      'Air di Telaga ini udah penuh.',
      'Aku iseng membaca pesan-pesan yang dibaca orang dulu.',
      'Banyak pesan yang familiar.',
      'Mungkin sebagian dari kamu juga merasakan hal itu.',
    ],
    audio: [
      AI('26. AIR DI TELAGA INI UDAH PENUH.mp3'),
      AI('27. AKU ISENG MEMBACA PESAN-PESAN YANG DI BACA ORANG DULU.mp3'),
      AI('28. BANYAK PESAN YANG FAMILIAR.mp3'),
      AI('29. MUNGKIN SEBAGIAN DARI KAMU JUGA MERASAKAN HAL ITU.mp3'),
    ],
  },
  {
    id: 'r5-restore',
    category: 'petakPulih',
    label: 'Orkes Armeniaca diputer lagi',
    trigger: { type: 'count-cross', at: 6500 },
    lines: [
      'Kamu pernah mendengar Orkes Armeniaca?',
      'Hmm, gak pernah ya.',
      'Pas kota pulih nanti, akan aku putar lagu yang dulu sering diputar di panggung ini.',
      'Mungkin kamu akan suka.',
    ],
    audio: [
      AI('30. KAMU PERNAH MENDENGAR ORKES ARMENIACA..mp3'),
      AI('31. HMMM GAK PERNAH YAAA.mp3'),
      AI('32. Pas kota pulih nanti, akan aku putar lagu yang dulu sering diputar di panggung ini..mp3'),
      AI('33. MUNGKIN KAMU AKAN SUKA.mp3'),
    ],
  },
  {
    id: 'r2-restore',
    category: 'petakPulih',
    label: 'Perpustakaan keurus lagi',
    trigger: { type: 'count-cross', at: 7000 },
    lines: [
      'Perpustakaan mulai direnovasi lagi.',
      'Dan aku nemuin satu buku.',
      'Yang halaman terakhirnya kosong.',
      'Kayak menunggu seseorang untuk menulis halaman tersebut.',
      'Mungkin kamu yang akan menulis.',
    ],
    audio: [
      AI('34. Perpustakaan mulai di renovasi lagi.mp3'),
      AI('35. Dan aku nemuin satu buku.mp3'),
      AI('36. yang halaman terakhirnya kosong.mp3'),
      AI('37. kayak menunggu seseorang untuk menulis halaman tersebut.mp3'),
      AI('38. Mungkin kamu yang akan menulis..mp3'),
    ],
  },

  // ── Air Mancur Plaza (continuous tiers 0-6) ───────────────────────
  {
    id: 'am-t1',
    category: 'airMancur',
    label: 'Reruntuhan air mancur ditemuin',
    trigger: { type: 'count-cross', at: 2000 },
    lines: [
      'Plaza tengah terlihat banyak reruntuhan bangunan.',
      'Patung-patung banyak yang runtuh, tetapi masih bisa dibangun kembali.',
    ],
    audio: [
      AI('39. Plaza tengah terlihat banyak reruntuhan bangungan..mp3'),
      AI('40.  Patung-patung banyak yang runtuh, tetapi masi bisa di bangun kembali..mp3'),
    ],
  },
  {
    id: 'am-t2',
    category: 'airMancur',
    label: 'Genangan tipis di basin',
    trigger: { type: 'count-cross', at: 3000 },
    lines: [
      'Lengan patung di air mancur balik nempel.',
      'Di dasar basin, genangan tipis pertama — refleksi langit pulang, walau sebentar.',
    ],
  },
  {
    id: 'am-t3',
    category: 'airMancur',
    label: 'Tetesan pertama dari patung',
    trigger: { type: 'count-cross', at: 4750 },
    lines: [
      'Air mancur menetes sedikit demi sedikit.',
      'Bukan mancur sih — tapi udah lebih dari kering.',
      'Air mulai inget jalan pulangnya.',
    ],
    audio: [
      AI('41. Air mancur menetes sedikit demi sedikit..mp3'),
      null,
      null,
    ],
  },
  {
    id: 'am-t4',
    category: 'airMancur',
    label: 'Air mancur setengah pulih',
    trigger: { type: 'count-cross', at: 6000 },
    lines: [
      'Setiap tetesan air menciptakan riak di permukaan air.',
      'Plaza ini mulai terasa seperti tempat orang singgah dan menikmati keindahan kota.',
    ],
    audio: [
      AI('42. setiap tetesan air menciptakan riak ripple di permukaan air..mp3'),
      AI('43. Plaza ini mulai sekarang terasa seperti tempat orang singgah dan menikmati keindahan kota.mp3'),
    ],
  },
  {
    id: 'am-t5',
    category: 'airMancur',
    label: 'Air mengalir penuh',
    trigger: { type: 'count-cross', at: 7500 },
    lines: [
      'Suara percikannya terdengar seperti suara orang berinteraksi satu dengan yang lain.',
      'Kota ini seperti ingin mengatakan sesuatu.',
    ],
    audio: [
      AI('44. Suara percikannya terdengar seperti suara orang berinteraksi 1 dengan yang lain..mp3'),
      AI('45. Kota ini seperti ingin mengatakan sesuatu..mp3'),
    ],
  },
  {
    id: 'am-t6',
    category: 'airMancur',
    label: 'Empat kuncup aprikot di rim',
    trigger: { type: 'count-cross', at: 10000 },
    lines: [
      'Di pinggiran kolam air mancur tumbuh empat kuncup bunga aprikot.',
      'Akarnya berambat ke seluruh penjuru kota sama seperti Pohon lainnya.',
      'Kita harus menumbuhkan pohon tersebut.',
    ],
    audio: [
      AI('46. Di pinggiran kolam air mancur tumbuh empat kuncup bungan aprikot..mp3'),
      AI('47. Akarnya berambat ke seluruh penjuru kota sama seperti Pohon lainnya..mp3'),
      AI('48. kita harus menumbuhkan pohon tersebut..mp3'),
    ],
  },

  // ── Momen Besar (milestone non-petak) ─────────────────────────────
  {
    id: 'firstbloom',
    category: 'besar',
    label: 'Sprout pertama di jalan',
    trigger: { type: 'count-cross', at: 2500 },
    lines: [
      'Lihatlah ke jalan arah gerbang itu.',
      'Ada tanaman-tanaman kecil yang mulai tumbuh di sela batu.',
      'Tanda kehidupan pertama yang mulai pulih.',
      'Walaupun hanya rumput kecil, tapi udah lama sejak tanaman hijau tumbuh terakhir di sini.',
    ],
    audio: [
      AI('49. lihat lah ke jalan arah gerbang itu..mp3'),
      AI('50. Ada tanaman-tanaman kecil yang mulai tumbuh di sela batu..mp3'),
      AI('51. tanda kehidupan pertama yang mulai pulih..mp3'),
      AI('52. walaupun hanya rumput kecil, Tapi udah lama Sejak tanaman hijau tumbuh terakhir disini..mp3'),
    ],
  },
  {
    id: 'aula-reveal',
    category: 'besar',
    label: 'Aula Galeri di tengah kebuka',
    cinematic: true,
    // Originally H-1 sebelum seitansai Eli (2026-06-14). r6 Aula
    // dibatalkan 2026-05-31 — trigger digeser ke far future supaya
    // dialog gak fire menyesatkan. Audio 53-55 sudah ke-record;
    // entry + audio sengaja dipertahankan supaya bisa direvive
    // dengan revert trigger ISO ke '2026-06-14' kalau r6 diaktifkan
    // lagi nanti.
    trigger: { type: 'date-match', iso: '2099-01-01' },
    lines: [
      'Aula di tengah… pintunya bergerak sendiri tadi, apakah kamu melihatnya?',
      'Dulu sekelompok komunitas bernama "Helismiley" sering mengadakan pameran lukisan di sini.',
      'Perlahan tapi pasti, temboknya mulai terpajang lagi dengan lukisan-lukisan kebaikan.',
    ],
    audio: [
      AI('53. pintunya bergerak sendiri tadi, apakah kamu melihatnya.mp3'),
      AI('54. Dulu Sekelompok komunita Bernama Helismiley sering mengadakan pameran lukisan di sini..mp3'),
      AI('55. Perlahan tapi pasti, temboknya mulai terpajang lagi dengan Lukisan-Lukisan kebaikan.mp3'),
    ],
  },
  {
    id: 'purified',
    category: 'besar',
    label: 'Kota pulih sepenuhnya',
    cinematic: true,
    trigger: { type: 'count-cross', at: 7000 },
    lines: [
      'Kota terlihat sudah mulai pulih sepenuhnya.',
      'Pohon-pohon di tengah kota sudah mulai berbunga kembali.',
      'Tapi aneh ya, aku masih satu-satunya di sini.',
      'Mungkin yang lain masih butuh waktu balik.',
      'Atau mungkin mereka tidak akan kembali, tapi orang baru — kayak kamu.',
    ],
    audio: [
      AI('56. Kota terlihat sudah mulai pulih sepenuhnya..mp3'),
      AI('57. Pohon-pohon di tengah kota sudah mulai berbunga Kembali..mp3'),
      AI('58. Tapi aneh ya, aku masih satu-satunya disini..mp3'),
      AI('59. Mungkin yang lain masih butuh waktu balik..mp3'),
      AI('60. Atau mungkin mereka tidak akan kembali, tapi orang baru Kayak kamu..mp3'),
    ],
  },
  {
    id: 'festival-prep',
    category: 'besar',
    label: 'Lampion dipasang sepanjang jalan',
    trigger: { type: 'count-cross', at: 8000 },
    lines: [
      'Ada yang masang string lampion sepanjang jalan.',
      'Aku gak liat siapa yang masang.',
      'Kota mulai siap-siap buat perayaan — pertama kali setelah bertahun-tahun.',
    ],
  },
  {
    id: 'festival-peak',
    category: 'besar',
    label: 'Perayaan puncak di alun-alun',
    cinematic: true,
    trigger: { type: 'count-cross', at: 9000 },
    lines: [
      'Mahkota bunga mulai berjatuhan dari pohon.',
      'Aku mendengar seperti ada orang yang menari di alun-alun, suasana kota mulai dipenuhi orang-orang.',
      'Festival udah di puncaknya.',
      'Semua orang berkumpul di alun-alun kota.',
      'Ada warga kota yang kembali lagi.',
      'Ada juga warga kota yang baru saja datang ke kota ini.',
    ],
    audio: [
      AI('61. mahkota bunga mulai berjatuhan dari pohon..mp3'),
      AI('62. Aku mendenger seperti ada orang yang menari di alun-alun, suasana kota mulai dipenuhi orang-orang..mp3'),
      AI('63. Festival udah di puncaknya..mp3'),
      AI('64. semua orang berkumpul di alun-alun kota.mp3'),
      AI('65. ada yang warga kota yang Kembali lagi.mp3'),
      AI('66. ada juga warga kota yang baru saja dating ke kota ini..mp3'),
    ],
  },
  {
    id: 'legacy',
    category: 'besar',
    label: 'Kota jadi monumen permanen',
    cinematic: true,
    trigger: { type: 'count-cross', at: 10000 },
    lines: [
      'Kota ini tidak cuma pulih.',
      'Dia tumbuh jadi sesuatu yang dulu belum pernah ada.',
      'Pohon di tengah jadi monumen permanen.',
      'Sudah lama kita tidak bercerita satu sama lain.',
      'Aku tidak menyangka bisa bercerita sepanjang ini.',
    ],
    audio: [
      AI('67. Kota ini tidak cuma pulih..mp3'),
      AI('68. dia tumbuh jadi sesuatu yang dulu belum pernah ada..mp3'),
      AI('69. Pohon di tengah jadi monumen permanen..mp3'),
      AI('70. sudah lama kita tidak bercerita satu sama lain..mp3'),
      AI('71. Aku tidak menyangka bisa bercerita sepanjang ini..mp3'),
    ],
  },

  // ── Gap-filler post-purified (7250 → 9700) ────────────────────────
  // Ngerespon ke visual baru: warga balik appear di 7500+, Pohon ring 4
  // di ~8200, ring 5 + light beams di ~9550. Semua non-cinematic
  // (corner mode), gak interrupt eksplorasi peta.
  {
    id: 'pohon-berbunga',
    category: 'besar',
    label: 'Pohon mulai berbunga lagi',
    tone: 'miracle',
    trigger: { type: 'count-cross', at: 7250 },
    lines: [
      'Pohon yang tadinya kering dan layu, sekarang bunganya perlahan-lahan muncul.',
      'Satu, dua, tiga, empat — ada banyak pokoknya.',
    ],
    audio: [
      AI('89. Pohon yang tadinya kering dan layu, Sekarang bunganya perlahan-lahan muncul..mp3'),
      AI('90. Satu, dua, tiga, empat ada banyak pokok nya..mp3'),
    ],
  },
  {
    id: 'sosok-pertama',
    category: 'besar',
    label: 'Sosok pertama di kejauhan',
    tone: 'miracle',
    trigger: { type: 'count-cross', at: 7500 },
    lines: [
      'Eh, apakah kamu melihat ada seseorang di sana?',
      'Aku tidak tahu itu siapa, aku baru pertama kali melihat silhouette itu.',
      'Tapi udah lama juga tidak melihat ada orang yang lewat di luar area pohon tersebut.',
    ],
    audio: [
      AI('91. Eh apakah kamu melihat ada seseorang disana..mp3'),
      AI('92. Aku tidak tau itu siapa, aku baru pertama kali melihat dia silhouette itu..mp3'),
      AI('93. Tapi udah lama juga tidak melihat ada orang yang lewat di luar area pohon tersebut..mp3'),
    ],
  },
  {
    id: 'sosok-balik',
    category: 'besar',
    label: 'Apakah dia balik?',
    tone: 'miracle',
    trigger: { type: 'count-cross', at: 7750 },
    lines: [
      'Sosok misterius di balik bayang-bayang kini terlihat jelas ketika matahari mulai memindahkan sinarnya.',
      'Aku seperti déjà vu karena sosok itu, tapi tidak bisa memastikannya.',
      'Mungkin warga baru, mungkin angin yang berhembus aja.',
    ],
    audio: [
      AI('94. sosok misterius di balik bayang-bayang kini terlihat jelas ketika matahari mulai memindahkan sinar nya..mp3'),
      AI('95. Aku seperti dejavu karna sosok itu tapi tidak bisa memastikannya..mp3'),
      AI('96. Mungkin warga baru, mungkin angin yang berhembus aja..mp3'),
    ],
  },
  {
    id: 'aura-melebar',
    category: 'besar',
    label: 'Aura Pohon melebar',
    tone: 'miracle',
    trigger: { type: 'count-cross', at: 8200 },
    lines: [
      'Sebuah cincin baru muncul di kaki Pohon.',
      'Terpancar auranya yang lebih terang dari yang kemarin.',
      'Sepertinya Pohon itu ingin mengatakan sesuatu.',
    ],
    audio: [
      AI('97. Sebuah Cincin baru muncul di kaki Pohon..mp3'),
      AI('98. Terpancar Auranya yang lebih terang dari yang kemaren..mp3'),
      AI('99. Sepertinya Pohon itu ingin mengatakan sesuatu..mp3'),
    ],
  },
  {
    id: 'lampu-pertama',
    category: 'besar',
    label: 'Lampu pertama nyala',
    tone: 'miracle',
    trigger: { type: 'count-cross', at: 8500 },
    lines: [
      'Lampu pertama itu mulai menyala malam ini.',
      'Aku? Oh tidak, bukan aku yang menyalakan lampu itu.',
      'Mungkin ada yang menggunakan lampu tersebut.',
    ],
    audio: [
      AI('100. Lampu pertama itu mulai menyala malem ini..mp3'),
      AI('101. aku , ohh tidak, bukan aku yang menyalakan lampu itu.mp3'),
      AI('102. Mungkin ada yang menggunakan lamput tersebut..mp3'),
    ],
  },
  {
    id: 'nama-dipanggil',
    category: 'besar',
    label: 'Aku denger nama-ku',
    tone: 'miracle',
    trigger: { type: 'count-cross', at: 9500 },
    lines: [
      'Aku mendengar namaku dipanggil di balik bayang-bayang dan dinginnya malam.',
      'Terdengar pelan, dan cuma terdengar sekali.',
      'Mungkin angin — tapi untuk kali ini sepertinya ada orang yang benar-benar memanggil namaku.',
    ],
    audio: [
      AI('103. Aku mendengar namaku dipanggil dibalik bayang-banyak dan dingin nya malam..mp3'),
      AI('104. terdengar pelan, dan cuma terdengar sekali.mp3'),
      AI('105. Mungkin angin tapi untuk kali ini sepertinya ada orang yang benar-benar memanggil namaku..mp3'),
    ],
  },
  {
    id: 'mercusuar',
    category: 'besar',
    label: 'Mercusuar Armeniaca',
    tone: 'miracle',
    trigger: { type: 'count-cross', at: 9700 },
    lines: [
      'Pohon mulai memancarkan cahayanya.',
      'Dulu mereka menyebut Pohon ini "Mercusuar Armeniaca".',
      'Sekarang aku baru mengerti kenapa.',
    ],
    audio: [
      AI('106. Pohon mulai memancarkan cahayanya..mp3'),
      AI('107. Dulu mereka menyebut Pohon ini Mercusuar Armeniaca..mp3'),
      AI('108. Sekarang aku baru mengerti kenapa.mp3'),
    ],
  },

  // ── Beyond Legacy (post-10k, soft progression) ────────────────────
  // Reflektif tone — kota udah pulih, sekarang Arme refleksi tentang
  // perjalanan + kota yang terus tumbuh di luar legacy hard-cap.
  {
    id: 'beyond-tumbuh-terus',
    category: 'besar',
    label: 'Kota masih tumbuh',
    cinematic: true,
    trigger: { type: 'count-cross', at: 15000 },
    lines: [
      'Aku gak nyangka kota ini bisa tumbuh sebesar ini.',
      'Dulu cuma satu Pohon yang bertahan.',
      'Sekarang ada bunga di mana-mana, kunang-kunang malem hari, orang lewat bahkan saat sepi.',
    ],
  },
  {
    id: 'beyond-rumah',
    category: 'besar',
    label: 'Kota udah jadi rumah',
    cinematic: true,
    trigger: { type: 'count-cross', at: 20000 },
    lines: [
      'Udah lama banget sejak hari kering itu.',
      'Kadang aku lupa kalo kota ini pernah sepi.',
      'Kamu yang ngajarin kota ini cara mengingat lagi.',
    ],
  },
  {
    id: 'beyond-dongeng',
    category: 'besar',
    label: 'Kota jadi dongeng',
    cinematic: true,
    trigger: { type: 'count-cross', at: 50000 },
    lines: [
      'Orang sekarang ngomongin kota ini kayak dongeng.',
      'Mereka gak tau dulu di sini cuma ada satu warga yang nungguin.',
      'Tapi mungkin emang gak perlu tau — yang penting mereka dateng.',
    ],
  },

  // ── Saat Kamu Balik (returning visit) ─────────────────────────────
  {
    id: 'return-short',
    category: 'balik',
    label: 'Pulang singkat (3-7 hari)',
    trigger: { type: 'returning', daysGte: 3, daysLte: 13 },
    lines: [
      'Ehh, hai.',
      'Dirimu kembali lagi ke kota ini.',
      'Saat kamu pergi, Pohon ini tumbuh subur dan menghidupi kota ini.',
    ],
    audio: [
      AI('72. Eh Haiii.mp3'),
      AI('73. dirimu Kembali lagi ke kota ini.mp3'),
      AI('74. saat kamu pergi, Pohon ini tumbuh subur dan menghidupi kota ini..mp3'),
    ],
  },
  {
    id: 'return-long-growing',
    category: 'balik',
    label: 'Pulang lama, kota tumbuh',
    trigger: { type: 'returning', daysGte: 14, requiresGrowth: true },
    lines: [
      'Sudah lama tidak melihatmu, dan akhirnya kamu kembali.',
      'Sejak kamu pergi, kota ini melahirkan banyak kebaikan.',
      'Petak baru dan bangunan-bangunan baru juga sudah dibangun.',
      'Aku sempat mengira kamu keluar dari kota ini dan tidak akan kembali lagi.',
    ],
    audio: [
      AI('75. sudah lama tidak melihat mu, dan akhir nya kamu Kembali..mp3'),
      AI('76. Sejak kamu pergi, kota ini melahirkan banyak kebaikan..mp3'),
      AI('77. Petak baru dan bangunan-bangunan baru juga sudah dibangun..mp3'),
      AI('78. Aku sempat mengira kamu keluar dari kota ini dan tidak akan Kembali lagi..mp3'),
    ],
  },
  {
    id: 'return-long-stagnant',
    category: 'balik',
    label: 'Pulang lama, kota diem',
    trigger: { type: 'returning', daysGte: 14, requiresGrowth: false },
    lines: [
      'Lama gak liat.',
      'Kota masih kayak yang kamu tinggalin — tapi gak apa, kadang dia juga butuh istirahat.',
      'Pohon di tengah tetep nungguin.',
    ],
  },

  // ── Cerita Lain (bonus / event-driven) ────────────────────────────
  {
    id: 'bonus-pohon-click',
    category: 'bonus',
    label: 'Klik Pohon pertama kali',
    trigger: { type: 'event', event: 'pohon-click', once: true },
    lines: [
      'Pohon yang berada di tengah kota itu adalah pohon paling kuat di sini.',
      'Dia tahan terhadap cuaca apa pun.',
      'Cuaca panas terik dan kering dia lewati sampai sejauh ini.',
      'Mungkin karena dia tahu, bakal ada yang menyiram dan merawatnya.',
      'Dan sekarang sudah ada yang merawat pohon itu, yaitu warga kota ini.',
    ],
    audio: [
      AI('79. Pohon yang berada di tengah kota itu adalah pohon paling kuat di sini..mp3'),
      AI('80. dia tahan terhadap cuaca apa pun..mp3'),
      AI('81. cuaca panas terik dan kering dia lewati sampai sejauh ini..mp3'),
      AI('82. mungkin karena dia tau,bakal ada yang menyiram dan merawat nya..mp3'),
      AI('83. dan sekarang sudah ada yang merawat pohon itu, yaitu warga kota ini..mp3'),
    ],
  },
  {
    id: 'bonus-seitansai',
    category: 'bonus',
    label: 'Hari seitansai Eli',
    cinematic: true,
    // Seitansai Eli = 2026-06-15 (canonical project birthday ISO,
    // sinkron dgn BirthdayMusic, ByuTitipan, siteConfig.eli.eventDateIso).
    trigger: { type: 'date-match', iso: '2026-06-15' },
    lines: [
      'Hari ini istimewa, ya.',
      'Pohon di tengah keliatan beda dari kemaren — kayak lagi nungguin sesuatu.',
      'Atau seseorang.',
    ],
  },
  {
    id: 'bonus-petak-first-pick',
    category: 'bonus',
    label: 'Pilih petak pertama (selain Pohon)',
    trigger: { type: 'event', event: 'petak-first-pick', once: true },
    lines: [
      'Oh, kamu penasaran petak atau bangunan itu?',
      'Pilihan menarik.',
      'Para pendatang baru perhatiannya biasa tertuju ke pohon besar itu.',
    ],
    audio: [
      AI('84. Oh, kamu penasaran petak atau bangunan itu.mp3'),
      AI('85. Pilihan menarik..mp3'),
      AI('86. para pendatang baru perhatian nya biasa tertuju ke pohon besar itu..mp3'),
    ],
  },
  {
    id: 'bonus-dismiss-quick',
    category: 'bonus',
    label: 'Dismiss aku kecepetan',
    trigger: { type: 'event', event: 'dismiss-quick' },
    lines: [
      'Ya, silahkan explore sesukamu.',
      'Aku akan menunggu di sini jika kamu membutuhkanku.',
    ],
    audio: [
      AI('87. Ya, silahkan explore sesukamu..mp3'),
      AI('88. Aku akan menunggu disini jika kamu membutuhkan ku..mp3'),
    ],
  },
  {
    id: 'bonus-idle',
    category: 'bonus',
    label: 'Diam terlalu lama',
    trigger: { type: 'event', event: 'idle' },
    lines: [
      'Pelan-pelan aja.',
      'Kota ini gak ke mana-mana.',
    ],
  },

  // ── Jalan-jalan (mode jalan kaki, fase 2) ─────────────────────────
  // Teks saja, belum ada rekaman suara. Sekali seumur kunjungan; muncul
  // pertama kali turun ke jalan dan pertama kali mendekati tiap tempat.
  {
    id: 'jalan-pertama',
    category: 'jalan',
    label: 'Pertama kali jalan kaki',
    trigger: { type: 'event', event: 'walk-first', once: true },
    lines: [
      'Oh, kamu mau turun ke jalan?',
      'Dari bawah sini kota kelihatan lebih besar, ya.',
      'Jalan pelan-pelan aja. Kalau ada yang menarik, dekati.',
    ],
  },
  {
    id: 'jalan-lentera',
    category: 'jalan',
    label: 'Mendekati Lentera Harapan di teras Senja',
    trigger: { type: 'event', event: 'walk-near-lentera-harapan', once: true },
    lines: [
      'Itu Lentera Harapan. Bukan lentera pohon, ya, yang ini beda.',
      'Tulis harapanmu untuk lembaran baru Eli, lalu lepaskan ke langit senja.',
    ],
  },
  {
    id: 'lentera-baru',
    category: 'jalan',
    label: 'Lentera Harapan baru didapat (tiap 20 kartu dibaca)',
    trigger: { type: 'event', event: 'lentera-baru', once: true },
    lines: [
      'Kamu baca banyak sekali kartu hari ini.',
      'Ada satu lentera baru menunggu di Terminal Senja. Tulis harapanmu di situ, ya.',
    ],
  },
  {
    id: 'lentera-lepas',
    category: 'jalan',
    label: 'Melepas Lentera Harapan (#WhenThePetalsFall)',
    trigger: { type: 'event', event: 'lentera-lepas', once: true },
    lines: [
      'Lihat, kelopaknya ikut gugur.',
      'Kelopak gugur bukan karena cahayanya padam.',
      'Bunga yang sudah mekar penuh cuma siap melanjutkan perjalanan, dalam bentuk lain.',
      'Lenteramu bakal tetap di sana, tiap kali kamu balik ke sini.',
    ],
  },
  {
    id: 'cap-pertama',
    category: 'jalan',
    label: 'Cap stasiun pertama tercetak',
    trigger: { type: 'event', event: 'cap-pertama', once: true },
    lines: [
      'Dug! Cap pertamamu sudah ada di dalamnya.',
      'Tiap pulau punya capnya sendiri. Bukunya ada di kiri atas, atau tekan B, buka kapan aja.',
    ],
  },
  {
    id: 'cap-lengkap',
    category: 'jalan',
    label: 'Semua cap stasiun lengkap',
    trigger: { type: 'event', event: 'cap-lengkap', once: true },
    lines: [
      'Tujuh cap. Kamu sudah singgah di semua stasiun, dari Kota sampai Senja.',
      'Bukan hadiah apa-apa, sih. Cuma bukti kamu sudah menempuh seluruh perjalanannya.',
    ],
  },
  {
    id: 'jalan-pohon',
    category: 'jalan',
    label: 'Mendekati Pohon Terakhir',
    trigger: { type: 'event', event: 'walk-near-pohon', once: true },
    lines: [
      'Dari dekat, akarnya kelihatan, kan?',
      'Akar itu yang nahan tanah kota ini. Dan tiap orang yang nyiram, ikut nahan juga.',
    ],
  },
  {
    id: 'jalan-gerbang',
    category: 'jalan',
    label: 'Mendekati Gerbang',
    trigger: { type: 'event', event: 'walk-near-gerbang', once: true },
    lines: [
      'Lewat gerbang ini, dulu orang-orang bawa cerita masuk ke kota.',
      'Kamu juga, waktu pertama kali datang.',
    ],
  },
  {
    id: 'jalan-lorong',
    category: 'jalan',
    label: 'Menyusuri Lorong Masuk',
    trigger: { type: 'event', event: 'walk-near-lorong', once: true },
    lines: [
      'Batu-batu ini dulu rame diinjak.',
      'Sekarang ada langkahmu lagi di atasnya.',
    ],
  },
  {
    id: 'jalan-telaga',
    category: 'jalan',
    label: 'Mendekati Telaga Harapan',
    trigger: { type: 'event', event: 'walk-near-telaga', once: true },
    lines: [
      'Airnya tenang, ya.',
      'Tiap teratai di sini nyimpen satu doa.',
    ],
  },
  {
    id: 'jalan-arsip',
    category: 'jalan',
    label: 'Mendekati Perpustakaan',
    trigger: { type: 'event', event: 'walk-near-arsip', once: true },
    lines: [
      'Di dalam, kertas-kertas kota disimpan.',
      'Ada yang ditulis pelan-pelan, biar gak hilang.',
    ],
  },
  {
    id: 'jalan-menara',
    category: 'jalan',
    label: 'Mendekati Menara Jam',
    trigger: { type: 'event', event: 'walk-near-menara', once: true },
    lines: [
      'Menara ini yang menjaga waktu kota.',
      'Selama jamnya berdetak, kota ini masih ingat.',
    ],
  },
  {
    id: 'jalan-panggung',
    category: 'jalan',
    label: 'Mendekati Panggung Terbuka',
    trigger: { type: 'event', event: 'walk-near-panggung', once: true },
    lines: [
      'Panggung ini nunggu cerita-cerita dipentaskan lagi.',
      'Duduk di mana aja. Semua kursi buat penonton.',
    ],
  },
  {
    id: 'jalan-airmancur',
    category: 'jalan',
    label: 'Mendekati Air Mancur',
    trigger: { type: 'event', event: 'walk-near-airmancur', once: true },
    lines: [
      'Air mancur ini ikut bangun pelan-pelan, sama kayak kotanya.',
    ],
  },
  {
    id: 'jalan-omikuji',
    category: 'jalan',
    label: 'Mendekati Rak Omikuji',
    trigger: { type: 'event', event: 'walk-near-omikuji', once: true },
    lines: [
      'Kertasnya ganti tiap hari.',
      'Aku yang nulis. Ambil satu, ya.',
    ],
  },
  // Kepulauan Kereta Kenangan (perjalanan Eli, tampil saat kota pulih).
  {
    id: 'jalan-stasiun',
    category: 'jalan',
    label: 'Mendekati Stasiun Kota',
    trigger: { type: 'event', event: 'walk-near-stasiun', once: true },
    lines: [
      'Eh, itu stasiun… dari dulu aku belum pernah lihat yang itu.',
      'Kata warga, dulu stasiun ini mati. Pintunya dipaku, relnya ketutup rumput kering.',
      'Sejak kota pulih, gentengnya ditambal, loncengnya digantung lagi. Bekas tambalannya masih kelihatan, tuh.',
      'Relnya nyeberang ke pulau-pulau baru. Ayo jelajahi!',
    ],
  },
  {
    id: 'jalan-pulau-tunas',
    category: 'jalan',
    label: 'Tiba di Pulau Tunas',
    trigger: { type: 'event', event: 'walk-near-pulau-tunas', once: true },
    lines: ['Pulau pertama. Di sini semuanya baru mulai, kecil dan penuh semangat.'],
  },
  {
    id: 'jalan-pulau-sorot',
    category: 'jalan',
    label: 'Tiba di Pulau Sorot',
    trigger: { type: 'event', event: 'walk-near-pulau-sorot', once: true },
    lines: ['Lihat panggung di depan bukit itu. Di sinilah dia mulai bersinar.'],
  },
  {
    id: 'jalan-pulau-langit',
    category: 'jalan',
    label: 'Tiba di Pulau Langit Biru',
    trigger: { type: 'event', event: 'walk-near-pulau-langit', once: true },
    lines: ['Langitnya lapang, ya. Bab yang makin dewasa, makin berwarna.'],
  },
  {
    id: 'jalan-pulau-mimpi',
    category: 'jalan',
    label: 'Tiba di Pulau Mimpi',
    trigger: { type: 'event', event: 'walk-near-pulau-mimpi', once: true },
    lines: ['Stasiun paling ramai! Terima kasih sudah ikut sampai sejauh ini.', 'Terminal Senja ada di ujung rel. Aku tunggu di sini, ya.'],
  },
  {
    id: 'jalan-kisah-doa',
    category: 'jalan',
    label: 'Papan doa di Pulau Tunas',
    trigger: { type: 'event', event: 'walk-near-kisah-doa', once: true },
    lines: ['Papan-papan doa… Katanya dia sudah berdoa jadi idol sejak SMP. Baca, deh.'],
  },
  {
    id: 'jalan-kisah-bertahan',
    category: 'jalan',
    label: 'Ruang tunggu Langit Biru',
    trigger: { type: 'event', event: 'walk-near-kisah-bertahan', once: true },
    lines: ['Ada surat di meja ruang tunggu. Tentang kenapa dia tetap bertahan.'],
  },
  {
    id: 'jalan-kisah-adik',
    category: 'jalan',
    label: 'Bangku tunas di peron Mimpi',
    trigger: { type: 'event', event: 'walk-near-kisah-adik', once: true },
    lines: ['Pot-pot tunas ini buat adik-adiknya. Dia selalu ingin mereka sukses juga.'],
  },
  {
    id: 'jalan-kisah-sanggar',
    category: 'jalan',
    label: 'Papan nama di Bandung',
    trigger: { type: 'event', event: 'walk-near-kisah-sanggar', once: true },
    lines: ['Di sini namanya masih Helisma.', 'Ada cerita waktu dia masih buru-buru ke sanggar tari. Baca, deh.'],
  },
  {
    id: 'jalan-kisah-nama',
    category: 'jalan',
    label: 'Papan nama di Tunas',
    trigger: { type: 'event', event: 'walk-near-kisah-nama', once: true },
    lines: ['Eh, papannya sudah ganti. Sekarang Eli.', 'Lucu ceritanya. Dia pernah bingung sendiri waktu dipanggil Helisma.'],
  },
  {
    id: 'jalan-kisah-folder',
    category: 'jalan',
    label: 'Papan Folder Khusus',
    trigger: { type: 'event', event: 'walk-near-kisah-folder', once: true },
    lines: ['Review dari kalian dia simpan satu-satu. Niat banget, kan?'],
  },
  {
    id: 'jalan-kisah-impian',
    category: 'jalan',
    label: 'Papan nama di Sorot',
    trigger: { type: 'event', event: 'walk-near-kisah-impian', once: true },
    lines: ['Eli JKT48. Lengkap sekarang namanya.', 'Di sini ada satu impian yang kesampaian.'],
  },
  {
    id: 'jalan-kisah-sebagai',
    category: 'jalan',
    label: 'Papan nama di Langit Biru',
    trigger: { type: 'event', event: 'walk-near-kisah-sebagai', once: true },
    lines: ['Cerita yang ini bikin aku diam sebentar.', 'Dia pulang ke Bandung, tapi sebagai Eli JKT48.'],
  },
  {
    id: 'jalan-kisah-cinta',
    category: 'jalan',
    label: 'Papan nama di Mimpi',
    trigger: { type: 'event', event: 'walk-near-kisah-cinta', once: true },
    lines: ['Ingat sanggar tari di Bandung tadi?', 'Ternyata dia ketemu lagi sama tariannya, di sini.'],
  },
];
