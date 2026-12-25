import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../lib/playCounter', () => ({ countPlay: vi.fn(() => Promise.resolve(false)) }));

const { default: Omikuji } = await import('../Omikuji');
const { LightboxProvider } = await import('../../context/LightboxContext');
const { drawFor, parseFriend, visitorId } = await import('../../lib/omikuji');

const show = (query = '') => render(
  <HelmetProvider><MemoryRouter initialEntries={[`/mini-games/omikuji${query}`]}><LightboxProvider><Omikuji /></LightboxProvider></MemoryRouter></HelmetProvider>,
);
const button = () => screen.getByRole('button', { name: 'Kocok kotaknya' });
const full = () => Number(button().style.getPropertyValue('--p') || 0);
const pass = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const press = async (ms) => {
  fireEvent.pointerDown(button(), { pointerId: 1, button: 0 });
  await pass(ms);
  const b = screen.queryByRole('button', { name: 'Kocok kotaknya' });
  if (b) fireEvent.pointerUp(b, { pointerId: 1, button: 0 });
};

/** jsdom has no WebGL, so this is the page without its 3D table: every way of shaking must work there too. */
describe('Omikuji: shaking the box', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00:00+07:00') });
    localStorage.clear();
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('fills with five quick clicks, a fifth each, and says how many are left', async () => {
    show();
    for (let n = 1; n <= 4; n++) {
      await press(60);
      expect(full()).toBeCloseTo(n / 5, 2);
      expect(screen.getByText(new RegExp(`${5 - n} kali lagi`))).toBeTruthy();
      await pass(150);
    }
    await press(60);
    await pass(3000);
    expect(screen.getByRole('button', { name: 'Ambil kertasnya' })).toBeTruthy();
  });

  it('keeps what a long press already filled', async () => {
    show();
    await press(600);
    const before = full();
    expect(before).toBeGreaterThan(0.4);
    await pass(5000);
    expect(full()).toBe(before);
    await press(900);
    await pass(3000);
    expect(screen.getByRole('button', { name: 'Ambil kertasnya' })).toBeTruthy();
  });

  it('counts a press without a pointer, as a screen reader sends it', async () => {
    show();
    for (let n = 0; n < 5; n++) {
      fireEvent.click(button(), { detail: 0 });
      await pass(40);
    }
    await pass(3000);
    expect(screen.getByRole('button', { name: 'Ambil kertasnya' })).toBeTruthy();
  });
});

const open = async (query) => {
  show(query);
  for (let n = 0; n < 5; n++) {
    fireEvent.click(button(), { detail: 0 });
    await pass(40);
  }
  await pass(3000);
  fireEvent.click(screen.getByRole('button', { name: 'Ambil kertasnya' }));
  await pass(1500);
  return screen.getByRole('button', { name: /^Perbesar foto Eli di laci \d+$/ });
};

