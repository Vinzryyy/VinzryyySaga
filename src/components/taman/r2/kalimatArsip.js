/**
 * Warga Arsip Ingatan (r2) — warga fiksi kota, teks saja.
 *
 *  - Penjaga buku (ReturningResidents: "Mau liat halaman terakhir
 *    Perpustakaan"): menghitung buku yang sudah kamu baca dan menyarankan
 *    satu judul yang belum. Hanya JUDUL, tidak pernah isi: isi buku Arsip
 *    eksklusif di halaman buku itu sendiri (kebijakan arsipBooks.js).
 *  - Pembaca di kursi sayap (keadaan pulih): obrolan pelan acak.
 */
const unquote = (t) => String(t).split(' — ')[0];

/** books = buku interaktif di tier ini; readIds = Set id yang sudah dibaca. */
export function penjagaBukuLines({ books = [], readIds = new Set(), restored = true, rnd = Math.random }) {
  // Hitungan sama dengan footer halaman (termasuk halaman pembuka).
  const shelf = books;
  const read = shelf.filter((b) => readIds.has(b.id)).length;
  const unread = shelf.filter((b) => !readIds.has(b.id));
  const lines = [];
  if (!restored) {
    lines.push('Hati-hati, raknya masih ada yang roboh. Aku lagi memungut yang jatuh.');
    lines.push(`Baru ${shelf.length} buku yang bisa kuselamatkan. Sisanya nanti, kalau kota sudah pulih.`);
  } else {
    lines.push('Selamat datang di Arsip Ingatan. Aku penjaga bukunya.');
  }
  if (!readIds.has('halaman-pembuka') && read === 0) {
    lines.push('Mulai dari buku yang terbuka di meja itu. Itu halaman pembukanya.');
  }
  if (unread.length === 0 && shelf.length) {
    lines.push(`Kamu sudah baca ${read} dari ${shelf.length}. Semuanya.`);
    if (restored) {
      lines.push('Aku dari dulu penasaran sama halaman terakhir perpustakaan ini.');
      lines.push('Ternyata kosong. Katanya memang dibiarkan kosong, biar yang datang menulis sendiri.');
    } else {
      lines.push('Yang lain masih tertimbun. Balik lagi kalau lampu kota sudah menyala.');
    }
    return lines;
  }
  lines.push(read ? `Kamu sudah baca ${read} dari ${shelf.length} buku.` : `Ada ${shelf.length} buku yang bisa dibaca di sini.`);
  const pick = unread[Math.floor(rnd() * unread.length)];
  if (pick) lines.push(`Kalau bingung, coba yang ini: “${unquote(pick.title)}”. Isinya? Baca sendiri, dong.`);
  lines.push('Buku yang sudah dibaca kuberi tanda. Biar kamu nggak bolak-balik.');
  return lines;
}

const BISIK = [
  ['Ssst.', 'Ini perpustakaan. Bisik-bisik aja, ya.'],
  ['Aku cuma numpang duduk. Kursi ini paling empuk se-kota.', 'Jangan bilang penjaga buku.'],
  ['Aku sudah tiga kali ketiduran di sini.', 'Bangun-bangun lilinnya masih menyala. Siapa yang ganti, ya?'],
  ['Kamu dengar? Kupu-kupu itu masuk lewat atap yang jebol.', 'Sekarang dia nggak mau keluar.'],
  ['Teh di meja itu bukan punyaku.', 'Tapi sudah dingin, jadi kayaknya bukan punya siapa-siapa juga.'],
];
export function pembacaLines(rnd = Math.random) {
  return BISIK[Math.floor(rnd() * BISIK.length)];
}
