import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { pinjamJam, townHour } from '../../dayClock';
import { ANTRE_DEBUT, WARGA_PULAU } from '../daftarWargaPulau';
import { aba, BABAK, beriAba, LAMPU_PENUH, LANGKAH_TUNAS, getTunas, injak, malamDebut, poseAba, sampaiTunas, setTunas, telapakTunas } from '../jejakTunas';
import { LANDMARKS, LINIMASA, linimasaSdf, railDist } from '../layout';
import { tamanPulau } from '../letakTaman';
import { AULA, HALTE_KOTA, LAMPU_KOTA, LANTAI, PALEM, TEATER, TIANG, diJalanKota, pusatUbin, ubinDi } from '../tunasTata';

const jauh = (x, z, L) => Math.hypot(L.x - x, L.z - z);
const babak = () => {
  setTunas({ fase: 'giliran', i: 0 });
  let h;
  for (const p of BABAK[getTunas().lampu]) h = injak(p);
  return h;
};

describe('Pulau Tunas versi Jakarta', () => {
  beforeEach(() => setTunas({ at: -1, teks: null, lampu: 0, i: 0, fase: 'diam', usai: false, padam: false }));

  it('tanggal jejaknya ada di profil', () => {
    const isi = readFileSync('src/data/eliProfile.js', 'utf8');
    for (const [tgl, iso] of [['29 September 2018', '2018-09-29'], ['27 Oktober 2018', '2018-10-27'], ['30 Oktober 2018', '2018-10-30'], ['16 Desember 2018', '2018-12-16']]) {
      expect(LANGKAH_TUNAS.some((l) => l.judul === tgl)).toBe(true);
      expect(isi.includes(iso) || isi.includes(tgl), tgl).toBe(true);
    }
  });

  it('jejaknya di darat, di luar gedung, rel, dan jalan bus', () => {
    for (const [x, , z] of telapakTunas()) {
      expect(linimasaSdf(x, z)).toBeLessThan(-0.2);
      expect(railDist(x, z), `${x},${z}`).toBeGreaterThan(0.6);
      expect(jauh(x, z, TEATER), `${x},${z}`).toBeGreaterThan(0.95);
      expect(jauh(x, z, AULA), `${x},${z}`).toBeGreaterThan(0.7);
      expect(diJalanKota(x, z)).toBe(false);
    }
  });

  it('urutan ubin selalu bersebelahan dan dimainkan sampai malam debut', () => {
    for (const b of BABAK) for (let i = 1; i < b.length; i++) expect([1, 2]).toContain(b[i] ^ b[i - 1]);
    for (let i = 0; i < 4; i++) expect(ubinDi(...pusatUbin(i))).toBe(i);
    expect(ubinDi(LANTAI.x + 2, LANTAI.z)).toBeNull();
    expect([babak(), babak(), babak(), babak()]).toEqual(['babak', 'babak', 'babak', 'debut']);
    expect(getTunas().lampu).toBe(LAMPU_PENUH);
    expect(malamDebut()).toBe(true);
    setTunas({ usai: true });
    expect(malamDebut()).toBe(false);
  });

  it('salah injak mengulang babak itu saja, dan injakan di luar giliran diabaikan', () => {
    expect(injak(0)).toBeNull();
    setTunas({ fase: 'giliran', lampu: 1 });
    expect(injak(0)).toBeNull(); // belum mulai
    expect(injak(3)).toBe('benar');
    expect(injak(1)).toBe('salah');
    expect(getTunas()).toMatchObject({ lampu: 1, i: 0, fase: 'diam' });
  });

  it('pintu debut menunggu semua lampu', () => {
    const k = LANGKAH_TUNAS.findIndex((l) => l.id === 'debut');
    const D = LANGKAH_TUNAS[k];
    setTunas({ at: k - 1, lampu: 3 });
    expect(sampaiTunas(D.x, D.z)).toBeNull();
    setTunas({ lampu: 4 });
    expect(sampaiTunas(D.x, D.z)?.id).toBe('debut');
  });

  it('pelatih memberi contoh sendirian, lalu murid meniru pengunjung', () => {
    beriAba(1, true);
    const t = aba.at + 280;
    expect(poseAba(0, t)).toMatchObject({ atas: true, kiri: true });
    expect(poseAba(2, t)).toBeNull();
    beriAba(2, false);
    expect(poseAba(2, aba.at + 400)).toMatchObject({ atas: false, kiri: false });
    expect(poseAba(0, aba.at + 5000)).toBeNull();
  });

  it('jam panggung hanya dipinjam', () => {
    const asli = townHour();
    pinjamJam(19.2);
    expect(townHour()).toBe(19.2);
    pinjamJam(null);
    expect(Math.abs(townHour() - asli)).toBeLessThan(0.05);
  });

  it('benda kota di darat, tidak menutup papan, bangunan, atau pohon', () => {
    const moments = LANDMARKS.filter((l) => l.id === 'kisah-doa');
    for (const [x, z] of [...TIANG, ...LAMPU_KOTA]) for (const m of LINIMASA.moments) expect(jauh(x, z, m), `${x},${z} papan`).toBeGreaterThan(0.45);
    for (const [x, z] of [...LAMPU_KOTA, ...PALEM, ...TIANG, [HALTE_KOTA.x, HALTE_KOTA.z], ...ANTRE_DEBUT.map((w) => w.di)]) {
      expect(linimasaSdf(x, z), `${x},${z}`).toBeLessThan(-0.3);
      expect(railDist(x, z), `${x},${z}`).toBeGreaterThan(0.8);
      for (const L of [TEATER, AULA, ...moments]) expect(jauh(x, z, L), `${x},${z} ${L.id}`).toBeGreaterThan(0.75);
    }
    for (const n of ['PinusA', 'PohonMerah']) for (const [x, , z] of tamanPulau('tunas', false)[n] ?? []) expect(diJalanKota(x, z, 0.1)).toBe(false);
  });

  it('kalimatnya tanpa nama grup, logo, atau kutipan', () => {
    const isi = LANGKAH_TUNAS.map((l) => l.teks).join(' ') + [...ANTRE_DEBUT, ...WARGA_PULAU.filter((w) => w.pulau === 'tunas')].flatMap((w) => [...w.kata, ...(w.kataDebut ?? [])]).join(' ');
    expect(isi).not.toMatch(/JKT48|Helisma|Eli\b|["“”]/);
    expect(readFileSync('scripts/blender/pulau_tunas.py', 'utf8') + readFileSync('src/components/taman/peta/linimasa/gambarTeater.js', 'utf8')).not.toMatch(/(text_mesh|fillText)\(["'][^"']*(JKT|fX|Eli)/);
  });
});
