import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LightboxProvider, useLightbox } from '../../../context/LightboxContext';

const Buka = ({ foto }) => {
  const { open } = useLightbox();
  return <button type="button" onClick={() => open([foto], 0)}>buka</button>;
};
const tampil = (foto) => {
  render(<LightboxProvider><Buka foto={{ url: '/archive/x/x-A.webp', location: 'Nuanu Creative City, Bali', ...foto }} /></LightboxProvider>);
  fireEvent.click(screen.getByText('buka'));
};

describe('Lightbox', () => {
  afterEach(cleanup);

  it('shows the day of the event, not the day it was posted', () => {
    tampil({ title: 'Healix The Fest', date: '2026-11-29', eventDate: '2026-11-28', era: '2026' });
    expect(screen.getByText('28 November 2026')).toBeTruthy();
    expect(screen.queryByText('29 November 2026')).toBeNull();
    expect(screen.getByText('Nuanu Creative City, Bali')).toBeTruthy();
  });

  it('leaves out the year of the post, which can be a later one', () => {
    tampil({ title: 'Kerlap Kerlip Fest', date: '2024-05-17', eventDate: '2023-10-01', era: '2024' });
    expect(screen.getByText('1 Oktober 2023')).toBeTruthy();
    expect(screen.queryByText('2024')).toBeNull();
  });

  it('falls back to the post date, then to the year', () => {
    tampil({ title: 'Tanpa tanggal acara', date: '2024-05-17', era: '2024' });
    expect(screen.getByText('17 Mei 2024')).toBeTruthy();
    cleanup();
    tampil({ title: 'Hanya tahun', date: null, era: '2024' });
    expect(screen.getByText('2024')).toBeTruthy();
  });
});
