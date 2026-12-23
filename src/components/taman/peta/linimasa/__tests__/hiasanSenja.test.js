import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../kit/titikLembut', () => ({ buatTitikLembut: () => null }));
const { LAMPU, POT, TIANG, nyalaLampu } = await import('../HiasanSenja');
const { PAPAN_STASIUN } = await import('../PapanStasiun');
const { STATIONS, TERRACE_ITEMS, stationToWorld, railDist } = await import('../layout');

const lokal = (p) => {
  const f = TERRACE_ITEMS.floor;
  const dx = p.x - f.x;
  const dz = p.z - f.z;
  return { x: Math.cos(f.rotY) * dx - Math.sin(f.rotY) * dz, z: Math.sin(f.rotY) * dx + Math.cos(f.rotY) * dz };
};

describe('hiasan Terminal Senja', () => {
  it('laut di depan bangku tidak tertutup pot', () => {
    const b = lokal(TERRACE_ITEMS.bench);
    for (const p of POT) expect(Math.abs(Math.atan2(p.x - b.x, p.z - b.z))).toBeGreaterThan(0.5);
  });
  it('tiang tidak menembus prasasti, rak harapan, bangku, atau dai lentera', () => {
    for (const t of TIANG) for (const k of ['bench', 'stele', 'ema', 'lantern']) {
      const o = lokal(TERRACE_ITEMS[k]);
      expect(Math.hypot(t.x - o.x, t.z - o.z)).toBeGreaterThan(0.6);
    }
  });
  it('lampu tergantung di atas kepala, mati siang dan menyala malam', () => {
    for (const p of LAMPU) expect(p.y).toBeGreaterThan(1.1);
    expect(nyalaLampu(12)).toBe(0);
    expect(nyalaLampu(20)).toBe(1);
    expect(nyalaLampu(2)).toBe(1);
    expect(nyalaLampu(7)).toBe(0);
  });
});

describe('papan nama stasiun', () => {
  it('tiap papan milik stasiun yang ada dan tidak di atas rel', () => {
    for (const [id, papan] of Object.entries(PAPAN_STASIUN)) {
      const S = STATIONS.find((s) => s.id === id);
      expect(S).toBeTruthy();
      for (const { c } of papan) {
        const p = stationToWorld(S, c[0], c[2]);
        expect(railDist(p.x, p.z)).toBeGreaterThan(0.72);
      }
    }
  });
});
