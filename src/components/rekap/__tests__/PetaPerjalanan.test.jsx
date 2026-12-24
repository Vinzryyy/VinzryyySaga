import { readFileSync } from 'node:fs';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACARA_2026 } from '../../../data/perjalanan2026';
import { SHOW_CADANGAN } from '../../../data/wrapped2026';
import { susunPerjalanan } from '../../../lib/perjalanan';
import { logTerkini } from '../../../lib/wrapped2026';
import PetaPerjalanan from '../PetaPerjalanan';

const log = JSON.parse(readFileSync('public/data/eli-show-log.json', 'utf8'));
const perjalanan = susunPerjalanan(logTerkini(log, SHOW_CADANGAN, Date.parse('2026-12-24T12:00:00+07:00')));

// jsdom tidak menata halaman: tinggi tiap ruas di daftarnya dibuat di sini, 100 px per ruas dan 100 px per persinggahan
let gulir = 0;
let gambar = null;
const kotak = (top, height) => ({ top, bottom: top + height, height, left: 0, right: 0, width: 0, x: 0, y: top });
beforeEach(() => {
  gulir = 0;
  gambar = null;
  vi.stubGlobal('ResizeObserver', class { constructor(f) { this.f = f; } observe() { this.f(); } disconnect() {} });
  vi.stubGlobal('IntersectionObserver', class { constructor(f) { this.f = f; } observe() { this.f([{ isIntersecting: true }]); } disconnect() {} });
  vi.stubGlobal('requestAnimationFrame', (f) => { gambar = f; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('scrollTo', vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ setTransform() {}, clearRect() {}, drawImage() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {} });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function letak() {
    const atas = -gulir;
    if (this.matches('.pj-daftar')) return kotak(atas, 3100);
    const li = this.closest('.pj-daftar > li');
    const i = li ? [...li.parentNode.children].indexOf(li) : 0;
    if (this.matches('.pj-ruas')) return kotak(atas + i * 200 - 100, 100);
    if (this.matches('.pj-singgah')) return kotak(atas + i * 200, 100);
    return kotak(0, 0);
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Menggulir daftarnya sampai titik y tepat di garis baca, lalu menunggu duyungnya sampai. */
const gulirKe = (y) => {
  gulir = y - (76 + (window.innerHeight - 76) * 0.45);
  act(() => { for (let t = 0; t < 400; t++) gambar(t * 50); });
};
const hitung = () => document.querySelector('.pj-hitung').textContent;

describe('PetaPerjalanan', () => {
  it('menulis semua persinggahan dan acaranya, dan jumlah jaraknya sama dengan totalnya', () => {
    render(<PetaPerjalanan perjalanan={perjalanan} />);
    const singgah = document.querySelectorAll('.pj-daftar > li');
    expect(singgah).toHaveLength(16);
    expect(document.querySelectorAll('.pj-singgah li')).toHaveLength(ACARA_2026.length);
    const km = [...document.querySelectorAll('.pj-ruas')].map((x) => Number(x.lastChild.previousSibling.textContent.replace('.', '')));
    expect(km).toHaveLength(15);
    expect(km.reduce((a, b) => a + b, 0)).toBe(perjalanan.km);
    expect(within(singgah[10]).getByRole('heading')).toHaveTextContent('Manado');
    expect(singgah[10]).toHaveTextContent('Dari Jakarta 2.179 km');
  });

  it('duyungnya berenang ke persinggahan yang sedang dibaca, dan kilometernya ikut bertambah', () => {
    render(<PetaPerjalanan perjalanan={perjalanan} />);
    gulirKe(50);
    expect(hitung()).toBe('Jakarta0 dari 9.174 km');
    gulirKe(150); // di tengah ruas pertama
    expect(hitung()).toBe('Jakarta ke Belitung199 dari 9.174 km');
    gulirKe(250);
    expect(hitung()).toBe('Belitung398 dari 9.174 km');
    expect(document.querySelectorAll('.pj-daftar > li[data-di]')).toHaveLength(1);
    expect(document.querySelector('.pj-daftar > li[data-di]')).toHaveTextContent('Belitung');
    gulirKe(4000); // sampai akhir, lalu kembali lagi
    expect(hitung()).toBe('Surabaya9.174 dari 9.174 km');
    gulirKe(-500);
    expect(hitung()).toBe('Jakarta0 dari 9.174 km');
  });

  it('tombol kota menggulir ke persinggahan berikutnya di kota itu', () => {
    render(<PetaPerjalanan perjalanan={perjalanan} />);
    gulirKe(50);
    const tekan = (nama) => { fireEvent.click(screen.getByRole('button', { name: nama })); return window.scrollTo.mock.lastCall[0]; };
    const garis = 76 + (window.innerHeight - 76) * 0.45;
    expect(tekan(/^Manado, 2\.179 km dari Jakarta/).top).toBeCloseTo(10 * 200 + 40 - garis - gulir, 5);
    const pertama = tekan(/^Surabaya/).top;
    gulirKe(5 * 200 + 40);
    expect(tekan(/^Surabaya/).top + gulir).toBeCloseTo(15 * 200 + 40 - garis, 5);
    gulirKe(15 * 200 + 40); // di yang terakhir: kembali ke yang pertama
    expect(tekan(/^Surabaya/).top + gulir).toBeCloseTo(5 * 200 + 40 - garis, 5);
    expect(pertama).not.toBeNaN();
  });

  it('tanpa kanvas 2D, peta dan daftarnya tetap ada', () => {
    HTMLCanvasElement.prototype.getContext.mockReturnValue(null);
    render(<PetaPerjalanan perjalanan={perjalanan} />);
    expect(screen.getByAltText('Peta laut dari Belitung sampai Manado')).toBeInTheDocument();
    expect(document.querySelectorAll('.pj-daftar > li')).toHaveLength(16);
  });
});
