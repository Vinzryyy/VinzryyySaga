import { describe, expect, it } from 'vitest';
import { PETA_PETAK_INFO } from '../../ui/petakInfo';
import { WALK_LANDMARKS, WALK_SPAWNS } from '../../walk/config';
import { terpakai } from '../../town/tataLetak';
import { PAPAN_KOTA } from '../papanKota';

const titik = (id) => WALK_LANDMARKS.find((l) => l.id === id);

describe('Papan Kota', () => {
  it('menghadap tempat mulai berjalan, di luar kios dan jalan pasar', () => {
    const [a] = WALK_SPAWNS;
    const d = Math.hypot(a.x - PAPAN_KOTA.x, a.z - PAPAN_KOTA.z);
    expect((Math.sin(PAPAN_KOTA.rotY) * (a.x - PAPAN_KOTA.x) + Math.cos(PAPAN_KOTA.rotY) * (a.z - PAPAN_KOTA.z)) / d).toBeGreaterThan(0.99);
    expect(d).toBeLessThan(3);
    expect(terpakai(PAPAN_KOTA.x, PAPAN_KOTA.z)).toBe(false);
    expect(titik(PAPAN_KOTA.id)).toBeTruthy();
  });

  it('tiap tempat punya alasan, dan letaknya memang begitu', () => {
    for (const p of Object.values(PETA_PETAK_INFO)) expect(p.alasan, p.id).toMatch(/\.$/);
    const { telaga, arsip, menara, gerbang, panggung } = Object.fromEntries(['telaga', 'arsip', 'menara', 'gerbang', 'panggung'].map((id) => [id, titik(id)]));
    expect(telaga.x * arsip.x).toBeLessThan(0);
    expect(telaga.z).toBe(arsip.z);
    expect([menara.x, gerbang.x]).toEqual([0, 0]);
    expect(menara.z * gerbang.z).toBeLessThan(0);
    expect(Math.hypot(panggung.x - gerbang.x, panggung.z - gerbang.z)).toBeLessThan(7);
  });
});
