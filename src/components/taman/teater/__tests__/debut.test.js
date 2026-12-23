import { describe, expect, it } from 'vitest';
import { ELI_TIMELINE } from '../../../../data/eliProfile';
import { BABAK } from '../../peta/linimasa/jejakTunas';
import { BARIS, PANGGUNG, TIANG, TITIK, boleh } from '../layout';
import { CERITA_DEBUT, CERITA_PUNCAK, LANGKAH, MASUK_PANGGUNG, PIJAK, PUNCAK, R_PIJAK, R_TANDA, WAKTU_DEBUT, adeganDebut, balkon, bolehBelakang, bolehPentas, gelombang, gerakPanggung, nyalaStick, teksDebut, teksPuncak } from '../debut';

describe('Malam pertama di panggung', () => {
  it('dari tempat mulai bisa berjalan ke tanda, tanpa keluar dari balik tirai', () => {
    expect(bolehBelakang(MASUK_PANGGUNG.x, MASUK_PANGGUNG.z)).toBe(true);
    expect(Math.hypot(MASUK_PANGGUNG.x - TITIK.x, MASUK_PANGGUNG.z - TITIK.z)).toBeGreaterThan(R_TANDA * 3);
    let [x, z] = [MASUK_PANGGUNG.x, MASUK_PANGGUNG.z];
    for (let i = 0; i < 400; i++) [x, z] = gerakPanggung(x + (TITIK.x - x) * 0.05, z + (TITIK.z - z) * 0.05, x, z, false);
    expect(Math.hypot(x - TITIK.x, z - TITIK.z)).toBeLessThan(R_TANDA);
    expect(bolehBelakang(0, PANGGUNG.tirai)).toBe(false);
  });

  it('gelap dulu, tirai terbuka penuh, baru lightstick pertama', () => {
    expect(adeganDebut(-1)).toMatchObject({ lampu: 1, tirai: 0, stick: 0, kerja: 1 });
    const pas = adeganDebut(WAKTU_DEBUT.stick);
    expect([pas.lampu, pas.tirai, pas.stick, pas.sorot]).toEqual([0, 1, 0, 0]);
    expect(adeganDebut(WAKTU_DEBUT.tari)).toMatchObject({ tirai: 1, stick: 1, sorot: 1 });
    expect(adeganDebut(WAKTU_DEBUT.tirai).lampu).toBe(0);
  });

  it('satu lightstick sendirian dulu, lalu semuanya menyala', () => {
    expect(nyalaStick(0.2, 0)).toBe(1);
    for (const u of [0.01, 0.3, 1]) {
      expect(nyalaStick(0.2, u)).toBe(0);
      expect(nyalaStick(1, u)).toBe(1);
    }
    expect(nyalaStick(0, 0)).toBe(0);
  });

  it('langkahnya sama dengan babak terakhir di lantai latihan, lalu kembali ke tengah', () => {
    expect(LANGKAH.slice(0, -1).map((l) => l.ubin)).toEqual(BABAK[BABAK.length - 1]);
    expect(LANGKAH[LANGKAH.length - 1]).toMatchObject(TITIK);
    for (const [i, l] of LANGKAH.entries()) {
      expect(bolehPentas(l.x, l.z)).toBe(true);
      expect(boleh(l.x, l.z, true)).toBe(true);
      // Harus benar-benar melangkah: titik berikutnya di luar titik sekarang.
      const a = i ? LANGKAH[i - 1] : TITIK;
      expect(Math.hypot(a.x - l.x, a.z - l.z)).toBeGreaterThan(R_PIJAK * 2);
    }
    expect(PIJAK).toHaveLength(4);
  });

  it('gelombang mulai dari dekat panggung dan selalu di 0..1', () => {
    expect(gelombang(0.3, 1)).toBeGreaterThan(gelombang(0.3, 3));
    for (let t = 0; t < 4; t += 0.05) for (const d of [0, 5, 14]) expect(gelombang(t, d)).toBeGreaterThanOrEqual(0);
    expect(gelombang(99, 3)).toBe(0);
  });

  it('tanggal dan setlist sama dengan linimasa; tertulis ini bukan tiruan', () => {
    const e = ELI_TIMELINE.find((m) => m.id === 'theater-debut');
    expect(CERITA_DEBUT[0][1]).toBe(e.period);
    expect(e.body).toContain('Theater no Megami');
    expect(teksDebut(0)).toBeNull();
    expect(teksDebut(WAKTU_DEBUT.tari)).toBeNull();
    expect(teksPuncak(PUNCAK.akhir)).toBe(CERITA_PUNCAK[1][1]);
    expect(CERITA_PUNCAK[1][1]).toContain('bukan tiruannya');
  });

  it('penonton balkon berdiri di atas balkon, tidak di tiang', () => {
    const b = balkon();
    expect(b.length).toBe(77);
    expect(balkon(34)).toHaveLength(34);
    for (const [x, y, z] of b) {
      expect(y).toBeGreaterThan(BARIS[4].y + 2);
      expect(Math.abs(x)).toBeLessThan(6.8);
      expect(z).toBeLessThan(8.7);
      if (y < 3.9) for (const t of TIANG) expect(Math.hypot(t.x - x, t.z - z)).toBeGreaterThan(0.2);
    }
  });
});
