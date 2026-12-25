import { beforeEach, describe, expect, it } from 'vitest';
import {
  BADGES, EDITIONS, ITEMS, ITEM_SPECIAL, LADDER, LINES, LIVE_HOURS, OMIKUJI_LAUNCH, PANTUN, PANTUN_SPECIAL, SLIPS, SONGS, TIERS,
} from '../../data/omikuji';
import { OMENS, OMEN_DAYS } from '../../data/omikujiOmens';
import { OMIKUJI_RANKS, PAGES } from '../pageMeta';
import {
  badgeStatus, bookEntries, bookStats, composeSlip, dayIndex, dayNumber, drawFor, editionFor, endFor, hasRibbon, isFirstOfYear, isLive,
  kanjiNumber, keyWords, msToNextSlip, omenOf, omenOn, omenShelf, omikujiStatus, parseFriend, recordAction, recordOpened, shareLine, shareUrl, slipNoFor,
  slipOrder, tierBySlug, todayState, visitorId, yesterdaySlip,
} from '../omikuji';
import { bannedIn } from './omikujiBanned';

const at = (day) => new Date(`${day}T05:00:00Z`); // noon WIB
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

const allCopy = () => [
  ...SLIPS.map((s) => s.arme),
  ...Object.values(LINES).flat().map((l) => l.t),
  ...Object.values(PANTUN).flat(2),
  ...Object.values(PANTUN_SPECIAL).flat(),
];

beforeEach(() => localStorage.clear());

