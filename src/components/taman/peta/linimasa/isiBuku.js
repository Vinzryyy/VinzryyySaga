/**
 * Isi Buku Perjalanan, dirangkai dari catatan yang sudah ada: cap stasiun,
 * cerita pulau, dan kartu konser yang sudah dibaca. Modul murni, tanpa
 * simpanan sendiri. Tanggal dan nama acara dari konser.js (bersumber di sana).
 */
import { CAPS, getCaps } from './capStasiun';
import { CERITA_PULAU, pernahTamat } from './ceritaPulau';
import { getKisahRead } from './kisahRead';
import { CAHAYA_SANGGAR, CAHAYA_TEATER, KONSER, KONSER_AKHIR, KOTA, tanggalPanjang } from './konser';
import { sudahMalam } from './malamKota';

const dariKonser = (k) => ({ id: k.id, nama: k.nama, tanggal: tanggalPanjang(k.iso), tempat: k.tempat, petunjuk: `Papan konser tahun ${k.iso.slice(0, 4)}` });
const TEMUAN = {
  bandung: [{ id: CAHAYA_SANGGAR, nama: 'Latihan di Sanggar Tari', petunjuk: 'Di dalam Sanggar Tari' }],
  tunas: [{ id: CAHAYA_TEATER, nama: 'Debut di teater', tanggal: '16 Desember 2018', tempat: 'Teater JKT48, fX Sudirman', petunjuk: 'Di dalam Gedung Teater' }],
  sorot: KONSER.filter((k) => k.pulau === 'sorot').map(dariKonser),
  langit: KONSER.filter((k) => k.pulau === 'langit').map(dariKonser),
  mimpi: [...KONSER.filter((k) => k.pulau === 'mimpi').map(dariKonser), { ...dariKonser(KONSER_AKHIR), petunjuk: 'Papan di Panggung Terakhir' }],
  senja: [],
  kota: KOTA.map((k) => ({ id: k.id, nama: k.nama, tanggal: k.acara.length > 1 ? `${k.acara.length} catatan` : k.acara[0][0], tempat: k.ikon, petunjuk: k.nama })),
};
const NAMA = Object.fromEntries(CERITA_PULAU.map((C) => [C.id, C.pulau]));

/** Halaman buku, urut jalur kereta: kota, lalu enam pulau. */
export const HALAMAN = CAPS.map((cap) => ({ id: cap.id, cap, nama: NAMA[cap.id] ?? 'Kota Armeniaca', cerita: CERITA_PULAU.find((C) => C.id === cap.id) ?? null, temuan: TEMUAN[cap.id] }));
export const PULAU = HALAMAN.filter((H) => H.id !== 'kota');

export const jumlahSinggah = (caps = getCaps()) => PULAU.filter((P) => caps[P.id]).length;
export const jumlahTemuan = (id, read = getKisahRead()) => TEMUAN[id].filter((t) => read.has(t.id)).length;

/**
 * Yang diminta buku sekarang: singgahi dulu semua pulau, baru selesaikan
 * kisahnya, lalu malam penutup di kota. null = semuanya sudah.
 */
export function berikutnya(caps = getCaps(), tamat = pernahTamat, malam = sudahMalam()) {
  const singgah = PULAU.find((P) => !caps[P.id]);
  if (singgah) return { jenis: 'singgah', id: singgah.id, judul: `Singgah ke ${singgah.nama}`, teks: `${jumlahSinggah(caps)} dari ${PULAU.length} pulau sudah disinggahi.` };
  const kisah = PULAU.find((P) => !tamat(P.id));
  if (kisah) return { jenis: 'kisah', id: kisah.id, judul: `Selesaikan kisah di ${kisah.nama}`, teks: `Semua pulau sudah disinggahi. Kisahnya berjudul ${kisah.cerita.judul}.` };
  if (!malam) return { jenis: 'malam', id: 'kota', judul: 'Datang ke Pohon di tengah kota', teks: 'Enam lenteranya sudah menyala dan menunggumu.' };
  return null;
}
