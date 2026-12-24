/* Menjaga gambarnya tetap lancar di HP yang lemah: kalau tersendat, ketajamannya diturunkan sedikit demi sedikit. */

/** Detik per gambar yang masih dianggap lancar, sekitar 38 gambar per detik. */
const LANCAR = 0.026;
/** Detik. Sekali menilai, supaya satu sendatan tidak langsung dianggap lambat. */
const JENDELA = 1.5;
const LANGKAH = 0.8;
const TERKECIL = 0.41;

export function jagaLaju() {
  let skala = 1;
  let rata = 0;
  let waktu = 0;
  let jumlah = 0;
  let turun = 0; // berapa kali diturunkan sejak terakhir dinilai menolong
  let awal = 0; // rata-rata sebelum penurunan itu
  let batas = LANCAR;

  return {
    /** Pengali ketajaman, 1 sampai sekitar 0,41. */
    get skala() { return skala; },
    /** Rata-rata detik per gambar di jendela terakhir. */
    get rata() { return rata; },
    /** Dipanggil tiap gambar dengan jarak detik dari gambar sebelumnya. true: skalanya baru berubah. */
    catat(detik) {
      if (!(detik > 0) || detik > 1) return false; // halamannya tadi ditinggal, bukan lambat
      waktu += detik;
      jumlah++;
      if (waktu < JENDELA) return false;
      rata = waktu / jumlah;
      waktu = 0;
      jumlah = 0;
      const menolong = rata < awal * 0.9;
      if (turun === 2 && !menolong) {
        // Yang membatasi bukan gambarnya, misalnya mode hemat daya yang dikunci 30 gambar per detik.
        skala /= LANGKAH ** 2;
        turun = 0;
        batas = Math.max(LANCAR, rata * 1.4);
        return true;
      }
      if (turun && menolong) turun = 0;
      if (rata <= batas || skala * LANGKAH < TERKECIL - 0.01) return false;
      if (!turun) awal = rata;
      turun++;
      skala *= LANGKAH;
      return true;
    },
  };
}
