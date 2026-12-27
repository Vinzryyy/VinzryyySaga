import { afterEach, describe, expect, it } from 'vitest';
import { GRID_MAKS } from '../../walk/walkGrid';
import { BANGKU } from '../../walk/bangku';
import { bandungInset, bandungPlants, bandungStand, bandungToWorld, insetLama, setBandungReady } from '../bandung';
import { linimasaGroundY, linimasaStand, railDist, setLinimasaActive } from '../layout';
import { PEJALAN, WARGA } from '../daftarWarga';
import { BANGKU_TIMUR, DANAU, BEDENG, DERMAGA_DANAU, GANG, MENARA_P, KIOS, LAMPU_RINDANG, PENEDUH, PERAHU, RINDANG, SETAPAK, TIMUR, jarakDanau, jarakRindang, jarakSetapak, timurInset, timurPlants } from '../timur';

const on = () => {
  setLinimasaActive(true);
  setBandungReady(true);
};
afterEach(() => {
  setBandungReady(false);
  setLinimasaActive(false);
});
const jalan = (P) => {
  let y0 = null;
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n];
      const w = bandungToWorld(x, z);
      expect(linimasaStand(w.x, w.z), `${x.toFixed(2)}, ${z.toFixed(2)}`).toBe(true);
      const y = linimasaGroundY(w.x, w.z);
      if (y0 !== null) expect(Math.abs(y - y0), `undakan ${x.toFixed(2)}, ${z.toFixed(2)}`).toBeLessThan(0.1);
      y0 = y;
    }
  }
};

describe('Bandung Timur', () => {
  it('pulaunya jauh lebih luas dari sebelumnya', () => {
    on();
    let lama = 0;
    let baru = 0;
    for (let x = -12; x < 30; x += 0.25)
      for (let z = -12; z < 18; z += 0.25) {
        const w = bandungToWorld(x, z);
        if (!bandungStand(w.x, w.z)) continue;
        if (insetLama(x, z) > 0.3) lama++;
        else baru++;
      }
    expect(baru / lama).toBeGreaterThan(0.85);
  });

  it('semua jalan bisa dilalui, dan jalan setapaknya menyambung jadi putaran', () => {
    on();
    jalan(RINDANG);
    jalan(GANG);
    const { x, z, a, run } = MENARA_P;
    jalan([{ x, z: z - a - run - 0.3 }, { x, z: z + 0.4 }]); // naik menara
    SETAPAK.forEach(jalan);
    jalan([{ x: 19.7, z: -2.7 }, { x: 26.2, z: -2.7 }]); // dermaga dari barat ke timur
    jalan([{ x: 22.9, z: -2.7 }, { x: 22.9, z: 1.8 }]); // dermaga selatan
    const ujung = SETAPAK[3].at(-1);
    expect(jarakRindang(ujung.x, ujung.z)).toBeLessThan(0.5);
    expect(jarakRindang(SETAPAK[3][0].x, SETAPAK[3][0].z)).toBeLessThan(0.3);
  });

  it('tidak ada tiang atau pohon yang berdiri di jalan', () => {
    const T = timurPlants(false, insetLama);
    const pohon = Object.entries(T).filter(([n]) => /Pohon|Pinus/.test(n)).flatMap(([, l]) => l.map((p) => [p[0], p[2]]));
    const lama = Object.entries(bandungPlants(false)).filter(([n]) => /Pohon|Pinus/.test(n)).flatMap(([, l]) => l.map((p) => [p[0], p[2]]));
    for (const [x, z] of [...pohon, ...lama, ...LAMPU_RINDANG, [KIOS.x, KIOS.z]]) {
      expect(jarakSetapak(x, z), `${x}, ${z}`).toBeGreaterThan(0.5);
      expect(jarakRindang(x, z), `${x}, ${z}`).toBeGreaterThan(0.7);
    }
  });

  it('air danau tidak bisa diinjak, perahunya di air', () => {
    on();
    for (const [x, z] of [[DANAU.x - 2, -4], [DANAU.x + 1.5, -0.9]]) {
      const w = bandungToWorld(x, z);
      expect(bandungStand(w.x, w.z)).toBe(false);
    }
    for (const p of PERAHU) for (const d of [-0.75, 0, 0.75]) expect(jarakDanau(p.x + d, p.z), p.id).toBeLessThan(-0.05);
  });

  it('menara hanya bisa dinaiki lewat tangganya; semua bedeng bisa didekati', () => {
    on();
    const { x, z } = MENARA_P;
    for (const [dx, dz] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0.6, -2], [-0.6, -2]]) {
      const w = bandungToWorld(x + dx, z + dz);
      expect(linimasaStand(w.x, w.z), `${dx}, ${dz}`).toBe(false);
    }
    const atas = bandungToWorld(x, z);
    expect(linimasaGroundY(atas.x, atas.z)).toBeCloseTo(MENARA_P.y);
    for (const b of BEDENG) {
      const w = bandungToWorld(b.x, b.z + 0.55);
      expect(linimasaStand(w.x, w.z)).toBe(true);
    }
  });

  it('dermaga tidak tertutup warga: selalu ada ruang untuk lewat', () => {
    const [x0, x1, z0, z1] = DERMAGA_DANAU[0];
    const titik = [...WARGA.map((w) => w.di), ...PEJALAN.flatMap((w) => w.rute)].filter(([x, z]) => x > x0 && x < x1 && z > z0 - 0.6 && z < z1 + 0.6);
    expect(titik.length).toBeGreaterThan(5);
    // Badan pemain 0,17 dari tepi yang bisa dipijak (0,08 di dalam dek).
    for (const [x, z] of titik) expect(Math.max(z1 - 0.25 - z, z - (z0 + 0.25)), `${x}, ${z}`).toBeGreaterThan(0.5);
  });

  it('jauh dari rel, dan pantainya masih di dalam peta', () => {
    for (let a = 0; a < 6.28; a += 0.05) {
      let r = 1;
      while (timurInset(TIMUR.x + Math.cos(a) * r, TIMUR.z + Math.sin(a) * r) > 0.3) r += 0.05;
      const w = bandungToWorld(TIMUR.x + Math.cos(a) * r, TIMUR.z + Math.sin(a) * r);
      expect(Math.max(w.x, w.z)).toBeLessThan(GRID_MAKS - 0.3);
      expect(Math.min(w.x, w.z)).toBeGreaterThan(-39.8);
      if (insetLama(TIMUR.x + Math.cos(a) * r, TIMUR.z + Math.sin(a) * r) < 0) expect(railDist(w.x, w.z)).toBeGreaterThan(1.4);
    }
  });

  it('tanaman tidak di jalan, di air, atau di luar pulau; bangku bisa didekati', () => {
    on();
    const T = timurPlants(false, insetLama);
    for (const [n, list] of Object.entries(T)) {
      if (n.startsWith('Batu')) continue;
      for (const [x, , z] of list) {
        expect(bandungInset(x, z), n).toBeGreaterThan(0.2);
        expect(jarakDanau(x, z), n).toBeGreaterThan(0.05);
        expect(Math.min(jarakRindang(x, z) - 0.5, jarakSetapak(x, z) - 0.25), n).toBeGreaterThan(0);
      }
    }
    expect(PENEDUH.length).toBeGreaterThanOrEqual(10);
    expect(timurPlants(true, insetLama).RumputA.length).toBeLessThan(T.RumputA.length / 2);
    for (const { id } of BANGKU_TIMUR) {
      const b = BANGKU.find((q) => q.id === id);
      expect(linimasaStand(b.x + b.ux * 0.35, b.z + b.uz * 0.35), id).toBe(true);
    }
  });
});
