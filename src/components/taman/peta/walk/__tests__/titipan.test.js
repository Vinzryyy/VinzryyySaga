import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VILLAGER_DEFS, tambahanHp } from '../../TownVillagers';
import { clearanceAt } from '../../wargaNav';
import { hujanPada } from '../../cuaca';
import { ISLAND_FLAT_R, islandWalkLimit } from '../../PetaIsland';
import { setBandungReady } from '../../linimasa/bandung';
import { PEJALAN, RINGAN, WARGA } from '../../linimasa/daftarWarga';
import { linimasaStand, setLinimasaActive } from '../../linimasa/layout';
import { BANGKU } from '../bangku';
import { KEJUTAN, getJelajah, setJelajah } from '../jelajah';
import { suaraDi } from '../SuaraTempat';
import { bandungToWorld } from '../../linimasa/bandung';
import { KABAR, LAYANG_JATUH, KIPAS_JATUH, TITIPAN, WARGA_TITIPAN, WARGA_KOTA, getTitipan, obrolan, pungut, semuaKalimat, setTitipan, tujuanTitipan } from '../titipan';

beforeEach(() => {
  setLinimasaActive(true);
  setBandungReady(true);
  setTitipan({});
  setJelajah({ ketemu: new Set() });
});
afterEach(() => {
  setBandungReady(false);
  setLinimasaActive(false);
});
const ada = new Set([...WARGA.map((w) => w.id), ...PEJALAN.map((w) => w.id), ...Object.keys(WARGA_KOTA)]);

describe('kabar antarwarga', () => {
  it('setiap kejutan punya satu warga yang tahu, dan warganya ada', () => {
    expect(Object.keys(KABAR).sort()).toEqual(KEJUTAN.map((k) => k.id).sort());
    for (const K of Object.values(KABAR)) expect(ada.has(K.dari), K.dari).toBe(true);
    expect(new Set(Object.values(KABAR).map((k) => k.dari)).size).toBe(KEJUTAN.length);
    expect(VILLAGER_DEFS.map((v) => v.id)).toEqual(Object.keys(WARGA_KOTA));
  });
  it('kalimatnya berganti setelah kejutannya ditemukan', () => {
    expect(obrolan('kota-sumur', ['x'])).toEqual(['x', KABAR.lonceng.belum]);
    setJelajah({ ketemu: new Set(['lonceng']) });
    expect(obrolan('kota-sumur', ['x'])).toEqual([KABAR.lonceng.sudah, 'x']);
  });
  it('tidak ada yang bercerita tentang Eli', () => {
    const k = semuaKalimat(VILLAGER_DEFS.map((v) => [v.id, [v.kata]]));
    for (const [id, , t] of k) expect(t, id).not.toMatch(/\b(eli|helisma)\b/i);
  });
});

describe('titipan', () => {
  it('pemberi dan penerima ada, juga di HP', () => {
    const hp = new Set([...RINGAN, ...VILLAGER_DEFS.slice(0, 6).map((v) => v.id), ...WARGA_TITIPAN]);
    for (const T of TITIPAN) {
      expect(hp.has(T.dari), T.dari).toBe(true);
      expect(hp.has(T.ke), T.ke).toBe(true);
    }
  });
  it('batagor: diminta, diingatkan, diterima, lalu tidak diminta lagi', () => {
    const T = TITIPAN[0];
    expect(obrolan(T.dari, ['a'])).toEqual(['a', ...T.minta]);
    expect(obrolan(T.dari, ['a'])).toEqual(T.ingat);
    expect(tujuanTitipan(12).nama).toBe(T.nama);
    expect(tujuanTitipan(23)).toBe(null);
    expect(obrolan(T.ke, ['b'])).toEqual(T.terima);
    expect(getTitipan().batagor).toBe('selesai');
    expect(tujuanTitipan(12)).toBe(null);
    expect(obrolan(T.dari, ['a'])).toEqual([...T.sesudahDari, 'a']);
    expect(obrolan(T.ke, ['b'])).toEqual([...T.sesudahKe, 'b']);
  });
  it('layangan: harus ditemukan dulu di pantai', () => {
    const T = TITIPAN[2];
    obrolan('layangan', ['a']);
    expect(obrolan('layangan', ['a'])).toEqual(T.ingat);
    expect(tujuanTitipan(12)).toMatchObject(LAYANG_JATUH);
    pungut('layangan');
    expect(obrolan('layangan', ['a'])).toEqual(T.terima);
    expect(getJelajah().pesan.judul).toBe('Titipan sampai');
    const r = Math.hypot(LAYANG_JATUH.x, LAYANG_JATUH.z);
    expect(r).toBeGreaterThan(ISLAND_FLAT_R);
    expect(r).toBeLessThan(islandWalkLimit(LAYANG_JATUH.x, LAYANG_JATUH.z, 0));
  });
});

