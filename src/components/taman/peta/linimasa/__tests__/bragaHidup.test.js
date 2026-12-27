import { afterEach, describe, expect, it } from 'vitest';
import { DEK, WARUNG, bandungGroundY, bandungStand, bandungToWorld, setBandungReady } from '../bandung';
import { BANGKU } from '../../walk/bangku';
import { PEJALAN, WARGA } from '../daftarWarga';
import { JAJAN, beriJajan, getJajan, lepasJajan, suap } from '../jajan';
import { LAGU_BRAGA, LAMA_BRAGA } from '../laguBraga';
import { basahPada, hangatPada } from '../basahBandung';

describe('Bandung sehabis hujan', () => {
  afterEach(() => {
    lepasJajan();
    setBandungReady(false);
  });
  it('jajanan: satu di tangan, habis sesuai jumlah suapan, bergantian', () => {
    expect(beriJajan('uji', ['jagung', 'bandrek'])).toBe(JAJAN.jagung);
    expect(beriJajan('uji', ['jagung', 'bandrek'])).toBeNull();
    for (let i = 1; i < JAJAN.jagung.suap; i++) expect(suap()).toBeNull();
    expect(suap()).toBe(JAJAN.jagung);
    expect(getJajan().id).toBeNull();
    expect(suap()).toBeNull();
    expect(beriJajan('uji', ['jagung', 'bandrek'])).toBe(JAJAN.bandrek);
  });
  it('setiap penjual punya jajanan yang dikenal, tanpa harga', () => {
    const penjual = [...WARGA, ...PEJALAN].filter((w) => w.jajan);
    expect(penjual.map((w) => w.id).sort()).toEqual(['cuanki', 'surabi', 'warung-puncak']);
    for (const w of penjual) for (const j of w.jajan) expect(JAJAN[j]).toBeTruthy();
    expect(JSON.stringify([JAJAN, penjual.map((w) => w.kata)])).not.toMatch(/rupiah|\bRp|ribu/i);
  });
  it('teras warung terpijak dari dek sampai bangku, dan serata dek', () => {
    setBandungReady(true);
    for (let x = DEK.x - 0.2; x > WARUNG.x - 0.2; x -= 0.05) {
      const w = bandungToWorld(x, 4.35);
      expect(bandungStand(w.x, w.z), `x ${x}`).toBe(true);
      expect(bandungGroundY(w.x, w.z)).toBeCloseTo(WARUNG.y, 3);
    }
    // Bangkunya menghadap keluar, serong ke lampu kota (barat).
    const b = BANGKU.find((q) => q.id === 'duduk-warung');
    const [a, c] = [Math.cos(0.4363), Math.sin(0.4363)];
    expect(b.ux * a - b.uz * c).toBeLessThan(-0.4);
    expect(b.ux * c + b.uz * a).toBeGreaterThan(0.5);
  });
  it('lagunya berurutan dan selesai pada waktunya', () => {
    LAGU_BRAGA.forEach(([t], i) => expect(t).toBeGreaterThanOrEqual(LAGU_BRAGA[i - 1]?.[0] ?? 0));
    expect(LAGU_BRAGA.at(-1)[0]).toBeLessThan(LAMA_BRAGA);
  });
  it('sore paling hangat, malam basah tanpa kabut keemasan', () => {
    expect(hangatPada(16)).toBeGreaterThan(hangatPada(9));
    expect(hangatPada(21)).toBe(0);
    expect(basahPada(21)).toBeGreaterThan(basahPada(10));
  });
});
