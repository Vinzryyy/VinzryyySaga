import { beforeEach, describe, expect, it } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import {
  BLOOMS, BUD, FULL, HALF, MONTHS, MONTH_DATES, TIPS, YEAR, YEAR_ARME, YEAR_PATH, YEAR_UNTIL,
} from '../../data/omikujiTahun';
import { CAT_LINES, OMENS, SAYERS, WEATHER } from '../../data/omikujiOmens';
import { TIERS } from '../../data/omikuji';
import { photoOf } from '../../data/omikujiPhotos';
import { hashSeed } from '../memoryGame';
import { recordOpened, drawFor, visitorId } from '../omikuji';
import { lastDrawers } from '../omikujiCord';
import {
  branchWords, parseYearFriend, recordYearOpened, recordYearTied, together, yearCard, yearInvites, yearNoFor, yearShareLine, yearShareUrl,
  yearSlip, yearState,
} from '../omikujiTahun';
import { FIGURES } from '../../components/omikuji/figures';
import { bannedIn } from './omikujiBanned';

const papers = Array.from({ length: 100 }, (_, i) => yearSlip(i + 1));
const of = (r, bloom) => r.months.filter((m) => m.bloom === bloom).length;
const noon = (day) => new Date(`${day}T05:00:00Z`);

beforeEach(() => localStorage.clear());

describe('the words of the 2027 paper', () => {
  const omens = Object.values(OMENS);

  it('stay short enough for the paper and carry no banned word', () => {
    const lengths = [
      [Object.values(YEAR_ARME).flat(), 50], [Object.values(MONTH_DATES), 60], [Object.values(TIPS).flat(), 36],
      [omens.map((o) => o.name), 30], [omens.map((o) => o.says), 38], [omens.flatMap((o) => o.ends), 36], [[CAT_LINES.comes, CAT_LINES.stays, ...CAT_LINES.taps].map((l) => l.t), 30],
    ];
    // a rooster pecks it away, a broom at night sweeps it out: two sayings everybody knows
    const known = ['rezekinya dipatok ayam', 'rezekinya ikut kesapu'];
    for (const [lines, most] of lengths) {
      for (const t of lines) {
        expect(t.length, t).toBeLessThanOrEqual(most);
        if (!known.includes(t)) expect(bannedIn(t), t).toEqual([]);
      }
      expect(new Set(lines).size).toBe(lines.length);
    }
    expect(Object.keys(YEAR_ARME).sort()).toEqual(Object.keys(TIERS).sort());
  });

  it('say of every superstition whose it is and how it ends, bud, half open and in bloom, and show its figure on paper and on the table', () => {
    for (const [id, o] of Object.entries(OMENS)) {
      expect(SAYERS[o.by], id).toBeTruthy();
      expect(o.ends, id).toHaveLength(3);
      for (const place of ['omen', 'figure']) expect(existsSync(`src/assets/omikuji/${place}/${id}.webp`), id).toBe(true);
    }
    for (const place of ['omen', 'figure']) expect(readdirSync(`src/assets/omikuji/${place}`)).toHaveLength(omens.length);
    expect(Object.keys(FIGURES).sort()).toEqual(Object.keys(OMENS).sort());
  });

  it('are right about the only Friday the 13th of the year', () => {
    const fridays = MONTHS.flatMap((_, m) => (new Date(Date.UTC(YEAR, m, 13)).getUTCDay() === 5 ? [m] : []));
    expect(fridays).toEqual([7]);
    expect(MONTH_DATES[7]).toBe('13 Agustus, satu-satunya Jumat tanggal 13 di 2027.');
  });
});

describe('the hundred papers', () => {
  it('are always the same, and there is no paper 0 or 101', () => {
    expect(yearSlip(37)).toEqual(papers[36]);
    expect([yearSlip(0), yearSlip(101)]).toEqual([null, null]);
  });

  it('keep their blossoms: people have shared theirs, so paper 37 must stay paper 37', () => {
    // The words may be edited. Adding or removing lines in data/omikujiTahun.js is fine too; a new order of the draws in yearSlip is not.
    expect(hashSeed(papers.map((r) => `${r.months.map((m) => m.bloom).join('')}${r.best}`).join())).toBe(3136778188);
  });

  it('bloom as their rank says', () => {
    for (const r of papers) {
      const [full, half] = BLOOMS[r.tier.id];
      expect(r.months.map((m) => m.name)).toEqual(MONTHS);
      const loose = r.tier.id === 'sue' ? 1 : 0;
      expect(Math.abs(of(r, HALF) - half), `${r.no}`).toBeLessThanOrEqual(loose);
      expect(Math.abs(of(r, FULL) - full), `${r.no}`).toBeLessThanOrEqual(loose);
    }
    // 末吉 comes late: once a month is open, no later one is further closed
    for (const r of papers.filter((p) => p.tier.id === 'sue')) {
      expect(r.months.map((m) => m.bloom)).toEqual([...r.months.map((m) => m.bloom)].sort());
      expect(r.months[0].bloom).toBe(BUD);
      expect(r.months[11].bloom).toBe(FULL);
    }
  });

  it('name a best month that is in full bloom, or none when all months are alike', () => {
    for (const r of papers) {
      if (r.best === null) expect(['daidai', 'mibun']).toContain(r.tier.id);
      else expect(r.months[r.best].bloom, `${r.no}`).toBe(FULL);
    }
    // every month is the best on at least five of the hundred
    const best = MONTHS.map((_, m) => papers.filter((r) => r.best === m).length);
    expect(Math.min(...best), best.join(' ')).toBeGreaterThanOrEqual(5);
  });

  it('have twelve different superstitions and a photo of Eli each', () => {
    const times = Object.fromEntries(Object.keys(OMENS).map((id) => [id, 0]));
    for (const r of papers) {
      const ids = r.months.map((m) => m.omen);
      expect(new Set(ids).size, `${r.no}`).toBe(12);
      expect(ids.filter((id) => WEATHER.includes(id)).length, `${r.no}`).toBeLessThanOrEqual(1);
      if (ids.includes('thirteen')) expect(ids[7], `${r.no}`).toBe('thirteen');
      for (const m of r.months) {
        expect(m.end).toBe(OMENS[m.omen].ends[m.bloom]);
        expect(m.belief).toMatch(/^Kata (orang|orang dulu|orang Jepang|wota), .+[^.]$/);
        times[m.omen]++;
      }
      expect(photoOf(r.no), `${r.no}`).toBeTruthy();
    }
    expect(Math.min(...Object.values(times)), JSON.stringify(times)).toBeGreaterThanOrEqual(20);
  });

  it('let the best month speak for them, or one month when all are alike', () => {
    for (const r of papers) expect(r.star, `${r.no}`).toBe(r.best ?? (r.no * 11 + 10) % 12);
  });

  it('say so in words', () => {
    for (const r of papers) {
      const [head, rest] = branchWords(r);
      expect(head.length).toBeLessThanOrEqual(26);
      expect(rest).toMatch(/\.$/);
      if (r.best !== null) expect(rest).not.toContain(MONTHS[r.best]);
      expect(bannedIn(`${head} ${rest}`)).toEqual([]);
    }
  });
});

