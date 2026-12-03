import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import TopLagu from '../TopLagu';
import { countPlay } from '../../lib/playCounter';
import { claimGameBuah } from '../../lib/gameRewards';
import { shareOrDownload } from '../../lib/storyCard';
import { STORAGE_KEY } from '../../lib/songSorter';

vi.mock('../../lib/playCounter', () => ({ countPlay: vi.fn(() => Promise.resolve(false)) }));
vi.mock('../../lib/gameRewards', async (importOriginal) => ({
  ...(await importOriginal()),
  claimGameBuah: vi.fn(() => ({ added: 1, reason: 'ok' })),
}));
vi.mock('../../lib/storyCard', async (importOriginal) => ({
  ...(await importOriginal()),
  shareOrDownload: vi.fn(() => 'downloaded'),
}));

const LOG = JSON.parse(readFileSync(resolve(cwd(), 'public/data/eli-show-log.json'), 'utf8'));

// jsdom has no canvas: a 2D context that only measures and records, enough to paint the poster.
const fakeContext = () => {
  const noop = () => {};
  return {
    font: '10px serif',
    measureText(text) {
      return { width: [...text].length * Number(this.font.match(/(\d+)px/)?.[1] || 10) * 0.55 };
    },
    createLinearGradient: () => ({ addColorStop: noop }),
    save: noop, restore: noop, fillRect: noop, beginPath: noop, roundRect: noop, rect: noop,
    fill: noop, stroke: noop, moveTo: noop, lineTo: noop, fillText: vi.fn(),
  };
};

const renderPage = () =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/mini-games/top-lagu']}>
        <TopLagu />
      </MemoryRouter>
    </HelmetProvider>,
  );

// Picks are locked for a moment after each one (double taps); step the clock past it.
const later = () => vi.setSystemTime(new Date(Date.now() + 1000));

const answerUntilDone = async (key = 'ArrowLeft') => {
  for (let i = 0; i < 60 && screen.queryByText('Mana yang lebih kamu suka?'); i += 1) {
    later();
    await act(async () => {
      fireEvent.keyDown(window, { key });
    });
  }
};

describe('Top 10 Lagu Eli page', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T05:00:00Z'));
    localStorage.clear();
    vi.clearAllMocks();
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(LOG) }));
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    window.scrollTo = vi.fn();
    HTMLCanvasElement.prototype.getContext = function getContext() {
      this.__ctx ??= fakeContext();
      return this.__ctx;
    };
    HTMLCanvasElement.prototype.toBlob = function toBlob(cb) {
      cb(new Blob(['png'], { type: 'image/png' }));
    };
    URL.createObjectURL = vi.fn(() => 'blob:poster');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.useRealTimers());

  it('runs a whole sort: intro, questions, Top 10, poster, buah', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Mulai memilih' }));
    expect(screen.getByText('Pilihan ke-1')).toBeTruthy();
    expect(screen.getByText(/paling banyak 48 lagi/)).toBeTruthy();

    await answerUntilDone();
    expect(screen.getByRole('heading', { name: 'Ini lagu-lagu Eli versimu.' })).toBeTruthy();
    const list = screen.getAllByRole('listitem').filter((li) => li.closest('ol'));
    expect(list).toHaveLength(10);
    expect(countPlay).toHaveBeenCalledTimes(1);
    expect(countPlay).toHaveBeenCalledWith('sorter');
    expect(claimGameBuah).toHaveBeenCalledWith('sorter', 1);
    expect(screen.getByText(/\+1 🍑 buah/)).toBeTruthy();

    // The poster is ready before any tap, and the tap hands the Blob straight over.
    const img = await screen.findByAltText(/Poster Top 10 Lagu Eli/);
    expect(img.getAttribute('src')).toBe('blob:poster');
    fireEvent.click(screen.getByRole('button', { name: /Poster/ }));
    expect(shareOrDownload).toHaveBeenCalledWith(expect.any(Blob), 'top-10-lagu-eli-2026.png', 'Top 10 Lagu Eli');
    expect(screen.getByRole('button', { name: /Tersimpan/ })).toBeTruthy();

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(saved).toMatchObject({ v: 1, top: expect.any(String) });
    expect(Object.keys(saved).sort()).toEqual(['picks', 'pool', 'seed', 'top', 'v']);
  });

  it('undoes, ties, and resumes where the visitor left off', async () => {
    const { unmount } = renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Mulai memilih' }));
    for (let i = 0; i < 3; i += 1) {
      later();
      fireEvent.click(screen.getByRole('button', { name: /Dua-duanya suka/ }));
    }
    expect(screen.getByText('Pilihan ke-4')).toBeTruthy();
    later();
    fireEvent.keyDown(window, { key: 'Backspace' });
    expect(screen.getByText('Pilihan ke-3')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).picks).toBe('tt');

    unmount();
    renderPage();
    expect(await screen.findByText('Pilihan ke-3')).toBeTruthy();

    // Finishing, then changing the last answer, goes back to that question.
    await answerUntilDone('ArrowRight');
    fireEvent.click(screen.getByRole('button', { name: /Ubah pilihan terakhir/ }));
    expect(screen.getByText('Mana yang lebih kamu suka?')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).top).toBeUndefined();
  });
});
