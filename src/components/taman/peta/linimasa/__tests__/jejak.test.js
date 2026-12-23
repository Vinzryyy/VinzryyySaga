import { afterEach, describe, expect, it } from 'vitest';
import { bandungGroundY, bandungInset, bandungStand, bandungToWorld, setBandungReady } from '../bandung';
import { KERETA_LANDMARKS, jamKereta, jemputKereta, tahanKereta, trainS } from '../jadwalKereta';
import { LANGKAH, TELAPAK, getJejak, resetJejak, sampai } from '../jejak';

afterEach(() => {
  resetJejak();
  setBandungReady(false);
});

describe('jejak kaki kecil di Bandung', () => {
  it('telapak selalu di tanah yang bisa diinjak', () => {
    setBandungReady(true);
    for (const [x, y, z, , k] of TELAPAK) {
      const w = bandungToWorld(x, z);
      expect(bandungInset(x, z)).toBeGreaterThan(0.4);
      expect(bandungStand(w.x, w.z), `ruas ${k} ${x.toFixed(2)},${z.toFixed(2)}`).toBe(true);
      expect(Math.abs(y - bandungGroundY(w.x, w.z))).toBeLessThan(0.05);
    }
  });

  it('perhentian hanya tercapai berurutan', () => {
    const [a, b, c] = LANGKAH;
    expect(sampai(b.x, b.z)).toBeNull();
    expect(sampai(a.x, a.z)?.id).toBe('mulai');
    expect(sampai(c.x, c.z)).toBeNull();
    for (const T of LANGKAH.slice(1)) expect(sampai(T.x, T.z)?.id).toBe(T.id);
    expect(getJejak().rampak).toBe(true);
    expect(sampai(a.x, a.z)).toBeNull();
  });

  it('berakhir di titik naik kereta ke Pulau Tunas, dan keretanya datang lalu menunggu', () => {
    const T = LANGKAH.at(-1);
    const naik = KERETA_LANDMARKS.find((q) => q.id === 'kereta-bandung');
    const w = bandungToWorld(T.x, T.z);
    expect(naik.label).toBe('Mau naik kereta?');
    expect(Math.hypot(w.x - naik.x, w.z - naik.z)).toBeLessThan(0.1);
    for (const mulai of [0, 40, 90, 160, 233]) {
      jemputKereta(mulai, 'bandung', 7);
      expect(trainS(jamKereta(mulai + 7.5)).at).toBe('bandung');
      let t = mulai + 7.5;
      for (let i = 0; i < 200; i++, t += 0.1) tahanKereta(t, 0.1, 'bandung');
      expect(trainS(jamKereta(t)).at).toBe('bandung');
      expect(trainS(jamKereta(t + 6)).ke).toBe('tunas');
    }
  });

  it('kutipan selalu bertanggal', () => {
    for (const T of LANGKAH) expect(!!T.kutip).toBe(!!T.tanggal);
  });
});
