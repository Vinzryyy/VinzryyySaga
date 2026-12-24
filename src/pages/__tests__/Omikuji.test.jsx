import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../lib/playCounter', () => ({ countPlay: vi.fn(() => Promise.resolve(false)) }));

const { default: Omikuji } = await import('../Omikuji');

const show = () => render(<HelmetProvider><MemoryRouter initialEntries={['/mini-games/omikuji']}><Omikuji /></MemoryRouter></HelmetProvider>);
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
