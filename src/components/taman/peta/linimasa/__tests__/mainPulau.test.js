import { beforeEach, describe, expect, it } from 'vitest';
import { linimasaStand, railDist, setLinimasaActive } from '../layout';
import { LANGKAH_LANGIT, telapakLangit } from '../jejakLangit';
import { telapakMimpi, setMimpi, resetMimpi, LANGKAH_MIMPI, pusatUbinMimpi } from '../jejakMimpi';
import { telapakSenja } from '../jejakSenja';
import { telapakSorot } from '../jejakSorot';
import { catat, getPapan, muatUlang, polaAcak, rekorOf, tingkatOf } from '../tantangan';
import {
  BEDENG, JATUH, KELOPAK, KINCIR, KOTAK_STICK, LARI, LAYANG, MAIN_LANDMARKS, MEJA_LAMPU, MEJA_TEH, PAPAN_KINCIR, SOROT, UBIN, berhenti, getMain, injakUbin, lakukanMain, lampuDi, langkahMain, mulai, setMain, ubinTengah,
} from '../mainPulau';

describe('mainan dan tantangan di empat pulau', () => {
  beforeEach(() => {
    localStorage.clear();
    muatUlang();
    berhenti();
    setMain({ stick: false, warna: 0, layang: false, teh: 0, siram: 0, perahu: 0 });
  });

  it('semua tempatnya di darat, tidak di rel, dan tidak menutup jejak cerita', () => {
    setLinimasaActive(true);
    for (const l of MAIN_LANDMARKS) {
      expect(linimasaStand(l.x, l.z), l.id).toBe(true);
      expect(railDist(l.x, l.z), l.id).toBeGreaterThan(0.8);
    }
    for (const [x, z] of [...KINCIR, ...JATUH]) expect(linimasaStand(x, z), `${x},${z}`).toBe(true);
    const jejak = [...telapakSorot(), ...telapakLangit(), ...telapakMimpi(), ...telapakSenja()];
    const benda = [[KOTAK_STICK, 0.42], [MEJA_LAMPU, 0.48], [PAPAN_KINCIR, 0.35], [LAYANG, 0.3], [MEJA_TEH, 0.42], [BEDENG, 0.65]];
    for (const [x, , z] of jejak) for (const [p, r] of benda) expect(Math.hypot(p.x - x, p.z - z), `${p.x},${p.z}`).toBeGreaterThan(r);
    setLinimasaActive(false);
    expect(LANGKAH_LANGIT.length).toBeGreaterThan(5);
  });

  it('tingkat naik dan turun, rekor hanya diganti yang lebih baik', () => {
    expect(catat('kincir', 0, 1, 20)).toMatchObject({ baru: true, naik: true });
    expect(catat('kincir', 0, 1, 25).baru).toBe(false);
    expect(rekorOf('kincir', 0)).toBe(20);
    expect(catat('sorot', 0, 0.1, 10)).toMatchObject({ turun: false, berikut: 0 });
    localStorage.setItem('armeniaca.tantangan', '{"sorot":{"t":99,"r":"x"}}');
    muatUlang();
    expect([tingkatOf('sorot'), rekorOf('sorot')]).toEqual([2, null]);
    localStorage.setItem('armeniaca.tantangan', '[]');
    muatUlang();
    expect(tingkatOf('sorot')).toBe(0);
  });

  it('lampu sorot: yang mengikuti dapat penuh, yang diam tidak', () => {
    for (const ikut of [true, false]) {
      const M = mulai('sorot', 0, () => 0.3);
      let h;
      for (let u = 0; u < SOROT.lama + 0.2 && getMain().main; u += 0.05) h = langkahMain(...(ikut ? lampuDi(M, u) : [0, 0]), 0.05, M.at + u * 1000) ?? h;
      expect(h.apa).toBe('selesai');
      expect(h.kabar[0]).toBe(ikut ? '100% di dalam cahaya' : '0% di dalam cahaya');
    }
    // Lampunya tidak pernah lebih cepat dari orang berlari.
    [0, 1, 2].forEach((t) => {
      for (let u = 0; u < 30; u += 0.1) {
        const [a, b] = [lampuDi({ t, fase: 0 }, u), lampuDi({ t, fase: 0 }, u + 0.1)];
        expect(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.1).toBeLessThan(2);
      }
    });
  });

  it('lari kincir: urut, dicatat waktunya, dan ada batasnya', () => {
    const M = mulai('kincir', 0);
    expect(langkahMain(...KINCIR[3], 0.1, 100)).toBeNull();
    KINCIR.forEach((p, i) => expect(langkahMain(...p, 0.1, 1000 * (i + 1)).ke).toBe(i));
    expect(M.ke).toBe(8);
    expect(rekorOf('kincir', 0)).toBe(8);
    mulai('kincir', 0);
    expect(langkahMain(0, 0, 0.1, LARI.batas[1] * 1000 + 1).apa).toBe('selesai');
    expect(LARI.batas[0]).toBeGreaterThan(LARI.batas[1]);
    expect(LARI.batas[1]).toBeGreaterThan(LARI.batas[2]);
  });

  it('urutan ubin memanjang selama benar dan berhenti saat tertukar', () => {
    const M = mulai('ubin', 0, () => 0.4);
    let now = M.at;
    for (let n = UBIN.awal; n < 7; n++) {
      expect(M.pola).toHaveLength(n);
      for (let k = 0; k < n; k++) expect(langkahMain(0, 0, 0.1, M.at + k * UBIN.ketuk[0] + 1)).toMatchObject({ apa: 'contoh', pad: M.pola[k] });
      now = M.at + n * UBIN.ketuk[0] + 1;
      expect(langkahMain(0, 0, 0.1, now).apa).toBe('giliran');
      expect(injakUbin(null, now)).toBeNull();
      const pola = [...M.pola];
      pola.forEach((p, k) => expect(injakUbin(p, now + k).apa).toBe(k === n - 1 ? 'panjang' : 'benar'));
      for (let k = 1; k < M.pola.length; k++) expect(M.pola[k]).not.toBe(M.pola[k - 1]);
    }
    langkahMain(0, 0, 0.1, M.at + 99999);
    injakUbin(null, M.at + 99999);
    expect(injakUbin(M.pola[0], M.at + 99999).apa).toBe('benar');
    const salah = [0, 1, 2, 3].find((p) => p !== M.pola[0] && p !== M.pola[1]);
    expect(injakUbin(salah, M.at + 99999)).toMatchObject({ apa: 'selesai', benar: M.pola[1] });
    expect(rekorOf('ubin', 0)).toBe(6);
    expect(getPapan()).toBeNull();
  });

  it('ubin yang dilewati menuju langkah pertama tidak dihitung salah', () => {
    setMain({ main: { id: 'ubin', t: 0, babak: 'injak', pola: [0, 2], ke: 0, pad: undefined, diam: 0 } });
    expect(injakUbin(null, 10)).toBe(null);
    expect(injakUbin(2, 20)).toBe(null);
    expect(injakUbin(0, 30).apa).toBe('benar');
    expect(injakUbin(1, 40).benar).toBe(2);
  });

  it('melangkah serong di lantai tidak menyentuh ubin di sebelahnya', () => {
    const [a, b] = [pusatUbinMimpi(0), pusatUbinMimpi(3)];
    const kena = new Set();
    for (let u = 0; u <= 1; u += 0.02) kena.add(ubinTengah(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u));
    expect([...kena]).toEqual([0, null, 3]);
  });

  it('lantai Mimpi tidak dipinjam selama ceritanya memakainya', () => {
    const l = MAIN_LANDMARKS.find((q) => q.id === 'main-ubin');
    expect(l.mati).toBe(false);
    setMimpi({ at: LANGKAH_MIMPI.findIndex((q) => q.id === 'latihan'), babak: 1 });
    expect(l.mati).toBe(true);
    resetMimpi();
  });

  it('kelopak: tertangkap kalau berdiri di bawahnya saat rendah', () => {
    const M = mulai('kelopak', 0);
    const lama = KELOPAK.jatuh[0];
    for (let k = 0; k < KELOPAK.banyak; k++) {
      const di = JATUH[M.urut[k]];
      expect(langkahMain(...di, 0.1, M.at + k * lama * 1000 + 1).apa).toBe('jatuh');
      expect(langkahMain(...di, 0.1, M.at + (k + 0.3) * lama * 1000)).toBeNull();
      expect(langkahMain(...di, 0.1, M.at + (k + 0.8) * lama * 1000).skor).toBe(k + 1);
    }
    expect(langkahMain(0, 0, 0.1, M.at + KELOPAK.banyak * lama * 1000 + 1).kabar[0]).toBe('12 dari 12 kelopak');
    // Pindah ke titik terjauh masih terkejar.
    let jauh = 0;
    for (const a of JATUH) for (const b of JATUH) jauh = Math.max(jauh, Math.hypot(a[0] - b[0], a[1] - b[1]));
    expect((jauh - KELOPAK.jari) / 2.2).toBeLessThan(KELOPAK.jatuh[2]);
  });

  it('benda yang disentuh berubah dan bisa dikembalikan', () => {
    const label = (id) => MAIN_LANDMARKS.find((l) => l.id === id).label;
    lakukanMain('main-stick');
    expect(label('main-stick')).toBe('Kembalikan lightstick');
    lakukanMain('main-layang');
    expect(label('main-layang')).toBe('Turunkan layang-layang');
    for (let i = 0; i < 4; i++) lakukanMain('main-siram');
    expect(label('main-siram')).toBe('Petik satu bunga');
    expect(polaAcak(30).every((p, i, a) => !i || p !== a[i - 1])).toBe(true);
    const isi = MAIN_LANDMARKS.map((l) => l.label).join(' ');
    expect(isi).not.toMatch(/JKT48|Helisma|Eli\b/);
  });
});
