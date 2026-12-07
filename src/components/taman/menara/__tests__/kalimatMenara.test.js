import { describe, expect, it } from 'vitest';
import { hariKeUlangTahun, payungHadir, payungLines, payungSendiriLines, penjagaLines, ulangTanggal } from '../kalimatMenara';
import { ELI_TIMELINE } from '../../../../data/eliProfile';

describe('Warga Menara Jam (r4)', () => {
  it('penjaga menyebut peristiwa timeline yang jatuh hari ini, apa adanya', () => {
    const debut = ELI_TIMELINE.find((e) => e.date === '2018-12-16');
    const l = penjagaLines('2026-12-16').join(' ');
    expect(l).toContain(`Hari ini, 8 tahun lalu: ${debut.title}.`);
  });

  it('kalau hari ini kosong, menyebut tanggal terdekat (semua peristiwa di tanggal itu)', () => {
    const { today, next } = ulangTanggal('2026-12-07');
    expect(today).toHaveLength(0);
    expect(next.md).toBe('12-15');
    expect(next.days).toBe(8);
    const same = ELI_TIMELINE.filter((e) => e.date && e.date.slice(5) === '12-15');
    expect(next.items).toHaveLength(same.length);
    const l = penjagaLines('2026-12-07').join(' ');
    for (const e of same) expect(l).toContain(e.title);
    expect(penjagaLines('2026-12-14').join(' ')).toMatch(/Tapi besok, 15 Desember/);
  });

  it('peristiwa di masa depan dan tahun ini tidak dihitung', () => {
    const { next } = ulangTanggal('2026-12-04', [{ date: '2026-12-05', title: 'x' }]);
    expect(next).toBeNull();
  });

  it('pemilik payung datang sore WIB dan menghitung hari ke ulang tahun', () => {
    expect(payungHadir(14)).toBe(false);
    expect(payungHadir(15)).toBe(true);
    expect(payungHadir(19)).toBe(false);
    expect(hariKeUlangTahun('2026-12-07')).toBe(190);
    expect(hariKeUlangTahun('2027-06-15')).toBe(0);
    expect(payungLines('2026-12-07').join(' ')).toContain('Tinggal 190 hari');
    expect(payungLines('2027-06-15').join(' ')).toMatch(/nol/);
    expect(payungSendiriLines().join(' ')).toContain('15.00 sampai 19.00 WIB');
  });
});
