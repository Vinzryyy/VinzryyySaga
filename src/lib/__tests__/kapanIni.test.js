import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  BONUS_OPTIONS,
  EVENT_GAP,
  KAPAN_EPOCH,
  KAPAN_KEY,
  KAPAN_PATH,
  MAX_GUESSES,
  MOSAIC_CELLS,
  addResult,
  bonusOptions,
  buildSchedule,
  cleanEventName,
  eventKey,
  feasibleRange,
  finishKapanDay,
  judgeGuess,
  kapanDay,
  kapanShareText,
  kapanStats,
  kapanStatus,
  looksLikeEvent,
  monthIndex,
  monthLabel,
  monthRange,
  mosaicColors,
  mosaicGrid,
  msToNextPuzzle,
  puzzleDate,
  puzzleNumber,
  puzzlePool,
  roundOf,
  saveKapanDay,
  shareMark,
  tooAlike,
} from '../kapanIni';

// 40 events × 3 photos, one event a month from Jan 2023, all in the pool
// before puzzle #1.
const EVENTS = Array.from({ length: 40 }, (_, i) => {
  const y = 2023 + Math.floor(i / 12);
  const m = String((i % 12) + 1).padStart(2, '0');
  return { name: `Konser Kota Nomor ${i}`, date: `${y}-${m}-1${i % 9}` };
});
const ITEMS = EVENTS.flatMap((e, i) =>
  [0, 1, 2].map((k) => ({ id: `e${i}p${k}`, webp: `/t/${i}-${k}.webp`, date: e.date, year: e.date.slice(0, 4), event: e.name, h: '0'.repeat(16), added: '2026-11-20' })),
);

const at = (iso) => new Date(iso);
const NOON = (day) => at(`${day}T05:00:00Z`); // 12:00 WIB

describe('puzzle numbers', () => {
  it('counts WIB days from #1', () => {
    expect(puzzleNumber(KAPAN_EPOCH)).toBe(1);
    expect(puzzleNumber('2026-12-14')).toBe(12);
    expect(puzzleNumber('2026-12-02')).toBe(0);
    expect(puzzleNumber('2027-01-01')).toBe(30);
    expect(puzzleDate(1)).toBe(KAPAN_EPOCH);
    expect(puzzleDate(30)).toBe('2027-01-01');
  });

  it('knows how long until the next puzzle (midnight WIB)', () => {
    expect(msToNextPuzzle(at('2026-12-03T16:00:00Z'))).toBe(60 * 60 * 1000); // 23:00 WIB
    expect(msToNextPuzzle(at('2026-12-03T17:00:00Z'))).toBe(24 * 60 * 60 * 1000); // 00:00 WIB
  });
});

describe('months', () => {
  it('turns dates into month numbers and back into Indonesian labels', () => {
    expect(monthIndex('2024-06-08') - monthIndex('2023-12-31')).toBe(6);
    expect(monthLabel(monthIndex('2024-06-08'))).toBe('Jun 2024');
    expect(monthLabel(monthIndex('2025-08-01'), true)).toBe('Agustus 2025');
    expect(monthLabel(monthIndex('2026-12-03'))).toBe('Des 2026');
  });
});

