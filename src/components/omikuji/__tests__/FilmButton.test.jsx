import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import FilmButton from '../FilmButton';
import { filmFormat } from '../../../lib/filmFormat';
import { makeFilm } from '../../../lib/omikujiFilm';
import { shareOrDownload } from '../../../lib/storyCard';

vi.mock('../../../lib/filmFormat', () => ({ FPS: 30, filmFormat: vi.fn() }));
vi.mock('../../../lib/omikujiFilm', () => ({ makeFilm: vi.fn() }));
vi.mock('../eliLook.js', () => ({ drawSavedLook: vi.fn(async () => null) }));
vi.mock('../../../lib/storyCard', async (original) => ({ ...(await original()), shareOrDownload: vi.fn(() => 'downloaded') }));

const show = () => render(<FilmButton film={() => ({ no: 7 })} filename="omikuji-lembayung-7.mp4" title="Omikuji Lembayung" />);

describe('FilmButton', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:film');
    URL.revokeObjectURL = vi.fn();
    filmFormat.mockResolvedValue({ codec: 'avc1.640028' });
  });
  afterEach(() => vi.clearAllMocks());

  it('is not offered where no film can be written', async () => {
    filmFormat.mockResolvedValue(null);
    show();
    await waitFor(() => expect(filmFormat).toHaveBeenCalled());
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('makes the film, shows it and saves it with a second tap', async () => {
    const blob = new Blob(['x'], { type: 'video/mp4' });
    makeFilm.mockResolvedValue(blob);
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Buat video' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Bagikan video' }));
    expect(shareOrDownload).toHaveBeenCalledWith(blob, 'omikuji-lembayung-7.mp4', 'Omikuji Lembayung');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lihat video' }));
    expect(makeFilm).toHaveBeenCalledTimes(1);
  });

  it('can be stopped, and says so when it fails', async () => {
    makeFilm.mockImplementationOnce(({ signal }) => new Promise((done) => { signal.addEventListener('abort', () => done(null)); }));
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Buat video' }));
    await waitFor(() => expect(makeFilm).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: /Batalkan/ }));
    makeFilm.mockRejectedValueOnce(new Error('no'));
    fireEvent.click(await screen.findByRole('button', { name: 'Buat video' }));
    expect(await screen.findByRole('button', { name: 'Videonya gagal, coba lagi' })).toBeTruthy();
  });
});
