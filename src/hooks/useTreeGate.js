/**
 * useTreeGate — the tree-support total behind ArmeniacaTown's route guards
 * (App.jsx), and whether a room is open.
 *
 * The guards used to hold every room behind a spinner until the first
 * Firebase snapshot landed, and only then start downloading the room's 3D
 * page: two waits in a row. Now:
 * - The count this browser saw last time (treeCountCache) opens the room
 *   straight away; the live count replaces it when it lands.
 * - A cached count never locks a visitor out. One below the threshold may
 *   predate the room opening, so the guard keeps waiting for the live count.
 * - With no cached count, `prefetch` starts the room's page download at
 *   once, alongside Firebase, instead of after it.
 *
 * If the town passed a restoration threshold since the cached count, the
 * guard switches variant when the live count lands. The count only grows,
 * so that happens at most once per threshold.
 *
 * @param {number} unlockAt  the room's unlock threshold
 * @param {() => Promise<unknown>} prefetch  imports the room's page
 * @returns {{ count: number, status: 'waiting' | 'locked' | 'open' }}
 */

import { useEffect, useState } from 'react';
import { readCachedTreeCount } from '../lib/treeCountCache';

export function useTreeGate(unlockAt, prefetch) {
  const [cached] = useState(readCachedTreeCount);
  const [live, setLive] = useState(null);

  useEffect(() => {
    // Loaded on demand so Firebase isn't in the bundle every page downloads.
    let unsubscribe = null;
    let cancelled = false;
    import('../lib/treeDb').then(({ subscribeToTreeSupports }) => {
      if (cancelled) return;
      unsubscribe = subscribeToTreeSupports(setLive);
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (cached !== null) return;
    // A failed download shows up when the page itself renders.
    prefetch().catch(() => {});
  }, [cached, prefetch]);

  if (live !== null) return { count: live, status: live >= unlockAt ? 'open' : 'locked' };
  if (cached !== null && cached >= unlockAt) return { count: cached, status: 'open' };
  return { count: cached ?? 0, status: 'waiting' };
}