describe('event names', () => {
  it('tidies a caption line for display', () => {
    expect(cleanEventName('12072025 || JKT48 ALL IN TOUR 2025 - SURABAYA')).toBe('JKT48 ALL IN TOUR 2025 - SURABAYA');
    expect(cleanEventName('040525 Soekarno–Hatta International Airport (CGK)')).toBe('Soekarno–Hatta International Airport (CGK)');
    expect(cleanEventName('"Personal Meet And Greet')).toBe('Personal Meet And Greet');
    expect(cleanEventName('DSocial Fest , Serang')).toBe('DSocial Fest, Serang');
    expect(cleanEventName('Kuala Lumpur International Airport! 🇲🇾')).toBe('Kuala Lumpur International Airport!');
    expect(cleanEventName('JKT48 OFC Event “JKT48 Psychology Project: Team Dream')).toBe('JKT48 OFC Event “JKT48 Psychology Project: Team Dream”');
    expect(cleanEventName('JKT48 & AKB48 Personal Meet and Greet Festival “Ayo Senyumlah”')).toBe('JKT48 & AKB48 Personal Meet and Greet Festival “Ayo Senyumlah”');
    expect(cleanEventName(null)).toBe('');
  });

  it('keeps event labels and drops captions', () => {
    for (const name of ['SCTV Awards 2026', 'Ekspectanica Yogyakarta 2024', 'Harmoni pemilu damai', 'HUT GTV Amazing 24', 'Bandar Udara Internasional Juanda', 'Semesta Bergoyang Jilid 2', 'Derbi Serumpun Indonesia Vs Malaysia', '05072025 || JKT48 ALL IN TOUR 2025 - SEMARANG']) {
      expect(looksLikeEvent(name), name).toBe(true);
    }
    for (const name of ['Thank you Bali !!', 'Outfit hari ini', 'TFT', '.', '24?', 'Waiting you at Q-One Music Bali 2024', 'Can’t wait for you at DSocial Fest', '“Recap in May 2024 Offairs”', 'First frame of 2026.', 'Last Event this year !!!', '나의 사랑', '「今日は最高の気分〜 」', '𝙢𝙖𝙜𝙣𝙞𝙛𝙞𝙘𝙚𝙣𝙩', 'Armeniaca’s Archive', null]) {
      expect(looksLikeEvent(name), String(name)).toBe(false);
    }
  });

  it('gives one key per event, whatever the year or spacing', () => {
    expect(eventKey('Vidio Sports Festival 2026')).toBe(eventKey('vidio sports festival'));
    expect(eventKey('PlaylistLiveFestival2024')).toBe(eventKey('Playlist Live Festival 2024'));
    expect(eventKey('Gema Fest Makassar')).not.toBe(eventKey('GemaFest Samarinda'));
  });

  it('spots bonus options that would confuse more than test', () => {
    expect(tooAlike('Gema Fest Makassar', 'GemaFest Samarinda')).toBe(true);
    expect(tooAlike('Soekarno-Hatta International Airport', 'Bandar Udara Internasional I Gusti Ngurah Rai')).toBe(true);
    expect(tooAlike('Personal Meet And Greet', 'MnG Teater sementara Surabaya')).toBe(true);
    expect(tooAlike('Ekspectanica Yogyakarta 2024', 'Yogyakarta International Airport (YIA)')).toBe(false);
    expect(tooAlike('SCTV Awards 2026', 'Telkomsel Awards')).toBe(false);
  });
});

describe('the pool', () => {
  it('keeps dated photos with an event label, and knows their month range', () => {
    const items = [
      ...ITEMS.slice(0, 3),
      { id: 'cap', date: '2024-01-01', event: 'Thank you Bali !!' },
      { id: 'nodate', date: null, event: 'SCTV Awards 2026' },
      { id: 'noevent', date: '2024-02-02', event: null },
    ];
    const pool = puzzlePool(items);
    expect(pool.map((p) => p.id)).toEqual(['e0p0', 'e0p1', 'e0p2']);
    expect(pool[0]).toMatchObject({ mi: monthIndex('2023-01-10'), name: 'Konser Kota Nomor 0' });
    expect(monthRange(ITEMS)).toEqual({ min: monthIndex(EVENTS[0].date), max: monthIndex(EVENTS[39].date) });
    expect(monthRange([])).toBe(null);
  });
});

