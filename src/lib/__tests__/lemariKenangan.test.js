import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { LEMARI_ITEMS, LEMARI_SETS } from '../../data/lemari';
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
  it('fakta kostum lainnya cocok dengan catatan show', () => {
    const ke = (set, n) => denganSet(set).findIndex((s) => s.no === n) + 1;
    const center = (set) => denganSet(set).find((s) => s.position === 'Center')?.no;

    const x = denganSet('manatsu');
    expect(x[0].no).toBe(160);
    expect(hari(x[0].date, x.at(-1).date)).toBeGreaterThan(4 * 365.25);
    expect(center('manatsu')).toBe(230);
    expect(ke('manatsu', 230)).toBe(24);
    expect(no(230).partner).toBe('Kathrina, Lyn, Callie');
    expect(x.at(-1).no).toBe(338);
    expect(x).toHaveLength(45);
    expect(x.slice(-4).every((s) => s.position === 'Center')).toBe(true);

    expect(denganSet('rkj')[0]).toMatchObject({ no: 188, partner: 'Sisca, Oniel' });
    expect(center('rkj')).toBe(306);
    expect(ke('rkj', 306)).toBe(28);
    expect(no(306).partner).toBe('Daisy, Greesel');
    expect(no(344)).toMatchObject({ note: '#EliNoDoubutsuen', date: '2025-06-22' });
    expect(hari('2025-06-15', no(344).date)).toBe(7);

    const n = denganSet('ntmu-isshou');
    expect(n[0]).toMatchObject({ no: 241, note: '#RamuneRefilled' });
    expect(no(257)).toMatchObject({ note: '#Eli23Journey', partner: 'Muthe, Lia, Indira, Adel' });
    expect(hari('2023-06-15', no(257).date)).toBe(2);
    expect(n).toHaveLength(19);
    expect(n.at(-1)).toMatchObject({ no: 291, position: 'Center', partner: 'Adel, Greesel, Indah, Lia' });

    const a = denganSet('ame-no-pianist');
    expect(a[0]).toMatchObject({ no: 325, partner: 'Marsha, Raisha' });
    expect(ke('ame-no-pianist', 357)).toBe(10);
    expect(no(357).date < '2025-10-01' && a[0].date === '2025-02-01').toBe(true);
    expect(no(383)).toMatchObject({ partner: 'Marsha, Lyn', note: 'Shonichi sebagai member team dream' });

    const c = denganSet('sahabat-atau-cinta');
    expect(c[0]).toMatchObject({ no: 360, partner: 'Kathrina', note: 'Shonichi Eli Pertaruhan Cinta' });
    expect(c.find((s) => s.partner === 'Christy').no).toBe(370);
    expect(shows.filter((s) => s.date.startsWith('2025')).at(-1).no).toBe(370);
    expect(no(390).date).toBe('2026-06-21');
    expect(LEMARI_SETS.find((s) => s.id === 'sahabat-atau-cinta').moment.text).toContain('bersama Christy, termasuk di show ulang tahunnya sendiri pada 21 Juni 2026');

    // Batch kedua: lagu, kali pertama, terakhir, dan berapa kali.
    for (const [set, awal, akhir, kali] of [['junjou-shugi', 19, 49, 10], ['ai-no-iro', 62, 136, 74], ['himawari', 99, 99, 1], ['blue-rose', 164, 235, 8], ['onna-no-ko', 175, 219, 12], ['kareha', 282, 321, 9]]) {
      const x = denganSet(set);
      expect([x[0].no, x.at(-1).no, x.length], set).toEqual([awal, akhir, kali]);
    }
    expect(shows.find((s) => s.setlist === 'Pajama Drive').no).toBe(19);
    expect(rangkaian(62, 'ai-no-iro')).toBe(37);
    expect(setHari(no(100)).id).toBe('ai-no-iro');
    expect(no(99).date).toBe(no(100).date);
    const kali = {};
    for (const s of shows) if (s.unitSong) kali[s.unitSong] = (kali[s.unitSong] || 0) + 1;
    expect(Math.max(...Object.values(kali))).toBe(kali['Ai no Iro']);
    expect([no(19).date, no(49).date, no(62).date, no(99).date, no(136).date]).toEqual(['2019-03-23', '2019-07-07', '2019-08-07', '2019-12-15', '2020-11-13']);
    expect([no(164).date, no(235).date, no(175).date, no(219).date]).toEqual(['2021-03-27', '2022-10-21', '2021-05-29', '2022-01-28']);
    expect(no(235).partner).toBe('Feni, Gracia, Lulu');
    expect(no(219).partner).toBe('Muthe, Flora, Lulu, Freya');
    const solo = denganSet('kareha');
    expect(solo.every((s) => s.position === 'Solo' && s.date.startsWith('2024'))).toBe(true);
    expect([solo[0].date, solo.at(-1).date]).toEqual(['2024-02-11', '2024-12-21']);

    expect(denganSet('kinjirareta').map((s) => s.no)).toEqual([384]);
    expect(no(384)).toMatchObject({ partner: 'Greesel', setlist: 'Dream Bakudan', note: 'Shonichi Setlist' });
  });
  it('setiap Set Panggung punya kenangan', () => {
    for (const s of LEMARI_SETS) expect(KENANGAN.some((k) => k.set === s.id), s.id).toBe(true);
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
    expect(kenanganBerikut(shows, shows.indexOf(no(300)), []).id).toBe('kunci');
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
