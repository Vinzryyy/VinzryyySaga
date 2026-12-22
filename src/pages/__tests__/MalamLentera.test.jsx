import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import MalamLentera from '../MalamLentera';
import { ARME_LINE } from '../../data/malamLentera';
import { ELI_TIMELINE } from '../../data/eliProfile';
import { LENTERA, MY_LANTERNS_KEY, fmtLantern, lenteraDates } from '../../lib/malamLentera';
import { shareOrDownload } from '../../lib/storyCard';
import { drawLanternCard } from '../../components/lentera/lenteraCard';

// Every expectation comes from the tunables, so retuning the event doesn't break this.
const DAY = 86_400_000;
const M = LENTERA.milestones;
const titleOf = (m) => ELI_TIMELINE.find((e) => e.id === m.moment).title;
const DATES = lenteraDates();

// jsdom plays no audio. Each test file has its own jsdom, so these stay here.
const play = vi.fn(() => Promise.resolve());
window.HTMLMediaElement.prototype.play = play;
window.HTMLMediaElement.prototype.pause = () => {};

let liveCount = 0;
vi.mock('../../lib/treeDb', () => ({
  subscribeToTreeSupports: (cb) => {
    cb(liveCount);
    return () => {};
  },
}));
vi.mock('../../lib/storyCard', async (importOriginal) => ({
  ...(await importOriginal()),
  shareOrDownload: vi.fn(() => 'shared'),
}));
// jsdom has no canvas: the card comes back as a canvas that hands over a Blob.
vi.mock('../../components/lentera/lenteraCard', () => ({
  drawLanternCard: vi.fn(async () => ({ toBlob: (cb) => cb(new Blob(['card'], { type: 'image/jpeg' })) })),
}));

const renderAt = async (now, count) => {
  vi.setSystemTime(now);
  liveCount = count;
  render(
    <HelmetProvider>
      <MemoryRouter>
        <MalamLentera />
      </MemoryRouter>
    </HelmetProvider>,
  );
  // Let the lazy treeDb import and the card drawing settle.
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  URL.createObjectURL = vi.fn(() => 'blob:card');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('Malam Lentera page', () => {
  it('shows the live count, the lit and locked milestones, and the way to the tree', async () => {
    await renderAt(LENTERA.startsAt + 2 * DAY, M[7].at + 40);
    expect(screen.getByText(fmtLantern(M[7].at + 40))).toBeInTheDocument();
    expect(screen.getByText(`8 dari ${M.length} lentera besar menyala`)).toBeInTheDocument();
    expect(screen.getByText(`+${fmtLantern(M[8].at - M[7].at - 40)} lagi menuju lentera besar ke-9`)).toBeInTheDocument();
    expect(screen.getByText(titleOf(M[7]))).toBeInTheDocument();
    expect(screen.queryByText(titleOf(M[8]))).toBeNull();
    expect(screen.getAllByRole('link', { name: /Nyalakan lentera/ })[0]).toHaveAttribute('href', '/26');
    expect(screen.queryByText(`“${ARME_LINE.text}”`)).toBeNull();
    expect(screen.getByText(/Kartumu muncul di sini/)).toBeInTheDocument();
  });

  it('lights up on the anniversary night, with Arme\'s line on a tap', async () => {
    await renderAt(LENTERA.lightsUpAt + 3_600_000, M.at(-1).at + 50);
    expect(screen.getByText(`${M.length} dari ${M.length} lentera besar menyala`)).toBeInTheDocument();
    expect(screen.getByText(titleOf(M.at(-1)))).toBeInTheDocument();
    expect(screen.getByText(`“${ARME_LINE.text}”`)).toBeInTheDocument();
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Dengar suara Arme/ }));
    expect(play).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Hentikan/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps lantern 15 waiting for its night when the count gets there early', async () => {
    await renderAt(LENTERA.lightsUpAt - DAY, M.at(-1).at + 50);
    expect(screen.getByText(`${M.length - 1} dari ${M.length} lentera besar menyala`)).toBeInTheDocument();
    expect(screen.getByText(`Lentera besar ke-15 sudah siap, menyala di malam ${DATES.lightsUp}`)).toBeInTheDocument();
  });

  it("draws the visitor's card before the tap, and shares it straight from the tap", async () => {
    localStorage.setItem(MY_LANTERNS_KEY, JSON.stringify({ mine: [M[7].at - 15, M[7].at] }));
    await renderAt(LENTERA.startsAt + 3 * DAY, M[7].at + 90);
    expect(screen.getByText(`Aku menyalakan lentera ke-${fmtLantern(M[7].at)}`)).toBeInTheDocument();
    expect(drawLanternCard).toHaveBeenLastCalledWith(
      expect.objectContaining({ number: fmtLantern(M[7].at), note: `Lentera ini membuka momen ke-8: ${titleOf(M[7])}` }),
    );
    expect(screen.getByRole('img', { name: /Aku menyalakan lentera ke-/ })).toHaveAttribute('src', 'blob:card');

    fireEvent.click(screen.getByRole('button', { name: /Bagikan kartu/ }));
    expect(shareOrDownload).toHaveBeenCalledWith(expect.any(Blob), `malam-lentera-ke-${M[7].at}.jpg`, 'Malam Lentera');

    fireEvent.change(screen.getByRole('combobox'), { target: { value: String(M[7].at - 15) } });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(drawLanternCard).toHaveBeenLastCalledWith(
      expect.objectContaining({ number: fmtLantern(M[7].at - 15), note: 'Satu dari 2 lentera yang kunyalakan di Pohon untuk Eli' }),
    );
  });

  it('keeps every lantern dark before the event', async () => {
    await renderAt(LENTERA.startsAt - DAY, M[2].at);
    expect(screen.getByText(`0 dari ${M.length} lentera besar menyala`)).toBeInTheDocument();
    expect(screen.getByText(`Lentera pertama menyala ${DATES.starts}`)).toBeInTheDocument();
  });

  it('says thank you after the end', async () => {
    await renderAt(LENTERA.endsAt + DAY, M.at(-1).at + 120);
    expect(screen.getByText(/Malam Lentera sudah usai/)).toBeInTheDocument();
    expect(screen.getByText(`${M.length} dari ${M.length} lentera besar menyala`)).toBeInTheDocument();
    expect(screen.getByText('Kelima belas lentera besar sudah menyala')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Nyalakan lentera/ })).toBeNull();
  });
});