describe('buildSchedule', () => {
  const sched = buildSchedule(ITEMS, puzzleDate(120));

  it('gives every day the same photo on every run', () => {
    expect(sched).toHaveLength(120);
    expect(sched[11]).toMatchObject({ number: 12, date: '2026-12-14' });
    expect(buildSchedule(ITEMS, puzzleDate(120)).map((e) => e.photo.id)).toEqual(sched.map((e) => e.photo.id));
    expect(buildSchedule(ITEMS, '2026-12-02')).toEqual([]);
  });

  it('shows every event once before any comes back, and never within EVENT_GAP puzzles', () => {
    const first40 = new Set(sched.slice(0, 40).map((e) => e.photo.key));
    expect(first40.size).toBe(40);
    sched.forEach((e, i) => {
      const recent = sched.slice(Math.max(0, i - EVENT_GAP), i).map((x) => x.photo.key);
      expect(recent, `#${e.number}`).not.toContain(e.photo.key);
    });
    // Fresh photos first: 120 photos, so the first 100 days repeat none.
    expect(new Set(sched.slice(0, 100).map((e) => e.photo.id)).size).toBe(100);
  });

  it('never changes a past or today’s puzzle when photos are added', () => {
    const importDay = puzzleDate(50);
    const added = [...ITEMS, ...[0, 1, 2, 3, 4].map((k) => ({ id: `new${k}`, date: `2023-0${k + 1}-20`, event: `Festival Baru ${k}`, added: importDay }))];
    const after = buildSchedule(added, puzzleDate(120));
    expect(after.slice(0, 50).map((e) => e.photo.id)).toEqual(sched.slice(0, 50).map((e) => e.photo.id));
    expect(after.slice(50).some((e) => e.photo.id.startsWith('new'))).toBe(true);
  });

  it('keeps going (photo null) on an empty archive', () => {
    expect(buildSchedule([], puzzleDate(2))).toEqual([
      { number: 1, date: KAPAN_EPOCH, photo: null },
      { number: 2, date: puzzleDate(2), photo: null },
    ]);
  });

  it('works on the real archive', () => {
    const real = JSON.parse(readFileSync(resolve(cwd(), 'public/data/memory-pool.json'), 'utf8')).items;
    const range = monthRange(real);
    const days = buildSchedule(real, puzzleDate(60));
    for (const e of days) {
      expect(e.photo, `#${e.number}`).toBeTruthy();
      expect(e.photo.mi).toBeGreaterThanOrEqual(range.min);
      expect(e.photo.mi).toBeLessThanOrEqual(range.max);
      const b = bonusOptions(real, e);
      expect(b.options, `#${e.number}`).toHaveLength(BONUS_OPTIONS);
      expect(b.options).toContain(b.answer);
    }
    expect(new Set(days.map((e) => e.photo.key)).size).toBe(60);
  });
});

describe('bonusOptions', () => {
  const NAMED = [
    ['SCTV Awards 2026', '2026-11-20'],
    ['Konser Raya Indosiar 31', '2026-01-10'],
    ['Cilacap Fair 2024', '2024-05-09'],
    ['DSocial Fest, Serang', '2024-05-31'],
    ['Soekarno-Hatta International Airport', '2024-06-17'],
    ['Yogyakarta International Airport (YIA)', '2024-06-08'],
    ['Ekspectanica Yogyakarta 2024', '2024-06-08'],
    ['Vocanight Semarang 2024', '2024-06-09'],
    ['Gema Fest Makassar', '2024-06-12'],
    ['GemaFest Samarinda', '2024-06-11'],
  ].map(([event, date], i) => ({ id: `n${i}`, date, event, added: '2026-11-20' }));

  it('offers the answer and the three nearest events, never two of a kind', () => {
    const entry = { number: 4, date: '2026-12-06', photo: puzzlePool(NAMED).find((p) => p.name.startsWith('Ekspectanica')) };
    const { options, answer } = bonusOptions(NAMED, entry);
    expect(answer).toBe('Ekspectanica Yogyakarta 2024');
    expect(options).toHaveLength(4);
    expect(new Set(options).size).toBe(4);
    expect(options).toContain(answer);
    // Same day, then a day after, then the nearer Gema Fest (the other is too alike).
    expect([...options].sort()).toEqual(['Ekspectanica Yogyakarta 2024', 'GemaFest Samarinda', 'Vocanight Semarang 2024', 'Yogyakarta International Airport (YIA)'].sort());
    expect(bonusOptions(NAMED, entry)).toEqual({ options, answer });
    for (const a of options) for (const b of options) if (a !== b) expect(tooAlike(a, b), `${a} / ${b}`).toBe(false);
  });

  it('has nothing to ask without a photo', () => {
    expect(bonusOptions(NAMED, { number: 1, date: KAPAN_EPOCH, photo: null })).toEqual({ options: [], answer: null });
  });
});

