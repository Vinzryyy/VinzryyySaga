import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WrappedInvite from '../WrappedInvite';
import { SITE_CONFIG } from '../../../config/siteConfig';
import { isWrappedInviteOpen } from '../../../lib/wrappedInvite';

const { wrapped } = SITE_CONFIG.home.hero;
const end = Date.parse(wrapped.availableUntilIso);

describe('WrappedInvite', () => {
  it('leads to Eli 2026 Wrapped', () => {
    render(<MemoryRouter><WrappedInvite /></MemoryRouter>);
    expect(screen.getByRole('link', { name: `${wrapped.label} ${wrapped.line}` }).getAttribute('href')).toBe('/wrapped-2026');
  });

  it('is up until its end date', () => {
    expect(end).toBeGreaterThan(Date.parse('2026-12-31T23:59:59+07:00'));
    expect(isWrappedInviteOpen(end - 1)).toBe(true);
    expect(isWrappedInviteOpen(end)).toBe(false);
  });

  it('leaves the page reachable from the navbar afterwards', () => {
    const items = SITE_CONFIG.navigation.main.flatMap((i) => i.children ?? []);
    expect(items.find((i) => i.hash === 'wrapped-2026')?.availableUntilIso).toBeUndefined();
    expect(items.some((i) => i.hash === 'wrapped-2026')).toBe(true);
  });
});
