// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dataWrapped, jamLive, liveWrapped, logTerkini, namaSetlist, sebutanShow, showWrapped } from '../wrapped2026';
import { buildShowRecap } from '../rekap';
import { LIVE_2026, LIVE_SAMPAI, SHOW_CADANGAN } from '../../data/wrapped2026';

const jam = (iso) => Date.parse(`${iso}+07:00`);
const LOG = {
  asOfDate: '2026-11-12',
  shows: [
    { no: 370, date: '2025-12-27', setlist: 'Ramune no Nomikata' },
    { no: 371, date: '2026-01-08', setlist: 'Pertaruhan Cinta' },
    { no: 372, date: '2026-11-08', setlist: 'Dream Bakudan' },
  ],
};
const show = (date, extra = {}) => ({ kind: 'SHOW', date: `${date}T19:00:00+07:00`, start_time: '19:00', title: 'Pertaruhan Cinta', ...extra });

describe('namaSetlist', () => {
  it('memakai nama resmi JKT48, apa pun huruf besarnya', () => {
    expect(namaSetlist('Ramune no Nomikata')).toBe('Cara Meminum Ramune');
    expect(namaSetlist('TE WO TSUNAGINAGARA')).toBe('Sambil Menggandeng Erat Tanganku');
    expect(namaSetlist('Pertaruhan Cinta')).toBe('Pertaruhan Cinta');
    expect(namaSetlist(undefined)).toBe('');
  });

  it('membuang tanda yang bisa menjadi HTML', () => {
    expect(namaSetlist('<img src=x onerror="alert(1)">Ramune')).toBe('img src=x onerror=alert(1)Ramune');
  });
});

describe('showWrapped', () => {
  it('hanya show 2026, dengan nomor dari log', () => {
    const { show: s, lagi } = showWrapped(LOG, [], jam('2026-12-23T12:00:00'));
    expect(s).toEqual([
      { no: 371, tgl: '2026-01-08', setlist: 'Pertaruhan Cinta' },
      { no: 372, tgl: '2026-11-08', setlist: 'Dream Bakudan' },
    ]);
    expect(lagi).toBeNull();
  });

  it('menghitung show dari jadwal sehari setelah tampil, sampai itu jadi show berikutnya', () => {
    const jadwal = [show('2026-12-28'), show('2026-12-03', { set_list: 'Ramune no Nomikata' })];
    const malam = showWrapped(LOG, jadwal, jam('2026-12-28T23:59:00'));
    expect(malam.show.at(-1)).toEqual({ no: 373, tgl: '2026-12-03', setlist: 'Cara Meminum Ramune' });
    expect(malam.lagi).toEqual({ no: 374, tgl: '2026-12-28', jam: '19:00', setlist: 'Pertaruhan Cinta' });
    const besok = showWrapped(LOG, jadwal, jam('2026-12-29T00:01:00'));
    expect(besok.show.at(-1)).toMatchObject({ no: 374, tgl: '2026-12-28' });
    expect(besok.lagi).toBeNull();
  });

  it('melewati yang sudah ada di log, yang bukan show teater, dan tahun lain', () => {
    const jadwal = [show('2026-11-08'), show('2026-11-20', { kind: 'EXCLUSIVE' }), show('2026-11-21', { kind: 'EVENT', is_video_call: true }), show('2027-01-04')];
    const { show: s, lagi } = showWrapped(LOG, jadwal, jam('2027-02-01T12:00:00'));
    expect(s).toHaveLength(2);
    expect(lagi).toBeNull();
  });
});

describe('show Ramadan', () => {
  const specials = [{ id: 'R9', date: '2025-03-08', title: 'Lama' }, { id: 'R1', date: '2026-02-21', title: 'Z vs Alpha' }, { id: 'R2', date: '2026-03-05', title: 'The Challengers' }];

  it('ikut dihitung menurut tanggal, tanpa menggeser nomor show lain', () => {
    const { show: s, lagi } = showWrapped({ ...LOG, specials }, [show('2026-12-28')], jam('2026-12-23T12:00:00'));
    expect(s.map((x) => [x.no, x.setlist])).toEqual([[371, 'Pertaruhan Cinta'], [-1, 'Z vs Alpha'], [-2, 'The Challengers'], [372, 'Dream Bakudan']]);
    expect(lagi.no).toBe(373);
    expect(s.map(sebutanShow)).toEqual(['Show ke-371', 'Show Ramadan', 'Show Ramadan', 'Show ke-372']);
  });
});

