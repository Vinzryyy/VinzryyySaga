import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LEMARI_ITEMS, LEMARI_SETS, SLOTS } from '../../../data/lemari';
import { applySet, startingOutfit } from '../../../lib/lemari';
import { KELOMPOK, LACI, kelompokDari } from '../../../lib/lemariKelompok';
import { CardBoard, TEMPLATES, UKURAN, letakFigur } from '../Kartu';

describe('kelompok laci', () => {
  it('setiap slot yang punya item ada di tepat satu kelompok', () => {
    const kunci = LACI.map((t) => t.key);
    expect(new Set(kunci).size).toBe(kunci.length);
    for (const s of SLOTS) expect(kunci.includes(s.key)).toBe(LEMARI_ITEMS.some((i) => i.slot === s.key));
    for (const k of ['sets', 'wajah', 'kenangan', 'harian', 'gayaku']) expect(kunci).toContain(k);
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
