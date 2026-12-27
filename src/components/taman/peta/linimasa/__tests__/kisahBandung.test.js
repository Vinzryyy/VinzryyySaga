import { beforeEach, describe, expect, it } from 'vitest';
import { RINGAN, WARGA } from '../daftarWarga';
import { KISAH_BANDUNG, ceritaDari, dengar, gadisBerangkat, getKisah, jumlahLembar, lengkap, pencerita, punyaCerita, setKisah, tujuanLampion } from '../kisahBandung';
import { BAGIAN, setMuter } from '../muter';
import { KABAR, obrolan, setTitipan } from '../../walk/titipan';
import { getJelajah } from '../../walk/jelajah';

const dengarkan = (id) => {
  const k = obrolan(id, ['x']);
  k.forEach((t) => dengar(id, t));
  return k;
};
beforeEach(() => {
  setKisah({ bab: {}, judul: false, lepas: false });
  setTitipan({});
  setMuter({ ada: BAGIAN.map((B) => B.id) }); // ceritanya didahulukan bila belum terdengar
});

describe('Bandung Sejuta Kisah', () => {
  it('penceritanya ada, juga di HP, dan tidak bercerita tentang Eli', () => {
    const ada = new Set(WARGA.map((w) => w.id));
    for (const id of pencerita) {
      expect(ada.has(id), id).toBe(true);
      expect(RINGAN.has(id), id).toBe(true);
    }
    for (const K of KISAH_BANDUNG) for (const b of K.bagian ?? []) for (const t of b.kata) {
      expect(t).not.toMatch(/\b(eli|helisma)\b/i);
      expect(t.length).toBeLessThan(110);
    }
  });
  it('ceritanya bersambung tiap disapa, lalu kembali ke obrolan biasa', () => {
    const [a, b, c] = KISAH_BANDUNG.find((K) => K.id === 'bangku').bagian;
    expect(dengarkan('kakek')).toEqual(a.kata);
    expect(dengarkan('kakek')).toEqual(b.kata);
    expect(jumlahLembar()).toBe(0);
    expect(dengarkan('kakek')).toEqual(c.kata);
    expect(jumlahLembar()).toBe(1);
    expect(getJelajah().pesan.judul).toContain('Bangku untuk Dua Orang');
    expect(obrolan('kakek', ['x'])).toEqual(['x']);
  });
  it('ditinggal di tengah bagian: bagian itu diulang', () => {
    const k = obrolan('piknik', ['x']);
    dengar('piknik', k[0]);
    expect(obrolan('piknik', ['x'])).toEqual(k);
  });
  it('dua sahabat bergantian bercerita', () => {
    dengarkan('ngopi-b');
    expect(punyaCerita('ngopi-b')).toBe(false);
    expect(punyaCerita('ngopi-c')).toBe(true);
    const salah = dengarkan('ngopi-b');
    expect(salah).toHaveLength(1);
    dengarkan('ngopi-c');
    dengarkan('ngopi-b');
    expect(jumlahLembar()).toBe(1);
    expect(obrolan('ngopi-b', ['x'])).toContain(KABAR.balon.belum);
  });
  it('titipan yang sedang dibawa didahulukan dari cerita', () => {
    setTitipan({ payung: 'dibawa' });
    expect(obrolan('angklung', ['x'])[0]).toMatch(/Payung saya/);
    expect(obrolan('angklung', ['x'])).toEqual(ceritaDari('angklung'));
  });
  it('tujuh lembar: buku lengkap dan angin menuju air mancur', () => {
    for (const K of KISAH_BANDUNG) for (const b of K.bagian ?? []) dengarkan(b.dari);
    expect(lengkap()).toBe(false);
    expect(tujuanLampion()).toBe(null);
    gadisBerangkat();
    gadisBerangkat();
    expect(lengkap()).toBe(true);
    expect(tujuanLampion().x).toBeTypeOf('number');
    expect(JSON.parse(localStorage.getItem('armeniaca.kisahBandung')).bab).toEqual(getKisah().bab);
  });
});
