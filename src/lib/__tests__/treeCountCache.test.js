import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { TOWN_COUNT_FLOOR, cacheTreeCount, readCachedTreeCount } from '../treeCountCache';

vi.mock('firebase/database', () => ({
  ref: (_db, path = '') => ({ path }),
  onValue: vi.fn(),
  off: vi.fn(),
  get: vi.fn(),
  update: vi.fn(),
  increment: vi.fn(),
  serverTimestamp: vi.fn(),
}));

vi.mock('../firebase', () => ({
  realtimeDb: {},
  isFirebaseConfigured: true,
  ensureSignedIn: vi.fn(),
  serverNow: vi.fn(),
  writeError: vi.fn(),
}));

const KEY = 'armeniaca-tree-count';

describe('tree count cache', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('has nothing on a first visit', () => {
    expect(readCachedTreeCount()).toBeNull();
  });

  it('gives back the last count', () => {
    cacheTreeCount(27824);
    expect(readCachedTreeCount()).toBe(27824);
    cacheTreeCount(0);
    expect(readCachedTreeCount()).toBe(0);
  });

  it('ignores anything that is not a whole count', () => {
    for (const junk of ['', 'abc', '-5', '1.5', '1e3', ' 12', '99999999999999999999']) {
      localStorage.setItem(KEY, junk);
      expect(readCachedTreeCount(), junk).toBeNull();
    }
    localStorage.removeItem(KEY);
    for (const junk of [-1, 1.5, NaN, Infinity, '12', null]) cacheTreeCount(junk);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('carries on when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => cacheTreeCount(10)).not.toThrow();
    expect(readCachedTreeCount()).toBeNull();
  });

  it('is written by every live snapshot treeDb receives', async () => {
    const { onValue } = await import('firebase/database');
    const { subscribeToTreeSupports } = await import('../treeDb');
    const seen = [];
    const unsubscribe = subscribeToTreeSupports((count) => seen.push(count));
    const handler = onValue.mock.calls.at(-1)[1];
    handler({ val: () => 27824 });
    expect(seen).toEqual([27824]);
    expect(readCachedTreeCount()).toBe(27824);
    unsubscribe();
  });
});

describe('the town count', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const openTown = async () => {
    const { onValue } = await import('firebase/database');
    const { useArmeniacaProgress } = await import('../../components/taman/peta/hooks');
    const hook = renderHook(() => useArmeniacaProgress());
    return { hook, land: (n) => act(() => onValue.mock.calls.at(-1)[1]({ val: () => n })) };
  };

  it('sits above every threshold, so nothing is locked or dry', async () => {
    const { MAP_THRESHOLDS, MILESTONE_REVEALS } = await import('../../components/taman/peta/constants');
    for (const [name, n] of Object.entries(MAP_THRESHOLDS)) expect(n, name).toBeLessThan(TOWN_COUNT_FLOOR);
    for (const m of MILESTONE_REVEALS) expect(m.threshold).toBeLessThan(TOWN_COUNT_FLOOR);
  });

  it('starts restored on a first visit, before Firebase answers', async () => {
    const { hook, land } = await openTown();
    expect(hook.result.current).toEqual({ count: TOWN_COUNT_FLOOR, live: false });
    land(27_950);
    expect(hook.result.current).toEqual({ count: 27_950, live: true });
  });

  it('starts from the last real count, and never drops below the floor', async () => {
    cacheTreeCount(28_100);
    const { hook, land } = await openTown();
    expect(hook.result.current).toEqual({ count: 28_100, live: true });
    land(0);
    expect(hook.result.current.count).toBe(TOWN_COUNT_FLOOR);
  });
});
