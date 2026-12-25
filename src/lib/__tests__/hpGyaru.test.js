import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { permataBesar } from '../../components/gyaru/hp.js';
import { dataGyaru } from '../hpGyaru.js';
import { showWrapped } from '../wrapped2026.js';

const log = JSON.parse(readFileSync('public/data/eli-show-log.json', 'utf8'));

describe('HP Gyaru Eli', () => {
  it('punya satu permata untuk tiap show, sama dengan hitungan Wrapped', () => {
    const { show, setlist } = dataGyaru(log, []);
    expect(show).toHaveLength(showWrapped(log, []).semua.length);
    for (const [tgl, nomor] of show) {
      expect(tgl).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(setlist[nomor]).toBeTruthy();
    }
  });

  it('bertambah sendiri sesudah show di jadwal lewat', () => {
    const kecil = { asOfDate: '2026-12-08', shows: [{ no: 1, date: '2026-12-08', setlist: 'Dream Bakudan', unitSong: 'A <b>' }] };
    const acara = [{ date: '2026-12-28T12:00:00Z', start_time: '19:00', set_list: 'Dream Bakudan', kind: 'SHOW' }];
    const sebelum = dataGyaru(kecil, acara, Date.parse('2026-12-27T05:00:00Z'));
    const sesudah = dataGyaru(kecil, acara, Date.parse('2026-12-29T05:00:00Z'));
    expect(sebelum.show).toEqual([['2026-12-08', 0, '', 'A b']]);
    expect(sebelum.lagi).toEqual({ tgl: '2026-12-28', setlist: 'Dream Bakudan' });
    expect(sesudah.show).toHaveLength(2);
    expect(sesudah.lagi).toBeNull();
  });

  it('membesarkan permata show pertama dan tiap kelipatan seratus', () => {
    expect(permataBesar(420)).toEqual([1, 100, 200, 300, 400]);
    expect(permataBesar(99)).toEqual([1]);
  });
});
