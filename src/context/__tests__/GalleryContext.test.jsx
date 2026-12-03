import React, { useEffect } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GalleryProvider, useGallery } from '../GalleryContext';
import Footer from '../../components/layout/Footer';

// /data/gallery-enrichments.json is ~300 KB, so it must load only when a
// component that shows enriched photos (or the footer, near the viewport)
// asks for it, and those components must still get it merged as before.

vi.mock('../../data/galleryData', () => {
  const GALLERY_IMAGES = [
    { id: 'a', url: '/archive/x/x-KEEP.webp', title: 'Placeholder', date: '2026-01-02', year: '2026', era: '2026' },
    { id: 'b', url: '/archive/x/x-PROMO.webp', title: 'Promo', date: '2026-01-01', year: '2026', era: '2026' },
  ];
  return {
    GALLERY_IMAGES,
    CATEGORIES: [{ id: 'all', label: 'All Memoria', icon: 'ri-gallery-line' }],
    getAvailableEras: () => [{ id: '2026', label: '2026' }],
    getFeaturedImages: () => [],
  };
});

const ENRICHMENTS = {
  byMediaKey: { KEEP: { eventName: 'Teater Team Dream', eventDate: '2026-01-02' } },
  excludeMediaKeys: ['PROMO'],
};

// The latest context value a Probe rendered, for the assertions.
const seen = { current: null };
let fetchMock;
beforeEach(() => {
  seen.current = null;
  fetchMock = vi.fn(async () => ({ ok: true, json: async () => ENRICHMENTS }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const enrichmentCalls = () => fetchMock.mock.calls.filter(([url]) => url === '/data/gallery-enrichments.json');

const Probe = ({ options }) => {
  const value = useGallery(options);
  useEffect(() => {
    seen.current = value;
  });
  return <p data-testid="titles">{value.images.map((img) => img.title).join('|')}</p>;
};

const renderWith = (ui) => render(<MemoryRouter><GalleryProvider>{ui}</GalleryProvider></MemoryRouter>);

describe('GalleryProvider enrichments', () => {
  it('loads and merges them for a component that uses the gallery', async () => {
    renderWith(<Probe />);
    await waitFor(() => expect(seen.current.enrichmentsLoaded).toBe(true));
    expect(enrichmentCalls()).toHaveLength(1);
    expect(enrichmentCalls()[0][1]).toEqual({ cache: 'no-cache' });
    expect(screen.getByTestId('titles').textContent).toBe('Teater Team Dream');
  });

  it('does not fetch them for a component that opts out, until it asks', async () => {
    renderWith(<Probe options={{ enrichments: false }} />);
    await waitFor(() => expect(seen.current.images).toHaveLength(2));
    await act(async () => {});
    expect(enrichmentCalls()).toHaveLength(0);

    act(() => seen.current.requestEnrichments());
    await waitFor(() => expect(seen.current.enrichmentsLoaded).toBe(true));
    act(() => seen.current.requestEnrichments());
    await act(async () => {});
    expect(enrichmentCalls()).toHaveLength(1);
    expect(seen.current.images.map((img) => img.title)).toEqual(['Teater Team Dream']);
  });

  it('fetches them once however many components ask', async () => {
    renderWith(<><Probe /><Probe /></>);
    await waitFor(() => expect(seen.current.enrichmentsLoaded).toBe(true));
    expect(enrichmentCalls()).toHaveLength(1);
  });
});

describe('Footer', () => {
  let observers;
  beforeEach(() => {
    observers = [];
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback, options) {
        this.callback = callback;
        this.options = options;
        observers.push(this);
      }
      observe() {}
      disconnect() {}
    });
  });

  it('asks for the enrichments only when it nears the viewport', async () => {
    renderWith(<Footer />);
    await screen.findByText(/2 frame/);
    expect(enrichmentCalls()).toHaveLength(0);

    act(() => observers[0].callback([{ isIntersecting: true }]));
    // The excluded promo photo drops out of the frame count.
    expect(await screen.findByText(/1 frame/)).toBeInTheDocument();
    expect(enrichmentCalls()).toHaveLength(1);
  });

  it('asks right away where IntersectionObserver is missing', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    renderWith(<Footer />);
    expect(await screen.findByText(/1 frame/)).toBeInTheDocument();
    expect(enrichmentCalls()).toHaveLength(1);
  });
});
