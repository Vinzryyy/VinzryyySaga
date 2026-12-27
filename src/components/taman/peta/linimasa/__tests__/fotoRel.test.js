// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STATIONS, railAt } from '../layout';
import { berhentiDi } from '../jadwalKereta';
import { CAHAYA, JUMLAH_FOTO, cahayaPada, potongan, sudutFoto } from '../fotoRel';

describe('foto dari peron', () => {
  it('tiap stasiun punya sudut foto di luar kereta, menghadap keretanya', () => {
    for (const S of STATIONS) {
      const A = sudutFoto(S.id);
      const p = railAt(berhentiDi(S));
      const d = Math.hypot(A.dari.x - p.x, A.dari.z - p.z);
      expect(d, S.id).toBeGreaterThan(5); // di luar gerbong dan lokomotif (ujungnya 4,3 dari pusat gerbong)
      expect(d, S.id).toBeLessThan(10);
      expect(Math.hypot(A.ke.x - p.x, A.ke.z - p.z), S.id).toBeLessThan(2);
    }
    expect(sudutFoto('entah')).toBeNull();
  });

  it('24 jam terbagi habis ke tiga cahaya', () => {
    expect([4.9, 5, 15.9, 16, 18.9, 19, 23.9, 0].map(cahayaPada)).toEqual(['malam', 'terang', 'terang', 'senja', 'senja', 'malam', 'malam', 'malam']);
    expect(JUMLAH_FOTO).toBe(STATIONS.length * CAHAYA.length);
  });

  it('potongannya 3:2 dan selalu di dalam layar; isinya sama di layar lebar maupun HP tegak', () => {
    for (const [w, h] of [[1920, 1080], [844, 390], [390, 844], [900, 600]]) {
      const q = potongan(w, h, 40);
      expect(q.w / q.h).toBeCloseTo(1.5, 5);
      expect(q.x).toBeGreaterThanOrEqual(-1e-9);
      expect(q.y).toBeGreaterThanOrEqual(-1e-9);
      // Sudut tegak yang masuk ke potongan tetap 40 derajat.
      const isi = 2 * Math.atan(Math.tan((q.fov * Math.PI) / 360) * (q.h / h)) * (180 / Math.PI);
      expect(isi).toBeCloseTo(40, 5);
    }
  });

  describe('simpanan', () => {
    beforeEach(() => {
      vi.resetModules();
      URL.createObjectURL = vi.fn(() => `blob:${Math.random()}`);
      URL.revokeObjectURL = vi.fn();
    });
    it('satu foto per stasiun per cahaya, yang terbaru menggantikan; tetap jalan tanpa IndexedDB', async () => {
      const M = await import('../fotoRel');
      const b = new Blob(['x']);
      expect(await M.simpanFoto('tunas', 'senja', b, new Date('2026-12-27T10:00:00Z'))).toBe(true);
      expect(await M.simpanFoto('tunas', 'malam', b, new Date('2026-12-26T13:00:00Z'))).toBe(true);
      expect(M.fotoTerbaru('tunas').cahaya).toBe('senja');
      await M.simpanFoto('tunas', 'senja', b, new Date('2026-12-28T10:00:00Z'));
      expect(M.jumlahFoto()).toBe(2);
      expect(M.getFoto().baru.at).toBe('2026-12-28T10:00:00.000Z');
      expect(await M.simpanFoto('entah', 'senja', b)).toBe(false);
      expect(await M.simpanFoto('tunas', 'senja', null)).toBe(false);
      expect(M.fotoTerbaru('sorot')).toBeNull();
    });
  });
});
