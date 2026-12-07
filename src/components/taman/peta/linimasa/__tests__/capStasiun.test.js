import { describe, expect, it } from 'vitest';
import { CAPS, capForPrompt, getCaps, stampCap } from '../capStasiun';
import { ISLANDS, LINIMASA_LANDMARKS, STATIONS } from '../layout';

describe('cap stasiun', () => {
  it('satu cap per stasiun, tahun diambil dari data pulau', () => {
    expect(CAPS.map((c) => c.id)).toEqual(STATIONS.map((S) => S.id));
    const tunas = CAPS.find((c) => c.id === 'tunas');
    expect(tunas.years).toBe(ISLANDS.find((I) => I.id === 'tunas').years);
  });

  it('tiap stasiun bisa dicapai lewat satu prompt mode jalan', () => {
    const reach = new Set(LINIMASA_LANDMARKS.map((L) => capForPrompt(L.id)).filter(Boolean));
    expect([...reach].sort()).toEqual(CAPS.map((c) => c.id).sort());
  });

  it('dicetak sekali saja', () => {
    expect(stampCap('sorot', new Date('2026-12-06T00:00:00Z'))).toBe(true);
    expect(stampCap('sorot')).toBe(false);
    expect(stampCap('bukan-stasiun')).toBe(false);
    expect(getCaps()).toEqual({ sorot: '2026-12-06T00:00:00.000Z' });
  });
});
