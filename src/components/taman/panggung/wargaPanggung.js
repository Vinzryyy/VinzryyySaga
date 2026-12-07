/**
 * Warga Panggung Terbuka (r5) — warga fiksi kota, teks saja.
 *
 *  - Musisi orkes (dari ReturningResidents: "Cari panggung yang udah
 *    disapu"): saat panggung masih rusak ia menunggu; setelah pulih ia
 *    menjaga panggung kosong yang menunggu show kelulusan.
 *  - Penonton lama & penonton baru (hanya saat pulih): mengobrol soal
 *    show teater sungguhan dari log show (public/data/eli-show-log.json).
 *
 * Aturan: tidak ada kutipan atas nama Eli; fakta show hanya dari log.
 * Tanggal show kelulusan belum diumumkan (per 7 Des 2026): jangan tulis
 * tanggal sebelum ada data resminya.
 */
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const tanggal = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return y && m && d ? `${d} ${BULAN[m - 1]} ${y}` : '';
};

let cache = null;
/** Log show (dimuat sekali). */
export function loadShowLog() {
  if (!cache) {
    cache = fetch('/data/eli-show-log.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j && Array.isArray(j.shows) ? j.shows : []))
      .catch(() => []);
  }
  return cache;
}

export function musisiLines(restored, shows = []) {
  if (!restored) {
    return [
      'Belum. Panggungnya belum disapu.',
      'Kursinya jatuh, lampunya mati. Aku musisi orkes kota, dan aku nggak main di panggung yang begini.',
      'Kalau kota makin terang, katanya tempat ini nyala lagi. Aku tunggu di sini.',
    ];
  }
  const lines = ['Aku musisi orkes kota. Dari dulu cari panggung yang sudah disapu.', 'Akhirnya ketemu. Lampunya nyala, kursinya rapi.'];
  if (shows.length) {
    const first = shows[0];
    const last = shows[shows.length - 1];
    lines.push(`Di catatanku ada ${shows.length} show teater, dari ${tanggal(first.date)} sampai ${tanggal(last.date)}.`);
  }
  lines.push(
    'Panggung ini sengaja kubiarkan kosong. Masih ada satu show lagi yang ditunggu: show kelulusan.',
    'Tanggalnya belum diumumkan. Kalau sudah, lampu sorot ini yang pertama tahu.',
  );
  return lines;
}

/** Penonton lama: angka-angka besar dari log. */
export function veteranLines(shows = []) {
  if (!shows.length) return ['Aku lagi ingat-ingat… nanti saja, ya.'];
  const count = new Map();
  for (const s of shows) if (s.setlist) count.set(s.setlist, (count.get(s.setlist) || 0) + 1);
  const [top, n] = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
  const first = shows[0];
  return [
    'Aku sudah duduk di kursi ini dari lama.',
    `Show pertama di catatan: ${first.day} ${tanggal(first.date)}, setlist ${first.setlist}.`,
    `Setlist yang paling sering dibawakan: ${top}, ${n} kali.`,
    'Hafal? Ya, nggak semuanya. Cuma yang bikin pulang telat.',
  ];
}

const CLOSERS = ['Rasanya baru kemarin.', 'Aku cuma ingat lampunya, sama teriakan orang di sebelahku.', 'Malam itu aku pulang jalan kaki, nggak terasa capek.', 'Kursinya keras, tapi nggak ada yang duduk lama juga.'];

/**
 * Penonton baru: setiap kali disapa mengingat satu show dari log.
 * Show dengan catatan acara atau unit song lebih sering terpilih.
 */
export function penontonLines(shows = [], rnd = Math.random) {
  if (!shows.length) return ['Kamu juga nunggu show?'];
  const special = shows.filter((s) => s.note || s.unitSong);
  const pool = special.length && rnd() < 0.7 ? special : shows;
  const s = pool[Math.floor(rnd() * pool.length)];
  const lines = ['Kamu juga nunggu show? Aku lagi ingat-ingat satu.', `Show ke-${s.no}, ${s.day} ${tanggal(s.date)}. Setlist ${s.setlist}.`];
  if (s.unitSong) lines.push(`Unit song-nya ${s.unitSong}.`);
  if (s.note) lines.push(`Catatan di log: “${s.note}”.`);
  lines.push(CLOSERS[Math.floor(rnd() * CLOSERS.length)]);
  return lines;
}
