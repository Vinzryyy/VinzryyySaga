import { describe, expect, it } from 'vitest';
import { eliEvents, hasEli, toEvent, toWIB } from '../jkt48connect';
import { mergeSchedules } from '../scheduleSource';

const show = (over = {}) => ({
  id: 'SHB149',
  title: 'Sambil Menggandeng Erat Tanganku',
  team: 'DREAM',
  start_date: '2026-11-12T12:00:00.000Z',
  end_date: '2026-11-12T14:00:00.000Z',
  members: [{ id: '112', name: 'Eli', url_key: 'helisma-putri' }],
  ...over,
});

describe('jkt48connect', () => {
  it('converts UTC to WIB wall time', () => {
    expect(toWIB('2026-11-12T12:00:00.000Z')).toEqual({ day: '2026-11-12', time: '19:00' });
    expect(toWIB('2026-11-12T20:00:00.000Z')).toEqual({ day: '2026-11-13', time: '03:00' });
    expect(toWIB('nope')).toBeNull();
  });

  it('matches Eli by member key, not by a name prefix', () => {
    expect(hasEli(show())).toBe(true);
    expect(hasEli(show({ members: [{ id: '46', name: 'Elin', url_key: 'celline-thefani' }] }))).toBe(false);
    expect(hasEli(show({ members: [] }))).toBe(false);
  });

  it('maps a show to the site event shape', () => {
    const e = toEvent(show({ seitansai: [{ id: '60' }] }));
    expect(e).toMatchObject({
      kind: 'SHOW', code: 'SHB149', date: '2026-11-12T19:00:00+07:00',
      start_time: '19:00', end_time: '21:00', team: 'DREAM', is_birthday_show: true, source: 'jkt48connect',
    });
    expect(e.members[0]).toEqual({ name: 'Eli', member_id: '112', url_key: 'helisma-putri' });
  });

  it('keeps only Eli shows in the window, oldest first, no duplicates', () => {
    const shows = [
      show({ id: 'B', start_date: '2026-11-20T12:00:00.000Z' }),
      show({ id: 'X', members: [{ id: '46', name: 'Elin', url_key: 'celline-thefani' }] }),
      show({ id: 'A', start_date: '2026-11-04T12:00:00.000Z' }),
      show({ id: 'B', start_date: '2026-11-20T12:00:00.000Z' }),
      show({ id: 'OLD', start_date: '2026-09-01T12:00:00.000Z' }),
    ];
    const out = eliEvents(shows, Date.parse('2026-10-01T00:00:00Z'));
    expect(out.map((e) => e.code)).toEqual(['A', 'B']);
  });

  it('ranks after jkt48.com but before manual entries', () => {
    const connect = { fetchedAt: '2026-11-24T00:00:00Z', events: [toEvent(show())] };
    const scraped = { events: [] };
    const manual = { events: [{ title: 'Sambil Menggandeng Erat Tanganku', date: '2026-11-12', start_time: '19:00' }] };
    const merged = mergeSchedules(scraped, manual, null, connect);
    expect(merged.events).toHaveLength(1);
    expect(merged.events[0].source).toBe('jkt48connect');
    expect(merged.connectCount).toBe(1);
    expect(merged.manualCount).toBe(0);

    const scrapedSame = { events: [{ ...toEvent(show()), source: undefined, code: 'SCRAPED' }] };
    expect(mergeSchedules(scrapedSame, null, null, connect).events.map((e) => e.code)).toEqual(['SCRAPED']);
  });
});

