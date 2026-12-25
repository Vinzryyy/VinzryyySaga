// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAMBAR } from '../gambar';
import { FOTO_GELEMBUNG, HARI_PENGUMUMAN, KOPER, KUNCI, LAGU, asalLagu, buatIsi, catatan, ketKota, ketRuas, lamanya } from '../isi';
import { TEMPAT } from '../koper';
import DAFTAR from '../../../assets/wrapped/musik/musik.json';
import { ELI_PROJECTS, ELI_TIMELINE } from '../../../data/eliProfile';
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
    const ramadan = isi.show.filter((s) => s.no < 0);
    expect(ramadan.map((s) => s.tgl)).toEqual(['2026-02-21', '2026-02-22', '2026-02-28', '2026-03-05']);
    expect(isi.peringkat.reduce((a, p) => a + p[1], 0)).toBe(n - ramadan.length); // semua setlist tahun ini punya warna
    expect([n, isi.total]).toEqual([54, 55]);
    expect(bagian(isi, 'hitungMaju').t).toContain('termasuk 4 show Ramadan');
    expect(isi.ajakan).toMatch(new RegExp(`^${n} show teater, ${isi.live.length} live, .* ${isi.semua.length} sisik`));
  });

  it('tiap bagian ringkas: paling banyak tiga kalimat pendek', () => {
    const kalimat = (t) => t.replace(/<[^>]+>/g, '').replace(/\]\([^)]+\)/g, '').split(/(?<=[.!?])\s+(?=[A-Z“])/);
    for (const { t, h } of pada('2026-12-23T20:00:00').babak) {
      if (!t) continue;
      expect(kalimat(t).length, h).toBeLessThanOrEqual(3);
      expect(t.replace(/<span class="tetikus">.*?<\/span>/, '').replace(/<[^>]+>/g, '').replace(/\]\([^)]+\)/g, '').length, h).toBeLessThanOrEqual(150);
    }
  });

  it('laut: jumlah kilometernya jumlah semua perpindahan kotanya, dan petanya ada gambarnya', () => {
    const isi = pada('2026-12-24T20:00:00');
    const b = bagian(isi, 'samudra');
    expect(isi.babak.indexOf(b)).toBe(isi.babak.findIndex((x) => x.kota) + 1); // tepat sesudah show di luar kota
    expect(b.h).toBe(`Kalau berenang, ${isi.perjalanan.ruas.reduce((a, r) => a + r.km, 0).toLocaleString('id-ID')} km`);
    expect(b.t).toContain('jarak lurus');
    expect(b.t).toContain(`${isi.perjalanan.terjauh.km.toLocaleString('id-ID')} km dari Jakarta`);
    expect(b.kredit).toContain('[Rekap 2026](/rekap-2026)');
    expect(isi.angkaKartu[3]).toEqual(['8', ['kota, 9.174 km', 'kalau berenang']]);
    expect(Object.values(GAMBAR.peta).filter(Boolean)).toHaveLength(4);
    const nama = Object.fromEntries(isi.perjalanan.kota.map((k) => [k.id, k.nama]));
    expect(ketRuas(isi.perjalanan.ruas[0], nama)).toEqual(['Jakarta ke Belitung', '26 April, Spectaphoria']);
    expect(ketRuas(isi.perjalanan.ruas[1], nama)).toEqual(['Belitung ke Jakarta', '10 Mei, kembali ke teater']);
    expect(ketKota(isi.perjalanan.kota[0])).toEqual(['48 show teater, 14 acara lain']);
    expect(ketKota(isi.perjalanan.kota.find((k) => k.id === 'manado'))).toEqual(['2.179 km dari Jakarta', '14 November, mini tour Ayo Senyumlah']);
  });

  it('berubah sendiri setelah show 28 Desember lewat', () => {
    const [sebelum, sesudah] = [pada('2026-12-28T22:00:00'), pada('2026-12-29T06:00:00')];
    expect(sebelum.lagi.tgl).toBe('2026-12-28');
    expect(bagian(sebelum, 'ekor').t).toContain('yang pucat menunggu 28 Desember');
    expect(bagian(sebelum, 'kartu').t).toContain('28 Desember');
    expect(sebelum.cerita[11].judul).toBe('Desember belum selesai');
    expect(sesudah.show).toHaveLength(sebelum.show.length + 1);
    expect(sesudah.lagi).toBeNull();
    expect(bagian(sesudah, 'ekor').t).not.toContain('pucat');
    expect(sesudah.cerita[11].momen.at(-1)).toEqual([28, 'Pertaruhan Cinta, show terakhir tahun ini']);
    expect(bagian(sesudah, 'kartu').t).toBe('Terima kasih sudah melihat sampai akhir.');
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

  it('foto gelembungnya mulai dari yang di beranda, dan semuanya ada gambar, tanggal, dan uraiannya', () => {
    const punya = { ...GAMBAR.duyung, ...GAMBAR.gelembung };
    expect(FOTO_GELEMBUNG[0].n).toBe('laut');
    expect(new Set(FOTO_GELEMBUNG.map((f) => f.n)).size).toBe(FOTO_GELEMBUNG.length);
    expect(FOTO_GELEMBUNG.map((f) => f.n).sort()).toEqual(['laut', ...Object.keys(GAMBAR.gelembung)].sort());
    for (const { n, muka, ket, lihat } of FOTO_GELEMBUNG) {
      expect(punya[n], n).toBeTruthy();
      expect(muka.every((x) => x > 0 && x < 1), n).toBe(true);
      expect(ket, n).toMatch(/(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)$/);
      expect(lihat, n).toMatch(/^Eli .+\.$/);
    }
  });

  it('lagunya hanya Ayo Senyumlah dan yang dinyanyikan Eli di REVOICE, sama dengan yang di Profil', () => {
    const revoice = ELI_PROJECTS.find((p) => p.id === 'revoice');
    const episode = revoice.episodes.filter((e) => e.date.startsWith('2026')).sort((a, b) => a.date.localeCompare(b.date));
    expect(LAGU.map((l) => l.judul)).toEqual(['Ayo Senyumlah', ...episode.map((e) => e.song)]);
    expect(LAGU.slice(1).map((l) => [l.tgl, `https://www.youtube.com/watch?v=${l.video}`])).toEqual(episode.map((e) => [e.date, e.url]));
    expect(LAGU.at(-1).angka).toBe(String(revoice.eliCount));
  });

  it('tiap pencapaian punya cuplikan pendek dari sumber resmi, dan sumbernya ditulis', () => {
    for (const l of LAGU) {
      expect([l.angka, l.satuan, l.capai, l.cerita].every(Boolean)).toBe(true);
      if (l.video) {
        expect(l.dari).toBeGreaterThanOrEqual(0);
        expect(l.sampai - l.dari).toBeGreaterThan(20);
        expect(l.sampai - l.dari).toBeLessThan(40);
        expect(asalLagu(l)).toContain(`](https://www.youtube.com/watch?v=${l.video})`);
      } else {
        expect(l.cuplikan).toMatch(/^https:\/\/audio-ssl\.itunes\.apple\.com\//);
        expect(asalLagu(l)).toContain(`[Apple Music](${l.tautan})`);
      }
    }
  });

  it('angkanya sama dengan data situs', () => {
    const { show } = pada('2026-12-23T20:00:00');
    expect(show.find((s) => s.no === 400)).toMatchObject({ tgl: '2026-07-24', setlist: 'Cara Meminum Ramune' });
    expect(ELI_TIMELINE.find((p) => p.id === 'ayo-senyumlah-mv').body).toMatch(/ke-28 .*Manado/);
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
