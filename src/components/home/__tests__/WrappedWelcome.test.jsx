import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { WELCOME_KEY, warmWrapped } from '../../../lib/wrappedInvite';
import WrappedWelcome from '../WrappedWelcome';

vi.mock('../../../pages/Wrapped2026', () => ({ default: () => null }));
vi.mock('../../wrapped/mesin', () => ({ bukaWrapped: () => {} }));
vi.mock('../../../lib/wrappedInvite', async (load) => {
  const real = await load();
  return { ...real, warmWrapped: vi.fn(real.warmWrapped) };
});

const { showModal, close } = HTMLDialogElement.prototype;
const Place = () => {
  const { pathname, state } = useLocation();
  return <output>{pathname}{state?.dive ? ' dive' : ''}</output>;
};
const start = (onLeave = vi.fn()) => {
  render(
    <MemoryRouter>
      <Place />
      <Routes>
        <Route path="/" element={<WrappedWelcome onLeave={onLeave} />} />
        <Route path="*" element={null} />
      </Routes>
    </MemoryRouter>,
  );
  return onLeave;
};
const box = () => document.querySelector('dialog');
const opened = () => waitFor(() => expect(box().open).toBe(true), { timeout: 4000 });

describe('WrappedWelcome', () => {
  beforeEach(() => {
    localStorage.clear();
    warmWrapped.mockClear();
    HTMLDialogElement.prototype.showModal = function open() { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function shut() { this.removeAttribute('open'); };
    document.body.insertAdjacentHTML('afterbegin', '<div id="preloader"></div>');
  });
  afterEach(() => {
    cleanup(); // it closes the dialog, so before the stand-ins go
    document.getElementById('preloader')?.remove();
    Object.assign(HTMLDialogElement.prototype, { showModal, close });
  });
  const clear = () => act(async () => { document.getElementById('preloader').classList.add('is-hidden'); });

  it('waits for the splash, then opens and holds the page still', async () => {
    start();
    await act(() => new Promise((r) => { setTimeout(r, 450); }));
    expect(box().open).toBe(false);
    await clear();
    await opened();
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.activeElement).toBe(document.querySelector('.ww-text'));
    expect(localStorage.getItem(WELCOME_KEY)).toBe(null); // not answered yet
  });

  it('fetches Wrapped only once it is open, while the visitor reads', async () => {
    start();
    await clear();
    expect(warmWrapped).not.toHaveBeenCalled();
    await opened();
    await waitFor(() => expect(warmWrapped).toHaveBeenCalledOnce());
  });

  it('"Lihat Wrapped 2026" dives into the page', async () => {
    const onLeave = start();
    await clear();
    await opened();
    fireEvent.click(screen.getByRole('link', { name: 'Lihat Wrapped 2026' }));
    expect(box().dataset.leaving).toBe('dive');
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('/wrapped-2026 dive'));
    expect(localStorage.getItem(WELCOME_KEY)).toBe('dismissed');
    expect(document.documentElement.style.overflow).toBe('');
    expect(onLeave).not.toHaveBeenCalled();
  });

  it.each([
    ['the button', () => fireEvent.click(screen.getByRole('button', { name: 'Masuk ke Armeniaca' }))],
    ['Escape', () => fireEvent(box(), new Event('cancel', { cancelable: true }))],
    ['the page above the water', () => fireEvent.click(document.querySelector('.ww-page'))],
  ])('%s leads to the home page', async (_, answer) => {
    const onLeave = start();
    await clear();
    await opened();
    answer();
    expect(box().dataset.leaving).toBe('drain');
    await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());
    expect(localStorage.getItem(WELCOME_KEY)).toBe('dismissed');
    expect(screen.getByRole('status').textContent).toBe('/');
  });

  it('leaves a click for a new tab to the browser', async () => {
    start();
    await clear();
    await opened();
    fireEvent.click(screen.getByRole('link', { name: 'Lihat Wrapped 2026' }), { ctrlKey: true });
    expect(box().dataset.leaving).toBeUndefined();
  });
});
