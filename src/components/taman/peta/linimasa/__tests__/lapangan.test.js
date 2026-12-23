import { describe, expect, it } from 'vitest';
import { LAPANGAN, jarakLingkar, titikLingkar } from '../bandung';
import { BULATAN, HALTE, ZEBRA, buatLalin, letakLalin, majuLalin, sentuhBulatan } from '../lapangan';

const PUTAR = Math.PI * 2;
const jalan = (K, detik, orang, tiap) => {
  for (let i = 0; i < detik * 30; i++) {
    majuLalin(K, 1 / 30, orang);
    tiap?.(K);
  }
};

describe('lalu lintas lapangan', () => {
  it('berputar terus tanpa saling menabrak', () => {
    const K = buatLalin();
    let dekat = 99;
    let jauh = 0;
    let lama = K[0].a;
    jalan(K, 180, null, () => {
      jauh += (K[0].a - lama + PUTAR) % PUTAR;
      lama = K[0].a;
      for (const a of K) for (const b of K) {
        if (a === b) continue;
        const p = letakLalin(a.a);
        const q = letakLalin(b.a);
        dekat = Math.min(dekat, Math.hypot(p.x - q.x, p.z - q.z) - (a.r + b.r) * 0.8);
      }
    });
    expect(dekat).toBeGreaterThan(0);
    expect(jauh / PUTAR).toBeGreaterThan(3);
  });
  it('berhenti sebelum orang di penyeberangan, lalu jalan lagi', () => {
    for (const z of ZEBRA) {
      const K = buatLalin();
      const orang = titikLingkar(z);
      let dekat = 99;
      jalan(K, 60, orang, () => K.forEach((k) => {
        const p = letakLalin(k.a);
        dekat = Math.min(dekat, Math.hypot(p.x - orang[0], p.z - orang[1]) - k.r);
      }));
      expect(dekat).toBeGreaterThan(0.1);
      expect(Math.max(...K.map((k) => k.v))).toBeLessThan(0.05);
      jalan(K, 6, null);
      expect(Math.max(...K.map((k) => k.v))).toBeGreaterThan(0.4);
    }
  });
  it('angkot berhenti di halte walau ada yang menunggu di trotoarnya, dan menunggu yang naik', () => {
    const K = buatLalin();
    const orang = titikLingkar(HALTE, 0.56);
    const [hx, hz] = titikLingkar(HALTE);
    const diHalte = () => {
      const p = letakLalin(K[0].a);
      return K[0].v < 0.03 && Math.hypot(p.x - hx, p.z - hz) < 0.3;
    };
    let singgah = 0;
    jalan(K, 60, orang, () => (singgah += diHalte() ? 1 / 30 : 0));
    expect(singgah).toBeGreaterThan(4);
    // Dipanggil: datang lebih cepat dari satu putaran dan menunggu lebih lama.
    while (diHalte()) jalan(K, 1, orang);
    K[0].dipanggil = true;
    let tiba = 0;
    while (!diHalte() && tiba < 60) {
      jalan(K, 1, orang);
      tiba++;
    }
    expect(tiba).toBeLessThan(26);
    jalan(K, 8, orang);
    expect(diHalte()).toBe(true);
    // Penumpang minta turun: berhenti dalam dua detik.
    Object.assign(K[0], { naik: true, ngetem: 0, lewat: true });
    jalan(K, 6, null);
    expect(K[0].v).toBeGreaterThan(0.3);
    K[0].kiri = true;
    jalan(K, 2, null);
    expect(K[0].v).toBeLessThan(0.03);
  });
  it('selalu di sumbu aspal', () => {
    for (let a = 0; a < PUTAR; a += 0.1) {
      const p = letakLalin(a);
      expect(Math.abs(jarakLingkar(p.x, p.z))).toBeLessThan(LAPANGAN.half * 0.2);
    }
  });
});

it('enam sentuhan menyalakan semua bulatan, dan tidak bisa diganggu saat menari', () => {
  let S = { n: 0, pesta: false };
  for (let i = 1; i <= BULATAN; i++) {
    S = sentuhBulatan(S.n, false);
    expect(S).toEqual({ n: i, pesta: i === BULATAN });
  }
  expect(sentuhBulatan(BULATAN, true)).toBeNull();
});