describe('guesses', () => {
  const answer = monthIndex('2024-06-08');
  const m = (iso) => monthIndex(iso);

  it('says earlier or later, and dekat within three months', () => {
    expect(judgeGuess(m('2025-01-01'), answer)).toMatchObject({ correct: false, later: false, near: false });
    expect(judgeGuess(m('2024-09-01'), answer)).toMatchObject({ later: false, near: true });
    expect(judgeGuess(m('2024-10-01'), answer)).toMatchObject({ later: false, near: false });
    expect(judgeGuess(m('2024-03-01'), answer)).toMatchObject({ later: true, near: true });
    expect(judgeGuess(m('2024-02-01'), answer)).toMatchObject({ later: true, near: false });
    expect(judgeGuess(answer, answer)).toMatchObject({ correct: true, near: false, diff: 0 });
  });

  it('ends on the right guess or the sixth, and sharpens the mosaic per miss', () => {
    expect(roundOf([], answer)).toMatchObject({ solved: false, over: false, stage: 0, score: null });
    const two = roundOf([m('2025-01-01'), answer, m('2023-01-01')], answer);
    expect(two).toMatchObject({ solved: true, over: true, misses: 1, stage: 1, score: 2 });
    expect(two.judged).toHaveLength(2);
    const lost = roundOf(Array.from({ length: 7 }, (_, i) => m(`2023-0${i + 1}-01`)), answer);
    expect(lost).toMatchObject({ solved: false, over: true, misses: MAX_GUESSES, stage: MOSAIC_CELLS.length - 1 });
    expect(lost.judged).toHaveLength(MAX_GUESSES);
  });

  it('narrows the months still possible', () => {
    const range = { min: m('2023-04-01'), max: m('2026-11-01') };
    const j = (iso) => judgeGuess(m(iso), answer);
    expect(feasibleRange([j('2025-01-01')], range)).toEqual({ min: range.min, max: m('2024-09-01') });
    expect(feasibleRange([j('2025-01-01'), j('2024-03-01')], range)).toEqual({ min: m('2024-04-01'), max: m('2024-06-01') });
    expect(feasibleRange([j('2024-08-01')], range)).toEqual({ min: m('2024-05-01'), max: m('2024-07-01') });
    expect(feasibleRange([j('2024-06-01')], range)).toEqual({ min: answer, max: answer });
  });
});

describe('mosaic', () => {
  it('fits square cells to the frame, counted on the short side', () => {
    expect(mosaicGrid(400, 600, 6)).toEqual({ cols: 6, rows: 9 });
    expect(mosaicGrid(600, 400, 6)).toEqual({ cols: 9, rows: 6 });
    expect(mosaicGrid(400, 400, 40)).toEqual({ cols: 40, rows: 40 });
  });

  it('averages each cell in linear light', () => {
    // 4×2 frame: left half black|white stripes, right half solid red.
    const px = [
      [0, 0, 0], [255, 255, 255], [255, 0, 0], [255, 0, 0],
      [0, 0, 0], [255, 255, 255], [255, 0, 0], [255, 0, 0],
    ];
    const rgba = new Uint8ClampedArray(px.flatMap((c) => [...c, 255]));
    const out = Array.from(mosaicColors(rgba, 4, 2, 2, 1));
    // Half black + half white is 188 in linear light (a plain average says 128).
    expect(out.slice(0, 3)).toEqual([188, 188, 188]);
    expect(out.slice(3)).toEqual([255, 0, 0]);
  });
});

describe('share', () => {
  const answer = monthIndex('2024-06-08');
  const judged = (isos) => roundOf(isos.map(monthIndex), answer).judged;

  it('marks each guess without giving the answer away', () => {
    expect(judged(['2025-06-01', '2024-08-01', '2024-04-01', '2023-01-01', '2024-06-01']).map(shareMark)).toEqual(['⏪', '◀️', '▶️', '⏩', '✅']);
  });

  it('writes the WhatsApp line: number, score, marks, link', () => {
    const url = `https://example.test${KAPAN_PATH}`;
    expect(kapanShareText({ number: 12, judged: judged(['2025-06-01', '2024-08-01', '2024-06-01']), solved: true, bonus: 'right', url })).toBe(
      `Kapan Ini? #12 · 3/6 ⭐\n⏪◀️✅\n${url}`,
    );
    const lost = judged(['2025-06-01', '2025-01-01', '2024-10-01', '2024-09-01', '2024-08-01', '2024-07-01']);
    const text = kapanShareText({ number: 3, judged: lost, solved: false, bonus: 'wrong', url });
    expect(text).toBe(`Kapan Ini? #3 · X/6\n⏪⏪⏪◀️◀️◀️\n${url}`);
    expect(text).not.toMatch(/2024|Jun/);
  });
});