describe('Rekap 2026 dan Wrapped', () => {
  const asli = JSON.parse(readFileSync('public/data/eli-show-log.json', 'utf8'));

  it.each(['2026-12-24T12:00:00', '2026-12-28T22:00:00', '2026-12-29T06:00:00'])('jumlah show dan setlistnya sama pada %s', (iso) => {
    const kini = jam(iso);
    const { show: s } = showWrapped(asli, SHOW_CADANGAN, kini);
    const rekap = buildShowRecap(logTerkini(asli, SHOW_CADANGAN, kini), 2026);
    expect(rekap.count).toBe(s.length);
    expect(rekap.perMonth).toEqual(Array.from({ length: 12 }, (_, i) => s.filter((x) => +x.tgl.slice(5, 7) === i + 1).length));
    const resmi = s.filter((x) => x.no > 0);
    expect(rekap.setlists.map((x) => x.setlist).sort()).toEqual([...new Set(resmi.map((x) => x.setlist))].sort());
    expect(rekap.last).toEqual({ no: resmi.at(-1).no, date: resmi.at(-1).tgl, setlist: resmi.at(-1).setlist });
    expect(rekap.asOfDate).toBe(resmi.at(-1).tgl);
  });

  it('log tanpa isi tidak dikarang', () => {
    expect(logTerkini(null, [], jam('2026-12-24T12:00:00')).shows).toEqual([]);
  });
});

describe('jamLive', () => {
  it('membulatkan ke bawah dan melewati yang lamanya tidak tercatat', () => {
    expect(jamLive([{ lama: 50 }, { lama: null }, { lama: 129 }])).toBe(2);
  });
});

describe('liveWrapped', () => {
  const DAFTAR = [['2026-12-21', '14:02', 98], ['2026-12-23', '14:35', 100]]; // yang terakhir selesai 16.15
  const rekap = (mulai, menit) => ({ startedAt: new Date(jam(mulai)).toISOString(), durationSec: menit * 60 });

  it('menambah live yang dimulai sesudah daftar tetapnya habis', () => {
    const { live, tambahan } = liveWrapped(DAFTAR, [rekap('2026-12-25T20:00:00', 61), rekap('2026-12-23T14:35:00', 100), rekap('2026-12-21T14:02:00', 98)]);
    expect(tambahan).toBe(1);
    expect(live).toHaveLength(3);
    expect(live.at(-1)).toEqual({ tgl: '2026-12-25', jam: '20:00', lama: 61 });
  });

  it('menyambung live yang putus kurang dari 30 menit', () => {
    const { live, tambahan } = liveWrapped(DAFTAR, [rekap('2026-12-23T16:30:00', 20), rekap('2026-12-23T18:00:00', 30)]);
    expect(tambahan).toBe(1);
    expect(live.map((x) => x.lama)).toEqual([98, 120, 30]);
    expect(DAFTAR[1][2]).toBe(100); // daftar aslinya tidak ikut berubah
  });

  it('tidak menghitung tahun lain, dan tahan tanpa Rekap Live', () => {
    expect(liveWrapped(DAFTAR, [rekap('2027-01-01T00:30:00', 60)]).live).toHaveLength(2);
    expect(liveWrapped(DAFTAR, null)).toMatchObject({ tambahan: 0 });
  });
});

describe('dataWrapped', () => {
  const isi = { log: LOG, daftarLive: LIVE_2026, liveSampai: LIVE_SAMPAI, liveSumber: 'x', cadangan: SHOW_CADANGAN, obrolan: {} };

  it('memakai cadangan kalau jadwalnya gagal dimuat', () => {
    const d = dataWrapped({ ...isi, events: undefined, kini: jam('2026-12-23T20:00:00') });
    expect(d.show).toHaveLength(5);
    expect(d.lagi).toMatchObject({ tgl: '2026-12-28', setlist: 'Pertaruhan Cinta' });
    expect(d.hariIni).toBe('2026-12-23');
  });

  it('berhenti di 31 Desember', () => {
    expect(dataWrapped({ ...isi, events: [], kini: jam('2027-03-01T08:00:00') }).hariIni).toBe('2026-12-31');
  });

  it('daftar live-nya urut, lengkap, dan sampai tanggal yang ditulis', () => {
    const mulai = LIVE_2026.map(([tgl, j]) => `${tgl} ${j}`);
    expect([...mulai].sort()).toEqual(mulai);
    for (const [tgl, j, lama] of LIVE_2026) {
      expect(`${tgl} ${j}`).toMatch(/^2026-\d\d-\d\d \d\d:\d\d$/);
      expect(lama === null || lama > 0).toBe(true);
    }
    expect(LIVE_2026.at(-1)[0] <= LIVE_SAMPAI).toBe(true);
  });

  it('log show di situs bernomor urut di 2026, dan nomor terakhirnya jumlah semua show', () => {
    const { shows } = JSON.parse(readFileSync('public/data/eli-show-log.json', 'utf8'));
    expect(shows.at(-1).no).toBe(shows.length);
    const no = shows.filter((s) => s.date.startsWith('2026')).map((s) => s.no);
    expect(no).toEqual(no.map((_, i) => no[0] + i));
  });
});
