import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { startingOutfit } from '../../../lib/lemari';
import { BESAR_MAX, GRUP_STIKER, JENIS_STIKER, STIKER_MAX, geserStiker, tambahStiker, ubahStiker } from '../../../lib/lemariStiker';
import { CardBoard } from '../Kartu';
import { LaciStiker, PeganganStiker, Stiker } from '../Stiker';

const penuh = () => Array.from({ length: STIKER_MAX + 3 }).reduce((d, _, i) => tambahStiker(d, JENIS_STIKER[i % JENIS_STIKER.length].id), []);

describe('stiker kartu', () => {
  it('setiap jenis punya gambar dan kelompok', () => {
    expect(new Set(JENIS_STIKER.map((j) => j.id)).size).toBe(JENIS_STIKER.length);
    for (const j of JENIS_STIKER) expect(GRUP_STIKER.some((g) => g.id === j.grup), j.id).toBe(true);
    for (const j of JENIS_STIKER) expect(render(<Stiker jenis={j.id} />).container.querySelector('svg'), j.id).toBeTruthy();
  });
  it('ada batasnya, id-nya unik, dan tempat awalnya berbeda', () => {
    const d = penuh();
    expect(d).toHaveLength(STIKER_MAX);
    expect(new Set(d.map((s) => s.id)).size).toBe(STIKER_MAX);
    expect(new Set(d.map((s) => `${s.x},${s.y}`)).size).toBe(STIKER_MAX);
    expect(tambahStiker([], 'entah')).toEqual([]);
  });
  it('tidak bisa digeser keluar kartu atau dibesarkan tanpa batas', () => {
    const d = tambahStiker([], 'hati');
    expect(geserStiker(d, 1, 5, -5)[0]).toMatchObject({ x: 0.98, y: 0.02 });
    expect(ubahStiker(d, 1, { besar: 99 })[0].besar).toBe(BESAR_MAX);
  });
  it('ikut tercetak di kartu', () => {
    const { container } = render(<CardBoard template="klasik" outfit={startingOutfit()} ekspresi="senyum" stiker={penuh()} />);
    expect(container.querySelectorAll('[data-stiker]')).toHaveLength(STIKER_MAX);
  });
  it('ditempel, digeser dengan papan ketik, dan dihapus', () => {
    const d = tambahStiker([], 'bebek');
    const onUbah = vi.fn();
    const onTambah = vi.fn();
    const p = render(<PeganganStiker stiker={d} skala={0.5} pilih={1} onPilih={() => {}} onUbah={onUbah} />);
    fireEvent.keyDown(p.getByLabelText('Stiker Bebek'), { key: 'ArrowRight' });
    expect(onUbah.mock.lastCall[0][0].x).toBeCloseTo(d[0].x + 0.02);
    fireEvent.keyDown(p.getByLabelText('Stiker Bebek'), { key: 'Delete' });
    expect(onUbah).toHaveBeenLastCalledWith([]);
    const l = render(<LaciStiker stiker={d} pilih={1} onTambah={onTambah} onUbah={onUbah} />);
    fireEvent.click(l.getByLabelText('Tempel stiker Kodok'));
    expect(onTambah).toHaveBeenCalledWith('kodok');
  });
});
