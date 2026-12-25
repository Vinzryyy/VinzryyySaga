import { beforeEach, describe, expect, it } from 'vitest';
import { linimasaGroundY, linimasaSdf, linimasaStand, railDist, setLinimasaActive } from '../layout';
import { ANTRE_DEBUT, MURID_CERMIN, PETEDUH } from '../daftarWargaPulau';
import { BUNGA_DEBUT, BUNGA_PAPAN, GEROBAK, MOTOR, PENGERAS, diJalur } from '../tunasTata';
import { telapakTunas } from '../jejakTunas';
import { muatUlang, rekorOf, tingkatOf } from '../tantangan';
import {
  BARANG, SIKLUS_BUS, TANDA, TINGKAT_CERMIN, TUNAS_LANDMARKS, bajajPada, barangLengkap, busPada, diAula, getSibuk, hujanSore, lakukanTunas, langkahCermin, nilaiCermin, setSibuk, silangMenyala, tandaDi,
} from '../tunasSibuk';

describe('kesibukan Pulau Tunas', () => {
  beforeEach(() => {
    localStorage.clear();
    muatUlang();
    setSibuk({ kipas: false, bakso: 'kosong', cermin: null, bawa: [], kembali: [] });
  });

  it('barang yang tertinggal ada di darat, dipungut sekali, lalu dikembalikan dan diingat', () => {
    for (const b of BARANG) {
      expect(linimasaSdf(b.x, b.z), b.id).toBeLessThan(-0.15);
      expect(railDist(b.x, b.z), b.id).toBeGreaterThan(0.6);
      expect(lakukanTunas(`tunas-ambil-${b.id}`)?.[0]).toBe(b.nama);
      expect(lakukanTunas(`tunas-ambil-${b.id}`)).toBeNull();
    }
    expect(TUNAS_LANDMARKS.find((l) => l.id === 'tunas-kotak').label).toBe('Kembalikan 5 barang');
    expect(lakukanTunas('tunas-kotak')[0]).toBe('Semua barang kembali');
    expect(barangLengkap()).toBe(true);
    expect(JSON.parse(localStorage.getItem('armeniaca.tunas-barang'))).toHaveLength(5);
    expect(TUNAS_LANDMARKS.filter((l) => l.id.startsWith('tunas-ambil')).every((l) => l.mati)).toBe(true);
  });

  it('latihan cermin: tiga tingkat, naik kalau bagus, turun kalau jauh, dan rekornya diingat', () => {
    for (const [t, L] of TINGKAT_CERMIN.entries()) {
      lakukanTunas('tunas-cermin');
      const { mulai, pola } = getSibuk().cermin;
      expect(pola).toHaveLength(L.n);
      expect(langkahCermin(2, mulai - 10)).toBeNull();
      pola.forEach((p, k) => {
        if (k) expect(p).not.toBe(pola[k - 1]);
        expect(langkahCermin(null, mulai + k * L.ketuk + 5)).toBe('ketuk');
        expect(silangMenyala(mulai + k * L.ketuk + 100)).toBe(p);
        expect(langkahCermin((p + 1) % 4, mulai + k * L.ketuk + 200)).toBeNull();
        expect(langkahCermin(p, mulai + k * L.ketuk + 600)).toBe('tepat');
        expect(langkahCermin(p, mulai + k * L.ketuk + 700)).toBeNull();
      });
      const C = getSibuk().cermin;
      expect(langkahCermin(null, mulai + L.n * L.ketuk + 1)).toBe('selesai');
      expect(getSibuk().cermin).toBeNull();
      expect(nilaiCermin(C)[1]).toContain('Rekor baru');
      expect(tingkatOf('cermin')).toBe(Math.min(2, t + 1));
    }
    nilaiCermin({ tepat: 1, t: 2, pola: Array(12) });
    expect(tingkatOf('cermin')).toBe(1);
    expect(rekorOf('cermin', 2)).toBe(12);
    TANDA.forEach((q, i) => expect(tandaDi(...diAula(...q))).toBe(i));
  });

  it('bus dan bajaj bergerak mulus dan tidak pernah bertemu', () => {
    let a = busPada(0);
    for (let t = 0; t <= SIKLUS_BUS; t += 0.05) {
      const b = busPada(t);
      if (a.ada && b.ada) {
        expect(Math.hypot(a.lx - b.lx, a.lz - b.lz), `bus ${t}`).toBeLessThan(0.2);
        expect(Math.abs(Math.atan2(Math.sin(a.arah - b.arah), Math.cos(a.arah - b.arah))), `arah ${t}`).toBeLessThan(0.12);
      }
      const k = bajajPada(t);
      if (k.ada && b.ada) expect(Math.hypot(k.lx - b.lx, k.lz - b.lz), `temu ${t}`).toBeGreaterThan(1.6);
      a = b;
    }
    expect(busPada(0)).toMatchObject({ fase: 'parkir', arah: 0 });
  });

  it('set baru tidak menutup jejak cerita', () => {
    const benda = [[GEROBAK.x, GEROBAK.z, 0.5], [...GEROBAK.meja, 0.25], ...GEROBAK.kursi.map(([x, z]) => [x, z, 0.2]), ...[...MOTOR, ...BUNGA_PAPAN, ...BUNGA_DEBUT].map((m) => [m.x, m.z, 0.45]), ...PENGERAS.map((p) => [p.x, p.z, 0.25])];
    for (const [x, , z] of telapakTunas()) for (const [a, b, q] of benda) expect(Math.hypot(a - x, b - z), `${x},${z} ~ ${a},${b}`).toBeGreaterThan(q);
    expect(linimasaSdf(...diJalur(0, 8))).toBeGreaterThan(0);
  });

  it('jembatan ke kota bisa diinjak sampai garis merah, tidak lebih', () => {
    setLinimasaActive(true);
    for (let lz = 1; lz < 8.5; lz += 0.1) {
      const q = diJalur(0, lz);
      expect(linimasaStand(...q), lz).toBe(true);
      expect(linimasaGroundY(...q), lz).toBeGreaterThan(0.04);
    }
    expect(linimasaStand(...diJalur(0, 9))).toBe(false);
    setLinimasaActive(false);
  });

  it('id warga tambahan tidak ada yang kembar', () => {
    const id = [...ANTRE_DEBUT, ...MURID_CERMIN, ...PETEDUH].map((w) => w.id);
    expect(new Set(id).size).toBe(id.length);
    expect(id.join()).not.toContain('undefined');
  });

  it('hujan hanya sore, dan kalimatnya tanpa nama orang atau grup', () => {
    expect([10, 15.4, 16, 17, 20].map((j) => Math.round(hujanSore(j)))).toEqual([0, 0, 1, 0, 0]);
    const isi = [...BARANG.map((b) => b.kata), ...[...MURID_CERMIN, ...PETEDUH].flatMap((w) => w.kata)].join(' ');
    expect(isi).not.toMatch(/JKT48|Helisma|Eli\b|["“”]/);
  });
});