describe('titipan warga kota', () => {
  const kota = TITIPAN.filter((T) => T.pada);
  const diHp = (id, x, z, jam) => tambahanHp(x, z, jam).split(',').includes(String(VILLAGER_DEFS.findIndex((v) => v.id === id)));
  it('empat titipan berjalan dari minta sampai sesudah, kalimatnya pendek', () => {
    expect(kota.map((T) => T.id)).toEqual(['apel', 'kipas', 'teh', 'semut']);
    for (const T of kota) {
      expect(obrolan(T.dari, ['a'])).toEqual(['a', ...T.minta]);
      expect(obrolan(T.dari, ['a'])).toEqual(T.ingat);
      if (T.cari) pungut(T.id);
      expect(tujuanTitipan(9)?.nama, T.id).toBe(T.nama);
      expect(obrolan(T.ke, ['b'])).toEqual(T.terima);
      expect(tujuanTitipan(9)).toBe(null);
      expect(obrolan(T.dari, ['a'])).toEqual([...T.sesudahDari, 'a']);
      if (T.ke !== T.dari) expect(obrolan(T.ke, ['b'])).toEqual([...T.sesudahKe, 'b']);
      for (const k of [...T.minta, ...T.ingat, ...T.terima, ...T.sesudahDari, ...T.sesudahKe]) expect(k.length, k).toBeLessThanOrEqual(110);
    }
  });
  it('malam larut tidak diantar ke mana-mana; kipasnya di tempat yang bisa didatangi', () => {
    for (const T of kota) {
      setTitipan({ [T.id]: 'dibawa' });
      expect(tujuanTitipan(23.5), T.id).toBe(null);
    }
    expect(clearanceAt(KIPAS_JATUH.x, KIPAS_JATUH.z)).toBeGreaterThan(0.05);
  });
  it('di HP pemberi dan penerimanya muncul saat didekati, paling banyak empat', () => {
    for (const T of kota)
      for (const q of T.pada) {
        const jam = (q.jam[0] + q.jam[1]) / 2;
        setTitipan({ [T.id]: 'dibawa' });
        expect(diHp(T.ke, q.x, q.z, jam), `${T.ke} jam ${jam}`).toBe(true);
      }
    setTitipan({});
    for (const [id, x, z] of [['jual-apel', 0, 5.4], ['jual-sate', 0, 5.4], ['jual-dango', 0, 5.4], ['taman-semut', 10, 5]]) expect(diHp(id, x, z, 9), id).toBe(true);
    for (let x = -14; x <= 14; x += 2) for (let z = -14; z <= 14; z += 2) expect(tambahanHp(x, z, 12).split(',').length).toBeLessThanOrEqual(4);
  });
});

describe('bangku, hujan, dan suara', () => {
  it('di depan setiap bangku ada tempat berdiri', () => {
    for (const b of BANGKU) {
      const x = b.x + b.ux * (b.dari ?? 0.35);
      const z = b.z + b.uz * (b.dari ?? 0.35);
      expect(Math.hypot(x, z) < islandWalkLimit(x, z, 0.1) || linimasaStand(x, z), b.id).toBe(true);
      expect(Math.hypot(b.ux, b.uz), b.id).toBeCloseTo(1);
    }
  });
  it('hujan hanya sesekali, dan naik-reda pelan', () => {
    let basah = 0;
    let lompat = 0;
    let lalu = null;
    const n = 30 * 24 * 60;
    for (let i = 0; i < n; i++) {
      const v = hujanPada(1.767e12 + i * 60000);
      if (v > 0.1) basah++;
      if (lalu !== null) lompat = Math.max(lompat, Math.abs(v - lalu));
      lalu = v;
    }
    expect(basah / n).toBeGreaterThan(0.01);
    expect(basah / n).toBeLessThan(0.12);
    expect(lompat).toBeLessThan(0.61);
  });
  it('ombak di pantai, angklung di Bandung, ramai di pusat', () => {
    const pusat = suaraDi(0, 3, 12, true);
    const pantai = suaraDi(0, 20, 12, true);
    const T = TITIPAN[1].tujuan;
    const bdg = suaraDi(T.x, T.z, 12, true);
    expect(pantai.laut).toBeGreaterThan(0.8);
    expect(pusat.laut).toBe(0);
    expect(pusat.pusat).toBeGreaterThan(pantai.pusat);
    expect(bdg.angklung).toBeGreaterThan(0.8);
    expect(pusat.angklung).toBe(0);
    // Kendang sanggar: makin dekat makin jelas, malam larut diam.
    const [dekat, jalan, jauh] = [[4.1, -6.5], [0, -3], [-6, -3]].map(([x, z]) => suaraDi(...Object.values(bandungToWorld(x, z)), 16, true).kendang);
    expect(dekat).toBeGreaterThan(0.8);
    expect(jalan).toBeGreaterThan(0.2);
    expect(jalan).toBeLessThan(dekat);
    expect(jauh).toBeLessThan(jalan);
    expect(suaraDi(T.x, T.z, 23.5, true).kendang).toBe(0);
    expect(suaraDi(T.x, T.z, 23.5, true).angklung).toBe(0);
    expect(pantai.musik).toBeLessThan(pusat.musik);
  });
});
