import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LEMARI_ITEMS, LEMARI_SETS, SLOTS } from '../../../data/lemari';
import { EKSPRESI } from '../../../data/lemariWajah';
import { applySet, slotItems, startingOutfit } from '../../../lib/lemari';
import { KELOMPOK, LACI, kelompokDari, laciDari, slotLaci } from '../../../lib/lemariKelompok';
import { CardBoard, TEMPLATES, UKURAN, letakFigur } from '../Kartu';
import { LaciMuka } from '../PilihKartu';
import { KOTAK, WARNA_KARTU, acakMuka, bacaKartu, tulisKartu, wajahBooth } from '../../../lib/lemariKartu';

describe('kelompok laci', () => {
  it('setiap slot yang punya item ada di tepat satu kelompok', () => {
    const kunci = LACI.map((t) => t.key);
    expect(new Set(kunci).size).toBe(kunci.length);
    for (const s of SLOTS) expect(kunci.includes(s.key)).toBe(LEMARI_ITEMS.some((i) => i.slot === s.key));
    for (const k of ['sets', 'setelan', 'wajah', 'kenangan', 'harian', 'gayaku']) expect(kunci).toContain(k);
  });
  it('Dress dan Kostum membagi habis slot dress; semua barang punya laci', () => {
    for (const i of LEMARI_ITEMS) expect(LACI.some((t) => t.key === laciDari(i) && slotLaci(t.key) === i.slot), i.id).toBe(true);
    const isi = (key) => slotItems('dress', '2026-12-26').filter((i) => laciDari(i) === key).map((i) => i.id);
    expect(isi('kostum')).toEqual(expect.arrayContaining(['dress-himawari', 'dress-kostum-rusa', 'dress-wonsam']));
    expect(isi('dress')).toContain('dress-gingham-pink');
    expect(isi('dress').length + isi('kostum').length).toBe(slotItems('dress', '2026-12-26').length);
  });
  it('kelompokDari menemukan kelompoknya; Acak tidak punya', () => {
    for (const k of KELOMPOK) for (const t of k.laci) expect(kelompokDari(t.key).id).toBe(k.id);
    expect(kelompokDari('acak')).toBeNull();
  });
});

describe('kartu', () => {
  it('figur penuh muat di bingkai dan latar menutup sampai tepi', () => {
    for (const atas of [0.075, 0.17]) {
      const h = 500;
      const L = letakFigur({ h, atas, kaki: 0.965, dekat: false });
      expect(L.top + 0.05 * L.tinggi).toBeCloseTo(atas * h, 5);
      expect(L.top + 0.94 * L.tinggi).toBeCloseTo(0.965 * h, 5);
    }
    for (const dekat of [true, false]) for (const atas of [0.075, 0.17]) {
      const { latar } = letakFigur({ h: 500, atas, kaki: 0.965, dekat });
      expect(latar.top).toBeLessThanOrEqual(0.001);
      expect(latar.top + latar.tinggi).toBeGreaterThanOrEqual(500);
    }
  });
  it('photobooth: muka berbeda-beda, pilihan pemain dipakai', () => {
    for (const { id } of EKSPRESI) for (const n of KOTAK) {
      const w = wajahBooth(id, null, n);
      expect(w.indexOf(id)).toBe(n === 3 ? -1 : 0); // isi 3: sudah di foto seluruh badan
      expect(new Set(w).size).toBe(n);
      for (const e of w) expect(EKSPRESI.some((x) => x.id === e), e).toBe(true);
    }
    expect(wajahBooth('senyum', ['juling', 'entah'], 4).slice(0, 2)).toEqual(['juling', 'kucing']);
    for (const n of KOTAK) expect(new Set(acakMuka(n)).size).toBe(n);
  });
  it('pilihan kartu diingat; yang asing diabaikan', () => {
    localStorage.clear();
    expect(bacaKartu()).toEqual({ warna: 'pink', kotak: 3, muka: null });
    tulisKartu({ warna: 'mint', kotak: 9, muka: ['juling', 'entah'] });
    expect(bacaKartu()).toEqual({ warna: 'mint', kotak: 9, muka: ['juling', null] });
    tulisKartu({ warna: 'neon', kotak: 7 });
    expect(bacaKartu()).toEqual({ warna: 'pink', kotak: 3, muka: null });
    expect(new Set(WARNA_KARTU.map((w) => w.id)).size).toBe(WARNA_KARTU.length);
    localStorage.clear();
  });
  it('memilih muka mengisi kotak yang dipilih, atau muka Eli di bentuk lain', () => {
    const onMuka = vi.fn();
    const onEkspresi = vi.fn();
    const a = render(<LaciMuka muka={['senyum', 'kucing', 'ngakak', 'melet']} ekspresi="senyum" onMuka={onMuka} />);
    fireEvent.click(a.getByLabelText('Kotak 3: Ngakak'));
    fireEvent.click(a.getByRole('radio', { name: 'Curiga' }));
    expect(onMuka).toHaveBeenCalledWith(['senyum', 'kucing', 'curiga', 'melet']);
    a.unmount();
    const b = render(<LaciMuka ekspresi="senyum" onEkspresi={onEkspresi} />);
    fireEvent.click(b.getByRole('radio', { name: 'Mewek' }));
    expect(onEkspresi).toHaveBeenCalledWith('mewek');
  });
  it('setiap bentuk dan ukuran memuat judul, nama, dan alamat situs', () => {
    const outfit = applySet(startingOutfit(), LEMARI_SETS[0]);
    for (const t of TEMPLATES) for (const u of UKURAN) {
      const { container, unmount } = render(<CardBoard template={t.id} ukuran={u.id} outfit={outfit} ekspresi="senyum" setLabel="Judul Uji" about="Satu kalimat." name="Rara" />);
      expect(container.firstChild.style.width).toBe('540px');
      expect(container.firstChild.style.height).toBe(`${u.tinggi}px`);
      for (const teks of ['Judul Uji', 'Satu kalimat.', 'Rara', 'armeniaca.online']) expect(container.textContent).toContain(teks);
      unmount();
    }
  });
});
