/** Pasar dan kampung: bangunan tidak bertabrakan, pintu dan kios bisa dicapai warga. */
import { describe, expect, it, vi } from 'vitest';
import { HALAMAN, KAMPUNG, KIOS, LONCENG, PETI_PASAR, PINTU_RUMAH, RUMAH, TITIK_KIOS, YATAI } from '../tataLetak';
import { jalurDist } from '../../tanah';
import { dekatKonser } from '../../linimasa/konser';
import { clearanceAt, findPath } from '../../wargaNav';

vi.mock('../../Warga', () => ({ default: () => null }));
const { VILLAGER_DEFS } = await import('../../TownVillagers');

const jarak = (a, b) => Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]);
const pasangan = (L) => L.flatMap((a, i) => L.slice(i + 1).map((b) => [a, b]));

describe('kampung', () => {
  it('rumah tidak saling menempel dan tidak di atas jalan atau ikon kota', () => {
    for (const [a, b] of pasangan(RUMAH)) expect(jarak(a, b)).toBeGreaterThan(1.5);
    for (const h of RUMAH) {
      expect(jalurDist(h.pos[0], h.pos[2]), String(h.pos)).toBeGreaterThan(0.9);
      expect(dekatKonser(h.pos[0], h.pos[2], 0.5), String(h.pos)).toBeFalsy();
    }
  });
  it('pintu di sekeliling halaman menghadap pohonnya', () => {
    expect(HALAMAN[0].x).toBe(KAMPUNG.x);
    for (const id of ['H0', 'H1', 'H2', 'H3', 'H6', 'H7']) {
      const { at, face } = PINTU_RUMAH[id];
      const d = ([x, z]) => Math.hypot(x - KAMPUNG.x, z - KAMPUNG.z);
      expect(d(at), id).toBeLessThan(d(face));
    }
  });
});

describe('pasar', () => {
  it('dua deret lurus dan tidak saling menembus', () => {
    const deret = [...KIOS.map((k) => ({ ...k, w: 0.5 })), ...YATAI.map((k) => ({ ...k, w: 0.62 })), ...PETI_PASAR.map((k) => ({ ...k, w: k.kind === 'stack' ? 0.42 : 0.2 }))];
    for (const [a, b] of pasangan(deret)) {
      if (Math.sign(a.pos[0]) !== Math.sign(b.pos[0])) continue;
      expect(Math.abs(a.pos[2] - b.pos[2]), `${a.pos} | ${b.pos}`).toBeGreaterThan(a.w + b.w - 0.02);
    }
  });
});

describe('warga', () => {
  const dari = [0.75, 3.6];
  // Yang duduk berdiri dulu tepat di depan bangkunya, jadi boleh lebih mepet.
  const bisa = ([x, z], nama, min = 0.1) => {
    expect(clearanceAt(x, z), `${nama} ${x},${z}`).toBeGreaterThanOrEqual(min);
    const P = findPath(dari[0], dari[1], x, z);
    // Garis lurus yang menembus bangunan = tidak ada jalan.
    let [ax, az] = dari;
    for (const [bx, bz] of P) {
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.05));
      for (let i = 0; i <= n; i++) expect(clearanceAt(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n), `jalan ke ${nama}`).toBeGreaterThan(0);
      [ax, az] = [bx, bz];
    }
  };
  it('semua pintu, kios, dan lonceng berada di tempat yang benar', () => {
    for (const [id, h] of Object.entries(PINTU_RUMAH)) bisa(h.at, id);
    for (const [id, t] of Object.entries(TITIK_KIOS)) bisa(t[0], id);
    expect(clearanceAt(LONCENG.pos[0], LONCENG.pos[2])).toBeLessThan(0.5);
  });
  it('titik singgah warga desa bebas rintangan', () => {
    for (const w of VILLAGER_DEFS)
      for (const r of [w.route, ...Object.values(w.day ?? {})]) if (Array.isArray(r)) for (const s of r) if (Array.isArray(s.at) && Number.isFinite(s.at[0])) bisa(s.at, w.id, s.act === 'sit' ? 0.05 : 0.1);
  });
});
