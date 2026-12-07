import { describe, expect, it } from 'vitest';
import { penjagaHadir, penjagaTelagaLines, petaniLines, termosLines } from '../kalimatTelaga';
import { PETANI, buildObstacles, pondDist } from '../layout';

describe('Warga Telaga (r3)', () => {
  it('penjaga minum teh pagi WIB; di luar jam itu termosnya yang bercerita', () => {
    expect(penjagaHadir(5)).toBe(false);
    expect(penjagaHadir(6)).toBe(true);
    expect(penjagaHadir(12)).toBe(false);
    expect(termosLines().join(' ')).toContain('06.00 sampai 12.00 WIB');
  });

  it('penjaga menyebut jumlah teratai dan nama harapan terbaru, bukan isi harapannya', () => {
    const pads = [
      { name: 'Helismiley', message: 'RAHASIA', isCenter: true },
      { name: 'B', message: 'rahasia juga', isCenter: false },
    ];
    const l = penjagaTelagaLines(pads).join(' ');
    expect(l).toContain('2 teratai');
    expect(l).toContain('dari Helismiley');
    expect(l).not.toMatch(/rahasia/i);
    expect(penjagaTelagaLines([]).join(' ')).toMatch(/Belum ada teratai/);
  });

  it('petani berdiri di darat, di seberang, dan jadi penghalang jalan', () => {
    expect(pondDist(PETANI.x, PETANI.z)).toBeGreaterThan(1.5);
    expect(PETANI.z).toBeLessThan(-12);
    expect(buildObstacles().some((o) => o.x === PETANI.x && o.z === PETANI.z)).toBe(true);
    expect(petaniLines().join(' ')).toContain('Prunus armeniaca');
  });
});
