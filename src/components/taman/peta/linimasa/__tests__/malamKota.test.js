// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { KEY, muatCerita } from '../ceritaPulau';
import {
  KALIMAT, LENTERA_KISAH, MALAM_LANDMARK, WAKTU, adegan, berhentiMalam, getMalam, kalimatDi, kisahTamat, lakukanMalam, lengkap,
} from '../malamKota';
import { DUDUK_HANABI, JENIS, LAMA_HANABI, PALING_BANYAK, SUSUNAN, diTeluk, menyala } from '../hanabi';
import { islandGroundY } from '../../PetaIsland';
import { getJelajah, kabari, kabariLangsung, tahanKabar } from '../../walk/jelajah';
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
    // Peringatan cahaya dulu, baru mulai.
    expect(lakukanMalam()[0]).toContain('kilatan cahaya');
    expect(getMalam().jalan).toBe(false);
    expect(MALAM_LANDMARK.label).toBe('Ya, mulai sekarang');
    expect(lakukanMalam()).toBeNull();
    expect(getMalam().jalan).toBe(true);
    lakukanMalam();
    expect(getMalam().jalan).toBe(false);
  });

  it('urutan malam: enam lentera, bunga, pindah ke laut, hanabi, penutup', () => {
    expect(adegan(0)).toEqual({ nyala: 0, bunga: false, laut: false, selesai: false });
    expect(adegan(WAKTU.bunga - 0.1).nyala).toBe(6);
    expect(adegan(WAKTU.api).laut).toBe(true);
    expect(adegan(WAKTU.selesai).selesai).toBe(true);
    let n = 0;
    for (let t = 0; t < WAKTU.selesai; t += 0.05) if (kalimatDi(t, t + 0.05)) n++;
    expect(n).toBe(KALIMAT.length);
    for (let i = 1; i < KALIMAT.length; i++) expect(KALIMAT[i][0] - KALIMAT[i - 1][0]).toBeGreaterThan(4.55);
  });

  it('hanabi: muat di slotnya, ada hening sebelum puncak, dan padam sebelum penutup', () => {
    for (let t = 0; t < LAMA_HANABI; t += 0.1) {
      expect(menyala(t).length, `detik ${t}`).toBeLessThanOrEqual(PALING_BANYAK.penuh);
      expect(menyala(t, true).length, `lite ${t}`).toBeLessThanOrEqual(PALING_BANYAK.lite);
    }
    expect(menyala(47.5)).toEqual([]);
    expect(menyala(55).length).toBeGreaterThan(5);
    expect(SUSUNAN.at(-1).jenis).toBe(JENIS.kamuro);
    expect(WAKTU.api + LAMA_HANABI).toBeLessThan(WAKTU.tutup);
  });

  it('tempat duduknya rata di darat, letusannya di atas laut', () => {
    expect(islandGroundY(DUDUK_HANABI.x, DUDUK_HANABI.z)).toBeCloseTo(0, 1);
    const api = diTeluk(40, 0);
    expect(islandGroundY(api.x, api.z)).toBeLessThan(-1.7);
  });

  it('kabar lain menunggu sampai pertunjukan selesai', () => {
    tahanKabar(true);
    kabariLangsung('Hanabi');
    kabari('Kabar lain');
    expect(getJelajah().pesan.judul).toBe('Hanabi');
    tahanKabar(false);
    expect(getJelajah().pesan.judul).toBe('Kabar lain');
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