describe('Omikuji: the superstition of the day', () => {
  const places = () => within(screen.getByRole('list', { name: '30 patung takhayul' })).getAllByRole('listitem');
  const figure = () => screen.getByRole('button', { name: 'Kejatuhan cicak' });

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00:00+07:00') });
    localStorage.clear();
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('ends on the slip, and its figure moves to the shelf', async () => {
    const { omen } = drawFor(visitorId(), '2026-12-26');
    await open();
    const slip = screen.getByRole('article');
    expect(within(slip).getByRole('heading', { name: 'Takhayul hari ini' })).toBeTruthy();
    expect(within(slip).getByText(omen.sign)).toBeTruthy();
    expect(within(slip).getByText(`${omen.belief}.`)).toBeTruthy();
    expect(within(slip).getByText(`“${omen.end}”`, { exact: false })).toBeTruthy();
    expect(places()).toHaveLength(30);
    expect(places()[0].contains(figure())).toBe(true);
    expect(screen.getByText(/^1 dari 30 patung sudah keluar/)).toBeTruthy();
  });

  it('waits in its box until the paper is opened, with the way back to the table', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    show();
    expect(places()).toHaveLength(30);
    expect(screen.queryByRole('button', { name: 'Kejatuhan cicak' })).toBeNull();
    fireEvent.click(within(places()[0]).getByRole('button', { name: /Buka kertas hari ini/ }));
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    scrollTo.mockRestore();
  });

  it('is read again from the shelf, one at a time', () => {
    localStorage.setItem('armeniaca_omikuji_v1', JSON.stringify({ id: 'x', days: { '2026-12-25': { no: 6, action: 'tied' }, '2026-12-26': { no: 37, action: 'kept' } }, book: [6, 37] }));
    show();
    const label = () => document.querySelector('.omk-label');
    fireEvent.click(figure());
    expect(figure().getAttribute('aria-expanded')).toBe('true');
    expect(label().textContent).toContain('“Yang kaget cicaknya. Kamu aman.” 26 Desember 2026');
    fireEvent.click(screen.getByRole('button', { name: 'Kupu-kupu masuk rumah' }));
    expect(label().textContent).toContain('25 Desember 2026');
    expect(document.querySelectorAll('.omk-label')).toHaveLength(1);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(label()).toBeNull();
    fireEvent.click(figure());
    fireEvent.pointerDown(document.body);
    expect(label()).toBeNull();
    // under the top board, so the heading stays readable; a tap on the label itself frees the figures behind it
    fireEvent.click(figure());
    expect(label().className).toContain('is-under');
    expect(label().style.top).not.toBe('');
    fireEvent.pointerDown(label());
    expect(label()).toBeNull();
    // the next box waits for tomorrow
    expect(within(places()[2]).queryByRole('button')).toBeNull();
  });

  it('stands beside the ending of a friend who drew on the same day', async () => {
    const mine = drawFor(visitorId(), '2026-12-26');
    const theirs = parseFriend('2026-12-26.6');
    await open('?dari=2026-12-26.6');
    const both = screen.getByRole('region', { name: 'Kertasmu dan kertas temanmu' });
    expect(within(both).getByRole('heading', { name: 'Kejatuhan cicak' })).toBeTruthy();
    for (const r of [mine, theirs]) expect(within(both).getAllByText(`“${r.omen.end}”`).length).toBeGreaterThan(0);
  });

  it('gives way to the lines of the slips when the friend drew on another day', async () => {
    await open('?dari=2026-12-25.6');
    const both = screen.getByRole('region', { name: 'Kertasmu dan kertas temanmu' });
    expect(within(both).queryByRole('heading')).toBeNull();
    expect(within(both).getByText(parseFriend('2026-12-25.6').slip.arme)).toBeTruthy();
  });
});

describe('Omikuji: the photo in the drawer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00:00+07:00') });
    localStorage.clear();
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('lies on the slip on a small screen, with its credit, and opens full screen', async () => {
    const photo = await open();
    expect(photo.closest('.omk-slip')).toBeTruthy();
    expect(photo.closest('figure').textContent).toMatch(/Dari arsip Armeniaca, \d+ \w+ 20\d\d\./);
    fireEvent.click(photo);
    expect(screen.getByRole('dialog').querySelector('img').getAttribute('src')).toBe(photo.querySelector('img').getAttribute('src'));
  });

  it('lies beside the slip when there is room', async () => {
    vi.stubGlobal('matchMedia', (query) => ({ matches: query.includes('min-width: 900px'), addEventListener() {}, removeEventListener() {} }));
    const photo = await open();
    expect(photo.closest('.omk-slip')).toBe(null);
    expect(document.querySelectorAll('.omk-photo')).toHaveLength(1);
  });

  it('shows the way to the wardrobe once the slip is put away', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Simpan ke Buku' }));
    await pass(2000);
    expect(screen.getByRole('link', { name: 'Dandani Eli' }).getAttribute('href')).toBe('/mini-games/lemari');
  });
});