describe('jkt48connect exclusives (M&G)', () => {
  const detail = {
    code: 'EX3B84',
    title: '2-Shot - AYO SENYUMLAH',
    category: 'TWO_SHOT',
    purchase_url: 'https://jkt48.com/purchase/exclusive?code=EX3B84',
    default_price: 100000,
    sales_status: 'open',
    last_changed_at: '2026-11-24T00:00:00Z',
    sales_periods: [{ label: 'OFC', starts_at: '2026-11-23T20:00:00+07:00', ends_at: '2026-12-20T07:00:00+07:00', status: 'open' }],
    sessions: [
      { label: 'Sesi 1', date: '2026-11-21', start_time: '11:45:00', end_time: '12:45:00', lanes: [{ label: 'Jalur 1', member_name: 'Helisma Putri', status: 'available' }] },
      { label: 'Sesi 2', date: '2026-12-20', start_time: '13:30:00', end_time: '14:30:00', lanes: [
        { label: 'Jalur 3', member_name: 'Celline Thefani', status: 'available' },
        { label: 'Jalur 11', member_name: 'Helisma Putri', status: 'sold_out' },
      ] },
      { label: 'Sesi 3 (16:00 WITA)', date: '2026-12-21', start_time: '16:00:00', lanes: [{ label: 'Jalur 2', member_name: 'Helisma Putri', status: 'available', remaining_quantity: 4 }] },
    ],
  };

  it('finds only Eli lanes, with local time zones', async () => {
    const { eliLanes, sessionZone } = await import('../jkt48connect');
    const lanes = eliLanes(detail);
    expect(lanes.map((l) => l.jalur)).toEqual(['Jalur 1', 'Jalur 11', 'Jalur 2']);
    expect(lanes[1]).toMatchObject({ soldOut: true, iso: '2026-12-20T13:30:00+07:00' });
    expect(lanes[2]).toMatchObject({ zone: 'WITA', iso: '2026-12-21T16:00:00+08:00', remainingQuota: 4 });
    expect(sessionZone({ label: 'Sesi 1' })).toBe('WIB');
  });

  it('maps sessions to schedule events with sold-out status', async () => {
    const { exclusiveEvents } = await import('../jkt48connect');
    const evs = exclusiveEvents(detail, Date.parse('2026-12-01T00:00:00Z'));
    expect(evs).toHaveLength(2);
    expect(evs[0]).toMatchObject({ kind: 'EXCLUSIVE', category: 'TWO_SHOT', start_time: '13:30', eli_jalur: ['Jalur 11'], sold_out: true });
    expect(evs[1].remaining_total).toBe(4);
  });

  it('lists a sale only while open and Eli has a session left', async () => {
    const { exclusiveSale } = await import('../jkt48connect');
    const sale = exclusiveSale(detail, '2026-11-24');
    expect(sale.eliSessions.map((x) => x.sessionDate)).toEqual(['2026-12-20', '2026-12-21']);
    expect(sale.eliSessions[0]).not.toHaveProperty('iso');
    expect(sale).toMatchObject({ code: 'EX3B84', soonestSessionDate: '2026-12-20', defaultPrice: 100000 });
    expect(exclusiveSale(detail, '2026-12-22')).toBeNull();
    expect(exclusiveSale({ ...detail, sales_status: 'closed', sales_periods: [] }, '2026-11-24')).toBeNull();
  });
});

describe('jkt48connect quota', () => {
  const RESET = Date.parse('2026-12-31T17:00:00Z'); // 1 Jan 00:00 WIB

  it('reads the quota headers', async () => {
    const { readQuota } = await import('../jkt48connect');
    const headers = new Headers({
      'X-RateLimit-Limit': '1000',
      'X-RateLimit-Remaining': '635',
      'X-RateLimit-Reset': String(RESET / 1000),
    });
    expect(readQuota(headers)).toEqual({ limit: 1000, remaining: 635, resetMs: RESET });
    expect(readQuota(new Headers())).toBeNull();
    expect(readQuota(undefined)).toBeNull();
  });

  it('shares what is left over the runs until the reset, keeping the reserve', async () => {
    const { requestBudget } = await import('../jkt48connect');
    const dec1 = Date.parse('2026-11-30T17:00:00Z'); // 744 h before the reset → 124 runs at 6 h
    expect(requestBudget({ limit: 1000, remaining: 999, resetMs: RESET }, dec1, 6, 100)).toBe(7);
    // a month running hot leaves less for each run: 240 h → 40 runs
    expect(requestBudget({ limit: 1000, remaining: 160, resetMs: RESET }, Date.parse('2026-12-21T17:00:00Z'), 6, 100)).toBe(1);
    expect(requestBudget({ limit: 1000, remaining: 90, resetMs: RESET }, dec1, 6, 100)).toBe(0);
    // the last run before the reset may use everything above the reserve
    expect(requestBudget({ limit: 1000, remaining: 400, resetMs: RESET }, RESET - 3_600_000, 6, 100)).toBe(300);
    expect(requestBudget(null, dec1, 6, 100)).toBe(Infinity);
  });
});

