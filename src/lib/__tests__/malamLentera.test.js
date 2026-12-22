import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ARME_LINE,
  ELI_JOINED,
  FINAL_COUNT,
  JKT48_DEBUT,
  LENTERA_FRAME,
  LENTERA_LIGHTS_UP,
  MILESTONES,
} from '../../data/malamLentera';
import { ELI_TIMELINE } from '../../data/eliProfile';
import { ARME_DIALOGS } from '../../data/armeDialogs';
import {
  LENTERA,
  MY_LANTERNS_KEY,
  addMyLantern,
  anniversaryLine,
  buildLentera,
  firstSentence,
  fmtLantern,
  isFrozen,
  isLitUp,
  lanternCardNote,
  lanternTotal,
  lenteraDates,
  lenteraPhase,
  litCount,
  milestoneOpenedBy,
  milestoneStates,
  momentYears,
  nextLenteraChange,
  nextMilestone,
  readMyLanterns,
  withMoments,
  yearOrdinal,
  yearsSince,
} from '../malamLentera';

const wib = (s) => Date.parse(`${s}+07:00`);

// A small event to test the rules on, independent of the tunables.
const cfg = buildLentera({
  starts: '2026-12-06T00:00:00+07:00',
  lightsUp: '2026-12-17T00:00:00+07:00',
  ends: '2026-12-20T00:00:00+07:00',
  startCount: 1000,
  step: 10,
  finalCount: null,
  milestones: [{ moment: 'a' }, { moment: 'b' }, { moment: 'c', notBefore: '2026-12-17T00:00:00+07:00' }],
});
const MILESTONE_FREE = { starts: '2026-12-06T00:00:00+07:00', lightsUp: '2026-12-17T00:00:00+07:00', ends: '2026-12-20T00:00:00+07:00', startCount: 0, step: 1, milestones: [] };
const RUNNING = wib('2026-12-10T12:00:00');
const NIGHT = wib('2026-12-17T21:00:00');
const AFTER = wib('2026-12-21T09:00:00');

describe('the tunables in src/data/malamLentera.js', () => {
  it('has fifteen milestones on rising thresholds, each a real moment, oldest first', () => {
    expect(MILESTONES).toHaveLength(15);
    const ats = LENTERA.milestones.map((m) => m.at);
    ats.slice(1).forEach((at, i) => expect(at).toBeGreaterThan(ats[i]));
    const dates = MILESTONES.map(({ moment }) => {
      const entry = ELI_TIMELINE.find((e) => e.id === moment);
      expect(entry, moment).toBeTruthy();
      return entry.date;
    });
    expect(new Set(MILESTONES.map((m) => m.moment)).size).toBe(15);
    expect([...dates].sort()).toEqual(dates);
  });

  it('opens, lights up on the anniversary night, and closes after 19 Dec 23:59 WIB', () => {
    expect(LENTERA.startsAt).toBeLessThan(LENTERA.lightsUpAt);
    expect(LENTERA.lightsUpAt).toBe(wib('2026-12-17T00:00:00'));
    expect(LENTERA.endsAt).toBe(wib('2026-12-19T23:59:59') + 1000);
    // The FINAL_COUNT recipe in the data file quotes this instant in ms.
    expect(LENTERA.endsAt).toBe(1797699600000);
    expect(lenteraDates()).toEqual({ starts: '6 Desember', lightsUp: '17 Desember', lastDay: '19 Desember' });
    expect(anniversaryLine()).toBe('17 Desember 2011 – 17 Desember 2026');
  });

  it('frames the event as 15 years of JKT48 and 8 of Eli, and ends on the 15th and 8th year', () => {
    expect(LENTERA_FRAME).toBe(`${yearsSince(JKT48_DEBUT, '2026-12-17')} tahun JKT48 · ${yearsSince(ELI_JOINED, '2026-12-17')} tahun Eli`);
    const last = ELI_TIMELINE.find((e) => e.id === MILESTONES.at(-1).moment);
    expect(momentYears(last.date)).toEqual({ jkt48: 15, eli: 8 });
    expect(momentYears(ELI_TIMELINE.find((e) => e.id === MILESTONES[0].moment).date)).toEqual({ jkt48: 7, eli: 1 });
  });

  it('lets the last lantern wait for the anniversary night', () => {
    expect(MILESTONES.at(-1).notBefore).toBe(LENTERA_LIGHTS_UP);
    expect(MILESTONES.slice(0, -1).every((m) => !m.notBefore)).toBe(true);
  });

  it('leaves FINAL_COUNT empty or a whole count', () => {
    expect(FINAL_COUNT === null || Number.isSafeInteger(FINAL_COUNT)).toBe(true);
  });

  it('has every lantern lit in the keepsake', () => {
    // 27.824 waterings on 2 Dec 2026, before the event; the total only goes up.
    const total = lanternTotal(27_824, AFTER);
    expect(total).toBeGreaterThanOrEqual(27_824);
    expect(litCount(milestoneStates(total, AFTER))).toBe(15);
  });

  it("plays Arme's recorded line from the dialog catalog, as a file that ships", () => {
    const dialog = ARME_DIALOGS.find((d) => d.id === 'lampu-pertama');
    expect(ARME_LINE.text).toBe(dialog.lines[0]);
    expect(ARME_LINE.audio).toBe(dialog.audio[0]);
    expect(existsSync(resolve(cwd(), 'public', decodeURI(ARME_LINE.audio).slice(1)))).toBe(true);
  });
});

