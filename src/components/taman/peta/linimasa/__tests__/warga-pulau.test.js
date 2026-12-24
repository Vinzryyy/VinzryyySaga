import { afterEach, describe, expect, it } from 'vitest';
import { ISLANDS, LANDMARKS, LINIMASA, islandSdf, linimasaGroundY, linimasaStand, railDist, TERRACE, setLinimasaActive, stationUnder } from '../layout';
import { TARI_MIMPI, setapakDist, tamanPulau } from '../letakTaman';
import { WARGA } from '../daftarWarga';
import { KERETA_LANDMARKS } from '../jadwalKereta';
import { PEJALAN_PULAU, PENJAGA_STASIUN, WARGA_PULAU } from '../daftarWargaPulau';

const semua = [...WARGA_PULAU, ...PEJALAN_PULAU];
const jarak = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
afterEach(() => setLinimasaActive(false));

describe('warga empat pulau bab', () => {
  it('tiap pulau berpenghuni, di HP juga; id unik; semua punya kalimat', () => {
    const ids = [...semua, ...WARGA].map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const I of ISLANDS) {
      const di = semua.filter((w) => w.pulau === I.id);
      expect(di.length, I.id).toBeGreaterThan(5);
      expect(di.filter((w) => w.hp).length, I.id).toBeGreaterThan(2);
      expect(di.filter((w) => w.hp).length, I.id).toBeLessThan(6);
    }
    for (const w of semua) expect(w.kata.length, w.id).toBeGreaterThan(0);
  });

  it('tidak ada yang bicara tentang Eli, dan penampilannya tidak kembar', () => {
    for (const w of semua) expect(w.kata.join(' '), w.id).not.toMatch(/\b(eli|helisma|jkt48)\b/i);
    const rupa = semua.map((w) => `${w.spec.body}|${w.spec.hairStyle}|${w.spec.outfit}|${w.spec.top}`);
    expect(new Set(rupa).size).toBe(rupa.length);
  });

  it('yang diam berdiri di pulaunya, bebas dari benda, rel dan jalan', () => {
    for (const [i, w] of WARGA_PULAU.entries()) {
      const [x, z] = w.di;
      const I = ISLANDS.find((o) => o.id === w.pulau);
      expect(islandSdf(I, x, z), w.id).toBeLessThan(-0.4);
      expect(railDist(x, z), w.id).toBeGreaterThan(1.1);
      expect(stationUnder(x, z, 0.3), w.id).toBe(null);
      expect(setapakDist(x, z), w.id).toBeGreaterThan(0.3);
      for (const lite of [false, true]) {
        for (const [n, list] of Object.entries(tamanPulau(w.pulau, lite))) {
          const r = /Pinus|Pohon/.test(n) ? 0.45 : /Semak|Batu/.test(n) ? 0.32 : 0;
          for (const p of list) expect(r && jarak([p[0], p[2]], w.di) < r, `${w.id} ~ ${n}`).toBeFalsy();
        }
      }
      for (const M of LINIMASA.moments) expect(jarak([M.x, M.z], w.di), `${w.id} ~ ${M.id}`).toBeGreaterThan(0.45);
      for (const L of LANDMARKS) expect(jarak([L.x, L.z], w.di), `${w.id} ~ ${L.id}`).toBeGreaterThan(L.r);
      expect(jarak([TARI_MIMPI.x, TARI_MIMPI.z], w.di), w.id).toBeGreaterThan(1.1);
      for (const o of WARGA_PULAU.slice(i + 1)) expect(jarak(o.di, w.di), `${w.id} ${o.id}`).toBeGreaterThan(0.5);
    }
  });

  it('penjaga stasiun berdiri di peron, di luar jalur kereta dan titik naik', () => {
    setLinimasaActive(true);
    for (const w of PENJAGA_STASIUN) {
      expect(railDist(...w.di), w.id).toBeGreaterThan(0.55);
      expect(stationUnder(...w.di, 0)?.id ?? stationUnder(...w.di, 0), w.id).toBeTruthy();
      expect(linimasaStand(...w.di), w.id).toBe(true);
      const naik = KERETA_LANDMARKS.find((q) => q.id === `kereta-${w.stasiun}`);
      const d = jarak([naik.x, naik.z], w.di);
      expect(d, w.id).toBeGreaterThan(0.5);
      expect(d, w.id).toBeLessThan(naik.radius);
      expect(w.kata.join(' ')).not.toMatch(/\b(eli|helisma|jkt48)\b/i);
    }
  });

  it('pejalan tetap di jalan setapak, terpijak, dan tidak menabrak yang diam', () => {
    setLinimasaActive(true);
    for (const w of PEJALAN_PULAU) {
      for (let i = 1; i < w.rute.length; i++) {
        const [a, b] = [w.rute[i - 1], w.rute[i]];
        const n = Math.ceil(jarak(a, b) / 0.05);
        let y0 = null;
        for (let k = 0; k <= n; k++) {
          const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
          const di = `${w.id} ${p.map((v) => v.toFixed(2))}`;
          // Lantai batu Teras Senja juga jalan; di sana setapaknya terhalang lentera batu.
          const diTeras = jarak([TERRACE.x, TERRACE.z], p) < TERRACE.r + 0.1;
          if (!diTeras) expect(setapakDist(...p), di).toBeLessThan(0.06);
          expect(linimasaStand(...p), di).toBe(true);
          const y = linimasaGroundY(...p);
          if (y0 !== null) expect(Math.abs(y - y0), di).toBeLessThan(0.1);
          y0 = y;
          for (const o of WARGA_PULAU) expect(jarak(o.di, p), `${di} ~ ${o.id}`).toBeGreaterThan(0.3);
        }
      }
    }
  });
});
