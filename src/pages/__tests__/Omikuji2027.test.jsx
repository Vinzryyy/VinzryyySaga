import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

const countPlay = vi.fn(() => Promise.resolve(false));
vi.mock('../../lib/playCounter', () => ({ countPlay }));

const { default: Omikuji2027 } = await import('../Omikuji2027');
const { LightboxProvider } = await import('../../context/LightboxContext');
const { yearSlip, yearState } = await import('../../lib/omikujiTahun');

const KEY = 'armeniaca_omikuji_2027';
const show = (query = '') => render(
  <HelmetProvider><MemoryRouter initialEntries={[`/mini-games/omikuji/2027${query}`]}><LightboxProvider><Omikuji2027 /></LightboxProvider></MemoryRouter></HelmetProvider>,
);
const pass = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const open = async (query) => {
  show(query);
  for (let n = 0; n < 5; n++) {
    fireEvent.click(screen.getByRole('button', { name: 'Kocok kotaknya' }), { detail: 0 });
    await pass(40);
  }
  await pass(3000);
  fireEvent.click(screen.getByRole('button', { name: 'Ambil kertasnya' }));
  await pass(1500);
};
const months = () => within(screen.getByRole('group', { name: /Dua belas bulan/ })).getAllByRole('button');

/** jsdom has no WebGL, so this is the page without its 3D table. */
describe('Keberuntungan 2027', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00:00+07:00') });
    localStorage.clear();
    countPlay.mockClear();
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('opens the paper with its branch, best month and photo, and counts one play', async () => {
    await open();
    const r = yearSlip(yearState().no);
    expect(JSON.parse(localStorage.getItem(KEY))).toEqual({ opened: '2026-12-26', tied: false });
    expect(screen.getByRole('article', { name: new RegExp(`nomor ${r.no}: ${r.tier.kanji}`) })).toBeTruthy();
    expect(months()).toHaveLength(12);
    expect(screen.getByRole('button', { name: `Perbesar foto Eli di laci ${r.no}` })).toBeTruthy();
    expect(screen.getByText(r.arme)).toBeTruthy();
    expect(countPlay.mock.calls).toEqual([['omikuji']]);
  });

  it('reads the month that is picked', async () => {
    await open();
    const r = yearSlip(yearState().no);
    const picked = () => months().map((b) => b.getAttribute('aria-pressed') === 'true');
    expect(picked().indexOf(true)).toBe(r.best ?? 0);
    const reads = (i) => {
      expect(picked()).toEqual(Array.from({ length: 12 }, (_, m) => m === i));
      expect(screen.getByText(r.months[i].sign)).toBeTruthy();
      expect(screen.getByText(`${r.months[i].belief}.`)).toBeTruthy();
      expect(screen.getByText(`“${r.months[i].end}”`, { exact: false })).toBeTruthy();
    };
    fireEvent.click(months()[5]);
    reads(5);
    expect(screen.getByText('15 Juni, ulang tahun Eli.')).toBeTruthy();
    // page by page, and round the turn of the year
    fireEvent.click(screen.getByRole('button', { name: 'Ke Juli' }));
    reads(6);
    fireEvent.click(months()[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Ke Desember' }));
    reads(11);
    fireEvent.click(screen.getByRole('button', { name: 'Ke Januari' }));
    reads(0);
  });

  it('ties the paper once, and shows it at once on the next visit', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Ikat di tali' }));
    await pass(3000);
    expect(JSON.parse(localStorage.getItem(KEY)).tied).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Lihat kertasnya lagi' }));
    await pass(1500);
    expect(screen.queryByRole('button', { name: 'Ikat di tali' })).toBeNull();
    cleanup();
    show();
    expect(months()).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Lipat lagi' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Kocok kotaknya' })).toBeNull();
    expect(countPlay.mock.calls.filter(([g]) => g === 'omikuji')).toHaveLength(1);
  });

  it("puts a friend's paper beside yours, and ignores a broken link", async () => {
    await open('?dari=37');
    const both = screen.getByRole('region', { name: 'Kertasmu dan kertas temanmu' });
    expect(within(both).getByText('Bulan mujurnya Oktober')).toBeTruthy();
    cleanup();
    show('?dari=999');
    expect(screen.queryByRole('region', { name: 'Kertasmu dan kertas temanmu' })).toBeNull();
  });
});
