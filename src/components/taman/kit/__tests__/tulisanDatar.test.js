import { describe, expect, it } from 'vitest';
import { potongBaris } from '../TulisanDatar';

const lebar = (t) => Array.from(t).length; // satu huruf = satu satuan

describe('tulisan datar', () => {
  it('memotong per kata, dan baris buatan sendiri tetap', () => {
    expect(potongBaris(lebar, 'menyapa tetangga baru', 12)).toEqual(['menyapa', 'tetangga', 'baru']);
    expect(potongBaris(lebar, 'menyapa tetangga baru', 16)).toEqual(['menyapa tetangga', 'baru']);
    expect(potongBaris(lebar, 'DONASIKAN\nKEKUATAN', Infinity)).toEqual(['DONASIKAN', 'KEKUATAN']);
  });

  it('kata yang lebih panjang dari kertasnya dipatahkan, tidak ada huruf yang hilang', () => {
    const baris = potongBaris(lebar, `ya ${'x'.repeat(25)} oke`, 10);
    expect(baris).toEqual(['ya', 'x'.repeat(10), 'x'.repeat(10), 'xxxxx oke']);
  });

  it('emoji tidak terbelah', () => {
    expect(potongBaris(lebar, '🌸🌸🌸🌸🌸', 2)).toEqual(['🌸🌸', '🌸🌸', '🌸']);
  });
});
