/**
 * Daily players per game, so the owner can see which games actually get
 * played (Vercel Web Analytics only counts page views).
 *
 *   plays/{game}/{YYYY-MM-DD} = visitors who played that game that WIB day (public read)
 *   play_by/{uid}/{game}      = server time the visitor was last counted for it
 *
 * One count per visitor per game per WIB day: the rules take the +1 only in
 * the same update as play_by, and only when play_by is from an earlier day.
 * Nothing else about the visitor is stored. Read the numbers with
 * `node scripts/plays-report.mjs`.
 */

import { get, increment, ref, serverTimestamp, update } from 'firebase/database';
import { ensureSignedIn, isFirebaseConfigured, realtimeDb, serverNow } from './firebase';
import { wibDayStart } from './treeDb';
import { dayKeyWIB } from '../utils/calendar';
import { PLAY_GAMES } from './playGames';

export { PLAY_GAMES };

const LS_KEY = 'armeniaca-plays'; // { game: 'YYYY-MM-DD' last counted }, saves a round trip

const readLocal = () => {
  try {
    const v = JSON.parse(localStorage.getItem(LS_KEY));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
};

const markLocal = (game, day) => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ ...readLocal(), [game]: day }));
  } catch {
    /* private mode: the rules still count once a day */
  }
};

const count = async (game) => {
  const uid = await ensureSignedIn();
  const mine = ref(realtimeDb, `play_by/${uid}/${game}`);
  const [now, last] = await Promise.all([serverNow(), get(mine).then((s) => s.val())]);
  const day = dayKeyWIB(new Date(now));
  if (typeof last === 'number' && last >= wibDayStart(now)) {
    markLocal(game, day);
    return false;
  }
  await update(ref(realtimeDb), {
    [`plays/${game}/${day}`]: increment(1),
    [`play_by/${uid}/${game}`]: serverTimestamp(),
  });
  markLocal(game, day);
  return true;
};

const pending = new Map();

/**
 * Count today's play of `game`, once a day per visitor. Call it on the
 * game's first real action (a pull, a board started, an answer). Never
 * throws; resolves true when this call did the counting.
 */
export const countPlay = (game) => {
  if (!PLAY_GAMES.includes(game) || !isFirebaseConfigured) return Promise.resolve(false);
  if (readLocal()[game] === dayKeyWIB(new Date())) return Promise.resolve(false);
  if (!pending.has(game)) {
    pending.set(
      game,
      count(game)
        .catch(() => false)
        .finally(() => pending.delete(game)),
    );
  }
  return pending.get(game);
};
