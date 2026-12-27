import { beforeEach, describe, expect, it } from 'vitest';
import { ADEGAN, SESUDAH, SURAT } from '../naskah';
import { adeganWarga, ambilKacamata, ambilLem, bersihkan, bukaAdegan, getAdegan, getTas, kataSesudah, nenekDiRumah, petikAprikot, setTas, simpanTulisan, suratBerikut, tetanggaDiRumah, tutupAdegan, ulangTas } from '../tasPos';
import { BENDA, GAMBAR, MASUK, langkah, lega } from '../rumahNenek';
import * as T from '../rumahTetangga';
import { BERDIRI, ID_TAMU, KOTAK_MEJA, KURSI_PEMAIN, MEJA, TAMU } from '../mejaPanjang';
import { WARGA_KOTA } from '../../peta/walk/titipan';
import { clearanceAt, findPath, halangi } from '../../peta/wargaNav';
import { HOMES } from '../../peta/wargaRoute';
import { CERITA_LANDMARKS, lakukanCerita, tujuanCerita } from '../tempat';
import * as D from '../dapurSelai';
import * as L from '../bengkelLentera';
import { TINGGI } from '../lampion';
import { POHON_BUAH } from '../tempat';
import { terdekat } from '../langkahRuang';
import { ADUK, BENDA_BENGKEL, BENDA_DAPUR, BENDA_NENEK, BENDA_TETANGGA, DENTING, LABEL, PETIK, PETUNJUK, TULIS, AKHIR } from '../naskah';

const main = (id) => {
  expect(bukaAdegan(id)).toBe(true);
  return tutupAdegan(true);
};
const kalimat = (langkah) =>
  langkah.flatMap((l) => (Array.isArray(l) ? [l[1]] : l.sambung || l.aduk || l.lonceng || l.rangkai || l.tulis || l.tirai || l.geser || l.akhir ? [] : l.pilih ? l.pilih.flatMap(([t, lanjut]) => [t, ...kalimat(lanjut)]) : SURAT.find((s) => s.id === l.surat).baris));

