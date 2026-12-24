/** Tiga cerita terakhir: Langit Biru, Mimpi, dan Terminal Senja. */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PENARI_MIMPI, WARGA_PULAU, kataKini } from '../daftarWargaPulau';
import * as L from '../jejakLangit';
import * as M from '../jejakMimpi';
import * as S from '../jejakSenja';
import { LANDMARKS, LINIMASA, linimasaSdf, linimasaStand, railDist, setLinimasaActive, stationUnder } from '../layout';
import { tamanPulau } from '../letakTaman';
import { MURID_MIMPI, catatBekas, lupakanBekas, tujuanMurid } from '../muridMimpi';
import { TARI_MIMPI } from '../tariMimpi';

const jarak = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pergi = (J, set, sampai, id) => {
  const T = J.find((l) => l.id === id);
  set({ teks: null });
  return sampai(T.x, T.z)?.id;
};

beforeEach(() => {
  setLinimasaActive(true);
  L.resetLangit();
  M.resetMimpi();
  S.resetSenja();
  L.api.k = 1;
});
afterEach(() => setLinimasaActive(false));

describe('cerita tiga pulau terakhir', () => {
  it('Langit Biru: api dijaga, menara dinaiki, perahu menjawab', () => {
    const ke = (id) => pergi(L.LANGKAH_LANGIT, L.setLangit, L.sampaiLangit, id);
    for (const id of ['tiba', 'api']) expect(ke(id)).toBe(id);
    expect(L.bawaApi()).toBe(true);
    for (let i = 0; i < 40; i++) L.rawatApi(0.1, 2.4, 1); // berlari melawan angin
    expect(L.api.k).toBeLessThan(L.API_CUKUP);
    expect(L.api.k).toBeGreaterThanOrEqual(L.API_KECIL - 1e-6); // tidak pernah padam
    expect(ke('pulang')).toBeUndefined();
    for (let i = 0; i < 20; i++) L.rawatApi(0.1, 0, 0); // berhenti dua detik
    for (const id of ['pulang', 'searah', 'tigaratus', 'peringkat']) expect(ke(id)).toBe(id);
    expect(L.bolehNaik()).toBe(false);
    expect(ke('mercusuar')).toBe('mercusuar');
    expect(L.bolehNaik()).toBe(true);
    expect(ke('puncak')).toBeUndefined();
    L.setLangit({ naik: true });
    expect(ke('puncak')).toBe('puncak');
    expect(L.malamLangit()).toBe(true);
    expect(L.bawaApi()).toBe(false);
    expect(ke('jawab')).toBeUndefined();
    L.setLangit({ perahu: L.JUMLAH_PERAHU });
    expect(ke('jawab')).toBe('jawab');
    expect(ke('lanjut')).toBeUndefined(); // masih di atas
    L.setLangit({ naik: false });
    expect(ke('lanjut')).toBe('lanjut');
  });

  it('Mimpi: murid dijemput, diberi contoh tiga kali, lalu menari', () => {
    const ke = (id) => pergi(M.LANGKAH_MIMPI, M.setMimpi, M.sampaiMimpi, id);
    expect(ke('tiba')).toBe('tiba');
    expect(M.tempatMurid()).toBe('bangku');
    for (const id of ['kenal', 'tim', 'dream']) expect(ke(id)).toBe(id);
    expect(M.tempatMurid()).toBe('ikut');
    expect(ke('latihan')).toBe('latihan');
    expect(M.tempatMurid()).toBe('lantai');
    expect(ke('panggung')).toBeUndefined();
    M.setMimpi({ fase: 'contoh' });
    expect([M.contohkan(0), M.contohkan(0), M.contohkan(null), M.contohkan(1), M.contohkan(3), M.contohkan(0)]).toEqual(['catat', null, null, 'catat', 'catat', 'penuh']);
    expect(M.getMimpi()).toMatchObject({ fase: 'tiru', pola: [0, 1, 3, 0] });
    M.setMimpi({ babak: M.BABAK_MIMPI, fase: 'diam' });
    expect(ke('panggung')).toBe('panggung');
    expect(M.tempatMurid()).toBe('panggung');
    expect(ke('menari')).toBe('menari');
    expect(M.senjaMimpi()).toBe(true);
    expect(M.tempatMurid()).toBe('menari');
    expect(ke('lanjut')).toBe('lanjut');
    for (const i of [0, 1, 2, 3]) expect(M.ubinMimpiDi(...M.pusatUbinMimpi(i))).toBe(i);
  });

  it('murid menapaki bekas langkah pengunjung', () => {
    M.setMimpi({ at: 2 });
    lupakanBekas();
    for (let i = 0; i < 40; i++) catatBekas(-33 - i * 0.15, 8);
    const t = [0, 1, 2].map((i) => tujuanMurid(i));
    expect(t.map((q) => q.z)).toEqual([8, 8, 8]);
    expect(t[0].x).toBeLessThan(t[1].x);
    expect(t[1].x).toBeLessThan(t[2].x);
    expect(t[0].x - (-33 - 39 * 0.15)).toBeGreaterThan(0.7);
    lupakanBekas();
  });

  it('Senja: lentera dilepas dulu, semua pulau menyala, papannya tetap kosong', () => {
    const ke = (id) => pergi(S.LANGKAH_SENJA, S.setSenja, S.sampaiSenja, id);
    for (const id of ['tiba', 'umum', 'ujung']) expect(ke(id)).toBe(id);
    expect(S.bolehLepas()).toBe(true);
    expect(ke('lepas')).toBeUndefined();
    S.setSenja({ lepas: true });
    expect(S.bolehLepas()).toBe(false);
    expect(ke('lepas')).toBe('lepas');
    expect(ke('menyala')).toBeUndefined();
    S.setSenja({ pulau: S.NYALA_PULAU.length });
    expect(ke('menyala')).toBe('menyala');
    expect(S.tamatSenja()).toBe(false);
    expect(ke('papan')).toBe('papan');
    expect(S.tamatSenja()).toBe(true);
  });

  it('tanggalnya ada di data', () => {
    const isi = ['src/data/eliProfile.js', 'src/components/taman/peta/linimasa/konser.js', 'src/components/taman/peta/linimasa/layout.js'].map((f) => readFileSync(f, 'utf8')).join();
    const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const semua = [...L.LANGKAH_LANGIT, ...M.LANGKAH_MIMPI, ...S.LANGKAH_SENJA].map((l) => l.judul?.match(/^(\d+) (\w+) (\d{4})$/)).filter(Boolean);
    expect(semua.length).toBe(10);
    for (const [penuh, h, b, t] of semua) {
      const iso = `${t}-${String(BULAN.indexOf(b) + 1).padStart(2, '0')}-${h.padStart(2, '0')}`;
      expect([iso, penuh, `${h} ${b.slice(0, 3)} ${t}`].some((v) => isi.includes(v)), penuh).toBe(true);
    }
  });

  it('jejak dan perhentiannya di darat, di luar rel', () => {
    for (const [n, daftar] of [['langit', L.telapakLangit()], ['mimpi', M.telapakMimpi()], ['senja', S.telapakSenja()]]) {
      expect(daftar.length, n).toBeGreaterThan(10);
      for (const [x, , z] of daftar) {
        const di = `${n} ${x.toFixed(2)},${z.toFixed(2)}`;
        expect(linimasaStand(x, z), di).toBe(true);
        expect(railDist(x, z), di).toBeGreaterThan(0.6);
        for (const q of LINIMASA.moments) expect(jarak([q.x, q.z], [x, z]), `${di} ~ ${q.id}`).toBeGreaterThan(0.3);
      }
    }
  });

  it('perahu di laut, tiang dan penari di tempat yang bebas', () => {
    for (const [x, z] of L.PERAHU) expect(linimasaSdf(x, z), `${x},${z}`).toBeGreaterThan(1.4);
    expect(L.PERAHU).toHaveLength(L.JUMLAH_PERAHU);
    for (const [x, z, id] of L.TIANG_API) {
      expect(L.LANGKAH_LANGIT.some((l) => l.id === id)).toBe(true);
      expect(railDist(x, z), id).toBeGreaterThan(1);
      expect(stationUnder(x, z, 0.1), id).toBe(null);
      for (const q of [...LINIMASA.moments, ...LANDMARKS]) expect(jarak([q.x, q.z], [x, z]), `${id} ~ ${q.id}`).toBeGreaterThan(0.4);
      for (const w of WARGA_PULAU) expect(jarak(w.di, [x, z]), `${id} ~ ${w.id}`).toBeGreaterThan(0.35);
    }
    const kain = [...PENARI_MIMPI.map((w) => w.di), ...M.LETAK_MURID.menari, ...WARGA_PULAU.filter((w) => w.regu === 'kain').map((w) => w.di)];
    kain.forEach((a, i) => kain.slice(i + 1).forEach((b) => expect(jarak(a, b)).toBeGreaterThan(0.45)));
    for (const [x, z] of [...kain, ...M.LETAK_MURID.lantai, ...M.LETAK_MURID.panggung]) {
      expect(linimasaStand(x, z), `${x},${z}`).toBe(true);
      expect(railDist(x, z)).toBeGreaterThan(0.9);
    }
    const lihat = M.LANGKAH_MIMPI.find((l) => l.id === 'menari');
    expect(Math.min(...kain.map((p) => jarak(p, [lihat.x, lihat.z])))).toBeGreaterThan(0.5);
    for (const [n, list] of Object.entries(tamanPulau('mimpi'))) for (const p of list) expect(jarak([p[0], p[2]], [M.LANTAI_MIMPI.x, M.LANTAI_MIMPI.z]), n).toBeGreaterThan(1);
    expect(TARI_MIMPI).toBeTruthy();
  });

  it('kalimat warga mengikuti cerita, tanpa nama grup atau orang', () => {
    const jaga = WARGA_PULAU.find((w) => w.id === 'langit-mercu');
    expect(kataKini(jaga, () => false)).toBe(jaga.kata);
    expect(kataKini(jaga, (c, id) => c === 'langit' && id !== 'jawab')).toBe(jaga.bab[1][1]);
    const ID = { langit: L.LANGKAH_LANGIT, mimpi: M.LANGKAH_MIMPI, senja: S.LANGKAH_SENJA };
    const orang = [...WARGA_PULAU, ...PENARI_MIMPI, ...MURID_MIMPI];
    for (const w of orang) for (const [id] of w.bab ?? []) expect(ID[w.cerita].some((l) => l.id === id), `${w.id} ${id}`).toBe(true);
    const isi = [...Object.values(ID).flat().map((l) => l.teks), ...orang.flatMap((w) => [...w.kata, ...(w.bab ?? []).flatMap((b) => b[1])])].join(' ');
    expect(isi).not.toMatch(/JKT48|Helisma|\bEli\b/i);
    expect(Object.values(ID).flat().map((l) => l.teks).join(' ')).not.toMatch(/["“”]/);
  });
});
