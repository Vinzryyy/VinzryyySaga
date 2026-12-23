import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { B, createFigure } from '../../kit/figureKit';
import { poseBreath, poseReset } from '../../kit/figureMotion';
import { NAMA_SELINGAN, SELINGAN, balasLambai, pilihan, selingan, selinganBaru } from '../../kit/figureSelingan';

const acak = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
const dasar = { boleh: true, jalan: false, L: true, R: true, lega: true, jam: 12, tua: false, anak: false, topi: false, sapa: null };
const sosok = (body = 'medium') => createFigure({ body, outfit: 'shirt', seed: 3 }, new THREE.MeshBasicMaterial());
const jalankan = (seed, detik, ctx, tiap) => {
  const fig = sosok();
  const st = selinganBaru(seed);
  const rnd = acak(Math.round(seed * 100) + 7);
  const urutan = [];
  let lalu = null;
  for (let t = 0; t < detik; t += 1 / 30) {
    poseReset(fig);
    poseBreath(fig, t, seed, 1, true);
    const c = typeof ctx === 'function' ? ctx(t) : ctx;
    const hop = selingan(st, fig, 1 / 30, { ...c, rnd });
    if (st.nama && st.nama !== lalu) urutan.push(st.nama);
    lalu = st.nama;
    tiap?.(fig, hop, t, st);
  }
  return urutan;
};

describe('gerak selingan acak', () => {
  it('beragam, tidak mengulang tiga yang terakhir, dan tiap warga berbeda', () => {
    const a = jalankan(1.7, 300, dasar);
    const b = jalankan(3.4, 300, dasar);
    expect(new Set(a).size).toBeGreaterThanOrEqual(6);
    a.forEach((n, i) => expect(a.slice(Math.max(0, i - 3), i)).not.toContain(n));
    expect(a.slice(0, 8)).not.toEqual(b.slice(0, 8));
  });

  it('tangan yang membawa barang tidak dipakai; tempat sempit tidak melebar', () => {
    for (const n of pilihan({ ...dasar, L: false, R: false })) expect(SELINGAN[n].tangan).toBe(0);
    for (const n of pilihan({ ...dasar, L: false })) expect(SELINGAN[n].tangan).toBeLessThan(2);
    for (const n of pilihan({ ...dasar, lega: false })) expect(SELINGAN[n].lebar, n).toBeFalsy();
    for (const n of pilihan({ ...dasar, jalan: true, sapa: 1 })) expect(SELINGAN[n].jalan, n).toBe(true);
    expect(pilihan(dasar)).not.toContain('bintang');
    expect(pilihan({ ...dasar, anak: true })).toContain('bintang');
  });

  it('semua gerak berangka sah, tangan dan kaki tidak menembus tanah', () => {
    for (const body of ['tall', 'medium', 'short', 'elder', 'stout'])
      for (const n of NAMA_SELINGAN)
        for (const kiri of [true, false]) {
          const fig = sosok(body);
          const g = SELINGAN[n];
          for (let u = 0; u <= g.lama + 0.01; u += 0.1) {
            poseReset(fig);
            const h = g.pose(fig, Math.min(u, g.lama), 1, { kiri, arah: 1, jam: 12 }) || 0;
            fig.mesh.updateMatrixWorld(true);
            expect(h, n).toBeGreaterThanOrEqual(0);
            for (const i of [B.handL, B.handR, B.footL, B.footR]) {
              const p = new THREE.Vector3().setFromMatrixPosition(fig.bones[i].matrixWorld);
              expect(Number.isFinite(p.x + p.y + p.z), `${body} ${n}`).toBe(true);
              expect(p.y + h, `${body} ${n} ${u.toFixed(1)}`).toBeGreaterThan(-0.02);
            }
          }
        }
  });

  it('terputus dengan halus saat disapa', () => {
    let lama = null;
    jalankan(2.2, 60, (t) => ({ ...dasar, boleh: t % 5 < 3.6 }), (fig, hop, t, st) => {
      fig.mesh.updateMatrixWorld(true);
      const p = new THREE.Vector3().setFromMatrixPosition(fig.bones[B.handR].matrixWorld);
      if (lama) expect(p.distanceTo(lama), `${st.nama} u ${st.u.toFixed(2)} k ${st.k.toFixed(2)}`).toBeLessThan(0.1);
      lama = p;
    });
  });

  it('membalas lambaian hanya kalau menganggur dan ada tangan bebas', () => {
    const st = selinganBaru(1);
    expect(balasLambai(st, { ...dasar, L: false, R: false })).toBe(false);
    expect(balasLambai(st, dasar)).toBe(true);
    expect(st.nama).toBe('lambai');
    expect(balasLambai(st, dasar)).toBe(false);
  });
});
