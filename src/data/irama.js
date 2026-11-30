/**
 * Irama Eli — the songs (docs/irama-eli.md).
 *
 * Every Set Panggung in Lemari Eli whose `listen` is Apple's preview is a
 * song here: a unit song Eli performed in theater, played in the costume
 * she wore for it, with its story after the round. The game makes its notes
 * from the audio itself, so a song needs Apple's preview file: the two
 * Ramune songs that only have a fan upload on YouTube can't be played.
 */
import { LEMARI_SETS } from './lemari';

/** Off: the game is link-only (no hub card, noindex, not in the sitemap). */
export const IRAMA_IN_HUB = false;

/** The only host the game fetches audio from (vercel.json's connect-src must allow it). */
export const PREVIEW_HOST = 'https://audio-ssl.itunes.apple.com';

export const IRAMA_SONGS = LEMARI_SETS.filter((set) => set.listen?.preview).map((set) => ({
  id: set.id,
  /** The unit song as fans know it, e.g. "Ame no Pianist". */
  name: set.name,
  /** The recording's own title, e.g. "Sang Pianis Hujan". */
  title: set.listen.title,
  /** Set when the recording isn't JKT48's own, e.g. "versi asli SKE48". */
  by: set.listen.by || null,
  album: set.listen.album,
  year: set.listen.year,
  preview: set.listen.preview,
  link: set.listen.link,
  set,
}));

export const songById = (id) => IRAMA_SONGS.find((s) => s.id === id) || null;
