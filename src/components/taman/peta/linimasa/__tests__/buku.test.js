// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const muat = async () => {
  vi.resetModules();
  const [B, I, C, W, T] = await Promise.all([import('../buku'), import('../isiBuku'), import('../capStasiun'), import('../../walk/config'), import('../../town/tataLetak')]);
  return { ...B, ...I, ...C, ...W, ...T };
};
const semua = ['bandung', 'tunas', 'sorot', 'langit', 'mimpi', 'senja'];
const capkan = (...ids) => Object.fromEntries(ids.map((id) => [id, '2026-12-24T00:00:00.000Z']));

describe('Buku Perjalanan', () => {
  beforeEach(() => localStorage.clear());

  it('diambil sekali di awal, dengan cap kota di dalamnya, dan tersimpan', async () => {
    const M = await muat();
    expect(M.punyaBuku()).toBe(false);
    expect(M.BUKU_LANDMARK.mati).toBe(false);
    expect(M.ambilBuku()).toBe(true);
    expect(M.ambilBuku()).toBe(false);
    expect(Object.keys(M.getCaps())).toEqual(['kota']);
    expect(M.BUKU_LANDMARK.mati).toBe(true);
    expect((await muat()).punyaBuku()).toBe(true);
  });

  it('pengunjung lama yang sudah singgah ke pulau lain langsung membawanya', async () => {
    localStorage.setItem('armeniaca.capStasiun', JSON.stringify(capkan('kota')));
    expect((await muat()).punyaBuku()).toBe(false);
    localStorage.setItem('armeniaca.capStasiun', JSON.stringify(capkan('kota', 'sorot')));
    expect((await muat()).punyaBuku()).toBe(true);
  });

  it('mimbarnya terlihat dari tempat mulai berjalan, di luar kios dan jalan pasar', async () => {
    const { MIMBAR, WALK_SPAWNS, WALK_LANDMARKS, terpakai } = await muat();
    const [a] = WALK_SPAWNS;
    const dx = MIMBAR.x - a.x;
    const dz = MIMBAR.z - a.z;
    expect(Math.hypot(dx, dz)).toBeLessThan(2.2);
    expect(Math.abs(Math.atan2(dx, -dz))).toBeLessThan(0.55);
    expect(terpakai(MIMBAR.x, MIMBAR.z)).toBe(false);
    expect(WALK_LANDMARKS.some((l) => l.id === 'buku-ambil')).toBe(true);
  });

  it('meminta singgah ke semua pulau dulu, lalu kisahnya, lalu malam penutup', async () => {
    const { berikutnya, PULAU } = await muat();
    expect(PULAU.map((P) => P.id)).toEqual(semua);
    const belum = () => false;
    expect(berikutnya(capkan('kota'), belum, false)).toMatchObject({ jenis: 'singgah', id: 'bandung' });
    expect(berikutnya(capkan('bandung', 'sorot'), belum, false)).toMatchObject({ jenis: 'singgah', id: 'tunas' });
    expect(berikutnya(capkan(...semua), (id) => id === 'bandung', false)).toMatchObject({ jenis: 'kisah', id: 'tunas' });
    expect(berikutnya(capkan(...semua), () => true, false)).toMatchObject({ jenis: 'malam', id: 'kota' });
    expect(berikutnya(capkan(...semua), () => true, true)).toBeNull();
  });

  it('tiap konser dan kota tur ada tepat sekali, dan petunjuknya tidak membocorkan namanya', async () => {
    const { HALAMAN, jumlahTemuan } = await import('../isiBuku');
    const { KONSER, KOTA, KONSER_AKHIR } = await import('../konser');
    const ids = HALAMAN.flatMap((H) => H.temuan.map((t) => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const k of [...KONSER, KONSER_AKHIR, ...KOTA]) expect(ids).toContain(k.id);
    for (const H of HALAMAN) {
      expect(H.nama, H.id).toBeTruthy();
      if (H.id !== 'kota') {
        expect(H.cerita, H.id).toBeTruthy();
        for (const t of H.temuan) expect(t.petunjuk).not.toContain(t.nama);
      }
    }
    expect(jumlahTemuan('langit', new Set(['konser-heaven']))).toBe(1);
  });
});