describe('the box', () => {
  it('has 100 numbered slips with the agreed ranks', () => {
    expect(SLIPS.map((s) => s.no)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
    const count = (t) => SLIPS.filter((s) => s.tier === t).length;
    expect([count('daidai'), count('dai'), count('kichi'), count('chu'), count('sho'), count('sue'), count('mibun')])
      .toEqual([2, 15, 30, 15, 18, 19, 1]);
    expect(SLIPS.every((s) => TIERS[s.tier])).toBe(true);
    expect(LADDER.every((t) => TIERS[t])).toBe(true);
  });

  it('keeps every line within its length', () => {
    for (const s of SLIPS) expect(s.arme.length, s.arme).toBeLessThanOrEqual(40);
    for (const l of Object.values(LINES).flat()) expect(l.t.length, l.t).toBeLessThanOrEqual(33);
    for (const line of [...Object.values(PANTUN).flat(2), ...Object.values(PANTUN_SPECIAL).flat()]) {
      expect(line.length, line).toBeLessThanOrEqual(34);
    }
  });

  it('never uses a banned word', () => {
    for (const text of allCopy()) expect(bannedIn(text), text).toEqual([]);
  });

  it('has no repeated Arme line', () => {
    const lines = SLIPS.map((s) => s.arme);
    expect(new Set(lines).size).toBe(lines.length);
  });

  it('has a pantun for every rank and enough lines for both tones', () => {
    for (const t of Object.keys(TIERS)) expect(PANTUN[t]?.length, t).toBeGreaterThan(0);
    for (const pool of Object.values(LINES)) {
      expect(pool.filter((l) => l.tone !== 'soft').length).toBeGreaterThanOrEqual(8);
      expect(pool.filter((l) => l.tone !== 'up').length).toBeGreaterThanOrEqual(8);
    }
  });

  it('gives every item a source with a platform and a date', () => {
    for (const it of [...ITEMS, ...Object.values(ITEM_SPECIAL)]) {
      expect(it.src).toMatch(/live (IDN|SHOWROOM), \d{1,2} \w{3} 20\d\d$/);
    }
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    expect(SONGS.length).toBeGreaterThan(10);
    expect(LIVE_HOURS.reduce((a, h) => a + h.n, 0)).toBeLessThanOrEqual(230);
  });
});

describe('the draw', () => {
  it('walks all 100 slips in a visitor\'s own order, never two 末吉 in a row', () => {
    for (const id of ['a', 'b', 'visitor-42']) {
      const order = slipOrder(id);
      expect([...order].sort((x, y) => x - y)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
      const tier = (no) => SLIPS.find((s) => s.no === no).tier;
      for (let i = 0; i < order.length; i++) {
        const prev = order[(i - 1 + order.length) % order.length];
        expect(tier(prev) === 'sue' && tier(order[i]) === 'sue').toBe(false);
      }
    }
    expect(slipOrder('a')).not.toEqual(slipOrder('b'));
  });

  it('gives the same slip all day and a new one the next day', () => {
    const d = '2026-12-20';
    expect(drawFor('x', d)).toEqual(drawFor('x', d));
    const days = Array.from({ length: 100 }, (_, i) => slipNoFor('x', addDays(OMIKUJI_LAUNCH, i)));
    expect(new Set(days).size).toBe(100);
  });

  it('matches lines to the rank and uses the edition extras', () => {
    for (let i = 0; i < 100; i++) {
      const r = drawFor('tone-check', addDays(OMIKUJI_LAUNCH, i));
      const tone = r.tier.up ? 'soft' : 'up';
      for (const [k, line] of [['tiket', r.lines[0]], ['nonton', r.lines[1]], ['oshi', r.lines[2]]]) {
        expect(LINES[k].find((l) => l.t === line).tone).not.toBe(tone);
      }
      if (r.slip.special === 'mermaid') {
        expect(r.pantun).toEqual(PANTUN_SPECIAL.mermaid);
        expect(r.item.id).toBe('mermaid');
      }
    }
  });

  it('never echoes a telling word across one slip when the pools allow it', () => {
    let echoesFound = 0;
    for (const id of ['echo-a', 'echo-b', 'echo-c']) {
      for (let i = 0; i < 100; i++) {
        const r = drawFor(id, addDays(OMIKUJI_LAUNCH, i));
        if (r.slip.special) continue;
        const arme = new Set(keyWords(r.slip.arme));
        const pool = PANTUN[r.slip.tier];
        const avoidable = pool.some((p) => !keyWords(p.join(' ')).some((w) => arme.has(w)));
        if (avoidable && keyWords(r.pantun.join(' ')).some((w) => arme.has(w))) echoesFound += 1;
      }
    }
    expect(echoesFound).toBe(0);
    // The two lines that used to say the same thing are apart now.
    expect(SLIPS.some((s) => s.arme.toLowerCase().includes('butuh sabar'))).toBe(false);
  });

  it('opens the same slip again from the book, and runs the editions on their dates', () => {
    const r = drawFor('book', '2026-12-20');
    const { day, edition, ...slip } = r;
    expect([day, edition.id]).toEqual([4, 'limabelas']);
    expect(composeSlip(r.no, 'book', '2026-12-20')).toEqual(slip);
    expect(dayNumber(OMIKUJI_LAUNCH)).toBe(1);
    expect(editionFor('2026-12-16')).toBeNull();
    expect(editionFor('2026-12-17').id).toBe('limabelas');
    expect(editionFor('2026-12-20').id).toBe('limabelas');
    expect(editionFor('2026-12-21')).toBeNull();
    expect(editionFor('2026-12-31').id).toBe('tahunbaru');
    expect(editionFor('2027-01-18').id).toBe('tahunbaru');
    expect(editionFor('2027-01-19')).toBeNull();
    for (const e of EDITIONS) expect(e.from <= e.to).toBe(true);
  });

  it('keeps the rank pages in step with the ranks', () => {
    expect(OMIKUJI_RANKS.map(([slug, kanji, name]) => ({ slug, kanji, name }))).toEqual(
      Object.values(TIERS).map(({ slug, kanji, name }) => ({ slug, kanji, name })),
    );
    for (const t of Object.values(TIERS)) {
      expect(tierBySlug(t.slug)).toBe(t);
      expect(PAGES[`omikuji-${t.slug}`]).toMatchObject({ path: `/mini-games/omikuji/${t.slug}`, noindex: true });
    }
    expect(tierBySlug('omikuji')).toBeNull();
  });

  it('counts days from the launch', () => {
    expect(dayIndex(OMIKUJI_LAUNCH)).toBe(0);
    expect(dayIndex(addDays(OMIKUJI_LAUNCH, 3))).toBe(3);
    expect(isLive('2026-12-16')).toBe(false);
    expect(isLive(OMIKUJI_LAUNCH)).toBe(true);
  });
});

describe('the superstition of the day', () => {
  const KEY = 'armeniaca_omikuji_v1';
  const stored = () => JSON.parse(localStorage.getItem(KEY));

  it('is a different one on each of thirty days, then the same round again', () => {
    expect([...OMEN_DAYS].sort()).toEqual(Object.keys(OMENS).sort());
    const round = Array.from({ length: 30 }, (_, i) => omenOn(addDays('2027-03-08', i)));
    expect(new Set(round).size).toBe(30);
    expect(omenOn(addDays('2027-03-08', 30))).toBe(round[0]);
    expect(omenOn('2026-12-01')).toBeTruthy(); // before the launch: only for the preview
  });

  it('fits the calendar the first time round', () => {
    const on = { '2026-12-17': 'rabbit', '2026-12-28': 'song', '2026-12-31': 'star', '2027-01-01': 'tea', '2027-01-02': 'rooster', '2027-01-13': 'thirteen' };
    for (const [day, id] of Object.entries(on)) expect(omenOn(day), day).toBe(id);
  });

  it('ends by the rank of the paper, and is told without one', () => {
    expect(Object.fromEntries(Object.values(TIERS).map((t) => [t.id, endFor(t)]))).toEqual({ daidai: 2, dai: 2, kichi: 2, chu: 1, sho: 1, sue: 0, mibun: 1 });
    expect(omenOf('2026-12-26', TIERS.sue)).toEqual({
      id: 'gecko', sign: 'Kejatuhan cicak', inline: 'kejatuhan cicak', belief: 'Kata orang dulu, bakal kena sial', end: OMENS.gecko.ends[0],
    });
    expect(omenOf('2026-12-26').end).toBeUndefined();
    const r = drawFor('somebody', '2027-01-08');
    expect(r.omen).toEqual(omenOf('2027-01-08', r.tier));
  });

  it('moves to the shelf with the opened slip, in the order they came', () => {
    expect(omenShelf()).toEqual([]);
    const id = visitorId();
    const days = ['2026-12-20', '2026-12-26', '2027-01-03'];
    days.forEach((d) => { recordOpened(drawFor(id, d)); recordOpened(drawFor(id, d)); });
    expect(omenShelf().map((o) => [o.id, o.date, o.ends.length])).toEqual([['socks', days[0], 1], ['gecko', days[1], 1], ['cow', days[2], 1]]);
    expect(omenShelf()[1].ends).toEqual([{ text: drawFor(id, days[1]).omen.end, date: days[1] }]);
  });

  it('collects every ending once, with the day it came first', () => {
    // three rounds of the gecko: well, badly, well again
    for (const [d, no] of [['2026-12-26', 37], ['2027-01-25', 6], ['2027-02-24', 12]]) recordOpened(composeSlip(no, 'x', d));
    expect(omenShelf()).toEqual([{
      id: 'gecko', sign: 'Kejatuhan cicak', inline: 'kejatuhan cicak', belief: 'Kata orang dulu, bakal kena sial', date: '2026-12-26',
      ends: [{ text: OMENS.gecko.ends[0], date: '2027-01-25' }, { text: OMENS.gecko.ends[2], date: '2026-12-26' }],
    }]);
  });

  it('stays full when the days themselves are forgotten', () => {
    const id = visitorId();
    for (let i = 0; i < 150; i++) recordOpened(drawFor(id, addDays(OMIKUJI_LAUNCH, i)));
    expect(Object.keys(stored().days)).toHaveLength(120);
    const shelf = omenShelf();
    expect(shelf.map((o) => o.id)).toEqual(OMEN_DAYS);
    expect(shelf[0].date).toBe(OMIKUJI_LAUNCH);
  });

  it('takes in the papers opened before there was a shelf', () => {
    localStorage.setItem(KEY, JSON.stringify({ id: 'old', days: { '2026-12-17': { no: 37, action: 'tied' }, '2026-12-19': { no: 6, action: null } }, book: [37, 6], facts: [], tied: 1 }));
    expect(omenShelf().map((o) => [o.id, o.ends[0].text])).toEqual([['rabbit', OMENS.rabbit.ends[2]], ['fox', OMENS.fox.ends[0]]]);
    recordOpened(composeSlip(13, 'old', '2026-12-20'));
    expect(stored().omens).toEqual({ rabbit: { 2: '2026-12-17' }, fox: { 0: '2026-12-19' }, socks: { 1: '2026-12-20' } });
    expect(stored().days['2026-12-17']).toEqual({ no: 37, action: 'tied' });
  });

  it('survives storage that makes no sense', () => {
    for (const omens of ['x', 5, [], { dragon: { 0: '2026-12-20' } }, { cat: null }, { cat: { 9: '2026-12-20', 1: 'yesterday' } }]) {
      localStorage.setItem(KEY, JSON.stringify({ id: 'odd', days: { '2026-12-18': null, 'soon': { no: 4 }, '2026-12-19': { no: 400 } }, omens }));
      expect(omenShelf()).toEqual([]);
    }
  });
});

describe('today, the book and the rope', () => {
  it('remembers the opened slip, the book and one action a day', () => {
    const id = visitorId();
    expect(visitorId()).toBe(id);
    const day = '2026-12-18';
    expect(todayState(at(day))).toMatchObject({ opened: false, live: true });
    const r = drawFor(id, day);
    expect(recordOpened(r)).toEqual({ book: 1, facts: 1 });
    expect(recordOpened(r)).toEqual({ book: 1, facts: 1 });
    expect(todayState(at(day))).toMatchObject({ opened: true, no: r.no, action: null });
    expect(omikujiStatus(at(day))).toEqual({ live: true, done: true, no: r.no, kanji: r.tier.kanji, omen: omenOf(day) });
    expect(recordAction(day, 'tied')).toBe(true);
    expect(recordAction(day, 'kept')).toBe(false);
    expect(bookStats()).toEqual({ book: 1, facts: 1, factIds: [r.item.id], tied: 1 });
  });

  it('is not live before the launch', () => {
    expect(omikujiStatus(at('2026-12-10'))).toMatchObject({ live: false, done: false, no: null, kanji: null });
  });

  it('ties a ribbon on the day after a tied 末吉, and only then', () => {
    const id = visitorId();
    const order = slipOrder(id);
    const k = order.findIndex((no) => SLIPS.find((s) => s.no === no).tier === 'sue');
    const sueDay = addDays(OMIKUJI_LAUNCH, k);
    const next = addDays(sueDay, 1);
    const r = drawFor(id, sueDay);
    expect(r.tier.id).toBe('sue');
    expect(drawFor(id, next).tier.id).not.toBe('sue');
    recordOpened(r);
    expect(hasRibbon(next)).toBe(false);
    recordAction(sueDay, 'kept');
    expect(hasRibbon(next)).toBe(false);
    localStorage.clear();
    localStorage.setItem('armeniaca_omikuji_v1', JSON.stringify({ id, days: { [sueDay]: { no: r.no, action: 'tied' } } }));
    expect(hasRibbon(next)).toBe(true);
    expect(hasRibbon(addDays(next, 1))).toBe(false);
  });

  it('lists the book with dates, finds badges, and knows yesterday', () => {
    const id = visitorId();
    const order = slipOrder(id);
    const days = [0, 1, 2].map((i) => addDays(OMIKUJI_LAUNCH, i));
    days.forEach((d) => recordOpened(drawFor(id, d)));
    const entries = bookEntries();
    expect(entries.map((e) => e.no)).toEqual([order[0], order[1], order[2]].sort((a, b) => a - b));
    expect(entries.every((e) => e.date && e.tier)).toBe(true);
    expect(yesterdaySlip(days[2])).toMatchObject({ no: order[1], action: null });
    expect(yesterdaySlip(OMIKUJI_LAUNCH)).toBeNull();
    const badges = badgeStatus([3, 50]);
    expect(badges.map((b) => b.id)).toEqual(BADGES.map((b) => b.id));
    expect(Object.fromEntries(badges.map((b) => [b.id, b.got]))).toEqual({ daidai: true, duyung: true, mibun: true, sabar: false });
  });

  it('marks the first slip of 2027 only', () => {
    expect(isFirstOfYear('2026-12-31')).toBe(false);
    expect(isFirstOfYear('2027-01-01')).toBe(true);
    const id = visitorId();
    recordOpened(drawFor(id, '2027-01-02'));
    expect(isFirstOfYear('2027-01-02')).toBe(true);
    expect(isFirstOfYear('2027-01-03')).toBe(false);
  });

  it('counts down to midnight WIB', () => {
    expect(msToNextSlip(new Date('2026-12-17T16:00:00Z'))).toBe(Math.round(1 * 3600000)); // 23.00 WIB
    expect(msToNextSlip(new Date('2026-12-17T17:00:00Z'))).toBe(24 * 3600000); // 00.00 WIB
  });

  it('shares the day number, the edition and a link that carries only the date and number', () => {
    const r = drawFor('share', '2026-12-17');
    const url = shareUrl(r, 'https://example.test/omikuji');
    expect(url).toBe(`https://example.test/omikuji/${r.tier.slug}?dari=2026-12-17.${r.no}`);
    const text = shareLine(r, url);
    expect(text.startsWith('Omikuji Lembayung #1 · Edisi 15 Tahun · ')).toBe(true);
    expect(text).toContain(`No. ${r.no}`);
    expect(text).toContain(`Takhayul hari ini: kuping berdenging. Kata Arme, “${r.omen.end}”`);
    expect(text.endsWith(url)).toBe(true);
    expect(text).not.toContain('share');
    const plain = drawFor('share', '2026-12-25');
    expect(shareLine(plain, 'u').startsWith(`Omikuji Lembayung #9 · No. ${plain.no}`)).toBe(true);
  });

  it('stays within one post on X, whatever the day and the paper', () => {
    for (let i = 0; i < 40; i++) {
      for (const s of SLIPS) {
        const date = addDays('2026-12-27', i);
        const r = { ...composeSlip(s.no, 'x', date), edition: editionFor(date) };
        // X counts a link as 23 and a kanji or an emoji as 2
        const text = shareLine(r, 'x'.repeat(23));
        expect(text.length + (text.match(/[^\n -\u10ff\u2010-\u201f]/gu)?.length || 0), text).toBeLessThanOrEqual(280);
      }
    }
  });

  it('puts two endings of one superstition side by side when a friend drew on the same day', () => {
    const [mine, theirs] = [composeSlip(37, 'a', '2026-12-26'), parseFriend('2026-12-26.6')];
    expect(mine.omen).toMatchObject({ sign: 'Kejatuhan cicak', end: OMENS.gecko.ends[2] });
    expect(theirs.omen).toMatchObject({ sign: 'Kejatuhan cicak', end: OMENS.gecko.ends[0] });
  });

  it('reads a friend\'s link and refuses anything else', () => {
    expect(parseFriend('2026-12-18.92')).toMatchObject({ date: '2026-12-18', no: 92, tier: TIERS.dai });
    for (const bad of ['', null, '2026-12-18', '2026-12-18.0', '2026-12-18.101', '2026-12-10.5', 'x.5', '2026-13-40.5', '2026-12-18.5;']) {
      expect(parseFriend(bad), String(bad)).toBeNull();
    }
  });

  it('writes numbers in kanji', () => {
    expect(kanjiNumber(3)).toBe('三');
    expect(kanjiNumber(10)).toBe('十');
    expect(kanjiNumber(37)).toBe('三十七');
    expect(kanjiNumber(100)).toBe('百');
  });
});
