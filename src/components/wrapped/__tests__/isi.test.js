// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAMBAR } from '../gambar';
import { HARI_PENGUMUMAN, KOPER, KUNCI, LAGU, asalLagu, buatIsi, catatan, judulLagu, lamanya, tonton } from '../isi';
import { TEMPAT } from '../koper';
import DAFTAR from '../../../assets/wrapped/musik/musik.json';
import { ELI_PROJECTS } from '../../../data/eliProfile';
import { LEMARI_SETS } from '../../../data/lemari';
import { LIVE_2026, LIVE_SAMPAI, LIVE_SUMBER, OBROLAN, SHOW_CADANGAN } from '../../../data/wrapped2026';
import { dataWrapped } from '../../../lib/wrapped2026';

const log = JSON.parse(readFileSync('public/data/eli-show-log.json', 'utf8'));
const pada = (iso, extra = {}) =>
  buatIsi(dataWrapped({ log, events: undefined, recaps: [], daftarLive: LIVE_2026, liveSampai: LIVE_SAMPAI, liveSumber: LIVE_SUMBER, cadangan: SHOW_CADANGAN, obrolan: OBROLAN, kini: Date.parse(`${iso}+07:00`), ...extra }));
const bagian = (isi, kunci) => isi.babak.find((b) => b[kunci]);

