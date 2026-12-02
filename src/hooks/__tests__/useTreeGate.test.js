import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useTreeGate } from '../useTreeGate';

// Stands in for the live Firebase count: each test decides when it lands.
const db = vi.hoisted(() => ({ push: null, unsubscribe: null }));
vi.mock('../../lib/treeDb', () => ({
  subscribeToTreeSupports: (callback) => {
    db.push = callback;
    return db.unsubscribe;
  },
}));

const UNLOCK = 2000;
const CACHE_KEY = 'armeniaca-tree-count';

const renderGate = () => {
  const prefetch = vi.fn(() => Promise.resolve());
  const hook = renderHook(() => useTreeGate(UNLOCK, prefetch));
  return { ...hook, prefetch };
};

const landLive = async (count) => {
  await waitFor(() => expect(db.push).not.toBeNull());
  act(() => db.push(count));
};

describe('useTreeGate', () => {
  beforeEach(() => {
    localStorage.clear();
    db.push = null;
    db.unsubscribe = vi.fn();
  });

  it('with nothing cached, waits for Firebase and fetches the page meanwhile', async () => {
    const { result, prefetch } = renderGate();
    expect(result.current.status).toBe('waiting');
    expect(prefetch).toHaveBeenCalledTimes(1);
    await landLive(27824);
    expect(result.current).toEqual({ count: 27824, status: 'open' });
  });

  it('locks the room on a live count below the threshold', async () => {
    const { result } = renderGate();
    await landLive(1500);
    expect(result.current).toEqual({ count: 1500, status: 'locked' });
  });

  it('opens at once on a cached count, without an early fetch', async () => {
    localStorage.setItem(CACHE_KEY, '27000');
    const { result, prefetch } = renderGate();
    expect(result.current).toEqual({ count: 27000, status: 'open' });
    expect(prefetch).not.toHaveBeenCalled();
    await landLive(27824);
    expect(result.current).toEqual({ count: 27824, status: 'open' });
  });

  it('never locks a visitor out on a cached count alone', async () => {
    localStorage.setItem(CACHE_KEY, '1500');
    const { result, prefetch } = renderGate();
    expect(result.current.status).toBe('waiting');
    expect(prefetch).not.toHaveBeenCalled();
    await landLive(2100);
    expect(result.current).toEqual({ count: 2100, status: 'open' });
  });

  it('follows the live count when it is below the cached one', async () => {
    localStorage.setItem(CACHE_KEY, '27000');
    const { result } = renderGate();
    await landLive(0);
    expect(result.current).toEqual({ count: 0, status: 'locked' });
  });

  it('unsubscribes on unmount', async () => {
    const { unmount } = renderGate();
    await waitFor(() => expect(db.push).not.toBeNull());
    unmount();
    expect(db.unsubscribe).toHaveBeenCalledTimes(1);
  });
});
