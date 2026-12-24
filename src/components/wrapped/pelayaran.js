/* Jalannya perjalanan di bagian samudra: ruas mana yang sedang ditempuh, sudah sejauh mana, dan kapan lanjut sendiri ke ruas berikutnya.
   Tanpa three dan tanpa halaman, supaya bisa dites sendiri. */
import { RUMAH } from '../../data/perjalanan2026.js';

/** Detik untuk menempuh satu ruas. Yang jauh lebih lama, tapi tidak sebanding jaraknya. Pulangnya lebih cepat. */
export const lamaRuas = ({ km, ke }) => (0.55 + 0.052 * Math.sqrt(km)) * (ke === RUMAH ? 0.75 : 1);
/** Detik berhenti di kota tujuannya, supaya nama acaranya sempat dibaca. */
const singgah = ({ ke }) => (ke === RUMAH ? 0.15 : 1);
/** Detik melihat seluruh petanya dulu, sebelum berangkat. */
const SEBELUM = 1.1;

/**
 * ruas: hasil susunPerjalanan (lib/perjalanan.js). tenang: tanpa gerak, langsung menunjukkan semuanya.
 * `ke`: ruas yang ditempuh, atau ruas.length kalau yang ditunjukkan semuanya.
 */
export function buatPelayaran(ruas, tenang = false) {
  const n = ruas.length;
  let ke = tenang ? n : 0;
  let waktu = -SEBELUM; // detik sejak ruas ini mulai
  let jalan = !tenang; // lanjut sendiri sampai ruas terakhir
  let satu = false; // hanya menempuh ruas yang dipilih
  const lama = ruas.map(lamaRuas);
  const maju = () => (ke === n ? 1 : Math.max(0, Math.min(1, waktu / lama[ke])));

  const pindah = (i) => {
    ke = i;
    waktu = tenang && i < n ? lama[i] : 0;
  };

  return {
    n,
    get ke() { return ke; },
    /** Bagian ruas ini yang sudah ditempuh, 0 sampai 1. */
    get maju() { return maju(); },
    get jalan() { return jalan; },
    get semua() { return ke === n; },
    /** Kilometer ruas ini yang sudah ditempuh, atau jumlah semuanya. */
    km(porsi = maju()) { return ke === n ? ruas.reduce((a, r) => a + r.km, 0) : Math.round(ruas[ke].km * porsi); },
    /** Mengembalikan 'tiba' waktu sampai, 'pindah' waktu mulai ruas lain, selain itu ''. */
    langkah(dt) {
      if (tenang || ke === n || !(jalan || satu)) return '';
      const tadi = maju();
      waktu += dt;
      if (tadi < 1) {
        if (maju() < 1) return '';
        waktu = lama[ke];
        satu = false;
        return 'tiba';
      }
      if (!jalan || waktu < lama[ke] + singgah(ruas[ke])) return '';
      pindah(ke + 1);
      if (ke === n) jalan = false;
      return 'pindah';
    },
    /** Memilih ruas ke-i (n: semuanya). Perjalanannya berhenti lanjut sendiri. */
    pilih(i) {
      jalan = false;
      satu = i < n;
      pindah(((i % (n + 1)) + n + 1) % (n + 1));
    },
    geser(m) { this.pilih((ke + m + n + 1) % (n + 1)); },
    /** Tombol putar dan jeda. Dari akhir: mulai lagi dari ruas pertama. */
    putar() {
      jalan = !jalan;
      satu = false;
      if (jalan && ke === n) {
        pindah(0);
        waktu = -SEBELUM;
      }
    },
  };
}
