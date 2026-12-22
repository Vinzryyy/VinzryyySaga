import { afterEach, describe, expect, it } from 'vitest';
import { setBandungReady } from '../bandung';
import { KERETA_LANDMARKS, LEGS, LOOP, jalanPenumpang, jamKereta, panggilKereta, setPenumpang, trainS } from '../jadwalKereta';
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

  it('titik naik ada di peron tiap stasiun', () => {
    setLinimasaActive(true);
    setBandungReady(true);
    for (const S of STATIONS) {
      const L = KERETA_LANDMARKS.find((q) => q.id === `kereta-${S.id}`);
      expect(L.label).toMatch(/^Naik kereta/);
      if (S.id !== 'kota') expect(linimasaStand(L.x, L.z), S.id).toBe(true);
    }
  });
});
