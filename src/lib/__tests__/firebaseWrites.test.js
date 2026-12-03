import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// What each write sends: the rules (database.rules.json) take a counter or a
// wish only together with the visitor's own node, in the same update.
const h = vi.hoisted(() => ({
  UID: 'AbCdEfGhIjKlMnOpQrStUvWxYz12',
  now: Date.UTC(2026, 11, 1, 5), // 1 Dec 2026, 12:00 WIB
  mine: null,
  played: null,
  updates: [],
  fail: null,
}));

vi.mock('firebase/database', () => ({
  ref: (_db, path = '') => ({ path }),
  get: async (node) => ({
    val: () => {
      if (node.path.startsWith('tree_support_by/')) return h.mine;
      if (node.path.startsWith('play_by/')) return h.played;
      return null;
    },
  }),
  update: async (_root, values) => {
    if (h.fail) throw h.fail;
    h.updates.push(values);
  },
  increment: (n) => ({ increment: n }),
  serverTimestamp: () => ({ '.sv': 'timestamp' }),
  push: () => ({ key: '-Wish0001' }),
  onValue: vi.fn(),
  off: vi.fn(),
  onDisconnect: () => ({ remove: async () => {} }),
  set: vi.fn(async () => {}),
  remove: vi.fn(async () => {}),
  query: vi.fn(),
  orderByChild: vi.fn(),
  limitToLast: vi.fn(),
  forceWebSockets: vi.fn(),
  getDatabase: vi.fn(),
}));

vi.mock('../firebase', async (importOriginal) => ({
  ...(await importOriginal()),
  realtimeDb: {},
  isFirebaseConfigured: true,
  ensureSignedIn: async () => h.UID,
  serverNow: async () => h.now,
}));

const TS = { '.sv': 'timestamp' };

describe('tree waterings', () => {
  beforeEach(() => {
    h.updates = [];
    h.mine = null;
    h.fail = null;
  });

  it('works out the WIB day the way the rules do', async () => {
    const { wibDayStart } = await import('../treeDb');
    expect(wibDayStart(Date.UTC(2026, 11, 1, 16, 30))).toBe(Date.UTC(2026, 10, 30, 17)); // 23:30 WIB → that day's 00:00 WIB
    expect(wibDayStart(Date.UTC(2026, 11, 1, 17, 0))).toBe(Date.UTC(2026, 11, 1, 17)); // 00:00 WIB starts the next day
  });

  it("goes up with the visitor's count for the day, and stops at the limit", async () => {
    const { incrementTreeSupports, MAX_PER_DAY, wibDayStart } = await import('../treeDb');
    expect(await incrementTreeSupports()).toEqual({ ok: true });
    expect(h.updates.at(-1)).toEqual({ 'tree_support/total': { increment: 1 }, [`tree_support_by/${h.UID}`]: { at: TS, n: 1 } });

    h.mine = { at: wibDayStart(h.now) + 1000, n: 2 };
    await incrementTreeSupports();
    expect(h.updates.at(-1)[`tree_support_by/${h.UID}`].n).toBe(3);

    h.mine = { at: wibDayStart(h.now) - 1000, n: MAX_PER_DAY }; // yesterday's five
    await incrementTreeSupports();
    expect(h.updates.at(-1)[`tree_support_by/${h.UID}`].n).toBe(1);

    h.mine = { at: wibDayStart(h.now) + 1000, n: MAX_PER_DAY };
    const full = await incrementTreeSupports();
    expect(full.ok).toBe(false);
    expect(h.updates).toHaveLength(3);
  });

  it('says why when the rules turn a watering down', async () => {
    const { incrementTreeSupports } = await import('../treeDb');
    h.fail = Object.assign(new Error('PERMISSION_DENIED: Permission denied'), { code: 'PERMISSION_DENIED' });
    expect((await incrementTreeSupports()).error).toMatch(/penuh/);
  });
});

