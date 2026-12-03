import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import KapanIni from '../KapanIni';
import { countPlay } from '../../lib/playCounter';
import { shareOrDownload } from '../../lib/storyCard';
import { slugify } from '../../lib/moments';
import { KAPAN_KEY, MONTHS_SHORT, buildSchedule, monthRange, monthYear } from '../../lib/kapanIni';

vi.mock('../../lib/playCounter', () => ({ countPlay: vi.fn(() => Promise.resolve(false)) }));
vi.mock('../../lib/storyCard', async (importOriginal) => ({
  ...(await importOriginal()),
  shareOrDownload: vi.fn(() => 'downloaded'),
}));

const EVENTS = [
  ['Ragnarok Stars 2023', '2023-10-07'],
  ['Wonderful Kukar Festival 2023', '2023-12-02'],
  ['Cilacap Fair 2024', '2024-05-09'],
  ['DSocial Fest Serang', '2024-05-31'],
  ['Vocanight Semarang 2024', '2024-06-09'],
  ['Telkomsel Awards', '2024-07-17'],
  ['Konser Raya Indosiar 31', '2026-01-10'],
  ['SCTV Awards 2026', '2026-11-20'],
];
const ITEMS = EVENTS.flatMap(([event, date], i) =>
  [0, 1].map((k) => ({ id: `p${i}${k}`, webp: `/archive/x/thumbs/x-p${i}${k}.webp`, date, year: date.slice(0, 4), event, added: '2026-11-20' })),
);
const DAY = '2026-12-05'; // puzzle #3
const SCHEDULE = buildSchedule(ITEMS, DAY);
const TODAY = SCHEDULE.at(-1).photo;
const RANGE = monthRange(ITEMS);
const MONTHS = Array.from({ length: RANGE.max - RANGE.min + 1 }, (_, i) => RANGE.min + i);
const wrongFor = (photo) => MONTHS.filter((m) => m !== photo.mi);

// jsdom loads no images and has no canvas: an Image that "loads" a 400×600
// photo, a 2D context that records, and a stage with a size.
class FakeImage {
  constructor() {
    this.naturalWidth = 400;
    this.naturalHeight = 600;
  }
  set src(v) {
    this.url = v;
    setTimeout(() => this.onload?.(), 0);
  }
  get src() {
    return this.url;
  }
}
const fakeContext = () => {
  const noop = () => {};
  return {
    font: '10px serif',
    measureText: (text) => ({ width: [...text].length * 20 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(140) }),
    drawImage: noop, fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arcTo: noop, fill: noop, stroke: noop, fillText: noop,
  };
};

