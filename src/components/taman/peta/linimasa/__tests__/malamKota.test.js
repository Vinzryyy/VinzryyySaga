// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { KEY, muatCerita } from '../ceritaPulau';
import {
  KALIMAT, LENTERA_KISAH, MALAM_LANDMARK, WAKTU, adegan, berhentiMalam, getMalam, kalimatDi, kisahTamat, lakukanMalam, lengkap, letusanMalam,
} from '../malamKota';
import { lakukanMain } from '../mainPulau';
import { lapisanPulau } from '../../walk/suaraPulau';
import { ISLAND_BY_ID, TERRACE } from '../layout';
import { LANTAI_MIMPI } from '../jejakMimpi';

const tamat = (...ids) => {
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(ids.map((id) => [id, { at: -1, n: 0, tamat: true }]))));
  muatCerita();
};

describe('malam semua lentera', () => {
  beforeEach(() => {
    localStorage.clear();
    muatCerita();
    berhentiMalam();
  });

  it('lentera menyala hanya untuk kisah yang tamat, dan malamnya menunggu keenamnya', () => {
    expect(kisahTamat()).toEqual([]);
    expect(lakukanMain('main-malam')[0]).toBe('Enam lentera, enam kisah');
    tamat('bandung', 'tunas', 'sorot', 'langit');
    expect(kisahTamat()).toHaveLength(4);
    expect(MALAM_LANDMARK.label).toContain('4 dari 6');
    expect(lakukanMalam()[1]).toBe('Masih menunggu Pulau Mimpi dan Terminal Senja.');
    expect(getMalam().jalan).toBe(false);
    tamat(...LENTERA_KISAH.map((L) => L.id));
    expect(lengkap()).toBe(true);
    expect(lakukanMalam()).toBeNull();
    expect(getMalam().jalan).toBe(true);
    lakukanMalam();
    expect(getMalam().jalan).toBe(false);
  });

  it('urutan malam: enam lentera, bunga, kembang api, penutup', () => {
    expect(adegan(0)).toEqual({ nyala: 0, bunga: false, api: false, selesai: false });
    expect(adegan(WAKTU.bunga - 0.1).nyala).toBe(6);
    expect(adegan(WAKTU.api + 1).api).toBe(true);
    expect(adegan(WAKTU.selesai).selesai).toBe(true);
    let n = 0;
    for (let t = 0; t < WAKTU.selesai; t += 0.05) if (kalimatDi(t, t + 0.05)) n++;
    expect(n).toBe(KALIMAT.length);
    for (let i = 1; i < KALIMAT.length; i++) expect(KALIMAT[i][0] - KALIMAT[i - 1][0]).toBeGreaterThan(4.55);
  });

  it('kembang api hanya di waktunya dan padam sebelum penutup', () => {
    expect(letusanMalam(WAKTU.api - 1)).toEqual([]);
    expect(letusanMalam(WAKTU.api + 8).length).toBeGreaterThan(3);
    expect(letusanMalam(WAKTU.tutup + 2)).toEqual([]);
    expect(letusanMalam(WAKTU.api + 12, 5).length).toBeLessThanOrEqual(5);
  });

  it('kalimatnya tidak menyebut nama atau menebak tanggal', () => {
    for (const [, a, b] of KALIMAT) expect(`${a} ${b}`).not.toMatch(/eli|helisma|jkt|—|\d{4}/i);
  });
});

describe('suara tiap pulau', () => {
  it('penuh di pulaunya sendiri, diam di kota dan di pulau lain', () => {
    for (const id of ['tunas', 'sorot', 'langit', 'mimpi']) {
      const T = id === 'mimpi' ? LANTAI_MIMPI : ISLAND_BY_ID[id];
      const L = lapisanPulau(T.x, T.z);
      expect(L[id], id).toBeGreaterThan(0.6);
      for (const lain of ['tunas', 'sorot', 'langit', 'mimpi']) if (lain !== id) expect(L[lain], `${lain} di ${id}`).toBeLessThan(0.1);
    }
    expect(lapisanPulau(TERRACE.x, TERRACE.z).senja).toBe(1);
    for (const v of Object.values(lapisanPulau(0, 0))) expect(v).toBe(0);
  });
});
