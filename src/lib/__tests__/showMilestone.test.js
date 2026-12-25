import { describe, expect, it } from 'vitest';
import { isTheaterEntry, liveTheaterTotal, passedMilestones, pickBaseline } from '../showMilestone';

const careerStats = { theater: 417, asOfDate: '2026-11-15' };
const show = (date, extra = {}) => ({ kind: 'SHOW', date, set_list: 'Ramune no Nomikata', ...extra });

describe('isTheaterEntry', () => {
  it('counts shows and in-theater events, not video calls or M&G', () => {
    expect(isTheaterEntry({ kind: 'SHOW' })).toBe(true);
    expect(isTheaterEntry({ kind: 'EVENT' })).toBe(true);
    expect(isTheaterEntry({ kind: 'EVENT', is_video_call: true })).toBe(false);
    expect(isTheaterEntry({ kind: 'EXCLUSIVE' })).toBe(false);
  });
});

describe('pickBaseline', () => {
  it('uses the newer of show log and siteConfig', () => {
    expect(pickBaseline(careerStats, { totalShows: 410, asOfDate: '2026-11-01' })).toEqual({ total: 417, asOfDate: '2026-11-15' });
    expect(pickBaseline(careerStats, { totalShows: 420, asOfDate: '2026-11-20' })).toEqual({ total: 420, asOfDate: '2026-11-20' });
    expect(pickBaseline(careerStats, null)).toEqual({ total: 417, asOfDate: '2026-11-15' });
  });
});

describe('liveTheaterTotal', () => {
  const nowMs = new Date('2026-12-01T00:00:00+07:00').getTime();

  it('adds aired shows after the baseline only', () => {
    const events = [
      show('2026-11-12T19:00:00+07:00'), // before baseline
      show('2026-11-20T19:00:00+07:00'),
      show('2026-11-27T14:00:00+07:00'),
      show('2026-12-05T19:00:00+07:00'), // future
      { kind: 'EXCLUSIVE', date: '2026-11-28T13:30:00+07:00' },
    ];
    const r = liveTheaterTotal({ events, careerStats, showLog: null, nowMs });
    expect(r.total).toBe(419);
    expect(r.delta).toBe(2);
    expect(r.lastShow.date).toBe('2026-11-27T14:00:00+07:00');
  });

  it('does not count the baseline day’s own evening show twice', () => {
    const showLog = { totalShows: 420, asOfDate: '2026-12-08' };
    const events = [show('2026-12-08T19:00:00+07:00'), show('2026-12-28T19:00:00+07:00')];
    const total = (day) => liveTheaterTotal({ events, careerStats, showLog, nowMs: new Date(`${day}T00:00:00+07:00`).getTime() }).total;
    expect(total('2026-12-24')).toBe(420);
    expect(total('2026-12-29')).toBe(421);
  });

  it('works with no events', () => {
    expect(liveTheaterTotal({ events: undefined, careerStats, showLog: null, nowMs }).total).toBe(417);
  });
});

describe('passedMilestones', () => {
  const log = (n) => Array.from({ length: n }, (_, i) => ({ no: i + 1, date: `20${18 + Math.floor(i / 100)}-01-01`, setlist: 'x' }));

  it('places every hundredth show on the way to the live total', () => {
    expect(passedMilestones(log(417), 400)).toEqual([
      { no: 100, date: '2018-01-01', pct: 25 },
      { no: 200, date: '2019-01-01', pct: 50 },
      { no: 300, date: '2020-01-01', pct: 75 },
      { no: 400, date: '2021-01-01', pct: 100 },
    ]);
    expect(passedMilestones(log(417), 420).at(-1)).toMatchObject({ no: 400 });
  });
  it('is empty until the log is loaded', () => {
    expect(passedMilestones(undefined, 420)).toEqual([]);
  });
});
