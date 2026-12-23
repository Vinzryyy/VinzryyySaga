import { describe, expect, it } from 'vitest';
import { CICIPAN, acaraHariIni, berlangsung, hariWIB, kiosBuka, lakukan } from '../acara';
import { LAPAK, PENJUAL } from '../town/tataLetak';

describe('acara kota', () => {
  it('memakai hari WIB, bukan hari perangkat', () => {
    // Jumat 18.00 UTC = Sabtu 01.00 WIB.
    expect(hariWIB(new Date('2026-12-25T18:00:00Z'))).toBe(6);
    expect(hariWIB(new Date('2026-12-25T10:00:00Z'))).toBe(5);
  });
  it('lentera di hari kerja, pasar malam di akhir pekan', () => {
    for (const h of [1, 2, 3, 4, 5]) expect(acaraHariIni(h).id).toBe('lentera');
    for (const h of [0, 6]) expect(acaraHariIni(h).id).toBe('pasar');
    expect(berlangsung('lentera', 20, 3)).toBe(true);
    expect(berlangsung('lentera', 20, 6)).toBe(false);
    expect(berlangsung('lentera', 18, 3)).toBe(false);
  });
  it('kios tutup petang di hari kerja, malam di akhir pekan', () => {
    expect([kiosBuka(6, 3), kiosBuka(12, 3), kiosBuka(20, 3), kiosBuka(20, 6), kiosBuka(23, 6)]).toEqual([false, true, false, true, false]);
  });
  it('tiap lapak punya penjual dan cicipan', () => {
    expect(PENJUAL).toHaveLength(LAPAK.length);
    LAPAK.forEach((_, i) => expect(lakukan(`acara-cicip-${i}`)).toEqual([CICIPAN[i].nama, CICIPAN[i].kata]));
    expect(lakukan('acara-lain')).toBeNull();
    expect(lakukan('kota-solo')).toBeNull();
  });
});
