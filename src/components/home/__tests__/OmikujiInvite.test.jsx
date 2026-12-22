import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OmikujiInvite from '../OmikujiInvite';

const at = (iso) => vi.setSystemTime(new Date(iso));
const show = () => render(<MemoryRouter><OmikujiInvite /></MemoryRouter>);
const openSlip = (date, no) => localStorage.setItem('armeniaca_omikuji_v1', JSON.stringify({ id: 'uji', days: { [date]: { no, action: null } }, book: [no], facts: [], tied: 0 }));

describe('OmikujiInvite', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); localStorage.clear(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('invites on an ordinary day and links to the game', () => {
    at('2026-12-22T12:00:00+07:00');
    show();
    expect(screen.getByRole('heading').textContent).toBe('Ambil Omikuji hari ini');
    expect(screen.getByRole('link').getAttribute('href')).toBe('/mini-games/omikuji');
    expect(screen.queryByText(/Edisi/)).toBeNull();
  });

  it('announces the New Year edition from midnight WIB on 31 December', () => {
    at('2026-12-31T00:01:00+07:00');
    show();
    expect(screen.getByText(/· Edisi Tahun Baru$/)).toBeTruthy();
    expect(screen.getByText(/cap 2027/)).toBeTruthy();
  });

  it("shows today's slip once opened, and invites again the next day", () => {
    at('2026-12-22T23:00:00+07:00');
    openSlip('2026-12-22', 6);
    show();
    expect(screen.getByRole('heading').textContent).toBe('Kertasmu hari ini: 末吉');
    expect(screen.getByText(/Keberuntunganmu lagi antre/)).toBeTruthy();
    at('2026-12-23T00:01:00+07:00');
    act(() => { fireEvent.focus(window); });
    expect(screen.getByRole('heading').textContent).toBe('Ambil Omikuji hari ini');
  });
});
