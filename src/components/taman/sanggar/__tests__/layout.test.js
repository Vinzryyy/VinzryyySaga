import { describe, expect, it } from 'vitest';
import { LANGKAH } from '../../peta/linimasa/jejak';
import { BANDUNG_LANDMARKS, SANGGAR_ID, bandungToWorld } from '../../peta/linimasa/bandung';
import { ABA, CERITA, MASUK, NADA, PENARI, PERLU, PUTARAN, RUANG, TITIK, TOLERANSI, WAKTU, adegan, boleh, gerak, menuju, pantul, pas, teksLatihan, teksRamai } from '../layout';

describe('Sanggar Tari', () => {
  it('dari pintu bisa berjalan lurus ke tanda silang; perabot dan cermin menahan', () => {
    for (let k = 0; k <= 20; k++) expect(boleh(MASUK.x, MASUK.z + ((TITIK.z - MASUK.z) * k) / 20)).toBe(true);
    expect(boleh(3.25, -2.75)).toBe(false);
    expect(boleh(0, RUANG.z0 + 0.2)).toBe(false);
    expect(gerak(5, 0, 3.9, 0)).toEqual([3.9, 0]);
  });

  it('irama: pas di ketukan, meleset di antaranya, satu ketukan dihitung sekali', () => {
    expect(pas(ABA, -1)).toBe(0);
    expect(pas(ABA + PUTARAN * 3 + TOLERANSI * 0.9, 2)).toBe(3);
    expect(pas(ABA + PUTARAN * 0.5, -1)).toBeNull();
    expect(pas(ABA + 0.1, 0)).toBeNull();
    // Tanpa animasi lingkaran, waktunya longgar.
    expect(pas(ABA + PUTARAN * 0.4, -1, true)).toBe(0);
    // Sebelum aba-aba selesai belum ada yang dihitung.
    expect(pas(0.2, -1)).toBeNull();
    // Lingkaran sampai di tepi (0) tepat saat ketukan.
    for (const k of [0, 1, 5]) expect(menuju(ABA + PUTARAN * k - 0.001)).toBeLessThan(0.01);
  });

  it('tiap ketukan pas menambah penari sampai ramai', () => {
    expect(NADA).toHaveLength(PERLU);
    for (let n = 0; n <= PERLU; n++) expect(PENARI.filter((p) => p.saat <= n)).toHaveLength(n + 1);
    // Semuanya hanya ada di balik cermin.
    for (const p of PENARI) expect(pantul(p.z)).toBeLessThan(RUANG.z0);
  });

  it('kutipan persis dari jejak.js, bertanggal', () => {
    const asli = LANGKAH.filter((l) => l.kutip).map((l) => `“${l.kutip}”|${l.tanggal}`);
    for (const k of ['mulai', 'tengah', 'ramai']) expect(asli).toContain(`${CERITA[k].teks}|${CERITA[k].tanggal}`);
    expect(teksLatihan(0)).toBe(CERITA.mulai);
    expect(teksLatihan(PERLU)).toBeNull();
    expect(teksRamai(WAKTU.selesai)).toBe(CERITA.penutup);
  });

  it('sore meredup, lalu lightstick menyala di cermin', () => {
    expect(adegan(-1)).toEqual({ sore: 1, stick: 0 });
    expect(adegan(WAKTU.selesai).stick).toBe(1);
    expect(adegan(WAKTU.selesai).sore).toBeCloseTo(0.1);
  });

  it('pintunya di tempat jejak kaki sampai di sanggar', () => {
    const l = BANDUNG_LANDMARKS.find((b) => b.id === SANGGAR_ID);
    const j = LANGKAH.find((q) => q.id === 'sanggar');
    const p = bandungToWorld(j.x, j.z);
    expect(Math.hypot(l.x - p.x, l.z - p.z)).toBeLessThan(0.4);
  });
});
