import { afterEach, describe, expect, it } from 'vitest';
import { JALUR, PANGGUNG, WATER_Y, cityY, jalurDist } from '../../tanah';
import { WALK_LANDMARKS } from '../../walk/config';
import { setBandungReady } from '../bandung';
import { BENDA_KONSER, CAHAYA, CAHAYA_SANGGAR, CAHAYA_TEATER, KONSER, KONSER_AKHIR, KONSER_LANDMARKS, KOTA, ambilCahaya, jumlahCahaya, kabarCahaya, kartuKonser, nyalakanPanggung } from '../konser';
import { WARGA_PULAU } from '../daftarWargaPulau';
import { ISLANDS, LINIMASA, RAIL_LENGTH, islandSdf, landY, linimasaStand, railAt, railDist, setLinimasaActive, stationUnder } from '../layout';
import { NAMA_LANDMARKS } from '../namaStasiun';

afterEach(() => {
  setLinimasaActive(false);
  setBandungReady(false);
});
const tinggi = (x, z) => Math.max(landY(x, z) ?? -9, cityY(x, z));

describe('Jalan Konser, Jalan Tur, Panggung Terakhir', () => {
  it('konser urut tanggal, di pulau bab tahunnya, dan berakhir di Ayo Senyumlah', () => {
    const iso = [...KONSER, KONSER_AKHIR].map((k) => k.iso);
    expect([...iso].sort()).toEqual(iso);
    const bab = { 2021: 'sorot', 2022: 'langit', 2023: 'langit', 2024: 'langit', 2025: 'mimpi', 2026: 'mimpi' };
    for (const k of KONSER) {
      expect(k.pulau, k.id).toBe(bab[k.iso.slice(0, 4)]);
      // Berdiri paling dekat dengan pulau itu, bukan pulau tetangganya.
      const dekat = [...ISLANDS].sort((a, b) => islandSdf(a, k.x, k.z) - islandSdf(b, k.x, k.z))[0];
      expect(dekat.id, k.id).toBe(k.pulau);
    }
  });

  it('Panggung Terakhir lurus di depan ujung rel, dan depannya tidak tertutup rel', () => {
    const [a, b] = [railAt(RAIL_LENGTH - 1), railAt(RAIL_LENGTH)];
    const dx = PANGGUNG.x - b.x;
    const dz = PANGGUNG.z - b.z;
    const cos = (dx * (b.x - a.x) + dz * (b.z - a.z)) / Math.hypot(dx, dz) / Math.hypot(b.x - a.x, b.z - a.z);
    expect(cos).toBeGreaterThan(0.95);
    expect(Math.hypot(dx, dz)).toBeGreaterThan(5.5);
  });

  it('semua kartu ada isinya, bersumber, dan tanpa kutipan Eli', () => {
    for (const id of [...KONSER, KONSER_AKHIR, ...KOTA].map((k) => k.id)) {
      const k = kartuKonser(id);
      expect(k.name && k.eyebrow, id).toBeTruthy();
      expect(k.longDesc, id).toMatch(/Sumber: /);
    }
    expect(kartuKonser('konser-tidak-ada')).toBeNull();
    expect(KOTA).toHaveLength(10);
  });

  it('berdiri di darat, lepas dari jalan, rel, stasiun, dan satu sama lain', () => {
    setLinimasaActive(true);
    setBandungReady(true);
    BENDA_KONSER.slice(0, -1).forEach(([x, z], i) => {
      expect(tinggi(x, z), `${x},${z}`).toBeGreaterThan(WATER_Y + 0.7);
      expect(jalurDist(x, z), `${x},${z}`).toBeGreaterThan(0.7);
      expect(railDist(x, z), `${x},${z}`).toBeGreaterThan(1.3);
      expect(stationUnder(x, z, 0.4), `${x},${z}`).toBeFalsy();
      BENDA_KONSER.slice(i + 1, -1).forEach(([a, b]) => expect(Math.hypot(a - x, b - z)).toBeGreaterThan(1.5));
    });
    for (const L of KONSER_LANDMARKS) expect(cityY(L.x, L.z) > WATER_Y || linimasaStand(L.x, L.z), L.id).toBeTruthy();
  });

  it('tiap ajakan bisa dicapai sendiri: titik baca di depannya lebih dekat ke dirinya', () => {
    for (const k of [...KONSER, KONSER_AKHIR, ...KOTA]) {
      const fx = k.x + Math.sin(k.rotY) * 1;
      const fz = k.z + Math.cos(k.rotY) * 1;
      for (const L of WALK_LANDMARKS) if (L.id !== k.id && L.x !== undefined) expect(Math.hypot(L.x - fx, L.z - fz), `${k.id} ${L.id}`).toBeGreaterThan(1);
    }
  });

  it('tanah Panggung Terakhir rata', () => {
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4;
      const r = PANGGUNG.r * Math.sqrt(i / 40);
      expect(Math.abs(landY(PANGGUNG.x + Math.cos(a) * r, PANGGUNG.z + Math.sin(a) * r))).toBeLessThan(1e-6);
    }
  });

  it('warga pulau tidak berdiri di dalam papan atau menutup jalan', () => {
    for (const w of WARGA_PULAU) {
      for (const [x, z, r] of BENDA_KONSER) expect(Math.hypot(w.di[0] - x, w.di[1] - z), w.id).toBeGreaterThan(r);
      expect(jalurDist(...w.di), w.id).toBeGreaterThan(0.2);
    }
  });

  it('ajakan tidak bentrok id', () => {
    const ids = WALK_LANDMARKS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('dua belas cahaya: sanggar, teater, sepuluh konser; panggung butuh minimal satu', () => {
    const ada = new Set([...LINIMASA.moments.map((m) => m.id), ...NAMA_LANDMARKS.map((l) => l.id), ...KONSER.map((k) => k.id)]);
    for (const id of CAHAYA) expect(ada.has(id) || [CAHAYA_SANGGAR, CAHAYA_TEATER].includes(id), id).toBe(true);
    expect(CAHAYA).toHaveLength(12);
    expect(nyalakanPanggung(5)).toBe(0);
    expect(ambilCahaya('kota-solo')).toBe(0);
    CAHAYA.forEach((id, i) => {
      expect(ambilCahaya(id)).toBe(i + 1);
      expect(kabarCahaya(id, i + 1)).toHaveLength(2);
    });
    expect(ambilCahaya(CAHAYA[0])).toBe(0);
    expect(nyalakanPanggung(5)).toBe(jumlahCahaya());
  });
});
