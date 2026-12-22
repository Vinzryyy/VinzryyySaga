import { afterEach, describe, expect, it } from 'vitest';
import { setBandungReady } from '../bandung';
import { KERETA_LANDMARKS, LEGS } from '../jadwalKereta';
import { LANDMARKS, LINIMASA, LINIMASA_LANDMARKS, STATIONS, inStation, linimasaGroundY, linimasaStand, railDist, setLinimasaActive } from '../layout';
import { KALIMAT, KISAH_NAMA, NAMA_ELI, NAMA_LANDMARKS, PAPAN_NAMA } from '../namaStasiun';

afterEach(() => {
  setLinimasaActive(false);
  setBandungReady(false);
});

describe('papan nama dan kalimat kereta', () => {
  it('namanya berjalan dari Helisma ke Eli JKT48; terminal belum berganti sebelum kelulusan', () => {
    expect(STATIONS.slice(1).map((S) => NAMA_ELI[S.id].nama)).toEqual(['Helisma', 'Eli', 'Eli JKT48', 'Eli JKT48', 'Eli JKT48', 'Eli JKT48']);
    expect(LINIMASA.grad.entry.id).toBe('graduation-announce');
  });

  it('kalimat memakai ruas yang benar-benar ada, bertanggal; ruas terakhir hening', () => {
    const ruas = new Set(LEGS.filter((l) => l.ke).map((l) => `${l.dari}>${l.ke}`));
    for (const [k, v] of Object.entries(KALIMAT)) {
      expect(ruas.has(k)).toBe(true);
      expect(v.tanggal).toMatch(/20\d\d$/);
    }
    expect(KALIMAT['mimpi>senja']).toBeUndefined();
  });

  it('kartu bersumber dan ajakannya tidak bentrok id', () => {
    for (const k of Object.values(KISAH_NAMA)) expect(k.longDesc).toMatch(/@H_EliJKT48 · /);
    expect(NAMA_LANDMARKS).toHaveLength(Object.keys(KISAH_NAMA).length);
    const ids = [...LINIMASA_LANDMARKS, ...KERETA_LANDMARKS, ...NAMA_LANDMARKS].map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('papan di tanah datar, jauh dari rel, stasiun, penanda, dan bangunan', () => {
    setLinimasaActive(true);
    setBandungReady(true);
    for (const P of PAPAN_NAMA) {
      // Ajakan dua papan tidak berebut.
      for (const Q of PAPAN_NAMA) if (Q !== P) expect(Math.hypot(Q.x - P.x, Q.z - P.z), `${P.id} ${Q.id}`).toBeGreaterThan(2.2);
      expect(linimasaStand(P.x, P.z), P.id).toBe(true);
      expect(Math.abs(linimasaGroundY(P.x, P.z)), P.id).toBeLessThan(0.03);
      expect(railDist(P.x, P.z)).toBeGreaterThan(1.3);
      for (const S of STATIONS) expect(inStation(S, P.x, P.z, 0.3), P.id).toBe(false);
      for (const m of LINIMASA.moments) expect(Math.hypot(m.x - P.x, m.z - P.z), `${P.id} ${m.id}`).toBeGreaterThan(0.85);
      for (const L of LANDMARKS) expect(Math.hypot(L.x - P.x, L.z - P.z), `${P.id} ${L.id}`).toBeGreaterThan(L.r + 0.4);
    }
  });
});
