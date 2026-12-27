import { afterEach, describe, expect, it } from 'vitest';
import { ANGKOT, PIJAK, TITIAN, bandungGroundY, bandungInset, bandungStand, bandungToWorld, setBandungReady, titianY } from '../bandung';
import { PEJALAN, RINGAN, WARGA, adaPada } from '../daftarWarga';
import { linimasaGroundY, linimasaStand, setLinimasaActive } from '../layout';

const on = () => {
  setLinimasaActive(true);
  setBandungReady(true);
};
afterEach(() => {
  setBandungReady(false);
  setLinimasaActive(false);
});

describe('warga Pulau Bandung', () => {
  it('id unik, setiap orang punya kalimat; daftar HP merujuk orang yang ada', () => {
    const ids = [...WARGA, ...PEJALAN].map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const w of [...WARGA, ...PEJALAN]) expect(w.kata.length, w.id).toBeGreaterThan(0);
    for (const id of RINGAN) expect(ids).toContain(id);
    expect(RINGAN.size).toBeLessThan(ids.length * 0.65);
  });

  it('tidak ada yang bicara tentang Eli atau Helisma', () => {
    for (const w of [...WARGA, ...PEJALAN]) expect(w.kata.join(' '), w.id).not.toMatch(/\b(eli|helisma|teh eli)\b/i);
  });

  it('semua berdiri di pulau dan tidak bertumpuk', () => {
    for (const [i, a] of WARGA.entries()) {
      expect(bandungInset(...a.di), a.id).toBeGreaterThan(0.2);
      for (const b of WARGA.slice(i + 1)) expect(Math.hypot(a.di[0] - b.di[0], a.di[1] - b.di[1]), `${a.id} ${b.id}`).toBeGreaterThan(0.45);
    }
  });

  it('jalur pejalan selalu terpijak, tanpa undakan, dan bebas dari yang diam dan angkot', () => {
    on();
    for (const w of PEJALAN)
      for (let i = 1; i < w.rute.length; i++) {
        const [a, b] = [w.rute[i - 1], w.rute[i]];
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04);
        let y0 = null;
        for (let k = 0; k <= n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n;
          const z = a[1] + ((b[1] - a[1]) * k) / n;
          const p = bandungToWorld(x, z);
          const di = `${w.id} ${x.toFixed(2)}, ${z.toFixed(2)}`;
          expect(linimasaStand(p.x, p.z), di).toBe(true);
          const y = linimasaGroundY(p.x, p.z);
          if (y0 !== null) expect(Math.abs(y - y0), di).toBeLessThan(0.1);
          y0 = y;
          for (const s of WARGA) expect(Math.hypot(s.di[0] - x, s.di[1] - z), `${di} ~ ${s.id}`).toBeGreaterThan(0.3);
          expect(Math.abs(x - ANGKOT.x) < 0.8 && Math.abs(z - ANGKOT.z) < 0.42, `${di} angkot`).toBe(false);
        }
      }
  });

  it('yang diam tidak menutupi titik cerita jejak kecil', () => {
    for (const [x, z] of [[0.75, -3.2], [3.4, -2.1], [4.0, -6.6], [2.05, -5.3], [-3.2, -3.8], [-4.19, -8.53]]) for (const w of WARGA) expect(Math.hypot(w.di[0] - x, w.di[1] - z), w.id).toBeGreaterThan(0.45);
  });

  it('jam: lewat tengah malam tetap dihitung', () => {
    expect(adaPada([4.5, 24.5], 0.2)).toBe(true);
    expect(adaPada([4.5, 24.5], 1)).toBe(false);
    expect(adaPada([6, 21], 21)).toBe(false);
  });
});

describe('titian dan batu pijak', () => {
  it('titian menyeberangi sungai; di sebelahnya tetap air', () => {
    on();
    const p = bandungToWorld(TITIAN.x, TITIAN.z);
    expect(bandungStand(p.x, p.z)).toBe(true);
    expect(titianY(TITIAN.x)).toBeGreaterThan(titianY(TITIAN.x - TITIAN.half));
    const q = bandungToWorld(TITIAN.x, TITIAN.z + 0.6);
    expect(bandungStand(q.x, q.z)).toBe(false);
  });
  it('batu pijak di daratan', () => {
    for (const [x, z] of PIJAK) expect(bandungInset(x, z)).toBeGreaterThan(0.15);
  });

  it('yang di peron berdiri dan duduk di atas lantai peron, bukan di dalamnya', () => {
    setBandungReady(true);
    for (const id of ['petugas', 'penumpang']) {
      const p = bandungToWorld(...WARGA.find((w) => w.id === id).di);
      expect(bandungGroundY(p.x, p.z), id).toBeCloseTo(0.18, 3);
    }
    setBandungReady(false);
  });
});