describe('a visitor', () => {
  it('keeps one number for the year, and every number comes up', () => {
    expect(yearNoFor('a')).toBe(yearNoFor('a'));
    const seen = new Set(Array.from({ length: 3000 }, (_, i) => yearNoFor(`id-${i}`)));
    expect(Math.min(...seen)).toBe(1);
    expect(Math.max(...seen)).toBe(100);
    expect(seen.size).toBe(100);
  });

  it('opens the paper once and ties it once', () => {
    expect(yearState()).toMatchObject({ no: yearNoFor(visitorId()), opened: null, tied: false });
    expect(recordYearTied()).toBe(false); // nothing to tie yet
    recordYearOpened(noon('2026-12-26'));
    recordYearOpened(noon('2027-03-02'));
    expect(yearState()).toMatchObject({ opened: '2026-12-26', tied: false });
    expect(recordYearTied()).toBe(true);
    expect(recordYearTied()).toBe(false);
    expect(yearState().tied).toBe(true);
  });

  it('is invited until it is open, or until the end of January', () => {
    expect(yearInvites(noon('2026-12-26'))).toBe(true);
    expect(yearInvites(noon(YEAR_UNTIL))).toBe(true);
    expect(yearInvites(noon('2027-02-01'))).toBe(false);
    recordYearOpened(noon('2026-12-26'));
    expect(yearInvites(noon('2026-12-27'))).toBe(false);
  });

  it('sees the paper on the Mini Games page in that time, and looking stores nothing', () => {
    expect(yearCard(noon('2026-12-26'))).toEqual({ no: null, tier: null });
    expect(localStorage.length).toBe(0);
    recordYearOpened(noon('2026-12-26'));
    const { no } = yearState();
    expect(yearCard(noon('2026-12-27'))).toEqual({ no, tier: yearSlip(no).tier });
    expect(yearCard(noon('2027-02-01'))).toBeNull();
  });

  it('survives storage that makes no sense', () => {
    localStorage.setItem('armeniaca_omikuji_2027', '{"opened":"kemarin"}');
    expect(yearState().opened).toBeNull();
    localStorage.setItem('armeniaca_omikuji_2027', 'null');
    expect(yearInvites(noon('2026-12-26'))).toBe(true);
  });

  it('finds the 2027 photo on the cord, among the daily ones', () => {
    const daily = drawFor(visitorId(), '2026-12-24');
    recordOpened(daily);
    recordYearOpened(noon('2026-12-26'));
    const { no } = yearState();
    expect(lastDrawers(3)).toEqual([...new Set([no, daily.no])]);
  });
});

describe('sharing', () => {
  it('needs nothing but the number', () => {
    const url = yearShareUrl(papers[36], `https://x.test${YEAR_PATH}`);
    expect(url).toBe('https://x.test/mini-games/omikuji/2027?dari=37');
    expect(parseYearFriend('37')).toEqual(papers[36]);
    for (const bad of [null, '', '0', '101', '037', '3.7', '37abc', '-3', '1e1', '<b>']) expect(parseYearFriend(bad), `${bad}`).toBeNull();
    const line = yearShareLine(papers[36], url);
    expect(line).toContain('Bulan mujurku Oktober: potong kuku malam-malam. Kata Arme, “Rapi.');
    expect(line).toContain(url);
    for (const r of papers) {
      const full = yearShareLine(r, yearShareUrl(r, `https://www.armeniaca.online${YEAR_PATH}`));
      expect(full.length, full).toBeLessThanOrEqual(280);
      expect(full.split('\n')[1]).toContain(`${r.months[r.star].name}: `);
    }
  });

  it('compares any two papers', () => {
    for (const a of papers) {
      for (const b of papers) expect(together(a, b)).toBe(together(b, a));
    }
    expect(together(papers[2], papers[57])).toMatch(/setahun penuh/);
    expect(together(papers[36], papers[36])).toMatch(/Nomor kembar/);
    expect(together(papers[36], papers[49])).toMatch(/gantian/);
  });
});
