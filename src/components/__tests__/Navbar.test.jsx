import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import Navbar from '../Navbar';

const KEY = 'navbar-hidden';
const router = {};
const Go = () => {
  const navigate = useNavigate();
  useEffect(() => {
    router.go = navigate;
  }, [navigate]);
  return null;
};
const open = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Go />
      <Navbar />
    </MemoryRouter>,
  );
const visit = (path) => act(() => router.go(path));
// The small "menu" tab is there only while the menu is hidden.
const tab = () => screen.queryByRole('button', { name: 'Tampilkan menu' });

describe('Navbar on the full-screen pages', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it.each(['/armeniacaTown', '/armeniacaTown/peta', '/mini-games/lemari'])('hides on %s and comes back afterwards', (page) => {
    open();
    expect(tab()).toBeNull();
    visit(page);
    expect(tab()).not.toBeNull();
    visit('/gallery');
    expect(tab()).toBeNull();
  });

  it('comes back too when the visit began in the town, room after room', () => {
    open('/armeniacaTown');
    visit('/armeniacaTown/peta');
    visit('/armeniacaTown/r1');
    expect(tab()).not.toBeNull();
    visit('/');
    expect(tab()).toBeNull();
  });

  it('stays hidden for a visitor who had hidden it', () => {
    localStorage.setItem(KEY, '1');
    open();
    visit('/armeniacaTown');
    visit('/');
    expect(tab()).not.toBeNull();
  });

  it('remembers a press on an ordinary page only', () => {
    localStorage.setItem(KEY, '1');
    open();
    visit('/armeniacaTown');
    fireEvent.click(tab());
    expect(tab()).toBeNull();
    expect(localStorage.getItem(KEY)).toBe('1');
    visit('/');
    fireEvent.click(tab());
    expect(tab()).toBeNull();
    expect(localStorage.getItem(KEY)).toBe('0');
  });
});
