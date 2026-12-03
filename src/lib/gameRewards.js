/**
 * Buah from the arcade games: once per game per WIB day, at most
 * GAME_BUAH_PER_DAY in total. The 21 Nov mini-games plan set the cap low on
 * purpose, because ArmePack's own sources (the daily pluck bonus, Kuis
 * Helisma, the tree) already give plenty. Each game passes its own amount;
 * the table below is the agreed scale.
 *
 *   memory  board finished          +1, Sulit +2
 *   tebak   daily round finished    +1, 5/5 +2
 *   kapan   today's puzzle solved   +1, in ≤3 guesses +2
 *   sorter  Top 10 finished         +1
 *   irama   grade B or better       +2
 *   lemari  a look saved as a card  +1
 *
 * Kept in this browser like the rest of the arcade:
 *   armeniaca_game_buah = { date: 'YYYY-MM-DD', got: { memory: 2, … } }
 * When the wallet is full (BUAH_CAP), today's slot is NOT used up: the
 * game pays out later that day once there's room, and the page says so.
 */

import { BUAH_CAP, addBuah, getBuah, getJakartaDate } from './petikanStorage';

export const GAME_BUAH_PER_DAY = 7;
export const GAME_BUAH_GAMES = ['memory', 'tebak', 'kapan', 'sorter', 'irama', 'lemari'];

const KEY = 'armeniaca_game_buah';

const load = (today) => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (v && v.date === today && v.got && typeof v.got === 'object') return { date: today, got: { ...v.got } };
  } catch {
    /* unreadable → a fresh day */
  }
  return { date: today, got: {} };
};

const save = (state) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode: the buah itself was still added */
  }
};

const sum = (got) => Object.values(got).reduce((a, n) => a + (Number(n) || 0), 0);

/** Today's arcade buah: { total, max, got: { game: n } }. */
export const gameBuahToday = (now = new Date()) => {
  const { got } = load(getJakartaDate(now));
  return { total: sum(got), max: GAME_BUAH_PER_DAY, got };
};

/**
 * Pay `game` its buah for today, once. → { added, reason } where reason is
 *   'ok'        all of it was added
 *   'partial'   less than asked: the daily cap or the wallet ran out of room
 *   'already'   this game already paid out today
 *   'daily-max' the arcade's daily total is reached
 *   'full'      the wallet is full; nothing used, try again after plucking
 *   'unknown'   not a game in the table
 */
export const claimGameBuah = (game, amount, now = new Date()) => {
  if (!GAME_BUAH_GAMES.includes(game)) return { added: 0, reason: 'unknown' };
  const want = Math.max(0, Math.floor(amount) || 0);
  const state = load(getJakartaDate(now));
  if (state.got[game]) return { added: 0, reason: 'already' };
  const room = GAME_BUAH_PER_DAY - sum(state.got);
  if (room <= 0) return { added: 0, reason: 'daily-max' };
  const space = BUAH_CAP - getBuah();
  if (space <= 0) return { added: 0, reason: 'full' };
  const give = Math.min(want, room, space);
  if (give <= 0) return { added: 0, reason: 'unknown' };
  addBuah(give);
  state.got[game] = give;
  save(state);
  try {
    // ArmePack and the hub listen for this to refresh the wallet.
    window.dispatchEvent(new CustomEvent('aprikot:buah'));
  } catch {
    /* no window (tests in node) */
  }
  return { added: give, reason: give < want ? 'partial' : 'ok' };
};
