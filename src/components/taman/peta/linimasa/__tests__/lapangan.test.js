import { describe, expect, it } from 'vitest';
import { LAPANGAN, jarakLingkar, titikLingkar } from '../bandung';
import { BULATAN, ZEBRA, buatLalin, letakLalin, majuLalin, sentuhBulatan } from '../lapangan';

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
