import { describe, expect, it } from 'vitest';
import { bandungInset, bandungStand, bandungToWorld, setBandungReady } from '../bandung';
import { BULATAN, buatLalin, majuLalin, sentuhBulatan } from '../lapangan';
import { BANGKU_RAYA, HALTE, JALAN_HALF, JALUR, LAMPU_RAYA, PANJANG, ZEBRA, jarakRaya, letakRaya, maju } from '../lingkar';
import { MENARA_P, RUMAH, jarakDanau } from '../timur';
import { WARGA } from '../daftarWarga';
import { selatanH } from '../selatan';

const jalan = (K, detik, orang, tiap) => {
  for (let i = 0; i < detik * 30; i++) {
    majuLalin(K, 1 / 30, orang);
    tiap?.(K);
  }
};

describe('Jalan Lingkar', () => {
  it('mengelilingi pulau: panjang, tersambung, tikungannya bisa dilewati, selalu di darat', () => {
    expect(PANJANG).toBeGreaterThan(120);
    const x = JALUR.map((p) => p.x);
    const z = JALUR.map((p) => p.z);
    expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(25);
    expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(38);
    JALUR.forEach((p, i) => {
      const q = JALUR[(i + 1) % JALUR.length];
      const di = `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;
      expect(Math.hypot(p.x - q.x, p.z - q.z), di).toBeLessThan(0.2);
      expect(Math.abs(p.k), di).toBeLessThan(1.1);
      expect(bandungInset(p.x, p.z), di).toBeGreaterThan(0.9);
      expect(jarakDanau(p.x, p.z), di).toBeGreaterThan(1);
      expect(Math.abs(selatanH(p.x, p.z)), di).toBeLessThan(0.03);
    });
  });
  it('tidak memotong rumah, menara, atau warga; halte, lampu, dan bangkunya di darat dan di luar aspal', () => {
    for (const r of RUMAH) expect(jarakRaya(r.x, r.z)).toBeGreaterThan(JALAN_HALF + 0.75);
    expect(jarakRaya(MENARA_P.x, MENARA_P.z)).toBeGreaterThan(1.5);
    for (const w of WARGA) expect(jarakRaya(...w.di), w.id).toBeGreaterThan(JALAN_HALF + 0.2);
    for (const [x, z] of [...HALTE.map((h) => [h.teduh.x, h.teduh.z]), ...LAMPU_RAYA, ...BANGKU_RAYA.map((b) => [b.x, b.z])]) {
      expect(jarakRaya(x, z), `${x}, ${z}`).toBeGreaterThan(JALAN_HALF + 0.15);
      expect(bandungInset(x, z), `${x}, ${z}`).toBeGreaterThan(0.3);
    }
    setBandungReady(true);
    for (const h of HALTE) {
      const p = bandungToWorld(h.tunggu.x, h.tunggu.z);
      expect(bandungStand(p.x, p.z), h.id).toBe(true);
    }
    setBandungReady(false);
  });
});

describe('lalu lintas', () => {
  it('semua mengelilingi pulau tanpa saling menabrak', () => {
    const K = buatLalin();
    let dekat = 99;
    const jauh = K.map(() => 0);
    jalan(K, 300, null, () => {
      K.forEach((k, i) => {
        jauh[i] += k.v / 30;
        const p = letakRaya(k.s);
        for (const o of K) if (o !== k) {
          const q = letakRaya(o.s);
          dekat = Math.min(dekat, Math.hypot(p.x - q.x, p.z - q.z) - (k.r + o.r) * 0.8);
        }
      });
    });
    expect(dekat).toBeGreaterThan(0);
    expect(Math.min(...jauh) / PANJANG).toBeGreaterThan(1.5);
  });
  it('berhenti sebelum orang di penyeberangan, lalu jalan lagi', () => {
    for (const z of ZEBRA) {
      const K = buatLalin();
      K.reverse().forEach((k, i) => (k.s = maju(0, z - 6 - i * 4))); // motor di depan
      const p = letakRaya(z);
      let dekat = 99;
      jalan(K, 40, [p.x, p.z], () => K.forEach((k) => {
        const q = letakRaya(k.s);
        dekat = Math.min(dekat, Math.hypot(p.x - q.x, p.z - q.z) - k.r);
      }));
      expect(dekat).toBeGreaterThan(0.1);
      expect(K[0].v).toBeLessThan(0.05);
      jalan(K, 6, null);
      expect(K[0].v).toBeGreaterThan(0.4);
    }
  });
  it('angkot singgah di tiap halte; yang dipanggil datang dalam satu menit dan menunggu', () => {
    const K = buatLalin();
    const buka = HALTE.filter((h) => !h.tutup); // yang belum bernama dilewati
    const singgah = new Set();
    jalan(K, 150, null, () => {
      for (const k of K) if (k.jenis === 'angkot' && k.v < 0.02) for (const h of buka) if (Math.min(maju(k.s, h.s), maju(h.s, k.s)) < 0.3) singgah.add(h.id);
    });
    expect(singgah.size).toBe(buka.length);
    for (const h of buka) {
      const L = buatLalin();
      const A = L.slice(0, 3).reduce((a, b) => (maju(b.s, h.s) < maju(a.s, h.s) ? b : a));
      A.dipanggil = h.id;
      let t = 0;
      while (A.dipanggil && t < 90) jalan(L, 1, [h.tunggu.x, h.tunggu.z], () => {}, t++);
      expect(t, h.id).toBeLessThan(60);
      jalan(L, 8, [h.tunggu.x, h.tunggu.z]);
      expect(A.v, h.id).toBeLessThan(0.03);
      Object.assign(A, { naik: true, ngetem: 0, lewat: h.id });
      jalan(L, 6, null);
      expect(A.v, h.id).toBeGreaterThan(0.3);
      A.kiri = true;
      jalan(L, 2, null);
      expect(A.v, h.id).toBeLessThan(0.03);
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