describe('wishes, hearts and By-U', () => {
  beforeEach(() => {
    h.updates = [];
    h.fail = null;
  });

  it("send a wish with the visitor's last-wish time", async () => {
    const { submitWish } = await import('../wishesDb');
    expect(await submitWish({ name: 'Arme', message: 'Semangat, Eli!' })).toEqual({ ok: true });
    expect(h.updates.at(-1)).toEqual({
      'wishes/-Wish0001': { name: 'Arme', handle: '', message: 'Semangat, Eli!', date: TS },
      [`wish_by/${h.UID}`]: TS,
    });
    h.fail = Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' });
    expect((await submitWish({ name: 'Arme', message: 'Lagi' })).error).toMatch(/Tunggu sebentar/);
  });

  it("add a heart and the By-U click with the visitor's own node", async () => {
    const { incrementWishHearts } = await import('../wishesDb');
    const { incrementByuSupport } = await import('../byuSupportDb');
    await incrementWishHearts('seed-abc');
    expect(h.updates.at(-1)).toEqual({ 'wish_hearts/seed-abc': { increment: 1 }, [`wish_heart_by/seed-abc/${h.UID}`]: true });
    await incrementByuSupport();
    expect(h.updates.at(-1)).toEqual({ byu_support_count: { increment: 1 }, [`byu_support_by/${h.UID}`]: TS });
  });
});

describe('presence', () => {
  it('counts visitors, not the old per-tab nodes', async () => {
    const { onValue } = await import('firebase/database');
    const { subscribeToPresenceCount } = await import('../presenceDb');
    let count = null;
    subscribeToPresenceCount((n) => { count = n; });
    const handler = onValue.mock.calls.at(-1)[1];
    handler({ val: () => ({ [h.UID]: { joinedAt: 1 }, 'b1946ac9-2d8f-4f43-a2f6-5a1b2c3d4e5f': { joinedAt: 1 }, 's-lx2-abc': { joinedAt: 1 } }) });
    expect(count).toBe(1);
  });

  it('writes only its own node once signed in', async () => {
    const { onValue, set } = await import('firebase/database');
    const { joinPresence } = await import('../presenceDb');
    set.mockClear();
    const session = joinPresence();
    await new Promise((r) => setTimeout(r, 0));
    const connected = onValue.mock.calls.find(([node]) => node.path === '.info/connected')[1];
    connected({ val: () => true });
    expect(set).toHaveBeenCalledWith({ path: `presence/${h.UID}` }, { joinedAt: TS });
    await session.leave();
  });
});

describe('play counter', () => {
  beforeEach(() => {
    h.updates = [];
    h.played = null;
    h.fail = null;
    globalThis.localStorage?.clear();
    vi.setSystemTime(h.now);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts a visitor's first play of a game that day, then not again", async () => {
    const { countPlay } = await import('../playCounter');
    expect(await countPlay('memory')).toBe(true);
    expect(h.updates.at(-1)).toEqual({ 'plays/memory/2026-12-01': { increment: 1 }, [`play_by/${h.UID}/memory`]: TS });
    expect(await countPlay('memory')).toBe(false);
    expect(h.updates).toHaveLength(1);
  });

  it('skips a visitor counted today on another device, and games not in the list', async () => {
    const { countPlay } = await import('../playCounter');
    const { wibDayStart } = await import('../treeDb');
    h.played = wibDayStart(h.now) + 1000; // earlier today
    expect(await countPlay('tebak')).toBe(false);
    expect(await countPlay('poker')).toBe(false);
    expect(h.updates).toHaveLength(0);
    h.played = wibDayStart(h.now) - 1000; // yesterday
    expect(await countPlay('irama')).toBe(true);
    expect(h.updates.at(-1)['plays/irama/2026-12-01']).toEqual({ increment: 1 });
  });

  it('knows the same games as the rules', async () => {
    const { PLAY_GAMES } = await import('../playGames');
    const lists = [...readFileSync('database.rules.json', 'utf8').matchAll(/\^\(([a-z_|]+)\)\$/g)].map((m) => m[1]);
    expect(lists).toHaveLength(2); // plays and play_by
    for (const list of lists) expect(list.split('|')).toEqual(PLAY_GAMES);
  });

  it('never throws when the rules refuse the write', async () => {
    const { countPlay } = await import('../playCounter');
    h.fail = Object.assign(new Error('PERMISSION_DENIED: Permission denied'), { code: 'PERMISSION_DENIED' });
    await expect(countPlay('kuis')).resolves.toBe(false);
  });
});