describe('what this browser keeps', () => {
  beforeEach(() => localStorage.clear());
  const entry = (n) => ({ number: n, date: puzzleDate(n), photo: { id: `photo${n}` } });

  it('resumes today’s round, and starts fresh for another day or photo', () => {
    const day = kapanDay(entry(3));
    expect(day).toEqual({ date: puzzleDate(3), n: 3, id: 'photo3', guesses: [], done: false, solved: false, bonus: null });
    saveKapanDay({ ...day, guesses: [24290, 24300] });
    expect(kapanDay(entry(3)).guesses).toEqual([24290, 24300]);
    expect(kapanDay(entry(4)).guesses).toEqual([]);
    expect(kapanDay({ ...entry(3), photo: { id: 'other' } }).guesses).toEqual([]);
  });

  it('counts a finished day once, with streaks over consecutive wins', () => {
    const d1 = puzzleDate(1);
    let s = addResult(null, d1, { solved: true, guesses: 3 });
    expect(s).toMatchObject({ played: 1, wins: 1, streak: 1, best: 1, lastWin: d1 });
    expect(addResult(s, d1, { solved: true, guesses: 1 })).toEqual(s);
    s = addResult(s, puzzleDate(2), { solved: true, guesses: 1 });
    expect(s).toMatchObject({ played: 2, wins: 2, streak: 2, best: 2, dist: [1, 0, 1, 0, 0, 0] });
    s = addResult(s, puzzleDate(3), { solved: false, guesses: 6 });
    expect(s).toMatchObject({ played: 3, wins: 2, streak: 0, best: 2 });
    s = addResult(s, puzzleDate(4), { solved: true, guesses: 2 });
    s = addResult(s, puzzleDate(6), { solved: true, guesses: 2 }); // skipped #5
    expect(s).toMatchObject({ streak: 1, best: 2 });
  });

  it('feeds the result card and the hub', () => {
    const today = puzzleDate(5);
    expect(kapanStatus(NOON(today))).toEqual({ live: true, number: 5, done: false, solved: false, guesses: 0, max: MAX_GUESSES });
    const day = { ...kapanDay(entry(5)), guesses: [1, 2, 3] };
    saveKapanDay(day);
    expect(kapanStatus(NOON(today))).toMatchObject({ done: false, guesses: 3 });
    finishKapanDay(day, { solved: true, guesses: 3 });
    expect(kapanStatus(NOON(today))).toMatchObject({ done: true, solved: true, guesses: 3 });
    expect(kapanStats(NOON(today))).toMatchObject({ played: 1, wins: 1, winPct: 100, streak: 1, best: 1 });
    // Two days later without playing: the streak has lapsed, the best stays.
    expect(kapanStats(NOON(puzzleDate(7)))).toMatchObject({ streak: 0, best: 1 });
    // Finishing again (a second tab) doesn't count twice.
    finishKapanDay(day, { solved: true, guesses: 3 });
    expect(kapanStats(NOON(today)).played).toBe(1);
  });

  it('says not live before #1, and survives broken storage', () => {
    expect(kapanStatus(NOON('2026-12-02'))).toMatchObject({ live: false, number: 0 });
    localStorage.setItem(KAPAN_KEY, '{nope');
    expect(kapanStats(NOON(puzzleDate(2)))).toMatchObject({ played: 0, streak: 0 });
    localStorage.setItem(KAPAN_KEY, JSON.stringify({ day: { date: puzzleDate(2), id: 'x', guesses: ['a', 5], bonus: 'maybe' }, stats: { played: -3, dist: 'x' } }));
    expect(kapanDay({ number: 2, date: puzzleDate(2), photo: { id: 'x' } })).toMatchObject({ guesses: [5], bonus: null });
    expect(kapanStats(NOON(puzzleDate(2)))).toMatchObject({ played: 0, dist: [0, 0, 0, 0, 0, 0] });
  });
});
