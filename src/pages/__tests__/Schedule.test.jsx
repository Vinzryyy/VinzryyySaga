import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Schedule from '../Schedule';
import EliStatusHero from '../../components/home/EliStatusHero';
import { BOTS_STOPPED_DAYS, OFFICIAL_SCHEDULE_URL, loadSchedule } from '../../lib/scheduleSource';

// What visitors read when nothing is scheduled: "no shows" only while the
// bots still get through, otherwise that the list may be incomplete.

vi.mock('../../lib/scheduleSource', async (importOriginal) => ({ ...(await importOriginal()), loadSchedule: vi.fn() }));

const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
const show = (ui, botFetchedAt) => {
  loadSchedule.mockResolvedValue({ events: [], botFetchedAt, fetchedAt: botFetchedAt });
  render(
    <HelmetProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </HelmetProvider>,
  );
};

beforeEach(() => vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline')))));
afterEach(() => vi.unstubAllGlobals());

describe('/schedule', () => {
  it('says the bots have stopped, since when, and where to check', async () => {
    show(<Schedule />, '2026-12-05T20:38:57.967Z');
    expect(await screen.findByText('Pembaruan otomatis sedang berhenti.')).toBeInTheDocument();
    expect(screen.getByText(/Data resmi terakhir yang terbaca: 6 Desember 2026\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'jkt48.com' })).toHaveAttribute('href', OFFICIAL_SCHEDULE_URL);
    expect(screen.getByText('Belum ada show Eli yang tercatat ke depan.')).toBeInTheDocument();
    expect(screen.queryByText(/Diperbarui otomatis/)).toBeNull();
  });

  it('keeps the plain wording while they work', async () => {
    show(<Schedule />, daysAgo(BOTS_STOPPED_DAYS - 1));
    expect(await screen.findByText('Belum ada show Eli yang dijadwalkan ke depan.')).toBeInTheDocument();
    expect(screen.queryByText(/sedang berhenti/)).toBeNull();
  });
});

describe('the status card on the home page', () => {
  it('sends fans to jkt48.com instead of saying nothing is scheduled', async () => {
    show(<EliStatusHero />, daysAgo(BOTS_STOPPED_DAYS + 1));
    expect(await screen.findByRole('link', { name: 'Cek jkt48.com' })).toHaveAttribute('href', OFFICIAL_SCHEDULE_URL);
    expect(screen.queryByText('Belum dijadwalkan')).toBeNull();
  });

  it('says so when nothing is scheduled', async () => {
    show(<EliStatusHero />, daysAgo(0));
    expect(await screen.findByText(/^Update/)).toBeInTheDocument();
    expect(screen.getByText('Belum dijadwalkan')).toBeInTheDocument();
  });
});
