import { afterEach, describe, expect, it } from 'vitest';
import {
  BANDUNG,
  BANDUNG_LANDMARKS,
  BRIDGE,
  CRATER,
  DEK,
  JPO,
  JPO_STORY,
  PESAN_ARMENIACA,
  REL_Z,
  TARI,
  TRAIL,
  bandungGroundY,
  bandungH,
  bandungInset,
  bandungPlants,
  bandungStand,
  bandungToWorld,
  setBandungReady,
  trailAt,
  worldToBandung,
} from '../bandung';
import {
  ISLANDS,
  ISLAND_BY_ID,
  LANDMARKS,
  LINIMASA,
  LINIMASA_LANDMARKS,
  RAIL_LENGTH,
  STATIONS,
  STORY,
  inStation,
  islandSdf,
  linimasaGroundY,
  linimasaSdf,
  linimasaStand,
  railAt,
  railDist,
  setLinimasaActive,
  stationToWorld,
} from '../layout';
import { getIslandLoad, makeIslandLoader, resetIslandLoad } from '../islandLoad';
import { RUANG_KELOPAK } from '../../../kit/kelopakRuang';
import { KELOPAK_BANDUNG } from '../bandungSentuh';

afterEach(() => {
  setBandungReady(false);
  setLinimasaActive(false);
  resetIslandLoad();
});
const on = () => {
  setBandungReady(true);
  setLinimasaActive(true);
};
/** Berjalan sepanjang titik dunia: selalu boleh berdiri, tanpa lompatan tinggi. */
function walk(points, maxStep) {
  let y = null;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.04));
    for (let k = 0; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const z = a.z + ((b.z - a.z) * k) / n;
      const l = worldToBandung(x, z);
      expect(linimasaStand(x, z), `berdiri di lokal ${l.x.toFixed(2)}, ${l.z.toFixed(2)}`).toBe(true);
      const g = linimasaGroundY(x, z);
      if (y !== null) expect(Math.abs(g - y), `lompatan di ${l.x.toFixed(2)}, ${l.z.toFixed(2)}`).toBeLessThan(maxStep);
      y = g;
    }
  }
  return y;
}

