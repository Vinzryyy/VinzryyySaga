import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeOutfit, startingOutfit, writeSaved } from '../../../lib/lemari';
import { composeSlip, recordOpened } from '../../../lib/omikuji';
import AjakOmikuji from '../AjakOmikuji';

const tampil = (isi) => render(<MemoryRouter><AjakOmikuji {...isi} /></MemoryRouter>);
const ajakan = () => screen.findByRole('link', { name: 'Ambil kertas hari ini' });

describe('ajakan ke Omikuji setelah kartu tersimpan', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00:00+07:00'), toFake: ['Date'] });
    localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('muncul selama kertas hari ini belum diambil', async () => {
    tampil();
    expect((await ajakan()).getAttribute('href')).toBe('/mini-games/omikuji');
  });

  it('bilang bajunya ikut hanya kalau pengunjung memilih baju', async () => {
    writeSaved(startingOutfit(), '', 'polaroid');
    tampil();
    expect((await ajakan()).parentElement.textContent).not.toMatch(/baju ini/);
    cleanup();
    writeSaved(decodeOutfit('bg-konser.dress-ntmu-isshou'), '', 'polaroid');
    tampil();
    expect((await ajakan()).parentElement.textContent).toMatch(/memakai baju ini/);
    cleanup();
    tampil({ sama: false }); // kartunya baju dari hari lain
    expect((await ajakan()).parentElement.textContent).not.toMatch(/baju ini/);
  });

  it('diam kalau kertasnya sudah diambil', async () => {
    recordOpened(composeSlip(7, 'uji', '2026-12-26'));
    const { container } = tampil();
    await import('../../../lib/omikuji');
    await waitFor(() => expect(container.textContent).toBe(''));
    expect(screen.queryByRole('link')).toBe(null);
  });
});