describe('jkt48connect reads only what can have changed', () => {
  it('reads products that are not closed, the ones on sale first', async () => {
    const { closedProducts, detailsToRead } = await import('../jkt48connect');
    const listed = ['EX5', 'EX4', 'EX3', 'EX2', 'EX1'];
    expect(detailsToRead(listed, new Set(['EX4', 'EX1']), new Set(['EX2']))).toEqual(['EX2', 'EX5', 'EX3']);
    const details = [{ code: 'EX5', sales_status: 'open' }, { code: 'EX3', sales_status: 'closed' }];
    // EX1 stays closed; EX9 is no longer listed, so it is dropped
    expect(closedProducts(listed, new Set(['EX1', 'EX9']), details)).toEqual(['EX1', 'EX3']);
  });

  it('carries over older shows and the sessions of products it did not read', async () => {
    const { carriedOver } = await import('../jkt48connect');
    const since = Date.parse('2026-11-01T00:00:00Z');
    const previous = [
      { kind: 'SHOW', code: 'OLD', date: '2026-10-20T19:00:00+07:00' }, // before the window
      { kind: 'SHOW', code: 'S1', date: '2026-11-10T19:00:00+07:00' }, // older than what was fetched
      { kind: 'SHOW', code: 'S2', date: '2026-11-28T19:00:00+07:00' }, // fetched again
      { kind: 'EXCLUSIVE', code: 'EXA-2026-11-14-16:00', date: '2026-11-14T16:00:00+08:00' }, // closed, not read
      { kind: 'EXCLUSIVE', code: 'EXB-2026-12-20-13:30', date: '2026-12-20T13:30:00+07:00' }, // read again
    ];
    const shows = [show({ id: 'S3', start_date: '2026-12-03T12:00:00.000Z' }), show({ id: 'S2', start_date: '2026-11-28T12:00:00.000Z' })];
    expect(carriedOver(previous, shows, new Set(['EXB']), since).map((e) => e.code)).toEqual(['S1', 'EXA-2026-11-14-16:00']);
    // nothing fetched: every show in the window stays
    expect(carriedOver(previous, [], new Set(), since).map((e) => e.code))
      .toEqual(['S1', 'S2', 'EXA-2026-11-14-16:00', 'EXB-2026-12-20-13:30']);
    // shows the show log doesn't have yet outlive the window, sessions don't
    const old = [...previous, { kind: 'EXCLUSIVE', code: 'EXC-2026-10-21-13:30', date: '2026-10-21T13:30:00+07:00' }];
    expect(carriedOver(old, shows, new Set(['EXB']), since, Date.parse('2026-10-15')).map((e) => e.code))
      .toEqual(['OLD', 'S1', 'EXA-2026-11-14-16:00']);
  });

  it('keeps an unread sale only while it runs and Eli has a session left', async () => {
    const { salesCarriedOver } = await import('../jkt48connect');
    const sale = (code, end, dates) => ({
      code,
      salesPeriod: [{ label: 'General', end_date: end }],
      soonestSessionDate: dates[0],
      eliSessions: dates.map((sessionDate) => ({ sessionDate })),
    });
    const previous = [
      sale('EXA', '2026-12-20T11:00:00+07:00', ['2026-11-29', '2026-12-20']), // not read, still running
      sale('EXB', '2026-12-20T11:00:00+07:00', ['2026-12-20']), // read this run
      sale('EXC', '2026-11-29T11:00:00+07:00', ['2026-12-20']), // sales ended
      sale('EXD', '2026-12-20T11:00:00+07:00', ['2026-11-29']), // Eli's session has passed
      sale('EXE', '2026-12-20T11:00:00+07:00', ['2026-12-20']), // known closed
    ];
    const out = salesCarriedOver(previous, new Set(['EXB']), new Set(['EXE']), Date.parse('2026-11-30T07:00:00Z'), '2026-11-30');
    expect(out.map((s) => s.code)).toEqual(['EXA']);
    expect(out[0]).toMatchObject({ soonestSessionDate: '2026-12-20', eliSessions: [{ sessionDate: '2026-12-20' }] });
  });
});