describe('phase and light', () => {
  it('runs from the start up to (not including) the end', () => {
    expect(lenteraPhase(wib('2026-12-05T23:59:59'), cfg)).toBe('before');
    expect(lenteraPhase(wib('2026-12-06T00:00:00'), cfg)).toBe('running');
    expect(lenteraPhase(wib('2026-12-19T23:59:59'), cfg)).toBe('running');
    expect(lenteraPhase(wib('2026-12-20T00:00:00'), cfg)).toBe('ended');
  });

  it('lights up on the night of the 17th and stays lit', () => {
    expect(isLitUp(wib('2026-12-16T23:59:59'), cfg)).toBe(false);
    expect(isLitUp(wib('2026-12-17T00:00:00'), cfg)).toBe(true);
    expect(isLitUp(AFTER, cfg)).toBe(true);
  });

  it('knows when to look again', () => {
    expect(nextLenteraChange(wib('2026-12-01T00:00:00'), cfg)).toBe(cfg.startsAt);
    expect(nextLenteraChange(RUNNING, cfg)).toBe(cfg.lightsUpAt);
    expect(nextLenteraChange(NIGHT, cfg)).toBe(cfg.endsAt);
    expect(nextLenteraChange(AFTER, cfg)).toBeNull();
  });
});

describe('the lantern total', () => {
  it('is the tree total while the event runs', () => {
    expect(lanternTotal(1234, RUNNING, cfg)).toBe(1234);
    expect(lanternTotal(null, RUNNING, cfg)).toBeNull();
    expect(lanternTotal(-3, RUNNING, cfg)).toBeNull();
  });

  it('freezes at FINAL_COUNT after the end, and shows the live total until that is filled in', () => {
    expect(isFrozen(AFTER, cfg)).toBe(false);
    expect(lanternTotal(1300, AFTER, cfg)).toBe(1300);
    const frozen = { ...cfg, finalCount: 1027 };
    expect(isFrozen(AFTER, frozen)).toBe(true);
    expect(isFrozen(RUNNING, frozen)).toBe(false);
    expect(lanternTotal(1300, AFTER, frozen)).toBe(1027);
    expect(lanternTotal(null, AFTER, frozen)).toBe(1027);
    expect(lanternTotal(1300, RUNNING, frozen)).toBe(1300);
    expect(buildLentera({ ...MILESTONE_FREE, finalCount: 'x' }).finalCount).toBeNull();
  });
});

