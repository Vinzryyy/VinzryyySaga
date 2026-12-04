/**
 * Tree-for-Eli data layer — community support counter for the
 * birthday "Pohon untuk Eli" gimmick on Home.
 *
 * Schema (RTDB):
 *   /tree_support/total: integer         — global lifetime support count
 *   /tree_support_by/{uid}: { at, n }    — the visitor's last watering (server
 *                                          time) and how many that WIB day
 *
 * One tap = +1 support. The Home component counts the day's taps in
 * localStorage; the rules (database.rules.json) hold each signed-in visitor
 * to MAX_PER_DAY a WIB day too, since the total opens ArmeniacaTown's gates
 * for everyone: the total only goes up together with the visitor's own
 * record, in one write.
 */

import {
  ref,
  get,
  onValue,
  off,
  update,
  increment,
  serverTimestamp,
} from 'firebase/database';
import { realtimeDb, isFirebaseConfigured, ensureSignedIn, serverNow, writeError } from './firebase';
import { cacheTreeCount } from './treeCountCache';

const TREE_TOTAL_PATH = 'tree_support/total';
const BY_PATH = 'tree_support_by';
export const MAX_PER_DAY = 5; // same as the rules
const WIB_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Start of the WIB day holding `ms`, as the rules work it out from `now`. */
export const wibDayStart = (ms) => ms - ((ms + WIB_MS) % DAY_MS);

/**
 * Subscribe to the live total support count. Each snapshot is also cached
 * for the next visit (treeCountCache), so ArmeniacaTown can open a room
 * before Firebase connects.
 * @param {(count:number) => void} callback
 * @returns {() => void} unsubscribe
 */
export function subscribeToTreeSupports(callback) {
  // Dev saja: ?count=N memaksa jumlah siraman untuk pratinjau keadaan kota
  // (mis. ?count=27824 = keadaan produksi). Produksi mengabaikannya.
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    const forced = new URLSearchParams(window.location.search).get('count');
    if (forced !== null && forced !== '' && !Number.isNaN(Number(forced))) {
      callback(Number(forced));
      return () => {};
    }
  }
  if (!isFirebaseConfigured) {
    callback(0);
    return () => {};
  }
  const node = ref(realtimeDb, TREE_TOTAL_PATH);
  const handler = (snapshot) => {
    const count = Number(snapshot.val()) || 0;
    cacheTreeCount(count);
    callback(count);
  };
  onValue(node, handler);
  return () => off(node, 'value', handler);
}

/**
 * Add 1 to the total, with the visitor's own record for today, in one write.
 * @returns {Promise<{ok:boolean, error?:string}>}
 */
export async function incrementTreeSupports() {
  if (!isFirebaseConfigured) {
    return { ok: false, error: 'Firebase belum terkonfigurasi.' };
  }
  try {
    const uid = await ensureSignedIn();
    const [now, mine] = await Promise.all([serverNow(), get(ref(realtimeDb, `${BY_PATH}/${uid}`)).then((s) => s.val())]);
    const n = mine && mine.at >= wibDayStart(now) ? mine.n + 1 : 1;
    if (n > MAX_PER_DAY) return { ok: false, error: 'Siraman hari ini sudah penuh. Kembali besok 🌱' };
    await update(ref(realtimeDb), {
      [TREE_TOTAL_PATH]: increment(1),
      [`${BY_PATH}/${uid}`]: { at: serverTimestamp(), n },
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: writeError(err, 'Siraman hari ini sudah penuh. Kembali besok 🌱', 'Gagal menyimpan dukungan.') };
  }
}
