import { describe, expect, it } from 'vitest';
import { bandungInset, worldToBandung } from '../bandung';
import { ELI_TIMELINE } from '../../../../../data/eliProfile';
import {
  BAB,
  ISLANDS,
  ISLAND_PATH,
  KISAH,
  KOTA_FLOOR,
  KOTA_STOP,
  LANDMARKS,
  LINIMASA,
  ISLAND_BY_ID,
  LINIMASA_LANDMARKS,
  RAIL,
  RAIL_LENGTH,
  STATIONS,
  STORY,
  TERRACE,
  TERRACE_ITEMS,
  inKota,
  hillY,
  inStation,
  stationToWorld,
  islandSdf,
  stationFloorY,
  kotaToWorld,
  linimasaGroundY,
  linimasaSdf,
  linimasaStand,
  railAt,
  railDist,
  railOverWater,
  setLinimasaActive,
} from '../layout';

/** Seperti linimasaSdf, termasuk Pulau Bandung (daratannya sendiri). */
const landSdf = (x, z) => {
  const b = worldToBandung(x, z);
  return Math.min(linimasaSdf(x, z), -bandungInset(b.x, b.z));
};

describe('Kepulauan Kereta Kenangan layout', () => {
  it('menempatkan semua momen kecuali kelulusan di pulau eranya, urut tanggal per pulau', () => {
    expect(LINIMASA.moments.length).toBe(ELI_TIMELINE.length - 1);
    for (const I of ISLANDS) {
      const dates = LINIMASA.moments.filter((m) => m.island === I.id).map((m) => m.entry.date);
      expect(dates.length).toBeGreaterThan(0);
      expect([...dates].sort()).toEqual(dates);
    }
    expect(LINIMASA.grad?.entry.id).toBe('graduation-announce');
  });

  it('penanda ada di dataran, jauh dari rel dan tidak bertumpuk', () => {
    for (const m of LINIMASA.moments) {
      const I = ISLANDS.find((i) => i.id === m.island);
      expect(islandSdf(I, m.x, m.z)).toBeLessThan(-0.5);
      expect(railDist(m.x, m.z)).toBeGreaterThan(1.1);
      for (const q of LINIMASA.moments) if (q !== m) expect(Math.hypot(q.x - m.x, q.z - m.z)).toBeGreaterThan(1);
    }
  });

  it('rel menyambung: dari pulau utama, lewat jembatan, sampai Terminal Senja di darat', () => {
    expect(Math.hypot(RAIL[0].x, RAIL[0].z)).toBeLessThan(15);
    const end = RAIL[RAIL.length - 1];
    expect(linimasaSdf(end.x, end.z)).toBeLessThan(-1);
    expect(RAIL.some(railOverWater)).toBe(true);
    for (let i = 1; i < RAIL.length; i++) expect(RAIL[i].s - RAIL[i - 1].s).toBeLessThan(0.6);
    expect(railAt(RAIL_LENGTH / 2).yaw).toBeTypeOf('number');
  });

  it('punya stasiun kota, satu per pulau, dan terminal; bangunan bab di dataran', () => {
    expect(STATIONS.map((S) => S.id)).toEqual(['kota', 'bandung', 'tunas', 'sorot', 'langit', 'mimpi', 'senja']);
    for (const S of STATIONS.slice(1)) expect(landSdf(S.x, S.z)).toBeLessThan(-1);
    for (const L of LANDMARKS) expect(linimasaSdf(L.x, L.z)).toBeLessThan(-L.r * 0.6);
    for (const I of ISLANDS) expect(STORY[I.id]?.longDesc).toBeTruthy();
    expect(linimasaSdf(TERRACE_ITEMS.bench.x, TERRACE_ITEMS.bench.z)).toBeLessThan(-0.5);
    expect(LINIMASA_LANDMARKS.some((L) => L.id === 'stasiun')).toBe(true);
  });

  it('titik kisah: kartu bersumber, di dataran, jauh dari rel, bisa didekati', () => {
    for (const k of Object.values(KISAH)) expect(k.longDesc).toMatch(/@H_EliJKT48/);
    const spots = LANDMARKS.filter((L) => L.kisah);
    expect(spots.map((L) => L.kisah)).toEqual(['doa', 'bertahan', 'adik']);
    for (const L of spots) {
      if (L.on) {
        // Bagian model stasiun (bangku tunas di peron Mimpi).
        expect(inStation(STATIONS.find((S) => S.id === L.on[0]), L.x, L.z)).toBe(true);
        continue;
      }
      expect(railDist(L.x, L.z)).toBeGreaterThan(1.5);
      for (const S of STATIONS) expect(inStation(S, L.x, L.z, L.r + 0.3)).toBe(false);
    }
    for (const id of ['kisah-doa', 'kisah-bertahan', 'kisah-adik', 'kisah-jalan'])
      expect(LINIMASA_LANDMARKS.some((L) => L.id === id)).toBe(true);
  });

  it('Stasiun Kota: lantai peron & ruang tunggu, gerbong berhenti segaris pintu, jalan ke pintu belakang', () => {
    const K = STATIONS[0];
    const inside = kotaToWorld(0.2, -1.1);
    const platform = kotaToWorld(-1.5, 0.1);
    const outside = kotaToWorld(0.2, -2.6);
    setLinimasaActive(false);
    expect(stationFloorY(inside.x, inside.z)).toBe(null);
    setLinimasaActive(true);
    expect(stationFloorY(inside.x, inside.z)).toBe(KOTA_FLOOR);
    expect(stationFloorY(platform.x, platform.z)).toBe(KOTA_FLOOR);
    expect(stationFloorY(outside.x, outside.z)).toBe(null);
    setLinimasaActive(false);
    // Pusat gerbong (pintu tengah) di depan pintu peron; gerbong 3,5 masih di rel.
    const door = kotaToWorld(0.2, 1.15);
    const p = railAt(KOTA_STOP);
    expect(Math.hypot(p.x - door.x, p.z - door.z)).toBeLessThan(0.08);
    expect(KOTA_STOP - 1.75).toBeGreaterThanOrEqual(0);
    // Stasiun di daratan pulau utama, rel di depannya belum di atas air.
    expect(railOverWater(railAt(K.s + 1.95))).toBe(false);
    // Jalan tanah berakhir di belakang bangunan, tidak menembusnya.
    const [ex, ez] = ISLAND_PATH.to;
    expect(inKota(ex, ez)).toBe(false);
    expect(inKota(ex, ez, 0.5)).toBe(true);
  });

  it('stasiun pulau: tapak di daratan, tidak di bukit atau bangunan lain; Mimpi dan terminal berhenti terpisah', () => {
    for (const S of STATIONS.slice(1)) {
      for (const [x0, x1, z0, z1] of S.feet) {
        for (let lx = x0; lx <= x1 + 1e-6; lx += 0.1) {
          for (let lz = z0; lz <= z1 + 1e-6; lz += 0.1) {
            const p = stationToWorld(S, lx, lz);
            expect(landSdf(p.x, p.z)).toBeLessThan(-0.2);
            expect(hillY(p.x, p.z)).toBeLessThan(0.05);
            for (const L of LANDMARKS) if (!L.on) expect(Math.hypot(p.x - L.x, p.z - L.z)).toBeGreaterThan(L.r);
          }
        }
      }
      // +x lokal searah +s (lokomotif di sisi +x), peron di sisi pulau.
      const a = stationToWorld(S, 1, 1.15);
      const b = railAt(S.s + 1);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.05);
    }
    const M = STATIONS.find((S) => S.id === 'mimpi');
    const T = STATIONS.find((S) => S.id === 'senja');
    expect(T.s - M.s).toBeGreaterThan(4);
    // Lokomotif (2,98 + 1,3 di depan pusat gerbong) masih di rel saat berhenti di terminal.
    expect(RAIL_LENGTH - T.s).toBeGreaterThan(4.28);
    // Peron Mimpi menyambung ke peron terminal.
    expect(Math.abs(M.s + 2.3 - (T.s - 2.0))).toBeLessThan(0.02);
    setLinimasaActive(true);
    for (const S of STATIONS) {
      const p = stationToWorld(S, 0, 0.2);
      expect(stationFloorY(p.x, p.z)).toBe(KOTA_FLOOR);
    }
    setLinimasaActive(false);
  });

  it('tanah dan batas berdiri hanya berlaku saat aktif', () => {
    setLinimasaActive(false);
    expect(linimasaGroundY(TERRACE.x, TERRACE.z)).toBe(null);
    expect(linimasaStand(TERRACE.x, TERRACE.z)).toBe(false);
    setLinimasaActive(true);
    expect(linimasaGroundY(TERRACE.x, TERRACE.z)).toBe(0);
    expect(linimasaStand(TERRACE.x, TERRACE.z)).toBe(true);
    const mid = RAIL.find(railOverWater);
    expect(linimasaStand(mid.x, mid.z)).toBe(true);
    expect(linimasaGroundY(0, 0)).toBe(null);
    setLinimasaActive(false);
  });
  it('kartu bangunan bab hanya memuat momen dari pulau bangunannya, tanpa duplikat', () => {
    const seen = new Set();
    for (const L of LANDMARKS.filter((q) => BAB[q.id])) {
      const b = BAB[L.id];
      expect(b.count).toBeGreaterThan(0);
      for (const m of LINIMASA.moments.filter((q) => b.longDesc.includes(q.entry.title))) {
        expect(m.island).toBe(L.island);
        expect(seen.has(m.id)).toBe(false);
        seen.add(m.id);
      }
      expect(LINIMASA_LANDMARKS.some((q) => q.id === `bab-${L.id}`)).toBe(true);
    }
  });
});

describe('penanda momen', () => {
  it('tidak ada yang jatuh ke titik cadangan (semua dapat tempat yang lolos aturan)', () => {
    for (const m of LINIMASA.moments) {
      const I = ISLAND_BY_ID[m.island];
      expect(Math.hypot(m.x - (I.x + I.ox * 0.5), m.z - (I.z + I.oz * 0.5))).toBeGreaterThan(1e-3);
    }
  });
});

