/**
 * The last tree-support total this browser saw (tree_support/total).
 *
 * ArmeniacaTown's map starts from it on the next visit, instead of waiting
 * for the first Firebase snapshot. It is only a starting point: the live
 * count replaces it as soon as it arrives.
 *
 * Kept apart from treeDb so that reading it doesn't pull Firebase into the
 * main bundle. treeDb writes it on every snapshot.
 */

const STORAGE_KEY = 'armeniaca-tree-count';

/**
 * The total only grows, and it was 27.924 on 20 Dec 2026. Every threshold in
 * the town is below this floor, so the town is drawn restored from the first
 * frame, also on a first visit or with Firebase out of reach.
 */
export const TOWN_COUNT_FLOOR = 27_900;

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
