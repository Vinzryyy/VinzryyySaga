/**
 * The last tree-support total this browser saw (tree_support/total).
 *
 * ArmeniacaTown's route guards and map start from it on the next visit,
 * instead of holding the page until the first Firebase snapshot lands.
 * It is only a starting point: the live count replaces it as soon as it
 * arrives, and a cached count never locks a visitor out of a room
 * (useTreeGate).
 *
 * Kept apart from treeDb so that reading it doesn't pull Firebase into the
 * main bundle. treeDb writes it on every snapshot.
 */

const STORAGE_KEY = 'armeniaca-tree-count';

/** The cached total, or null when there is none or storage is unavailable. */
export function readCachedTreeCount() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw || !/^\d+$/.test(raw)) return null;
    const count = Number(raw);
    return Number.isSafeInteger(count) ? count : null;
  } catch {
    return null;
  }
}

/** Remember the latest total for the next visit. */
export function cacheTreeCount(count) {
  if (!Number.isSafeInteger(count) || count < 0) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(count));
  } catch {
    // Storage full or blocked: the next visit just waits for Firebase.
  }
}
