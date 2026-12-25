/** The photos pegged to the cord: the drawers this visitor opened last, the 2027 one among them. */

import { photoOf } from '../data/omikujiPhotos';
import { bookEntries } from './omikuji';
import { yearState } from './omikujiTahun';

/** The numbers, newest first. */
export const lastDrawers = (count) => {
  const year = yearState();
  const opened = [...bookEntries(), ...(year.opened ? [{ no: year.no, date: year.opened }] : [])];
  const sorted = opened.filter((e) => e.date && photoOf(e.no)).sort((a, b) => b.date.localeCompare(a.date));
  return [...new Set(sorted.map((e) => e.no))].slice(0, count);
};
