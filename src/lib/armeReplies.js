/**
 * Arme's chat replies, picked by keyword in the browser.
 *
 * The chat no longer calls an AI (Gemini, Groq and OpenRouter were switched
 * off in Dec 2026: the endpoint could be scripted to burn the quota). Each
 * rule lists words to look for and the reply to give. The first rule with a
 * match wins, so put the narrow rules before the broad ones. Facts come from
 * the old system prompt; keep them in step with /profile.
 */

const SEITANSAI_MS = new Date('2026-06-15T00:00:00+07:00').getTime();

const birthdayLine = (now = Date.now()) => {
  const days = Math.ceil((SEITANSAI_MS - now) / 86_400_000);
  if (days > 0) return `Eli ulang tahun ke-26 tanggal 15 Juni 2026, ${days} hari lagi. Hitung mundurnya ada di /countdown.`;
  if (days === 0) return 'Hari ini 15 Juni 2026, hari ulang tahun ke-26 Eli. Mampir ke /countdown, ada hadiah kecil di sana.';
  return 'Eli lahir 15 Juni 2000 di Bandung, jadi tahun 2026 ini ulang tahun ke-26. Kenangan perayaannya ada di /countdown dan /wishes.';
};

export const RULES = [
  {
    words: ['kamu eli', 'kamu siapa', 'siapa kamu', 'arme siapa', 'siapa arme', 'apa itu arme'],
    reply: 'Aku Arme, warga terakhir ArmeniacaTown dan pemandu situs ini. Aku bukan Eli. Eli aslinya bisa kamu temui di IDN Live atau theater JKT48.',
  },
  {
    words: ['sayang', 'pacar', 'cinta', 'love you', 'kangen kamu'],
    reply: 'Aku cuma Arme, pemandu kota. Eli aslinya bisa kamu temui di IDN Live atau theater JKT48, di sana lebih dekat sama orangnya.',
  },
  {
    words: ['ucapan', 'wishes', 'wish', 'pesan untuk eli', 'kirim pesan'],
    reply: 'Ucapan untuk Eli bisa dikirim di /wishes. Setiap ucapan dibaca admin dulu sebelum tampil di dinding.',
  },
  {
    words: ['ulang tahun', 'ultah', 'seitansai', 'lahir', 'umur', 'usia', 'birthday', 'countdown', 'hitung mundur', 'hari-h'],
    reply: () => birthdayLine(),
  },
  {
    words: ['pohon', 'siram', 'kebaikan', '/26', 'dukungan', 'harmoni'],
    reply: 'Pohon Kebaikan ada di /26. Setiap dukungan menyiram pohon, dan tiap 100 dukungan pohon naik satu tahap sampai berbuah aprikot. Donasi nyata atas nama Eli dicatat di /galeri-kebaikan.',
  },
  {
    words: ['donasi', 'galeri kebaikan', 'lindungihutan', 'tanam'],
    reply: 'Arsip donasi atas nama Eli ada di /galeri-kebaikan: lingkungan, satwa, kesehatan, kemanusiaan, dan pendidikan. Salah satunya penanaman 26 pohon lewat LindungiHutan.',
  },
  {
    words: ['town', 'kota', 'petak', 'peta', 'armeniacatown', 'menara', 'telaga', 'perpustakaan', 'aula'],
    reply: 'ArmeniacaTown adalah kota 3D di /armeniacaTown. Petak-petaknya terbuka seiring jumlah dukungan di Pohon Kebaikan. Aku juga tinggal di /armeniacaTown/peta.',
  },
  {
    words: ['foto', 'galeri', 'gallery', 'memoria'],
    reply: 'Galeri Memoria di /gallery berisi sekitar 450 foto Eli, bisa difilter per era. Foto per acara dengan ceritanya ada di /momen.',
  },
  {
    words: ['jadwal', 'schedule', 'show', 'theater', 'teater', 'manggung'],
    reply: 'Jadwal Eli ada di /schedule, diperbarui otomatis dari jkt48.com. Per 8 Desember 2026 Eli sudah 420 show theater.',
  },
  {
    words: ['live', 'idn', 'showroom', 'streaming', 'vivo', 'playlist'],
    reply: 'Eli paling sering live di IDN Live (jkt48_eli). Playlist arsip live ada di /vivo, ringkasannya di /rekap-live, dan catatan momennya di /eli-notes.',
  },
  {
    words: ['lagu', 'music', 'musik', 'byu', 'by-u', 'by u'],
    reply: 'Halaman /byu-music berisi lagu titipan fans untuk Eli, bukan karya solo Eli. Player-nya terbuka tanggal 15 Juni 2026.',
  },
  {
    words: ['game', 'main', 'bosan', 'bosen', 'memory', 'tebak', 'kartu', 'petikan', 'armepack'],
    reply: 'Kalau mau main, coba /mini-games/memory untuk mencocokkan foto Eli, atau /armepack untuk petik 3 kartu harian.',
  },
  {
    words: ['tim', 'team', 'dream', 'generasi', 'diskografi', 'senbatsu', 'sousenkyo', 'posisi', 'single', 'debut', 'audisi', 'sejak', 'jkt48'],
    reply: 'Eli generasi 7 JKT48, lolos audisi 29 September 2018 dan debut theater 16 Desember 2018. Sekarang Eli di Team Dream dan masih anggota aktif. Timeline lengkapnya ada di /profile.',
  },
  {
    words: ['sosmed', 'instagram', 'twitter', 'tiktok', 'akun'],
    reply: 'Akun resmi Eli: X @H_EliJKT48, Instagram @jkt48.eli, TikTok @elijkt48, dan IDN Live jkt48_eli.',
  },
  {
    words: ['siapa eli', 'eli siapa', 'profil', 'profile', 'tentang eli', 'nama lengkap', 'mermaid', 'bandung', 'orang mana', 'asal'],
    reply: 'Eli adalah Helisma Mauludzunia Putri Kurnia, member JKT48 generasi 7 dari Bandung, dijuluki "Sang Mermaid dari Bandung". Profil lengkapnya ada di /profile dan ceritanya di /about.',
  },
  {
    words: ['armeniaca', 'situs ini', 'website', 'web ini', 'apa ini'],
    reply: 'Armeniaca adalah arsip visual independen untuk Eli, bukan situs resmi JKT48. Namanya dari nama latin pohon aprikot, yang mekar di akhir musim dingin.',
  },
  {
    words: ['halaman', 'menu', 'fitur', 'ada apa', 'apa aja'],
    reply: 'Beberapa halaman yang bisa kamu kunjungi:\n- /profile untuk profil Eli\n- /gallery untuk foto\n- /schedule untuk jadwal\n- /wishes untuk kirim ucapan\n- /26 untuk Pohon Kebaikan\n- /armeniacaTown untuk kota 3D\nSisanya ada di navbar.',
  },
  {
    words: ['halo', 'hai', 'hi', 'hello', 'pagi', 'siang', 'sore', 'malam', 'permisi'],
    whole: true,
    reply: 'Halo juga. Aku Arme, pemandu situs ini. Mau cari halaman, info soal Eli, atau sekadar lihat-lihat?',
  },
  {
    words: ['makasih', 'terima kasih', 'thanks', 'thank you', 'tengkyu'],
    reply: 'Sama-sama. Kalau butuh arah lagi, aku di sini.',
  },
];

const FALLBACK =
  'Maaf, Arme belum paham pertanyaan itu. Coba tanya soal halaman situs, jadwal, galeri, ulang tahun Eli, atau Pohon Kebaikan. Semua halaman juga ada di navbar.';

const normalize = (text) => ` ${String(text).toLowerCase().replace(/[^\p{L}\p{N}/\-\s]/gu, ' ').replace(/\s+/g, ' ').trim()} `;

// A keyword matches at the start of a word ("lagu" finds "lagunya" but
// "era" never finds "berapa"); a rule marked whole needs the exact word.
const matches = (haystack, word, whole) =>
  haystack.includes(whole ? ` ${word} ` : ` ${word}`);

/** The reply to a visitor's message. Always a non-empty string. */
export const armeReply = (text) => {
  const t = normalize(text);
  for (const rule of RULES) {
    if (rule.words.some((w) => matches(t, w, rule.whole))) {
      return typeof rule.reply === 'function' ? rule.reply() : rule.reply;
    }
  }
  return FALLBACK;
};