describe('buatIsi', () => {
  it('semua hitungan show sama di setiap bagian', () => {
    const isi = pada('2026-12-23T20:00:00');
    const n = isi.show.length;
    expect(isi.perBulan.flat()).toHaveLength(n);
    expect(isi.total).toBe(n + (isi.lagi ? 1 : 0));
    expect(isi.babak[0].kecil).toEqual([String(n), 'show']);
    expect(bagian(isi, 'hitungMaju').h).toBe(`${n} kali naik panggung teater`);
    expect(isi.angkaKartu[0][0]).toBe(String(n));
    expect(isi.peringkat.reduce((a, p) => a + p[1], 0)).toBe(n); // semua setlist tahun ini punya warna
  });

  it('berubah sendiri setelah show 28 Desember lewat', () => {
    const [sebelum, sesudah] = [pada('2026-12-28T22:00:00'), pada('2026-12-29T06:00:00')];
    expect(sebelum.lagi.tgl).toBe('2026-12-28');
    expect(bagian(sebelum, 'hitungMaju').t).toContain('28 Desember');
    expect(sebelum.cerita[11].judul).toBe('Desember belum selesai');
    expect(sesudah.show).toHaveLength(sebelum.show.length + 1);
    expect(sesudah.lagi).toBeNull();
    expect(bagian(sesudah, 'hitungMaju').t).not.toContain('bening');
    expect(sesudah.cerita[11].momen.at(-1)).toEqual([28, 'Pertaruhan Cinta, show terakhir tahun ini']);
    expect(bagian(sesudah, 'kartu').t).not.toContain('belum terhitung');
  });

  it('live: satu yang emas, dan yang hitam hanya jam sahur di bulan Ramadan', () => {
    const { live, babak } = pada('2026-12-23T20:00:00');
    expect(live.filter((x) => x.emas)).toEqual([expect.objectContaining({ tgl: '2026-01-27', lama: 442 })]);
    const hitam = live.filter((x) => x.hitam);
    expect(hitam).toHaveLength(11);
    expect(hitam.every((x) => x.tgl > '2026-02-18' && x.tgl < '2026-03-21' && x.jam < '05:00')).toBe(true);
    const b = babak.find((x) => x.mutiara);
    expect(b.h).toBe(`Eli live ${live.length} kali`);
    expect(b.t).toContain('223 jam lebih');
    expect(b.t).toContain('7 jam 22 menit');
  });

  it('menyebut Rekap Live hanya kalau ada live dari sana', () => {
    expect(bagian(pada('2026-12-23T20:00:00'), 'mutiara').kredit).not.toContain('Rekap Live');
    const baru = pada('2026-12-26T20:00:00', { recaps: [{ startedAt: '2026-12-25T13:00:00Z', durationSec: 3600 }] });
    expect(bagian(baru, 'mutiara').kredit).toContain('[Rekap Live](/rekap-live) sampai 25 Desember');
    expect(baru.live).toHaveLength(LIVE_2026.length + 1);
  });

  it('setiap foto dan stiker yang dipakai ada gambarnya', () => {
    const { babak, cerita } = pada('2026-12-23T20:00:00');
    for (const b of babak) {
      if (b.f) expect(GAMBAR.foto[b.f]?.g).toBeTruthy();
      if (b.duyung) expect([GAMBAR.duyung[b.duyung]?.g, GAMBAR.rata[b.duyung]?.g].every(Boolean)).toBe(true);
    }
    cerita.forEach((c, i) => expect(!!GAMBAR.bulan[KUNCI[i]]).toBe(!!c.foto));
    const nama = TEMPAT.map(([n]) => n).sort();
    expect(Object.keys(KOPER).sort()).toEqual(nama);
    expect(Object.keys(GAMBAR.stiker).sort()).toEqual(nama);
    for (const n of nama) expect(GAMBAR.stiker[n].g).toBeTruthy();
  });

  it('lagu REVOICE sama dengan yang di Profil', () => {
    const episode = ELI_PROJECTS.find((p) => p.id === 'revoice').episodes.filter((e) => e.date.startsWith('2026'));
    expect(LAGU.filter((l) => l.video).map((l) => [judulLagu(l), l.tgl, tonton(l)])).toEqual(
      [...episode].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.song, e.date, e.url]),
    );
  });

  it('sembilan lagu untuk tombol 1 sampai 9, urut tanggal, masing-masing dengan satu sumber yang ditulis', () => {
    expect(LAGU).toHaveLength(9);
    expect(LAGU.map((l) => l.tgl)).toEqual(LAGU.map((l) => l.tgl).sort());
    for (const l of LAGU) {
      expect([l.cuplikan, l.lagu, l.video].filter(Boolean)).toHaveLength(1);
      expect(asalLagu(l)).toMatch(/\[.+\]\((https:\/\/|\/)/);
      if (l.lagu) expect(existsSync(`public${decodeURI(l.lagu)}`)).toBe(true);
    }
  });

  it('cuplikan Apple Music sama dengan yang di Lemari Eli', () => {
    const lemari = LEMARI_SETS.map((s) => s.listen).filter((x) => x?.preview);
    for (const x of lemari) {
      const l = LAGU.find((y) => judulLagu(y) === x.title);
      if (l) expect([l.cuplikan, l.tautan, l.rilis]).toEqual([x.preview, x.link, x.year]);
    }
    expect(LAGU.filter((l) => l.cuplikan && !lemari.some((x) => x.title === judulLagu(l))).map(judulLagu)).toEqual(['Ayo Senyumlah']);
  });

  it('setiap bagian punya musiknya sendiri, dan berkasnya ada', () => {
    const musik = pada('2026-12-23T20:00:00').babak.map((b) => b.musik);
    expect(new Set(musik).size).toBe(musik.length);
    expect(Object.keys(DAFTAR).sort()).toEqual([...musik].sort());
    for (const n of musik) expect(existsSync(`src/assets/wrapped/musik/${n}.mp3`)).toBe(true);
  });

  it('hari pengumuman ada di daftar show, dengan catatannya', () => {
    const x = pada('2026-12-23T20:00:00').show.find((s) => s.tgl === HARI_PENGUMUMAN);
    expect(catatan(x)).toBe('Hari Eli mengumumkan kelulusan');
    expect(catatan({ tgl: '2026-05-21' })).toBe('');
  });
});

describe('lamanya', () => {
  it('menulis lama live', () => {
    expect([442, 60, 45, 0, null].map(lamanya)).toEqual(['7 jam 22 menit', '1 jam', '45 menit', '0 menit', 'Lamanya tidak tercatat']);
  });
});
