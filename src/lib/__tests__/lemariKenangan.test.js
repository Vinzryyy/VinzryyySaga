import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { LEMARI_ITEMS } from '../../data/lemari';
import { KENANGAN } from '../../data/lemariKenangan';
import { CATATAN_MAX, bacaKenangan, gayaHari, kenanganBerikut, setHari, tahunan, tulisKenangan, urutShow } from '../lemariKenangan';

const shows = urutShow(JSON.parse(readFileSync('public/data/eli-show-log.json', 'utf8')));
const no = (n) => shows.find((s) => s.no === n);
const denganSet = (id) => shows.filter((s) => setHari(s)?.id === id);
const hari = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
/** Panjang rangkaian show berurutan dengan set yang sama, mulai dari show `n`. */
const rangkaian = (n, set) => {
  let i = shows.indexOf(no(n));
  let k = 0;
  while (setHari(shows[i])?.id === set) {
    i++;
    k++;
  }
  return k;
};

describe('Kenangan', () => {
  it('berurutan, di show dengan kostumnya, dan punya gambar', () => {
    const gambar = readFileSync('src/components/lemari/BendaKenangan.jsx', 'utf8');
    const di = KENANGAN.map((k) => shows.indexOf(no(k.show)));
    for (const k of KENANGAN) {
      expect(setHari(no(k.show))?.id, k.id).toBe(k.set);
      expect(gambar.includes(`  ${k.id}: (`) || gambar.includes(`  '${k.id}': (`), k.id).toBe(true);
      expect(k.cerita.length).toBeLessThan(140);
    }
    expect(new Set(di).size).toBe(KENANGAN.length);
  });
  it('fakta di ceritanya cocok dengan catatan show', () => {
    const w = denganSet('wimbledon');
    expect(w[0].no).toBe(8);
    expect(w).toHaveLength(31);
    expect(w.at(-1).no).toBe(58);
    expect(hari(shows[0].date, no(8).date)).toBeGreaterThan(55);
    expect(shows.slice(shows.indexOf(no(8)), shows.indexOf(no(16)) + 1).every((s) => setHari(s)?.id === 'wimbledon')).toBe(true);
    expect(shows.indexOf(no(16)) - shows.indexOf(no(8))).toBe(8);
    expect(hari(no(8).date, no(16).date)).toBeLessThan(28);

    expect(shows.find((s) => s.setlist === 'Ramune no Nomikata').no).toBe(137);
    expect(rangkaian(137, 'usotsuki-na-dachou')).toBe(23);
    const u = denganSet('usotsuki-na-dachou');
    expect(hari(u[22].date, u[23].date)).toBeGreaterThan(3 * 365);
    expect(u[23]).toMatchObject({ no: 294, position: 'Center', partner: 'Marsha, Ella' });
    expect(no(300)).toMatchObject({ partner: 'Fiony, Ella', note: expect.stringContaining('Teater Sementara SBY') });

    const m = denganSet('manazashi-sayonara');
    expect(m[0]).toMatchObject({ no: 309, partner: 'Adel' });
    const indah = m.filter((s) => s.partner === 'Indah');
    expect(indah).toHaveLength(4);
    expect(indah.at(-1).no).toBe(375);
    expect(hari(indah[0].date, indah[3].date) + 1).toBe(9);
    expect(no(400).setlist).toBe('Ramune no Nomikata');
    expect(hari(no(300).date, no(400).date)).toBeGreaterThan(730);
  });
});

describe('garis waktu', () => {
  it('setiap show punya gaya utuh dari item yang ada', () => {
    const ids = new Set(LEMARI_ITEMS.map((i) => i.id));
    for (const s of shows) {
      const g = gayaHari(s);
      for (const id of Object.values(g)) expect(ids.has(id), `${s.no} ${id}`).toBe(true);
      expect(g.dress || g.top).toBeTruthy();
    }
    expect(gayaHari(no(300)).bg).toBe('bg-teater-sementara');
    expect(existsSync('public/minigames/lemari/full/bg_teater-sementara.webp')).toBe(true);
  });
  it('tahunnya berurutan dari 2018', () => {
    const t = tahunan(shows);
    expect(t.map((x) => x.tahun)).toEqual(['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026']);
    expect(t.every((x, i) => !i || x.di > t[i - 1].di)).toBe(true);
  });
  it('mencari kenangan berikutnya, lalu kembali ke awal, sampai habis', () => {
    expect(kenanganBerikut(shows, 0, []).id).toBe('bola-tenis');
    expect(kenanganBerikut(shows, shows.indexOf(no(300)), []).id).toBe('payung');
    expect(kenanganBerikut(shows, shows.length - 1, []).id).toBe('bola-tenis');
    expect(kenanganBerikut(shows, 0, KENANGAN.map((k) => k.id))).toBeNull();
    expect(kenanganBerikut(shows, shows.indexOf(no(8)), KENANGAN.slice(1).map((k) => k.id)).id).toBe('bola-tenis');
  });
});

describe('simpanan', () => {
  beforeEach(() => localStorage.clear());
  it('dibaca lagi, dipotong, dan tahan data rusak', () => {
    tulisKenangan({ dibuka: ['payung', 'asing'], catatan: { 300: 'x'.repeat(300), abc: 'y', 8: ' ' } });
    expect(bacaKenangan()).toEqual({ dibuka: ['payung'], catatan: { 300: 'x'.repeat(CATATAN_MAX) } });
    localStorage.setItem('armeniaca_lemari_kenangan', '{');
    expect(bacaKenangan()).toEqual({ dibuka: [], catatan: {} });
  });
});
