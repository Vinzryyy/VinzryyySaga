import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EliTree from '../EliTree';
import { LENTERA_FRAME } from '../../../data/malamLentera';
import { LENTERA, fmtLantern, readMyLanterns } from '../../../lib/malamLentera';

// Malam Lentera on the tree: the lantern skin while the event runs, and the
// lantern number each watering earns (the total right after it).

const DAY = 86_400_000;
const M = LENTERA.milestones;
const tree = vi.hoisted(() => ({ count: 0, listener: null }));

vi.mock('../../../lib/treeDb', () => ({
  MAX_PER_DAY: 5,
  subscribeToTreeSupports: (cb) => {
    tree.listener = cb;
    cb(tree.count);
    return () => {};
  },
  // Like Firebase: the listener hears the new total before the write resolves.
  incrementTreeSupports: vi.fn(async () => {
    tree.count += 1;
    tree.listener?.(tree.count);
    return { ok: true };
  }),
}));
vi.mock('../../../lib/wishesDb', () => ({
  subscribeToWishes: (cb) => {
    cb([]);
    return () => {};
  },
}));
vi.mock('../../../lib/firebase', () => ({ isFirebaseConfigured: true }));

const renderAt = (now, count) => {
  vi.setSystemTime(now);
  tree.count = count;
  render(
    <MemoryRouter>
      <EliTree />
    </MemoryRouter>,
  );
};

const water = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /\(\d\/5\)/ }));
  });
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('EliTree during Malam Lentera', () => {
  it('turns the watering into lanterns', () => {
    renderAt(LENTERA.startsAt + DAY, M[7].at + 40);
    expect(screen.getByText('Lentera Menyala')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nyalakan Lentera (5/5)' })).toBeInTheDocument();
    expect(screen.getByText(`Malam Lentera · ${LENTERA_FRAME}`)).toBeInTheDocument();
    expect(screen.getByText(`8 dari ${M.length} lentera besar menyala`)).toBeInTheDocument();
    expect(screen.getByText(`lentera besar ke-9`)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /8 dari 15 lentera besar menyala/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Lihat kelima belas lenteranya/ })).toHaveAttribute('href', '/malam-lentera');
  });

  it('gives each watering its lantern number and keeps it for the card', async () => {
    renderAt(LENTERA.startsAt + DAY, M[7].at + 40);
    await water();
    const n = M[7].at + 41;
    expect(screen.getByText(new RegExp(`Lentera ke-${fmtLantern(n)} menyala!`))).toBeInTheDocument();
    expect(readMyLanterns()).toEqual([n]);
    expect(screen.getByRole('link', { name: /Lihat kartu lenteramu/ })).toHaveAttribute('href', '/malam-lentera#kartu');
    expect(screen.getByText(`Lentera terakhirmu: ke-${fmtLantern(n)}`)).toBeInTheDocument();
    await water();
    expect(readMyLanterns()).toEqual([n, n + 1]);
    expect(screen.getByRole('button', { name: 'Nyalakan Lentera (3/5)' })).toBeInTheDocument();
  });

  it('brings the night sky on the anniversary night', () => {
    renderAt(LENTERA.lightsUpAt + 3_600_000, M.at(-1).at + 5);
    expect(screen.getByRole('img', { name: /15 dari 15 lentera besar menyala/ })).toBeInTheDocument();
    expect(screen.getByText(/Angka 15-nya sudah menyala/)).toBeInTheDocument();
    expect(screen.getByText('Kelima belas lentera besar menyala')).toBeInTheDocument();
  });
});

describe('EliTree outside Malam Lentera', () => {
  it('is the plain tree before the event, and keeps no lantern', async () => {
    renderAt(LENTERA.startsAt - DAY, M[2].at);
    expect(screen.getByText('Dukungan Terkumpul')).toBeInTheDocument();
    expect(screen.queryByText(/Malam Lentera/)).toBeNull();
    await water();
    expect(screen.getByText(/Terima kasih! Kamu dapat/)).toBeInTheDocument();
    expect(readMyLanterns()).toEqual([]);
  });

  it('links to the keepsake after the end', () => {
    renderAt(LENTERA.endsAt + DAY, M.at(-1).at + 120);
    expect(screen.getByRole('button', { name: 'Nyiram Pohon (5/5)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Kenangan Malam Lentera/ })).toHaveAttribute('href', '/malam-lentera');
  });
});
