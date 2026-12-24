import { describe, expect, it } from 'vitest';
import { jagaLaju } from '../laju';

/** Menjalankan HP tiruan selama sekian detik. lama(skala): detik untuk satu gambar di ketajaman itu. */
const jalan = (laju, detik, lama) => {
  let berubah = 0;
  for (let t = 0, i = 0; t < detik; i++) {
    const d = lama(laju.skala, i, t);
    if (laju.catat(d)) berubah++;
    t += d;
  }
  return berubah;
};
const layar = (hz) => (d) => Math.ceil(d * hz - 1e-6) / hz; // layar hanya bisa berganti di denyutnya
const di60 = layar(60);

describe('jagaLaju', () => {
  it('HP yang lancar tetap tajam, juga di layar 90 dan 120 Hz', () => {
    for (const hz of [60, 90, 120]) {
      const l = jagaLaju();
      expect(jalan(l, 30, () => 1 / hz)).toBe(0);
      expect(l.skala).toBe(1);
    }
  });

  it('sendatan sesekali dan halaman yang ditinggal tidak dianggap lambat', () => {
    const l = jagaLaju();
    expect(jalan(l, 60, (_, i) => (i % 200 === 199 ? 30 : i % 45 === 44 ? 0.12 : 1 / 60))).toBe(0);
  });

  it('GPU yang keberatan diringankan sampai lancar, lalu berhenti', () => {
    const l = jagaLaju();
    jalan(l, 15, (s) => di60(0.03 * s * s));
    expect(l.skala).toBeLessThan(0.81);
    expect(l.skala).toBeGreaterThan(0.6);
    expect(l.rata).toBeLessThan(0.02);
    expect(jalan(l, 30, (s) => di60(0.03 * s * s))).toBe(0);
  });

  it('HP yang sangat lambat, 3 gambar per detik, juga diringankan', () => {
    const l = jagaLaju();
    jalan(l, 12, (s) => 0.33 * s * s);
    expect(l.skala).toBeCloseTo(0.41, 1);
  });

  it('dikunci 30 gambar per detik oleh mode hemat daya: ketajamannya dikembalikan dan tidak diutak-atik lagi', () => {
    const l = jagaLaju();
    jalan(l, 6, () => 1 / 30);
    expect(l.skala).toBeCloseTo(1);
    expect(jalan(l, 60, () => 1 / 30)).toBe(0);
  });

  it('sesudah dikunci lalu benar-benar melambat, diringankan lagi', () => {
    const l = jagaLaju();
    jalan(l, 8, () => 1 / 30);
    jalan(l, 8, (s) => Math.max(1 / 30, 0.09 * s * s));
    expect(l.skala).toBeLessThan(0.81);
  });
});
