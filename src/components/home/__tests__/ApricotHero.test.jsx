import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ApricotHero from '../apricotHero/ApricotHero';
import { SITE_CONFIG } from '../../../config/siteConfig';

const { titleLines, subtitle, photo, primaryCta, secondaryCta, wrapped } = SITE_CONFIG.home.hero;
const show = async (props) => {
  const view = render(<MemoryRouter><ApricotHero {...props} /></MemoryRouter>);
  await act(async () => {});
  return view;
};

describe('ApricotHero', () => {
  // jsdom draws nothing: no canvas context, as on a phone out of memory.
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.documentElement.className = '';
    document.getElementById('preloader')?.remove();
  });

  it('is complete without the drawings: title, Eli, both links', async () => {
    const { container } = await show();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(titleLines.join(' '));
    expect(screen.getByText(subtitle)).toBeTruthy();
    expect(screen.getByRole('img', { name: photo.alt }).getAttribute('src')).toBe(photo.src);
    expect(screen.getByRole('link', { name: primaryCta.label }).getAttribute('href')).toBe('/gallery');
    expect(screen.getByRole('link', { name: secondaryCta.label }).getAttribute('href')).toBe('/about');
    expect(container.querySelector('.apricot').className).toBe('apricot is-on is-open has-photo');
  });

  it("names Eli's next show only when there is one", async () => {
    await show();
    expect(screen.queryByRole('link', { name: /hari lagi/ })).toBeNull();
    await show({ nextShow: { title: 'Pertaruhan Cinta', when: '4 hari lagi' } });
    expect(screen.getByRole('link', { name: 'Pertaruhan Cinta 4 hari lagi' }).getAttribute('href')).toBe('/schedule');
  });

  it('goes on without the Wrapped button after its end date', async () => {
    const first = await show();
    expect(screen.getByRole('link', { name: new RegExp(wrapped.label) })).toBeTruthy();
    first.unmount();
    vi.useFakeTimers({ now: new Date(wrapped.availableUntilIso), toFake: ['Date'] });
    const { container } = await show();
    expect(screen.queryByRole('link', { name: new RegExp(wrapped.label) })).toBeNull();
    expect(container.querySelector('.apricot').classList.contains('without-wrapped')).toBe(true);
  });

  it('keeps the branch and the rest back while the sea of the Wrapped welcome is over it', async () => {
    const { container, rerender } = await show({ held: true });
    const hero = container.querySelector('.apricot');
    expect(hero.className).toBe('apricot is-on has-photo');
    await act(async () => rerender(<MemoryRouter><ApricotHero /></MemoryRouter>));
    expect(hero.className).toBe('apricot is-on is-open has-photo');
    // They come at once then, however long the visitor has looked at the sea.
    expect(hero.style.getPropertyValue('--elapsed')).toBe('60s');
  });

  it('takes over from the splash of the home page', async () => {
    document.documentElement.className = 'splash-home';
    document.body.insertAdjacentHTML('beforeend', '<div id="preloader"></div>');
    await show();
    expect(document.getElementById('preloader').classList.contains('is-hidden')).toBe(true);
  });
});