describe('Tas Pos', () => {
  beforeEach(() => {
    localStorage.clear();
    ulangTas();
  });

  it('dari stasiun sampai dua surat terkirim', () => {
    expect(adeganWarga('kampung-sapu')).toBeNull();
    main('pembuka');
    expect(suratBerikut().id).toBe('daun');
    expect(adeganWarga('kampung-sapu')).toBe('daun');
    main('daun');
    expect(adeganWarga('kampung-sapu')).toBeNull();
    expect(kataSesudah('kampung-sapu')).toHaveLength(1);
    expect(adeganWarga('kota-bangku')).toBe('kacamata');
    expect(adeganWarga('kota-bangku', true)).toBe('kacamataMalam');
    expect(ambilKacamata()).toBe(false);
    main('kacamata');
    expect(adeganWarga('kota-bangku')).toBe('kacamataLagi');
    expect(ambilKacamata()).toBe(true);
    expect(adeganWarga('kota-bangku')).toBe('bangku');
    main('bangku');
    expect(getTas()).toEqual({ mulai: true, sampai: ['daun', 'bangku'], kacamata: null, lem: null, selai: null, petik: [], label: null, lonceng: null, lentera: null, warna: null, tulisan: '', tamat: false });
    expect(kataSesudah('jual-sate')).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('armeniaca.tasPos'))).toEqual(getTas());
  });

  it('surat kedua boleh diantar lebih dulu, dan adegan yang ditutup tidak mengubah apa pun', () => {
    main('pembuka');
    bukaAdegan('kacamata');
    expect(tutupAdegan(false)).toBeNull();
    expect(getAdegan()).toBeNull();
    expect(getTas().kacamata).toBeNull();
    main('kacamata');
    ambilKacamata();
    main('bangku');
    expect(suratBerikut().id).toBe('daun');
  });

  it('surat sobek: lem dulu, baru disambung; siapa pun dari keduanya bisa ditemui', () => {
    expect(adeganWarga('kampung-obrol-a')).toBeNull();
    main('pembuka');
    for (const id of ['kampung-obrol-a', 'kampung-obrol-b']) expect(adeganWarga(id)).toBe('sobek');
    expect(ambilLem()).toBe(false);
    main('sobek');
    expect(adeganWarga('kampung-obrol-b')).toBe('sobekLagi');
    expect(ambilLem()).toBe(true);
    expect(bersihkan(JSON.parse(localStorage.getItem('armeniaca.tasPos'))).lem).toBe('dibawa');
    main('sebelah');
    expect(getTas()).toEqual({ mulai: true, sampai: ['sebelah'], kacamata: null, lem: null, selai: null, petik: [], label: null, lonceng: null, lentera: null, warna: null, tulisan: '', tamat: false });
    expect(adeganWarga('kampung-obrol-a')).toBeNull();
    expect(kataSesudah('kampung-obrol-a')).toHaveLength(1);
    expect([9, 12, 16, 23].map(tetanggaDiRumah)).toEqual([false, true, false, true]);
  });

  it('selai: tiga pohon berbeda, dimasak di dapurnya, labelnya tersimpan', () => {
    expect(adeganWarga('jual-selai')).toBeNull();
    main('pembuka');
    expect(petikAprikot(0)).toBe(0);
    main('lengket');
    expect(adeganWarga('jual-selai')).toBe('lengketLagi');
    const [a, b, c] = POHON_BUAH.map((p) => p.i);
    expect([a, a, b].map(petikAprikot)).toEqual([1, 0, 2]);
    expect(bersihkan(JSON.parse(localStorage.getItem('armeniaca.tasPos')))).toEqual(getTas());
    expect(petikAprikot(c)).toBe(3);
    expect([adeganWarga('jual-selai'), adeganWarga('jual-selai', true)]).toEqual(['keDapur', 'selai']);
    bukaAdegan('selai');
    expect(tutupAdegan(true, 2)).toBe('selai');
    expect(getTas()).toEqual({ mulai: true, sampai: ['selai'], kacamata: null, lem: null, selai: null, petik: [], label: 2, lonceng: null, lentera: null, warna: null, tulisan: '', tamat: false });
    expect(bersihkan(getTas()).label).toBe(2);
    expect(bersihkan({ mulai: true, sampai: [], label: 1, petik: [1] })).toMatchObject({ label: null, petik: [] });
  });

  it('sumur: mendengarkan lonceng dulu, lalu bercerita; yang sudah pernah ke sana langsung', () => {
    main('pembuka');
    expect(adeganWarga('kota-sumur')).toBe('sumur');
    main('lonceng');
    expect(getTas().lonceng).toBeNull();
    main('sumur');
    expect(adeganWarga('kota-sumur')).toBe('sumurLagi');
    main('lonceng');
    expect(bersihkan(JSON.parse(localStorage.getItem('armeniaca.tasPos'))).lonceng).toBe('dibawa');
    expect(adeganWarga('kota-sumur')).toBe('sumurCerita');
    main('sumurCerita');
    expect(getTas()).toMatchObject({ sampai: ['sumur'], lonceng: null, lentera: null, warna: null, tulisan: '', tamat: false });
    expect([adeganWarga('kota-sumur'), kataSesudah('kota-sumur').length]).toEqual([null, 1]);
    ulangTas();
    main('pembuka');
    main('sumurSudah');
    expect(getTas().sampai).toEqual(['sumur']);
  });

  it('lentera: petunjuk sesudah tiga surat, pintu dibuka, warna kertas tersimpan', () => {
    main('pembuka');
    ['daun', 'bangku'].forEach(main);
    expect(kataSesudah('jual-dango')).toEqual([]);
    main('sebelah');
    expect(kataSesudah('jual-dango')).toHaveLength(1);
    expect(adeganWarga('pembuat-lentera')).toBeNull();
    main('ketuk');
    expect(adeganWarga('pembuat-lentera')).toBe('lentera');
    bukaAdegan('lentera');
    tutupAdegan(true, 3);
    expect(getTas()).toMatchObject({ lentera: null, warna: 3 });
    expect(bersihkan(getTas())).toEqual(getTas());
    expect([kataSesudah('jual-dango').length, kataSesudah('pembuat-lentera').length]).toEqual([0, 1]);
  });

  it('surat ketujuh: baru terbuka sesudah enam sampai, tulisannya dirapikan dan tersimpan', () => {
    const enam = SURAT.slice(0, 6).map((q) => q.id);
    setTas(bersihkan({ mulai: true, sampai: enam.slice(1), warna: 1 }));
    expect(adeganWarga('pembuat-lentera')).toBeNull();
    expect(bersihkan({ mulai: true, sampai: ['kosong', ...enam.slice(1)] }).sampai).not.toContain('kosong');
    setTas(bersihkan({ mulai: true, sampai: enam, warna: 1 }));
    expect(adeganWarga('pembuat-lentera')).toBe('kosong');
    simpanTulisan('  Selamat\n datang.  ');
    bukaAdegan('kosong');
    tutupAdegan(false);
    expect(getTas().sampai).toHaveLength(6);
    expect(getTas().tulisan).toBe('Selamat datang.');
    main('kosong');
    expect(getTas().sampai).toHaveLength(7);
    expect([suratBerikut(), adeganWarga('pembuat-lentera')]).toEqual([null, null]);
    expect(bersihkan(getTas())).toEqual(getTas());
    expect(bersihkan({ mulai: true, tulisan: 'a'.repeat(500) }).tulisan).toHaveLength(110);
    expect(bersihkan({ mulai: true, tulisan: 7 }).tulisan).toBe('');
  });

  it('penutup: baru setelah tujuh surat, ditutup di tengah boleh diulang, tamat tersimpan', () => {
    const semua = SURAT.map((q) => q.id);
    const meja = CERITA_LANDMARKS.find((l) => l.id === 'cerita-meja');
    setTas(bersihkan({ mulai: true, sampai: semua.slice(0, 6), tamat: true }));
    expect([getTas().tamat, meja.mati]).toEqual([false, true]);
    setTas(bersihkan({ mulai: true, sampai: semua, tulisan: 'Halo.' }));
    expect([meja.mati, tujuanCerita().judul]).toEqual([false, 'Ada meja panjang di halaman kampung']);
    lakukanCerita('cerita-meja');
    tutupAdegan(false);
    expect(getTas().tamat).toBe(false);
    main('penutup');
    expect(bersihkan(getTas())).toEqual(getTas());
    expect([getTas().tamat, getTas().tulisan, meja.mati, tujuanCerita()]).toEqual([true, 'Halo.', true, null]);
    // Setiap penerima surat punya kalimat di meja, dan pembicaranya memang ada di sana.
    const bicara = new Set(ADEGAN.penutup.filter(Array.isArray).map(([q]) => q));
    expect([...bicara].sort()).toEqual([...ID_TAMU].map((id) => WARGA_KOTA[id]).sort());
  });

  it('meja panjang: tamu tidak berdempetan, warga memutarinya, semua pintu kampung tetap terjangkau', () => {
    const kursi = [...TAMU, KURSI_PEMAIN, BERDIRI];
    kursi.forEach((p, i) => kursi.slice(i + 1).forEach((q) => expect(Math.hypot(p.u - q.u, p.v - q.v)).toBeGreaterThan(0.36)));
    halangi(KOTAK_MEJA);
    expect(clearanceAt(MEJA.x, MEJA.z)).toBe(0);
    const titik = [...['H0', 'H1', 'H2', 'H3', 'H6', 'H7'].map((h) => HOMES[h].at), [6.72, -6.85], [9.35, -6.85], [6.9, -6.3]];
    for (const [ax, az] of titik)
      for (const [bx, bz] of titik) {
        if (ax === bx && az === bz) continue;
        let [x, z] = [ax, az];
        for (const [nx, nz] of findPath(ax, az, bx, bz)) {
          const n = Math.ceil(Math.hypot(nx - x, nz - z) / 0.05) || 1;
          for (let i = 0; i <= n; i++) expect(clearanceAt(x + ((nx - x) * i) / n, z + ((nz - z) * i) / n), `${ax},${az} > ${bx},${bz}`).toBeGreaterThan(0);
          [x, z] = [nx, nz];
        }
      }
    halangi(null);
    expect(clearanceAt(MEJA.x, MEJA.z)).toBeGreaterThan(0.2);
  });

  it('simpanan rusak dibersihkan, ulang dari awal mengosongkan semuanya', () => {
    for (const v of [null, 3, 'x', [], { mulai: 'ya' }]) expect(bersihkan(v).mulai).toBe(false);
    expect(bersihkan({ mulai: true, sampai: ['daun', 'daun', 'hilang'], kacamata: 'aneh' })).toEqual({ mulai: true, sampai: ['daun'], kacamata: null, lem: null, selai: null, petik: [], label: null, lonceng: null, lentera: null, warna: null, tulisan: '', tamat: false });
    expect(bersihkan({ mulai: true, sampai: ['bangku'], kacamata: 'dibawa' }).kacamata).toBeNull();
    main('pembuka');
    ulangTas();
    expect(getTas().mulai).toBe(false);
    expect(localStorage.getItem('armeniaca.tasPos')).toBeNull();
  });

  it('naskah: semua surat ada, tidak menyebut Eli, tidak ada kalimat terlalu panjang', () => {
    expect(SURAT).toHaveLength(7);
    const semua = [...Object.values(ADEGAN).flatMap(kalimat), ...Object.values(SESUDAH).flatMap((o) => Object.values(o)), ...SURAT.map((s) => s.amplop), ...PETIK, ...LABEL, ...DENTING, ...Object.values(PETUNJUK), TULIS.kosong[1], ...AKHIR, ...TULIS.contoh, TULIS.ket, ...Object.values(ADUK), ...[BENDA_NENEK, BENDA_TETANGGA, BENDA_DAPUR, BENDA_BENGKEL].flatMap((o) => Object.values(o).flatMap((b) => Object.values(b)))];
    for (const k of semua) {
      expect(k).not.toMatch(/\b(Eli|Helisma|JKT48)\b/i);
      expect(k.length).toBeLessThanOrEqual(110);
    }
    expect([nenekDiRumah(8), nenekDiRumah(20), nenekDiRumah(3)]).toEqual([false, true, true]);
  });
});

