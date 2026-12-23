import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { B, createFigure } from '../../kit/figureKit';
import { poseReset } from '../../kit/figureMotion';
import { GAYA_BANGKU, GAYA_LANTAI, GAYA_SANDAR, gayaCocok, giliranObrol, pilihGaya, poseDuduk } from '../../kit/figureDuduk';

const BADAN = ['tall', 'medium', 'short', 'elder', 'slim', 'teen', 'big', 'stout'];
const RUAS = [B.head, B.handL, B.handR, B.shinL, B.shinR, B.footL, B.footR, B.hips];
const sosok = (body, outfit = 'shirt') => createFigure({ body, outfit, seed: 3 }, new THREE.MeshBasicMaterial());
const titik = (fig, i) => new THREE.Vector3().setFromMatrixPosition(fig.bones[i].matrixWorld);

describe('ragam duduk', () => {
  it('tidak ada sendi yang menembus tanah, dan semua angkanya sah', () => {
    for (const body of BADAN) {
      const fig = sosok(body);
      for (const sisi of [1, -1])
        for (const gaya of [...GAYA_LANTAI, ...GAYA_BANGKU, ...GAYA_SANDAR])
          for (const amt of [0.1, 0.3, 0.5, 0.7, 0.9, 1]) {
            poseReset(fig);
            const seatH = GAYA_BANGKU.includes(gaya) ? 0.42 : 0;
            poseDuduk(fig, amt, { gaya, sisi, seatH, t: 3.3, seed: 2 });
            fig.mesh.updateMatrixWorld(true);
            for (const i of RUAS) {
              const p = titik(fig, i);
              expect(Number.isFinite(p.x + p.y + p.z), `${body} ${gaya}`).toBe(true);
              expect(p.y, `${body} ${gaya} ${amt} tulang ${i}`).toBeGreaterThan(0.01);
            }
          }
    }
  });

  it('pergelangan sampai di letaknya: duduk lantai rendah, kaki tidak terentang ke udara', () => {
    for (const body of BADAN) {
      const fig = sosok(body);
      for (const gaya of ['sila', 'simpuh', 'selonjor', 'peluk', 'lututSatu', 'jongkok', 'belai', 'simpang', 'pohon']) {
        poseReset(fig);
        poseDuduk(fig, 1, { gaya, t: 1, seed: 0 });
        fig.mesh.updateMatrixWorld(true);
        for (const i of [B.footL, B.footR]) expect(titik(fig, i).y, `${body} ${gaya}`).toBeLessThan(0.11);
      }
    }
  });

  it('duduk di bangku: lutut di atas papan, betis turun di depan tepinya', () => {
    for (const body of BADAN) {
      const fig = sosok(body);
      for (const gaya of GAYA_BANGKU)
        for (const seatH of [0.32, 0.42]) {
          poseReset(fig);
          poseDuduk(fig, 1, { gaya, seatH: seatH / fig.m.scale, t: 2, seed: 1 });
          fig.mesh.updateMatrixWorld(true);
          for (const i of [B.shinL, B.shinR]) expect(titik(fig, i).y, `${body} ${gaya} ${seatH}`).toBeGreaterThan(seatH / fig.m.scale);
        }
    }
  });

  it('gaya baru dicampur, tidak melompat', () => {
    const fig = sosok('medium');
    const st = { gaya: 'sila', sisi: 1 };
    let lama = null;
    for (let t = 1; t < 5; t += 1 / 60) {
      if (t > 2) st.gaya = 'selonjor';
      poseReset(fig);
      poseDuduk(fig, 1, { ...st, t, seed: 0 });
      fig.mesh.updateMatrixWorld(true);
      const kini = titik(fig, B.footL);
      if (lama) expect(kini.distanceTo(lama)).toBeLessThan(0.012);
      lama = kini;
    }
  });

  it('pakaian rok tidak bersila; pilihan selalu dari daftarnya', () => {
    for (const outfit of ['dress', 'robe', 'kebaya']) {
      const g = [...gayaCocok({ outfit, body: 'medium' }, false), ...gayaCocok({ outfit, body: 'medium' }, true)];
      for (const x of ['sila', 'lututSatu', 'peluk', 'silang', 'condong', 'jongkok']) expect(g).not.toContain(x);
    }
    const st = { gaya: null, sisi: 1, ganti: 0 };
    let i = 0;
    const daftar = ['sila', 'selonjor'];
    for (let t = 0; t < 200; t += 5) expect(daftar).toContain(pilihGaya(st, daftar, t, () => (i = (i + 0.37) % 1)).gaya);
  });

  it('dua orang tidak bicara bersamaan', () => {
    for (let t = 0; t < 60; t += 0.1) expect(giliranObrol(t, 0) * giliranObrol(t, 1)).toBe(0);
  });
});
