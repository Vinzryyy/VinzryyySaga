import { afterEach, describe, expect, it } from 'vitest';
import { setBandungReady } from '../bandung';
import { KERETA_LANDMARKS, LEGS, LOOP, akhiriLangsung, hentikanLangsung, jalanPenumpang, jamKereta, mulaiLangsung, panggilDatang, panggilKereta, posisiKereta, setPenumpang, trainS } from '../jadwalKereta';
import { STATIONS, linimasaStand, setLinimasaActive } from '../layout';

afterEach(() => {
  setPenumpang(null);
  setLinimasaActive(false);
  setBandungReady(false);
});

describe('Kereta Kenangan', () => {
  it('pemberhentian pertama dari Kota adalah Bandung, lalu semua stasiun urut', () => {
    const go = LEGS.filter((l) => l.at).slice(0, STATIONS.length).map((l) => l.at);
    expect(go).toEqual(STATIONS.map((S) => S.id));
    expect(go[1]).toBe('bandung');
  });

  it('posisi kereta tidak pernah melompat', () => {
    let prev = trainS(0).s;
    for (let t = 0; t < LOOP * 2; t += 0.1) {
      const { s } = trainS(t);
      expect(Math.abs(s - prev)).toBeLessThan(0.25);
      prev = s;
    }
  });

  it('dipanggil dari stasiun mana pun: kereta langsung ada di sana dan segera berangkat', () => {
    for (const S of STATIONS)
      for (const el of [0, 37.2, 200, 999]) {
        panggilKereta(el, S.id);
        const k = trainS(jamKereta(el));
        expect(k.at).toBe(S.id);
        expect(k.rem).toBeLessThan(20);
      }
  });

  it('naik di Kota sampai bisa turun di Bandung dalam waktu wajar, lalu kereta lanjut', () => {
    let el = 50;
    panggilKereta(el, 'kota');
    setPenumpang('kota');
    const dt = 1 / 30;
    expect(jalanPenumpang(el, dt).turun).toBe(null); // belum berangkat
    let turun = null;
    const t0 = el;
    while (!turun && el < t0 + 120) turun = jalanPenumpang((el += dt), dt).turun;
    expect(turun).toBe('bandung');
    expect(el - t0).toBeLessThan(50);
    expect(KERETA_LANDMARKS.find((L) => L.id === 'kereta-turun').label).toBe('Turun di Stasiun Bandung');
    const tiba = el;
    while (jalanPenumpang((el += dt), dt).dir === 0 && el < tiba + 60);
    expect(el - tiba).toBeGreaterThan(8); // sempat menekan tombol
    expect(el - tiba).toBeLessThan(20);
  });

  it('langsung ke tujuan dari dan ke stasiun mana pun: mulus, tanpa singgah, paling lama setengah menit', () => {
    let el = 300;
    const dt = 1 / 30;
    for (const A of STATIONS)
      for (const B of STATIONS) {
        if (A === B) continue;
        panggilKereta(el, A.id);
        setPenumpang(A.id);
        mulaiLangsung(el, B.id);
        const t0 = el;
        let k = posisiKereta(el);
        expect(k.at).toBe(A.id);
        while (!(k.tiba > 0) && el < t0 + 60) {
          const lalu = k.s;
          k = jalanPenumpang((el += dt), dt);
          expect(Math.abs(k.s - lalu)).toBeLessThan(0.2);
          expect(k.turun).toBe(null);
          if (k.dir === 0 && !k.tiba) expect(k.at).toBe(A.id);
        }
        expect(k.at, `${A.id} ke ${B.id}`).toBe(B.id);
        expect(el - t0).toBeLessThan(33);
        akhiriLangsung(el);
        // Jadwal biasa berlanjut dari stasiun itu, tanpa melompat.
        expect(posisiKereta(el).at).toBe(B.id);
        expect(Math.abs(posisiKereta(el).s - k.s)).toBeLessThan(0.01);
      }
  });

  it('dipanggil penjaga: kereta datang ke peron, menunggu, lalu bisa berangkat ke tujuan', () => {
    let el = 700;
    for (const A of STATIONS)
      for (const mula of [0, 31, 77, 140, 201]) {
        el += mula;
        panggilDatang(el, A.id);
        const t0 = el;
        let k = posisiKereta(el);
        while (!(k.tiba > 0) && el < t0 + 20) {
          const lalu = k.s;
          k = posisiKereta((el += 1 / 30));
          expect(Math.abs(k.s - lalu)).toBeLessThan(0.25);
        }
        expect(k.at).toBe(A.id);
        expect(el - t0).toBeLessThan(6);
        expect(posisiKereta(el + 60).at).toBe(A.id); // menunggu selama belum dipilih
        const B = STATIONS.find((q) => q !== A);
        mulaiLangsung(el, B.id);
        expect(posisiKereta(el).s).toBeCloseTo(k.s, 5);
        akhiriLangsung(el);
        expect(posisiKereta(el).at).toBe(B.id);
      }
  });

  it('titik naik ada di peron tiap stasiun', () => {
    setLinimasaActive(true);
    setBandungReady(true);
    for (const S of STATIONS) {
      const L = KERETA_LANDMARKS.find((q) => q.id === `kereta-${S.id}`);
      expect(L.label).toBe('Mau naik kereta?');
      if (S.id !== 'kota') expect(linimasaStand(L.x, L.z), S.id).toBe(true);
    }
  });
});

describe('penumpang menghentikan kereta', () => {
  const DT = 1 / 60;
  it('mengerem halus, diam selama diminta, lalu tetap sampai di tujuan', () => {
    let el = 500;
    panggilKereta(el, 'kota');
    setPenumpang('kota');
    mulaiLangsung(el, 'sorot');
    let k = posisiKereta(el);
    const maju = (detik) => {
      for (let t = 0; t < detik; t += DT) {
        const lalu = k.s;
        k = jalanPenumpang((el += DT), DT);
        expect(Math.abs(k.s - lalu)).toBeLessThan(0.12);
      }
    };
    expect(hentikanLangsung(el)).toBe(false); // pintu masih terbuka: belum berjalan
    maju(9);
    expect(hentikanLangsung(el)).toBe(true);
    maju(3);
    const s = k.s;
    maju(40);
    expect(k.s).toBeCloseTo(s, 5);
    expect(k.dir).not.toBe(0); // pintunya tetap tertutup di tengah rel
    expect(KERETA_LANDMARKS.find((q) => q.id === 'kereta-turun').label).toMatch(/^Turun di /);
    expect(hentikanLangsung(el)).toBe(false);
    maju(40);
    expect(k.at).toBe('sorot');
    akhiriLangsung(el);
  });

  it('turun di stasiun terdekat: jadwal berlanjut dari sana', () => {
    const el = 900;
    mulaiLangsung(el, 'senja');
    akhiriLangsung(el, 'tunas');
    expect(posisiKereta(el).at).toBe('tunas');
  });
});
