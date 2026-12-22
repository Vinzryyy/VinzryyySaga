/**
 * ArmeniacaTown peta — shared hooks.
 * Extracted from TamanPeta.jsx to keep the page file smaller.
 */
import { useState, useEffect } from 'react';
import { useTownHour } from './dayClock';
import { useSearchParams } from 'react-router-dom';
import { subscribeToTreeSupports } from '../../../lib/treeDb';
import { TOWN_COUNT_FLOOR, readCachedTreeCount } from '../../../lib/treeCountCache';

// useArmeniacaProgress — subscribes to Firebase tree_support count.
// Starts from the count cached on the last visit, and never goes below
// TOWN_COUNT_FLOOR (treeCountCache): the town is always restored. `live`
// is true once the count is a real one, not the floor.
// Dev override: ?count=N bypasses Firebase and forces a specific value.
export const useArmeniacaProgress = () => {
  const [state, setState] = useState(() => {
    const cached = readCachedTreeCount();
    return { count: Math.max(cached ?? 0, TOWN_COUNT_FLOOR), live: cached !== null };
  });
  useEffect(() => {
    if (import.meta.env.DEV && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const override = params.get('count');
      if (override !== null) {
        const n = parseInt(override, 10);
        if (!Number.isNaN(n)) {
          setState({ count: Math.max(0, n), live: true });
          return undefined;
        }
      }
    }
    const unsubscribe = subscribeToTreeSupports((count) => {
      setState({ count: Math.max(count, TOWN_COUNT_FLOOR), live: true });
    });
    return unsubscribe;
  }, []);
  return state;
};

// WIB hour decimal (e.g. 14.5 = 14:30). Updates every minute.
// Jam kota bersama (dayClock.js): langit, jendela, warga dan penonton
// membaca jam yang sama. Dev: ?hour=20.5 atau window.__setTownHour(20.5).
export const useWibHour = useTownHour;
