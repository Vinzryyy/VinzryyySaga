/**
 * Pages whose top is light (cream) can ask the navbar to be solid from the
 * start, so its white text never sits on cream. Navbar.jsx already knows
 * the fixed light pages by path (LIGHT_TOP_PAGES); this store is for pages
 * it can't know by path, like the 404 page, which answers any URL.
 */

import { useEffect, useSyncExternalStore } from 'react';

let requests = 0;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Navbar: true while some mounted page wants it solid. */
export const useSolidNavRequested = () => useSyncExternalStore(subscribe, () => requests > 0, () => false);

/** A page: keep the navbar solid while this component is mounted. */
export const useRequestSolidNav = () => {
  useEffect(() => {
    requests += 1;
    emit();
    return () => {
      requests -= 1;
      emit();
    };
  }, []);
};
