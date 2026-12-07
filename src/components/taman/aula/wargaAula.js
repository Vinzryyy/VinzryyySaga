/**
 * Warga Aula (r6) — dua warga fiksi kota yang "kembali" (lihat
 * ReturningResidents.jsx). Di Peta mereka hanya punya satu kalimat; di
 * sini mereka tinggal dan bisa diajak bicara (teks saja).
 *
 * Aturan: warga fiksi bicara dengan suaranya sendiri; fakta yang mereka
 * sebut diambil dari data (galeriKebaikan.js), tidak ada kutipan atas
 * nama Eli. Sunting kalimatnya di sini.
 */
import { KEBAIKAN_ENTRIES } from '../../../data/galeriKebaikan';
import { NOTE_CELLS } from './aulaKebaikan';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const tanggalIso = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return y && m && d ? `${d} ${BULAN[m - 1]} ${y}` : '';
};

const rupiah = (n) => `Rp${Math.round(n).toLocaleString('id-ID')}`;

/** Pelukis Helismiley: datang mencari kanvas kosong, menemukan dinding kertas tempel. */
export function pelukisLines(count) {
  if (count <= 0) {
    return [
      'Oh, halo. Aku pelukis yang biasa mondar-mandir di Peta.',
      'Katanya di Aula ada kanvas kosong. Ternyata ini: tiga puluh lima kertas tempel.',
      'Di paviliun aslinya di FX Sudirman, kertas begini ditulisi pengunjung. Di sini masih kosong semua.',
      'Pilih satu kertas, tulis satu kebaikan kecil yang pernah kamu lakukan. Sekecil apa pun boleh.',
      'Tenang, tulisanmu cuma tersimpan di perangkatmu sendiri. Nggak ada yang ikut baca.',
    ];
  }
  if (count >= NOTE_CELLS) {
    return [
      'Penuh. Tiga puluh lima kebaikan, satu dinding.',
      'Aku datang cari kanvas kosong, pulangnya malah lihat kanvas paling ramai.',
      'Nggak usah kulukis lagi. Sudah jadi.',
    ];
  }
  return [
    `Kanvasnya mulai berwarna. ${count} kertas sudah ada tulisannya.`,
    'Aku nggak melukis di atasnya, kok. Tulisanmu sendiri sudah jadi lukisannya.',
    `Masih ada ${NOTE_CELLS - count} kertas kosong, kalau nanti kamu ingat kebaikan yang lain.`,
  ];
}

/**
 * Pengunjung tetap: membaca sertifikat di dinding satu per satu. Tiap
 * kali diajak bicara, ia sampai di sertifikat berikutnya (urut data).
 */
export function pengunjungLines(turn) {
  const done = KEBAIKAN_ENTRIES.filter((e) => e.status === 'executed');
  const e = done[turn % done.length];
  const total = done.reduce((s, x) => s + (x.amount || 0), 0);
  const lines = [turn === 0 ? 'Aku lagi baca sertifikatnya satu-satu.' : 'Sampai mana tadi… oh, yang ini.'];
  lines.push(`${e.title}. Untuk ${e.recipient}.`);
  if (e.executedAt) lines.push(`Disalurkan ${tanggalIso(e.executedAt)}, atas nama Ceu Eli, dari ${e.contributorCredit}.`);
  if (turn % done.length === done.length - 1) {
    lines.push(`Itu yang terakhir. ${done.length} kebaikan, jumlahnya ${rupiah(total)}. Aku mulai dari awal lagi, ah.`);
  } else {
    lines.push('Klik bingkainya kalau mau lihat buktinya sendiri.');
  }
  return lines;
}

/**
 * Si Topi: maskot paviliun di meja tengah. Bukan maskot resmi siapa pun,
 * cuma warga fiksi Aula (keputusan pemilik situs, 7 Des 2026). Tiap kali
 * disapa ia memilih satu obrolan acak.
 */
const TOPI_TALKS = [
  ['Ssst. Aku Si Topi, penjaga meja ini.', 'Tugasku berdiri di samping tudung kaca. Sudah, itu saja. Berat juga, lho.'],
  ['Topiku? Bukan buat gaya.', 'Kalau ada kertas tempel yang jatuh, aku simpan di dalamnya. Belum pernah ada yang jatuh, sih.'],
  ['Bunga-bunga di lantai itu kusiram tiap pagi.', 'Yang kuning paling rajin mekar. Yang ungu agak pemalu.'],
  ['Kamu sudah sapa Pelukis di pojok kiri?', 'Dia sudah lama berdiri di situ. Kayaknya lagi menggambar kamu.'],
  ['Pengunjung di dinding kanan itu hafal semua sertifikat.', 'Aku pernah tanya satu, dia jawab lengkap sampai tanggalnya. Aku nggak tanya lagi.'],
  [(n) => (n > 0 ? `Dari sini kelihatan, ${n} kertas di dinding sudah ada tulisannya.` : 'Dinding kertas itu masih kosong. Nunggu tulisan pertama.'), 'Aku nggak bisa baca dari jarak segini. Tapi warnanya bagus.'],
];

export function topiLines(count, rnd = Math.random) {
  const pick = TOPI_TALKS[Math.floor(rnd() * TOPI_TALKS.length)];
  return pick.map((l) => (typeof l === 'function' ? l(count) : l));
}
