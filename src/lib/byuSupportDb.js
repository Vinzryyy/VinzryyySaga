/**
 * By-U support counter — thin wrapper around Firebase Realtime Database
 * untuk track berapa orang udah klik "Saya menunggu" di /byu-music
 * sebelum tanggal rilis 15 Juni 2026.
 *
 * Exposes:
 *   subscribeToByuSupportCount(cb) — live count subscription
 *   incrementByuSupport()           — atomic +1
 *
 * Schema: /byu_support_count (number), /byu_support_by/{uid} (server time
 * of that visitor's click). The page dedups via localStorage
 * ('byu-support-clicked'); the rules (database.rules.json) let each signed-in
 * visitor add 1 once, together with their own node, in one write.
 */

import {
  ref,
  onValue,
  off,
  update,
  increment,
  serverTimestamp,
} from 'firebase/database';
import { realtimeDb, isFirebaseConfigured, ensureSignedIn, writeError } from './firebase';

const BYU_SUPPORT_PATH = 'byu_support_count';

/**
 * Subscribe to live By-U support count.
 * @param {(count:number) => void} callback
 * @returns {() => void} unsubscribe
 */
export function subscribeToByuSupportCount(callback) {
  if (!isFirebaseConfigured) {
    callback(0);
    return () => {};
  }
  const countRef = ref(realtimeDb, BYU_SUPPORT_PATH);
  const handler = (snapshot) => {
    callback(snapshot.val() || 0);
  };
  onValue(countRef, handler);
  return () => off(countRef, 'value', handler);
}

/**
 * Add 1 to the By-U count, once per visitor.
 * @returns {Promise<{ok:boolean, error?:string}>}
 */
export async function incrementByuSupport() {
  if (!isFirebaseConfigured) {
    return { ok: false, error: 'Firebase belum terkonfigurasi.' };
  }
  try {
    const uid = await ensureSignedIn();
    await update(ref(realtimeDb), {
      [BYU_SUPPORT_PATH]: increment(1),
      [`byu_support_by/${uid}`]: serverTimestamp(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: writeError(err, 'Kamu sudah ikut menunggu. Terima kasih! 💛', 'Gagal menyimpan dukungan.') };
  }
}
