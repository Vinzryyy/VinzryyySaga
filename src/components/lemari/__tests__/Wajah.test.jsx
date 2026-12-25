import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { LEMARI_SETS } from '../../../data/lemari';
import { EKSPRESI, EKSPRESI_SET, bagianWajah, goyangLagu, wajahColek, wajahElus, wajahNyanyi } from '../../../data/lemariWajah';
import { bacaWajah, tulisWajah } from '../../../lib/lemariGaya';
import { RESEP, SUASANA } from '../../../lib/lemariSfx';
import Wajah from '../Wajah';

describe('Wajah', () => {
  beforeEach(() => localStorage.clear());
  it('setiap ekspresi menggambar semua potongannya', () => {
    const kode = readFileSync('src/components/lemari/Wajah.jsx', 'utf8');
    for (const e of EKSPRESI) {
      const { container } = render(<Wajah ekspresi={e.id} diam />);
      expect(container.querySelectorAll('svg').length, e.id).toBe(e.id === 'senyum' ? 0 : 1);
      for (const p of [e.mata, e.alis, e.mulut, e.pipi, e.tanda]) if (p) expect(kode, `${e.id} ${p}`).toMatch(new RegExp(`  '?${p}'?: \\(`));
    }
  });
  it('mata yang terbuka berkedip, kecuali saat diam', () => {
    expect(render(<Wajah ekspresi="sendu" />).container.querySelectorAll('svg')).toHaveLength(2);
    expect(render(<Wajah ekspresi="ceria" />).container.querySelectorAll('svg')).toHaveLength(1);
    expect(render(<Wajah diam />).container.querySelectorAll('svg')).toHaveLength(0);
  });
  it('setiap Set Panggung punya ekspresi yang ada', () => {
    for (const s of LEMARI_SETS) expect(EKSPRESI.some((e) => e.id === EKSPRESI_SET[s.id]), s.id).toBe(true);
  });
  it('setiap ekspresi punya gerak badan dan kepala', () => {
    const css = readFileSync('src/index.css', 'utf8');
    for (const { id } of EKSPRESI) for (const b of ['b', 'k']) expect(css, id).toContain(`@keyframes lm-${b}-${id} {`);
  });
  it('setiap lagu punya goyangan', () => {
    const css = readFileSync('src/index.css', 'utf8');
    for (const s of LEMARI_SETS) for (const b of ['b', 't', 'k']) expect(css, s.id).toContain(`@keyframes lm-${b}-${goyangLagu(s.id)} {`);
    expect(goyangLagu('manazashi-sayonara')).toBe('lagu-lembut');
  });
  it('saat lagu diputar Eli bernyanyi dengan muka yang ada', () => {
    for (const s of LEMARI_SETS) expect(EKSPRESI.some((e) => e.id === wajahNyanyi(s.id)), s.id).toBe(true);
    expect([wajahNyanyi('himawari'), wajahNyanyi('kareha')]).toEqual(['nyanyi-ceria', 'nyanyi']);
  });
  it('dielus: malu dulu, ngambek kalau keterusan', () => {
    expect(wajahElus(1)).toBe('malu');
    expect(wajahElus(5)).toBe('ngambek');
    for (let i = 1; i < 20; i++) expect(EKSPRESI.some((e) => e.id === wajahElus(i))).toBe(true);
  });
  it('dicolek: setiap bagian punya reaksi yang ada; kepala sama dengan dielus', () => {
    for (const b of ['kepala', 'pipi', 'hidung', 'tangan']) for (let i = 1; i < 12; i++) expect(EKSPRESI.some((e) => e.id === wajahColek(b, i)), `${b} ${i}`).toBe(true);
    expect(wajahColek('kepala', 3)).toBe(wajahElus(3));
    expect(wajahColek('hidung', 1)).toBe('juling');
    expect([0.1, 0.5, 0.9].map(bagianWajah)).toEqual(['pipi', 'hidung', 'pipi']);
    for (const r of ['colek', 'tos', 'stiker']) expect(RESEP[r]).toBeTypeOf('function');
  });
  it('pilihan pemain diingat; yang asing diabaikan', () => {
    expect(bacaWajah()).toBeNull();
    tulisWajah('jahil');
    expect(bacaWajah()).toBe('jahil');
    tulisWajah('marah');
    expect(bacaWajah()).toBeNull();
  });
});

describe('Suara', () => {
  it('setiap bunyi yang dipanggil halaman punya resepnya', () => {
    const kode = readFileSync('src/pages/Lemari.jsx', 'utf8');
    const dipakai = [...kode.matchAll(/bunyi\('(\w+)'/g)].map((m) => m[1]);
    expect(dipakai.length).toBeGreaterThan(5);
    for (const n of [...dipakai, 'putar', 'sepatu', 'kain', 'latar']) expect(RESEP[n], n).toBeTypeOf('function');
    expect(Object.keys(SUASANA)).toEqual(['hujan', 'salju', 'kelopak', 'daun', 'gelembung', 'kunang', 'kembangapi', 'ombak']);
  });
});
