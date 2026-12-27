import { beforeEach, describe, expect, it } from 'vitest';
import { bandungInset } from '../bandung';
import { HALTE, jarakRaya } from '../lingkar';
import { SINGGAH, TELAPAK_SINGGAH, getSinggah, setSinggah, singgahDi } from '../singgah';
import { DI_SINGGAH, bebasPasar } from '../tempatMuter';

beforeEach(() => setSinggah([]));
describe('tempat singgah', () => {
  it('di darat, di luar jalan, bebas tanaman, jauh dari halte', () => {
    for (const T of SINGGAH) {
      const d = DI_SINGGAH[T.id];
      expect(bandungInset(d.x, d.z), T.id).toBeGreaterThan(1);
      expect(jarakRaya(d.x, d.z), T.id).toBeGreaterThan(1.2);
      expect(jarakRaya(T.x, T.z), T.id).toBeGreaterThan(0.6);
      expect(bebasPasar(d.x, d.z, 0.5)).toBe(false);
      for (const h of HALTE) expect(Math.hypot(h.teduh.x - d.x, h.teduh.z - d.z), `${T.id} ${h.id}`).toBeGreaterThan(1.8);
    }
    for (const [x, , z] of TELAPAK_SINGGAH) expect(bandungInset(x, z)).toBeGreaterThan(0.3);
  });
  it('tanpa kutipan, selalu bersumber, tanpa hal pribadi', () => {
    for (const T of SINGGAH) {
      expect(T.sumber).toMatch(/^Cerita Eli di .+ 20\d\d$/);
      expect(T.kutip).toBeUndefined();
      expect(`${T.teks} ${T.petunjuk}`).not.toMatch(/[“"]|mama|abah|adik|rumahnya|kecamatan/i);
    }
  });
  it('sekali tiap datang, urutan bebas, tersimpan', () => {
    const T = SINGGAH[2];
    expect(singgahDi(T.x, T.z).sumber).toBe(T.sumber);
    expect(singgahDi(T.x, T.z)).toBe(null);
    expect(singgahDi(0, 0)).toBe(null);
    expect(singgahDi(T.x, T.z)).not.toBe(null);
    expect(getSinggah()).toEqual(['bakso']);
    expect(JSON.parse(localStorage.getItem('armeniaca.singgah'))).toEqual(['bakso']);
  });
});
