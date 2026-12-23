import { describe, expect, it } from 'vitest';
import { ELI_TIMELINE } from '../../../../data/eliProfile';
import { CAHAYA, CAHAYA_TEATER } from '../../peta/linimasa/konser';
import { BARIS, CERITA, KURSI, LANTAI_BELAKANG, MASUK, PANGGUNG, TANGGA, TITIK, WAKTU, adegan, boleh, gerak, lantaiY, teksCerita } from '../layout';

/** Semua titik yang bisa dicapai dengan berjalan dari pintu. */
function jangkau(terbuka) {
  const N = 0.1;
  const k = (x, z) => `${Math.round(x / N)},${Math.round(z / N)}`;
  const q = [[MASUK.x, MASUK.z]];
  const seen = new Set([k(...q[0])]);
  for (let i = 0; i < q.length; i++) {
    for (const [a, b] of [[N, 0], [-N, 0], [0, N], [0, -N]]) {
      const p = [q[i][0] + a, q[i][1] + b];
      if (seen.has(k(...p)) || !boleh(...p, terbuka)) continue;
      seen.add(k(...p));
      q.push(p);
    }
  }
  return { bisa: (x, z) => seen.has(k(x, z)), titik: q };
}

describe('Gedung Teater', () => {
  it('panggung bisa dinaiki sesudah tirai terbuka, dan tertutup tirai sebelumnya', () => {
    expect(jangkau(true).bisa(TITIK.x, TITIK.z)).toBe(true);
    expect(jangkau(false).bisa(TITIK.x, TITIK.z)).toBe(false);
  });

  it('naik turun hanya lewat tangga: tidak ada lompatan tinggi di sepanjang jalan', () => {
    for (const [x, z] of jangkau(true).titik)
      for (const [a, b] of [[0.1, 0], [0, 0.1]]) if (boleh(x + a, z + b, true)) expect(Math.abs(lantaiY(x + a, z + b) - lantaiY(x, z)), `${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThan(0.25);
  });

  it('undakan naik ke belakang; tangga sampai setinggi panggung', () => {
    expect(BARIS.map((b) => lantaiY(0, b.z))).toEqual(BARIS.map((b) => b.y));
    expect(lantaiY(0, 8)).toBe(LANTAI_BELAKANG);
    expect(lantaiY(TANGGA.x, PANGGUNG.depan + 0.05)).toBeCloseTo(PANGGUNG.y);
    expect(lantaiY(TANGGA.x, TANGGA.z1 + 0.1)).toBe(0);
  });

  it('kursi tidak bisa ditembus dan id-nya unik', () => {
    for (const k of KURSI) expect(boleh(k.x, k.z, true), k.id).toBe(false);
    expect(new Set(KURSI.map((k) => k.id)).size).toBe(KURSI.length);
    expect(gerak(KURSI[0].x, KURSI[0].z, 0, KURSI[0].z, true)).toEqual([0, KURSI[0].z]);
  });

  it('adegan: padam, tirai, sorot, lalu lightstick; tuntas sebelum selesai', () => {
    expect(adegan(-1)).toEqual({ lampu: 1, tirai: 0, sorot: 0, stick: 0 });
    expect(WAKTU.padam).toBeLessThan(WAKTU.tirai);
    expect(adegan(WAKTU.sorot).tirai).toBeGreaterThan(0.6);
    const akhir = adegan(WAKTU.selesai);
    expect([akhir.tirai, akhir.sorot, akhir.stick]).toEqual([1, 1, 1]);
    expect(teksCerita(0)).toBeNull();
    expect(teksCerita(WAKTU.selesai)).toBe(CERITA[CERITA.length - 1][1]);
  });

  it('tanggal dan setlist sama dengan linimasa; cahayanya terhitung', () => {
    const e = ELI_TIMELINE.find((m) => m.id === 'theater-debut');
    expect(CERITA[0][1]).toBe(e.period);
    expect(e.body).toContain('Theater no Megami');
    expect(CAHAYA).toContain(CAHAYA_TEATER);
  });
});
