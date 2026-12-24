import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../lib/playCounter', () => ({ countPlay: vi.fn(() => Promise.resolve(false)) }));

const { default: Omikuji } = await import('../Omikuji');
const { LightboxProvider } = await import('../../context/LightboxContext');

const show = () => render(
  <HelmetProvider><MemoryRouter initialEntries={['/mini-games/omikuji']}><LightboxProvider><Omikuji /></LightboxProvider></MemoryRouter></HelmetProvider>,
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

describe('Omikuji: the photo in the drawer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00:00+07:00') });
    localStorage.clear();
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  const open = async () => {
    show();
    for (let n = 0; n < 5; n++) {
      fireEvent.click(button(), { detail: 0 });
      await pass(40);
    }
    await pass(3000);
    fireEvent.click(screen.getByRole('button', { name: 'Ambil kertasnya' }));
    await pass(1500);
    return screen.getByRole('button', { name: /^Perbesar foto Eli di laci \d+$/ });
  };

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