describe('Ruangan cerita', () => {
  it('lampion bengkel tidak bersentuhan, di atas kepala, dan di bawah langit-langit', () => {
    const { LENTERA, RUANG, PEMBUAT_DI } = L;
    expect(LENTERA.length).toBeGreaterThan(30);
    for (const [i, a] of LENTERA.entries()) {
      expect(Math.abs(a[0]) + a[3]).toBeLessThan(RUANG.x - 0.02);
      expect(a[1] + a[3] * TINGGI[a[4]]).toBeLessThan(RUANG.h - 0.12);
      expect(a[1] - a[3] * (TINGGI[a[4]] + 0.71)).toBeGreaterThan(Math.hypot(a[0] - PEMBUAT_DI.x, a[2] - PEMBUAT_DI.z) < 0.45 ? 1.72 : 1.55);
      for (const b of LENTERA.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThan(a[3] + b[3] + 0.02);
    }
  });
  it.each([
    ['nenek', MASUK, lega, BENDA],
    ['tetangga kosong', T.MASUK, T.kosong.lega, T.BENDA],
    ['tetangga berpenghuni', T.MASUK, T.berpenghuni.lega, T.BENDA.filter((b) => b.id !== 'karpet')],
    ['dapur kosong', D.MASUK, D.kosong.lega, D.BENDA],
    ['bengkel', L.MASUK, L.lega, L.BENDA],
    ['dapur berpenghuni', D.MASUK, D.berpenghuni.lega, D.BENDA],
  ])('pintu masuk lega dan semua benda bisa didatangi: %s', (_, masuk, boleh, benda) => {
    expect(boleh(masuk.x, masuk.z)).toBe(true);
    const s = 0.1;
    const lihat = new Set();
    const antre = [[masuk.x, masuk.z]];
    const dapat = new Set();
    while (antre.length) {
      const [x, z] = antre.pop();
      const k = `${Math.round(x / s)},${Math.round(z / s)}`;
      if (lihat.has(k) || !boleh(x, z)) continue;
      lihat.add(k);
      for (let a = 0; a < 16; a++) {
        const b = terdekat(x, z, (a * Math.PI) / 8, benda);
        if (b) dapat.add(b.id);
      }
      antre.push([x + s, z], [x - s, z], [x, z + s], [x, z - s]);
    }
    expect([...dapat].sort()).toEqual(benda.map((b) => b.id).sort());
  });
  it('langkah tidak pernah berakhir di dalam perabot; bingkai tidak bertumpuk', () => {
    let [x, z] = [MASUK.x, MASUK.z];
    for (let i = 0; i < 4000; i++) {
      const a = i * 0.61 + Math.sin(i * 0.013) * 3;
      [x, z] = langkah(x + Math.cos(a) * 0.09, z + Math.sin(a) * 0.09, x, z);
      expect(lega(x, z)).toBe(true);
    }
    for (const [i, a] of GAMBAR.entries())
      for (const b of GAMBAR.slice(i + 1)) expect(Math.abs(a[0] - b[0]) > (a[2] + b[2]) / 2 + 0.056 || Math.abs(a[1] - b[1]) > (a[3] + b[3]) / 2 + 0.056).toBe(true);
  });
});