describe('Pulau Bandung', () => {
  it('bingkai lokal bolak-balik, dan pulaunya tidak menyentuh pulau lain', () => {
    const p = bandungToWorld(1.3, -2.4);
    const l = worldToBandung(p.x, p.z);
    expect(l.x).toBeCloseTo(1.3);
    expect(l.z).toBeCloseTo(-2.4);
    for (let a = 0; a < 6.28; a += 0.05) {
      let r = 5;
      while (bandungInset(Math.cos(a) * r, Math.sin(a) * r) > 0) r += 0.05;
      const w = bandungToWorld(Math.cos(a) * r, Math.sin(a) * r);
      expect(linimasaSdf(w.x, w.z)).toBeGreaterThan(2);
      // Peta tabrakan mode jalan sampai ±40.
      expect(Math.max(Math.abs(w.x), Math.abs(w.z))).toBeLessThan(39.8);
    }
    expect(ISLANDS.some((I) => I.id === 'bandung')).toBe(false); // bukan bab linimasa
  });

  it('pemberhentian pertama: rel lurus di depan stasiun, tikungan tidak lebih tajam dari jalur lama', () => {
    expect(STATIONS[1].id).toBe('bandung');
    const S = STATIONS[1];
    const l = worldToBandung(S.x, S.z);
    expect(l.x).toBeCloseTo(TARI.x, 1); // lorong stasiun segaris dengan panggung tari
    expect(l.z).toBeGreaterThan(REL_Z);
    for (let x = -5.5; x < 0; x += 0.5) {
      const p = bandungToWorld(x, REL_Z);
      expect(railDist(p.x, p.z)).toBeLessThan(0.12);
    }
    for (let s = 1; s < RAIL_LENGTH - 1; s += 0.25) {
      const turn = Math.abs(Math.atan2(Math.sin(railAt(s + 0.5).yaw - railAt(s - 0.5).yaw), Math.cos(railAt(s + 0.5).yaw - railAt(s - 0.5).yaw)));
      expect(turn, `s ${s}`).toBeLessThan(1 / 1.7);
    }
  });

  it('dari peron lewat lorong stasiun ke panggung tari dan jalan toko', () => {
    on();
    const S = STATIONS[1];
    walk([stationToWorld(S, 0, 0.3), stationToWorld(S, 0, -1.9), bandungToWorld(TARI.x, TARI.z), bandungToWorld(TARI.x, -2.65)], 0.19);
  });

  it('jembatan berujung di daratan Tunas yang kosong', () => {
    const T = ISLAND_BY_ID.tunas;
    expect(islandSdf(T, BRIDGE.b.x, BRIDGE.b.z)).toBeLessThan(-0.35);
    for (const L of LANDMARKS) expect(Math.hypot(L.x - BRIDGE.b.x, L.z - BRIDGE.b.z)).toBeGreaterThan(L.r + 0.3);
    for (const m of LINIMASA.moments) expect(Math.hypot(m.x - BRIDGE.b.x, m.z - BRIDGE.b.z)).toBeGreaterThan(0.8);
    for (const S of STATIONS) expect(inStation(S, BRIDGE.b.x, BRIDGE.b.z, 0.4)).toBe(false);
  });

  it('belum termuat = belum bisa dipijak', () => {
    setLinimasaActive(true);
    expect(linimasaStand(BANDUNG.x, BANDUNG.z - 3)).toBe(false);
    expect(bandungGroundY(BANDUNG.x, BANDUNG.z)).toBe(null);
  });

  it('bisa berjalan dari Tunas lewat jembatan ke jalan toko', () => {
    on();
    const tunas = { x: BRIDGE.b.x + BRIDGE.ux * 0.6, z: BRIDGE.b.z + BRIDGE.uz * 0.6 };
    walk([tunas, BRIDGE.b, BRIDGE.a, bandungToWorld(-5.4, -2.65), bandungToWorld(5.4, -2.65)], 0.09);
  });

  it('tangga batu naik dari kaki bukit sampai dek kawah, tidak pernah turun', () => {
    on();
    for (let i = 1; i < TRAIL.length; i++) expect(TRAIL[i].y).toBeGreaterThanOrEqual(TRAIL[i - 1].y - 1e-9);
    const top = walk([bandungToWorld(1.2, 0.3), ...TRAIL.map((p) => bandungToWorld(p.x, p.z)), bandungToWorld(DEK.x, DEK.z)], 0.24);
    expect(top).toBeCloseTo(DEK.y + 0.035);
    expect(top).toBeGreaterThan(4);
  });

  it('Kawah Putih di belakang gunung: tertutup dari jalan, terlihat seluruhnya dari dek', () => {
    const terhalang = (a, b) => {
      for (let t = 0.03; t < 0.97; t += 0.01) if (bandungH(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t) > a[1] + (b[1] - a[1]) * t) return true;
      return false;
    };
    for (let x = -5; x <= 5; x++) expect(terhalang([x, 0.7, -2.65], [CRATER.x, CRATER.y, CRATER.z]), `jalan ${x}`).toBe(true);
    for (const [dx, dz] of [[0, 0], [0, -1], [0, 1.3], [-2.3, 0], [2.3, 0]])
      expect(terhalang([DEK.x, DEK.y + 0.6, DEK.z + 0.2], [CRATER.x + dx, CRATER.y + 0.02, CRATER.z + dz]), `danau ${dx}, ${dz}`).toBe(false);
  });

  it('bibir kawah utuh: danaunya tidak tumpah ke laut', () => {
    for (let a = 0; a < 6.28; a += 0.05) {
      const di = (d) => bandungH(CRATER.x + Math.cos(a) * d * CRATER.lebar, CRATER.z + Math.sin(a) * d * CRATER.dalam);
      expect(di(1.8), `tepi air ${a.toFixed(2)}`).toBeGreaterThan(CRATER.y);
      expect(di(2.1), `bibir ${a.toFixed(2)}`).toBeGreaterThan(CRATER.y + 0.2);
    }
  });

  it('jembatan Asia Afrika: jalannya terbuka, kedua menaranya padat, pesannya bisa dibaca dari kolong', () => {
    on();
    walk([bandungToWorld(-6.6, JPO.z), bandungToWorld(-4.6, JPO.z)], 0.09);
    for (const s of [-1, 1]) {
      const p = bandungToWorld(JPO.x, JPO.z + s * (JPO.dalam + JPO.tebal / 2));
      expect(bandungStand(p.x, p.z)).toBe(false);
    }
    expect(PESAN_ARMENIACA).toHaveLength(2);
    // Kartunya memuat kalimat yang sama persis dengan dindingnya.
    for (const baris of PESAN_ARMENIACA) expect(JPO_STORY.longDesc).toContain(baris.join(' '));
  });

  it('sungai, lereng, dan laut tidak bisa dipijak', () => {
    on();
    for (const [x, z] of [[-0.55, 0.3], [-0.55, 1.35], [-0.45, -5.2], [-3, 2.5], [-0.55, 3.75], [CRATER.x, CRATER.z], [0, 11.5], [0, -13]]) {
      const p = bandungToWorld(x, z);
      expect(bandungStand(p.x, p.z), `${x}, ${z}`).toBe(false);
    }
  });

  it('tanaman di daratan dan tidak menutup tangga; versi HP lebih ringan', () => {
    const full = bandungPlants(false);
    const count = (o) => Object.values(o).reduce((a, l) => a + l.length, 0);
    for (const n of ['PinusA', 'PinusB', 'TehA', 'TehB', 'Semak', 'RumputA', 'RumputB', 'BungaR'])
      for (const [x, y, z] of full[n]) {
        expect(bandungInset(x, z)).toBeGreaterThan(0);
        expect(Number.isFinite(y)).toBe(true);
        expect(trailAt(x, z).d).toBeGreaterThan(0.3);
      }
    expect(count(bandungPlants(true))).toBeLessThan(count(full) * 0.75);
    expect(bandungPlants(false)).toEqual(full);
  });

  it('ajakan bisa dicapai dan punya kartu', () => {
    on();
    for (const L of BANDUNG_LANDMARKS) {
      expect(LINIMASA_LANDMARKS).toContain(L);
      let ok = false;
      for (let a = 0; a < 6.28 && !ok; a += 0.2) ok = linimasaStand(L.x + Math.cos(a) * L.radius * 0.8, L.z + Math.sin(a) * L.radius * 0.8);
      expect(ok, L.id).toBe(true);
    }
    expect(STORY.bandung.longDesc).toBeTruthy();
  });

  it('tiap kelopak patrakomala punya benda dan cara mencapainya', () => {
    on();
    const ids = new Set(Object.values(KELOPAK_BANDUNG).map((k) => k.id));
    expect([...ids].sort()).toEqual(RUANG_KELOPAK.bandung.isi.map((k) => k.id).sort());
    for (const nama of Object.keys(KELOPAK_BANDUNG)) {
      if (nama !== 'kawah') expect(BANDUNG_LANDMARKS.some((l) => l.id === `bandung-${nama}`), nama).toBe(true);
      for (const v of KELOPAK_BANDUNG[nama].dari()) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it('isi pulau hanya dimuat saat didekati; siluetnya menyusul paling akhir', () => {
    const tick = makeIslandLoader({ near: 1, first: 0, gap: 0.5 });
    const order = [];
    for (let t = 0; t < 12; t += 0.25) {
      tick(0, 0, t);
      for (const id of getIslandLoad()) if (!order.includes(id)) order.push(id);
    }
    expect(order.at(-1)).toBe('bandung-jauh');
    expect(order).not.toContain('bandung');
    const T = ISLAND_BY_ID.tunas;
    tick(T.x, T.z, 20);
    expect(getIslandLoad().has('bandung')).toBe(true);
  });
});
