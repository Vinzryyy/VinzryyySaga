import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DAFTAR from '../../../assets/wrapped/musik/musik.json';
import { releaseAudio, unlockAudio } from '../../minigames/irama/audio';
import { buatMusik, nadaKe } from '../musik';

vi.mock('../../minigames/irama/audio', () => ({ audioSupported: () => true, unlockAudio: vi.fn(), releaseAudio: vi.fn() }));

/** AudioContext tiruan: jamnya digeser sendiri, dan sumber yang dimulai dicatat. */
const buatCtx = () => {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime: vi.fn(function (v) { this.value = v; }) });
  const simpul = () => ({ connect() {}, disconnect() {}, gain: param(), frequency: param(), start: vi.fn(), stop: vi.fn() });
  const ctx = { currentTime: 0, state: 'running', destination: {}, latar: null, sumber: [], nada: [], suspend: vi.fn(async () => {}), resume: vi.fn(async () => {}) };
  ctx.createGain = () => {
    const g = simpul();
    ctx.latar ??= g; // yang pertama dibuat: saluran musik latar
    return g;
  };
  ctx.createDynamicsCompressor = () => ({ connect() {}, ...Object.fromEntries(['threshold', 'knee', 'ratio', 'attack', 'release'].map((k) => [k, param()])) });
  ctx.createBufferSource = () => {
    const s = simpul();
    ctx.sumber.push(s);
    return s;
  };
  ctx.createOscillator = () => {
    const o = simpul();
    ctx.nada.push(o);
    return o;
  };
  ctx.decodeAudioData = async (data) => data;
  return ctx;
};
const dimuat = () => fetch.mock.calls.map(([u]) => u.match(/(\w+)\.mp3/)[1]);
const tunggu = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