const renderPage = (search = `?hari=${DAY}`) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/mini-games/kapan-ini${search}`]}>
        <KapanIni />
      </MemoryRouter>
    </HelmetProvider>,
  );

/** Pick a month in the picker and send it. */
const guess = (mi) => {
  const { year, month } = monthYear(mi);
  fireEvent.click(screen.getByRole('button', { name: String(year) }));
  fireEvent.click(screen.getByRole('button', { name: MONTHS_SHORT[month] }));
  fireEvent.click(screen.getByRole('button', { name: `Tebak ${MONTHS_SHORT[month]} ${year}` }));
};

const stored = (key = KAPAN_KEY) => JSON.parse(localStorage.getItem(key));
const spies = [];

describe('Kapan Ini? page', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ items: ITEMS }) }));
    vi.stubGlobal('Image', FakeImage);
    spies.push(
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function getContext() {
        this.fake ||= fakeContext();
        return this.fake;
      }),
      vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb, type) => cb(new Blob(['png'], { type }))),
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(328),
      vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(300),
    );
  });
  afterEach(() => {
    cleanup();
    spies.splice(0).forEach((s) => s.mockRestore());
    vi.unstubAllGlobals();
    delete navigator.share;
  });

  it('plays today’s puzzle to the end: hints, a sharper mosaic, the bonus, the photo with its credit', async () => {
    navigator.share = vi.fn(() => Promise.resolve());
    renderPage();
    expect(await screen.findByText(/Harian #3/)).toBeTruthy();
    expect(await screen.findByRole('img', { name: 'Mozaik foto, tahap 1 dari 6' })).toBeTruthy();

    const wrong = wrongFor(TODAY)[0];
    guess(wrong);
    expect(countPlay).toHaveBeenCalledWith('kapan');
    expect(screen.getByText(/^(Bukan|Dekat!)/)).toBeTruthy();
    expect(await screen.findByRole('img', { name: 'Mozaik foto, tahap 2 dari 6' })).toBeTruthy();
    expect(stored().day.guesses).toEqual([wrong]);

    guess(TODAY.mi);
    expect(screen.getByRole('heading', { name: 'Momen ini dari acara apa?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: TODAY.name }));

    expect(await screen.findByRole('heading', { name: /2\/6/ })).toBeTruthy();
    const photo = await screen.findByRole('img', { name: new RegExp(`^Eli di ${TODAY.name}`) });
    expect(photo.getAttribute('src')).toBe(TODAY.webp.replace('/thumbs/', '/'));
    expect(screen.getByRole('link', { name: '@armeniaca15' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Album momennya/ }).getAttribute('href')).toBe(`/momen/${TODAY.date}-${slugify(TODAY.event)}`);
    expect(screen.getByRole('link', { name: new RegExp(`Memoria ${TODAY.date.slice(0, 4)}`) })).toBeTruthy();

    // Saved once, with the streak and buah of the arcade.
    expect(stored().stats).toMatchObject({ played: 1, wins: 1, dist: [0, 1, 0, 0, 0, 0], streak: 1 });
    expect(stored().day).toMatchObject({ done: true, solved: true, bonus: 'right' });
    expect(stored('armeniaca_streak_v1')).toMatchObject({ current: 1, last: DAY });
    expect(stored('armeniaca_game_buah').got).toEqual({ kapan: 2 });
    expect(screen.getByText(/\+2 🍑 buah/)).toBeTruthy();

    // Text + link first; then the story card, shared straight from the tap.
    fireEvent.click(screen.getByRole('button', { name: /Bagikan/ }));
    expect(navigator.share).toHaveBeenCalledWith({ text: expect.stringMatching(/^Kapan Ini\? #3 · 2\/6 ⭐\n(⏪|◀️|▶️|⏩)✅\nhttps:\/\/\S+\/mini-games\/kapan-ini$/) });
    fireEvent.click(await screen.findByRole('button', { name: /Kartu Story/ }));
    expect(shareOrDownload).toHaveBeenCalledWith(expect.any(Blob), 'kapan-ini-3.png', 'Kapan Ini?');
  });

  it('resumes after a reload and never counts a day twice', async () => {
    renderPage();
    await screen.findByText(/Harian #3/);
    guess(wrongFor(TODAY)[1]);
    cleanup();

    renderPage();
    expect(await screen.findByRole('img', { name: 'Mozaik foto, tahap 2 dari 6' })).toBeTruthy();
    guess(TODAY.mi);
    fireEvent.click(screen.getByRole('button', { name: 'Lewati bonus' }));
    expect(await screen.findByRole('heading', { name: /2\/6/ })).toBeTruthy();
    cleanup();

    renderPage();
    expect(await screen.findByRole('heading', { name: /2\/6/ })).toBeTruthy();
    expect(stored().stats.played).toBe(1);
  });

  it('counts a miss: X/6, the streak still grows, no buah', async () => {
    renderPage();
    await screen.findByText(/Harian #3/);
    wrongFor(TODAY).slice(0, 6).forEach(guess);
    expect(screen.getByText(/^Belum ketemu/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lewati bonus' }));
    expect(await screen.findByRole('heading', { name: /X\/6/ })).toBeTruthy();
    expect(stored().stats).toMatchObject({ played: 1, wins: 0, streak: 0 });
    expect(stored('armeniaca_streak_v1')).toMatchObject({ current: 1 });
    expect(localStorage.getItem('armeniaca_game_buah')).toBe(null);
  });

  it('plays past puzzles in Latihan without touching today or the stats', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    renderPage();
    await screen.findByText(/Harian #3/);
    fireEvent.click(screen.getByRole('tab', { name: 'Latihan' }));
    expect(await screen.findByText(/Latihan · teka-teki #1/)).toBeTruthy();
    const past = SCHEDULE[0].photo;
    guess(wrongFor(past)[0]);
    guess(past.mi);
    fireEvent.click(screen.getByRole('button', { name: 'Lewati bonus' }));
    expect(await screen.findByText(/Hasil latihan tidak masuk statistik/)).toBeTruthy();
    expect(localStorage.getItem(KAPAN_KEY)).toBe(null);
    expect(localStorage.getItem('armeniaca_streak_v1')).toBe(null);
    expect(countPlay).toHaveBeenCalledWith('kapan');

    fireEvent.click(screen.getByRole('button', { name: 'Main lagi' }));
    expect(await screen.findByText(/Latihan · teka-teki #2/)).toBeTruthy();
    Math.random.mockRestore();
  });

  it('says when #1 opens, before launch', async () => {
    renderPage('?hari=2026-12-02');
    expect(await screen.findByText('Teka-teki pertama terbuka besok.')).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Latihan' })).toBe(null);
  });
});
