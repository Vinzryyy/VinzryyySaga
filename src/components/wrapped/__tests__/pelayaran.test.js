// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buatPelayaran, lamaRuas } from '../pelayaran';

const RUAS = [
  { dari: 'jakarta', ke: 'manado', km: 2179 },
  { dari: 'manado', ke: 'jakarta', km: 2179 },
  { dari: 'jakarta', ke: 'bekasi', km: 22 },
];
const DT = 1 / 60;

/** Menjalankannya sampai berhenti sendiri. → yang terjadi: [[detik, kejadian, ruas]] */
const jalankan = (p, batas = 60) => {
  const L = [];
  for (let t = 0; t < batas; t += DT) {
    const x = p.langkah(DT);
    if (x) L.push([t, x, p.ke]);
  }
  return L;
};

describe('buatPelayaran', () => {
  it('melihat seluruh petanya dulu, menempuh semua ruas, lalu berhenti di semuanya', () => {
    const p = buatPelayaran(RUAS);
    expect([p.ke, p.maju, p.jalan, p.semua, p.km()]).toEqual([0, 0, true, false, 0]);
    p.langkah(0.5);
    expect(p.maju).toBe(0); // belum berangkat
    const L = jalankan(p);
    expect(L.map((x) => x[1])).toEqual(['tiba', 'pindah', 'tiba', 'pindah', 'tiba', 'pindah']);
    expect([p.ke, p.jalan, p.semua, p.km()]).toEqual([3, false, true, 4380]);
    expect(L.at(-1)[0]).toBeLessThan(12);
  });

  it('yang jauh lebih lama, dan pulangnya lebih cepat', () => {
    expect(lamaRuas(RUAS[0])).toBeGreaterThan(3 * lamaRuas(RUAS[2]));
    expect(lamaRuas(RUAS[1])).toBeCloseTo(lamaRuas(RUAS[0]) * 0.75, 9);
  });

  it('kilometernya bertambah terus sampai tepat di jarak ruasnya', () => {
    const p = buatPelayaran(RUAS);
    let lalu = 0;
    while (p.langkah(DT) !== 'tiba') {
      expect(p.km()).toBeGreaterThanOrEqual(lalu);
      lalu = p.km();
    }
    expect([p.maju, p.km()]).toEqual([1, 2179]);
  });

  it('ruas yang dipilih ditempuh sekali, tanpa lanjut ke ruas berikutnya', () => {
    const p = buatPelayaran(RUAS);
    p.pilih(1);
    expect([p.ke, p.maju, p.jalan]).toEqual([1, 0, false]);
    expect(jalankan(p).map((x) => x[1])).toEqual(['tiba']);
    expect([p.ke, p.maju]).toEqual([1, 1]);
  });

  it('tombol geser berputar lewat tampilan semuanya', () => {
    const p = buatPelayaran(RUAS);
    p.geser(-1);
    expect(p.semua).toBe(true);
    p.geser(1);
    expect(p.ke).toBe(0);
    p.pilih(2);
    p.geser(1);
    expect(p.semua).toBe(true);
  });

  it('tombol putar: jeda, lanjut, dan mulai lagi dari awal sesudah selesai', () => {
    const p = buatPelayaran(RUAS);
    p.langkah(1.1 + 1);
    const maju = p.maju;
    p.putar();
    expect([p.jalan, p.langkah(1), p.maju]).toEqual([false, '', maju]);
    p.putar();
    p.langkah(0.2);
    expect(p.maju).toBeGreaterThan(maju);
    jalankan(p);
    expect(p.semua).toBe(true);
    p.putar();
    expect([p.ke, p.maju, p.jalan]).toEqual([0, 0, true]);
  });

  it('tanpa gerak: semuanya langsung kelihatan, dan ruas yang dipilih langsung sampai', () => {
    const p = buatPelayaran(RUAS, true);
    expect([p.semua, p.jalan, p.km()]).toEqual([true, false, 4380]);
    p.pilih(0);
    expect([p.ke, p.maju, p.km(), p.langkah(5)]).toEqual([0, 1, 2179, '']);
  });
});
