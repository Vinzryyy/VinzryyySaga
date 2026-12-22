import { describe, expect, it } from 'vitest';
import { SHELL_LIFE, angkaLangit, kabarTahunBaru, letusanAktif, nearestNewYear, tahunBaru } from '../tahunBaru';

const wib = (s) => Date.parse(`${s}+07:00`);
const M = wib('2027-01-01T00:00:00');

describe('kembang api tahun baru', () => {
  it('memakai pergantian tahun WIB yang terdekat', () => {
    expect(nearestNewYear(wib('2026-12-22T12:00:00'))).toEqual({ year: 2027, at: M });
    expect(nearestNewYear(wib('2027-01-01T21:00:00'))).toEqual({ year: 2027, at: M });
    expect(nearestNewYear(wib('2027-12-31T20:00:00')).year).toBe(2028);
  });

  it('hanya hidup di sekitar tahun baru', () => {
    const mode = (s) => tahunBaru(wib(s)).mode;
    expect(mode('2026-12-22T21:00:00')).toBeNull();
    expect(mode('2026-12-31T04:59:00')).toBeNull();
    expect(mode('2026-12-31T12:00:00')).toBe('kabar');
    expect(mode('2026-12-31T19:00:00')).toBe('jarang');
    expect(mode('2026-12-31T23:59:51')).toBe('mundur');
    expect(mode('2027-01-01T00:00:00')).toBe('puncak');
    expect(mode('2027-01-01T01:00:00')).toBe('jarang');
    expect(mode('2027-01-01T09:00:00')).toBe('kabar');
    expect(mode('2027-01-01T20:00:00')).toBe('jarang');
    expect(mode('2027-01-02T00:00:00')).toBeNull();
    expect(kabarTahunBaru(wib('2026-12-22T21:00:00'))).toBeNull();
  });

  it('menghitung mundur 10 sampai 1, lalu angka tahunnya', () => {
    const seen = [];
    for (let t = M - 10_000; t < M; t += 100) {
      const a = angkaLangit(t);
      expect(a.age).toBeGreaterThanOrEqual(0);
      expect(a.age).toBeLessThan(1);
      if (seen.at(-1) !== a.text) seen.push(a.text);
    }
    expect(seen).toEqual(['10', '9', '8', '7', '6', '5', '4', '3', '2', '1']);
    expect(angkaLangit(M)).toMatchObject({ text: '2027', age: 0 });
    // Angka tahun baru tidak pernah muncul sebelum waktunya.
    for (let t = M - 5 * 3600e3; t < M - 10_000; t += 7000) expect(angkaLangit(t)).toBeNull();
    expect(kabarTahunBaru(M - 30_000)).toBe('30 detik lagi menuju 2027');
    expect(kabarTahunBaru(M - 12 * 60_000)).toMatch(/^12 menit lagi/);
  });

  it('letusan sama untuk semua orang, tidak hilang di tengah jalan', () => {
    for (const [from, opt] of [[M + 60_000, {}], [M + 60_000, { max: 5, lite: true }], [M - 3600e3, {}]]) {
      const seen = new Map();
      for (let t = from; t < from + 60_000; t += 100) {
        const list = letusanAktif(t, opt);
        expect(list).toEqual(letusanAktif(t, opt));
        expect(list.length).toBeLessThanOrEqual(opt.max ?? 8);
        for (const L of list) seen.set(L.id, [seen.get(L.id)?.[0] ?? t - L.t0, t - L.t0]);
      }
      expect(seen.size).toBeGreaterThan(8);
      const whole = [...seen.values()].slice(9, -9);
      for (const [first, last] of whole) {
        expect(first).toBeLessThan(150);
        expect(last).toBeGreaterThan(SHELL_LIFE * 1000 - 150);
      }
    }
  });

  it('mengosongkan langit untuk hitung mundur', () => {
    for (let t = M - 10_000; t < M; t += 500) expect(letusanAktif(t)).toEqual([]);
    expect(letusanAktif(M - 10_001)).toEqual([]);
  });

  it('tidak menutupi angka tahun', () => {
    for (let t = M; t < M + 5 * 60_000; t += 250) {
      if (angkaLangit(t)) for (const L of letusanAktif(t)) expect(Math.abs(L.side)).toBeGreaterThanOrEqual(15);
    }
  });
});
