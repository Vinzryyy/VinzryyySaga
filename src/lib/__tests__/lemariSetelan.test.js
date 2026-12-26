import { describe, expect, it } from 'vitest';
import { SETELAN } from '../../data/lemariSetelan';
import { decodeOutfit, encodeOutfit, lengkapi, sameLook } from '../lemari';

describe('setelan siap pakai', () => {
  it('id dan nama unik', () => {
    expect(new Set(SETELAN.map((s) => s.id)).size).toBe(SETELAN.length);
    expect(new Set(SETELAN.map((s) => s.name)).size).toBe(SETELAN.length);
  });
  it('semua barang dan warnanya benar-benar terpakai, tanpa ada yang dilepas', () => {
    for (const s of SETELAN) {
      const gaya = decodeOutfit(s.gaya);
      expect(encodeOutfit(gaya).split('.').sort(), s.id).toEqual(s.gaya.split('.').sort());
      expect(sameLook(lengkapi(gaya).outfit, gaya), s.id).toBe(true);
      expect(gaya.dress || (gaya.top && gaya.bottom), s.id).toBeTruthy();
    }
  });
});