let ctx;
let musik;
beforeEach(() => {
  vi.useFakeTimers();
  ctx = buatCtx();
  unlockAudio.mockImplementation(() => ({ ctx }));
  vi.stubGlobal('fetch', vi.fn(async (u) => ({ ok: true, arrayBuffer: async () => ({ u }) })));
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  musik = buatMusik();
});
afterEach(() => {
  musik.tutup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('nadaKe', () => {
  it('setiap musik punya lima nada per oktaf yang terus naik', () => {
    for (const [nama, { nada }] of Object.entries(DAFTAR)) {
      const f = Array.from({ length: 15 }, (_, i) => nadaKe(nada, i));
      expect(f.every((x, i) => x > (f[i - 1] ?? 120) && x < 3000), nama).toBe(true);
      expect(f[5] / f[0]).toBeCloseTo(2);
    }
  });

  it('mulai dari nada dasarnya', () => {
    expect(nadaKe('A mayor', 0)).toBeCloseTo(220);
    expect(nadaKe('D mayor', 0)).toBeCloseTo(293.66, 1);
    expect(nadaKe('F# minor / A mayor', 1)).toBeCloseTo(440);
    expect(nadaKe('E mayor (pelog)', 4)).toBeCloseTo(622.25, 1);
  });
});

describe('musik latarnya lembut', () => {
  it('pelan, dan sama kerasnya di semua bagian', () => {
    for (const [nama, { bpm, lufs }] of Object.entries(DAFTAR)) {
      expect(bpm, nama).toBeLessThanOrEqual(90);
      expect(lufs, nama).toBeCloseTo(DAFTAR.laut.lufs, 0);
      expect(lufs, nama).toBeLessThanOrEqual(-19);
    }
  });
});

describe('buatMusik', () => {
  it('tidak memuat atau membunyikan apa pun sebelum dinyalakan', async () => {
    musik.babak('panggung', 'setlist');
    musik.petik(3);
    musik.letus();
    await tunggu(2000);
    expect(unlockAudio).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(musik.denyut()).toBeNull();
  });

  it('memutar musik bagiannya berulang-ulang, lalu menyiapkan yang berikutnya', async () => {
    musik.babak('laut', 'panggung');
    musik.nyalakan();
    await tunggu();
    expect(dimuat()).toEqual(['laut', 'panggung']);
    const { awal, lama } = DAFTAR.laut;
    expect(ctx.sumber).toHaveLength(1);
    expect(ctx.sumber[0]).toMatchObject({ loop: true, loopStart: awal, loopEnd: awal + lama });
    expect(ctx.latar.gain.value).toBe(1);
    ctx.currentTime = 10.04;
    expect(musik.denyut()).toMatchObject({ bar: DAFTAR.laut.ketuk });
    expect(musik.denyut().ketuk).toBeCloseTo((10 * DAFTAR.laut.bpm) / 60);
  });

  it('bagian yang cuma dilewati tidak dimuat, dan musik lamanya berhenti', async () => {
    musik.babak('laut');
    musik.nyalakan();
    await tunggu();
    for (const n of ['panggung', 'setlist', 'dering', 'kota']) {
      musik.babak(n);
      await tunggu(120);
    }
    await tunggu(2000);
    expect(dimuat()).toEqual(['laut', 'kota']);
    expect(ctx.sumber[0].stop).toHaveBeenCalledTimes(1);
    expect(ctx.sumber[1].stop).not.toHaveBeenCalled();
  });

  it('musik yang gagal dimuat dicoba lagi lain kali, dan yang lama jalan terus', async () => {
    musik.babak('laut');
    musik.nyalakan();
    await tunggu();
    fetch.mockResolvedValueOnce({ ok: false, status: 503 });
    musik.babak('kota');
    await tunggu(1000);
    expect(ctx.sumber[0].stop).not.toHaveBeenCalled();
    musik.babak('kota');
    await tunggu(1000);
    expect(ctx.sumber).toHaveLength(2);
  });

  it('dimatikan: diam, dan mesin suaranya dilepas', async () => {
    const f = vi.fn();
    musik.dengar(f);
    musik.nyalakan();
    await tunggu();
    musik.matikan();
    expect(f).toHaveBeenCalledTimes(2);
    expect([musik.menyala, musik.denyut(), ctx.latar.gain.value]).toEqual([false, null, 0]);
    await tunggu(1000);
    expect(releaseAudio).toHaveBeenCalledTimes(1);
    musik.petik(2);
    expect(ctx.nada).toHaveLength(0);
  });

  it('diam selama lagunya diputar atau videonya terbuka, lalu kembali', async () => {
    const putar = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    musik.nyalakan();
    await tunggu();
    musik.putarLagu(2, '/lagu.mp3');
    expect(putar).toHaveBeenCalledTimes(1);
    expect(musik.lagu).toMatchObject({ id: 2, keadaan: 'muat' });
    expect(ctx.latar.gain.value).toBe(0);
    expect(musik.denyut()).toBeNull();
    const [audio] = putar.mock.contexts;
    audio.dispatchEvent(new Event('ended'));
    expect(musik.lagu.keadaan).toBe('usai');
    expect(ctx.latar.gain.value).toBe(1);
    musik.tahan('video', true);
    expect(ctx.latar.gain.value).toBe(0);
    musik.tahan('video', false);
    expect(ctx.latar.gain.value).toBe(1);
    vi.restoreAllMocks();
  });

  it('cuplikan yang mulai sendiri: musik latarnya jalan sampai cuplikannya berbunyi', async () => {
    const putar = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    musik.nyalakan();
    await tunggu();
    musik.putarLagu(0, '/lagu.mp3', 1, true);
    expect(musik.lagu).toMatchObject({ id: 0, keadaan: 'muat' });
    expect(ctx.latar.gain.value).toBe(1);
    putar.mock.contexts[0].dispatchEvent(new Event('playing'));
    expect(ctx.latar.gain.value).toBe(0);
    vi.restoreAllMocks();
  });

  it('cuplikan yang mulai sendiri lalu ditolak: diam saja, dan boleh dicoba lagi', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(Object.assign(new Error('x'), { name: 'NotAllowedError' }));
    musik.nyalakan();
    musik.putarLagu(0, '/lagu.mp3', 1, true);
    await tunggu();
    expect(musik.lagu).toMatchObject({ id: -1, keadaan: 'diam' });
    expect(ctx.latar.gain.value).toBe(1);
    vi.restoreAllMocks();
  });

  it('cuplikannya masuk pelan-pelan sampai sekeras yang diminta', async () => {
    const putar = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    musik.nyalakan();
    musik.putarLagu(0, '/lagu.mp3', 0.4, true);
    const [audio] = putar.mock.contexts;
    expect(audio.volume).toBe(0);
    await tunggu(1100);
    expect(audio.volume).toBeGreaterThan(0.05);
    expect(audio.volume).toBeLessThan(0.2);
    await tunggu(1500);
    expect(audio.volume).toBeCloseTo(0.4);
    vi.restoreAllMocks();
  });

  it('tombol musik juga menghentikan cuplikannya', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockReturnValue(false);
    const jeda = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    musik.nyalakan();
    musik.putarLagu(0, '/lagu.mp3', 1, true);
    musik.matikan();
    expect(jeda).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('lagu yang ditolak browser ditandai gagal', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(Object.assign(new Error('x'), { name: 'NotSupportedError' }));
    musik.putarLagu(0, 'https://contoh.test/a.m4a');
    await tunggu();
    expect(musik.lagu).toMatchObject({ id: 0, keadaan: 'gagal' });
    vi.restoreAllMocks();
  });
});