describe('milestones', () => {
  it('sit above the start count, one step apart', () => {
    expect(cfg.milestones.map((m) => [m.number, m.at, m.moment])).toEqual([[1, 1010, 'a'], [2, 1020, 'b'], [3, 1030, 'c']]);
  });

  it('stay dark before the event, however high the count', () => {
    expect(litCount(milestoneStates(5000, wib('2026-12-05T12:00:00'), cfg))).toBe(0);
  });

  it('light as the count passes them', () => {
    expect(litCount(milestoneStates(1000, RUNNING, cfg))).toBe(0);
    const states = milestoneStates(1022, RUNNING, cfg);
    expect(states.map((s) => s.lit)).toEqual([true, true, false]);
    expect(states.map((s) => s.remaining)).toEqual([0, 0, 8]);
    expect(nextMilestone(states, 1022, cfg)).toMatchObject({ number: 3, remaining: 8, progress: 0.2 });
  });

  it('let the last one wait for its night once its count is reached', () => {
    const early = milestoneStates(1500, RUNNING, cfg);
    expect(early.at(-1)).toMatchObject({ lit: false, waiting: true, remaining: 0 });
    expect(litCount(early)).toBe(2);
    expect(nextMilestone(early, 1500, cfg)).toBeNull();
    expect(milestoneStates(1500, NIGHT, cfg).at(-1)).toMatchObject({ lit: true, waiting: false });
  });

  it('measure the first one from the start count', () => {
    expect(nextMilestone(milestoneStates(1005, RUNNING, cfg), 1005, cfg)).toMatchObject({ number: 1, progress: 0.5 });
    expect(nextMilestone(milestoneStates(990, RUNNING, cfg), 990, cfg)).toMatchObject({ number: 1, progress: 0 });
    expect(nextMilestone(milestoneStates(null, RUNNING, cfg), null, cfg)).toBeNull();
  });

  it('name the milestone a lantern landed on', () => {
    expect(milestoneOpenedBy(1020, cfg)).toMatchObject({ number: 2 });
    expect(milestoneOpenedBy(1021, cfg)).toBeNull();
    expect(milestoneOpenedBy(1000, cfg)).toBeNull();
  });

  it('give a card the moment its lantern opened, else how many the visitor lit', () => {
    const titleOf = (id) => ({ b: 'Debut Theater Pertama' })[id] ?? null;
    expect(lanternCardNote(1020, 3, titleOf, cfg)).toBe('Lentera ini membuka momen ke-2: Debut Theater Pertama');
    expect(lanternCardNote(1023, 12, titleOf, cfg)).toBe('Satu dari 12 lentera yang kunyalakan di Pohon untuk Eli');
    expect(lanternCardNote(1023, 1, titleOf, cfg)).toBe('di Pohon untuk Eli, bersama para Helismiley');
    expect(lanternCardNote(1010, 1, titleOf, cfg)).toBe('di Pohon untuk Eli, bersama para Helismiley');
  });

  it('pair with their timeline moments', () => {
    const [a, b] = withMoments(milestoneStates(1000, RUNNING, cfg), [{ id: 'a', title: 'A' }]);
    expect(a.entry).toEqual({ id: 'a', title: 'A' });
    expect(b.entry).toBeNull();
  });
});

describe('text helpers', () => {
  it('formats lantern numbers the Indonesian way', () => {
    expect(fmtLantern(28512)).toBe('28.512');
    expect(fmtLantern(7)).toBe('7');
  });

  it('counts years from a date, the first year being 1', () => {
    expect(yearOrdinal('2011-12-17', '2018-12-16')).toBe(7);
    expect(yearOrdinal('2011-12-17', '2018-12-17')).toBe(8);
    expect(yearsSince('2018-09-29', '2026-09-28')).toBe(7);
    expect(yearsSince('2018-09-29', '2026-09-29')).toBe(8);
  });

  it('keeps the first sentence of a timeline entry', () => {
    const debut = ELI_TIMELINE.find((e) => e.id === 'theater-debut');
    expect(firstSentence(debut.body)).toBe('Eli menjalani debut theater pertamanya di setlist "Theater no Megami".');
    expect(firstSentence('Satu kalimat saja')).toBe('Satu kalimat saja');
    const long = firstSentence(`${'kata '.repeat(60)}akhir.`, 40);
    expect(long.length).toBeLessThanOrEqual(41);
    expect(long.endsWith('…')).toBe(true);
    for (const { moment } of MILESTONES) {
      const entry = ELI_TIMELINE.find((e) => e.id === moment);
      expect(firstSentence(entry.body).length, moment).toBeLessThanOrEqual(181);
    }
  });
});

describe('the lanterns this browser lit', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('starts empty, then keeps each number once, in order', () => {
    expect(readMyLanterns()).toEqual([]);
    addMyLantern(28512);
    addMyLantern(28100);
    expect(addMyLantern(28512)).toEqual([28100, 28512]);
    expect(readMyLanterns()).toEqual([28100, 28512]);
  });

  it('ignores anything that is not a lantern number', () => {
    for (const junk of [0, -1, 1.5, NaN, '12', null]) addMyLantern(junk);
    expect(readMyLanterns()).toEqual([]);
    localStorage.setItem(MY_LANTERNS_KEY, '{"mine":[5,"x",-2,5,3.3,9]}');
    expect(readMyLanterns()).toEqual([5, 9]);
    localStorage.setItem(MY_LANTERNS_KEY, 'not json');
    expect(readMyLanterns()).toEqual([]);
  });

  it('keeps at most the latest hundred', () => {
    for (let n = 1; n <= 105; n += 1) addMyLantern(n);
    const mine = readMyLanterns();
    expect(mine).toHaveLength(100);
    expect(mine[0]).toBe(6);
    expect(mine.at(-1)).toBe(105);
  });

  it('carries on when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readMyLanterns()).toEqual([]);
    expect(addMyLantern(28512)).toEqual([28512]);
  });
});
