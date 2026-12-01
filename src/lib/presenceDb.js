/**
 * Presence tracker — siapa yang lagi buka /denyut (Heartbeat Website)
 * sekarang. Berbasis Firebase RTDB pattern presence:
 *   /presence/{uid} = { joinedAt: serverTimestamp }
 *   onDisconnect().remove() — Firebase server hapus otomatis saat
 *   socket putus (tab tutup, lost connection, dll).
 *
 * One node per visitor (their anonymous uid, see firebase.js), however many
 * tabs: the rules let a visitor write only their own node, so nobody can add
 * fake hearts or wipe other people's. Each tab writes the node and registers
 * the removal; when one tab closes and its removal takes the node away while
 * another tab is still open, that tab writes it back.
 */

import {
  ref,
  onValue,
  off,
  onDisconnect,
  set,
  serverTimestamp,
  remove,
} from 'firebase/database';
import { realtimeDb, isFirebaseConfigured, ensureSignedIn } from './firebase';

const PRESENCE_PATH = 'presence';
// Firebase uids. Nodes from before (one per tab, UUID keys) aren't counted.
const UID_RE = /^[A-Za-z0-9]{20,40}$/;

/**
 * Join presence: write own node + register onDisconnect cleanup, once
 * signed in. Returns { leave } — caller harus panggil leave() saat unmount
 * supaya node ke-cleanup di hot reload juga (onDisconnect cuma fire kalau
 * socket bener-bener putus).
 *
 * @returns {{leave:() => Promise<void>} | null}
 */
export function joinPresence() {
  if (!isFirebaseConfigured) return null;
  let nodeRef = null;
  let stopWatching = () => {};
  let left = false;
  ensureSignedIn()
    .then((uid) => {
      if (left) return;
      nodeRef = ref(realtimeDb, `${PRESENCE_PATH}/${uid}`);
      const connectedRef = ref(realtimeDb, '.info/connected');
      let connected = false;
      // The removal is registered on the connection, so again on every
      // (re)connect, before the node is written.
      const write = () => {
        onDisconnect(nodeRef).remove().catch(() => {});
        set(nodeRef, { joinedAt: serverTimestamp() }).catch(() => {});
      };
      const onConnected = (snapshot) => {
        connected = snapshot.val() === true;
        if (!left && connected) write();
      };
      // Another tab of this visitor closing removes the node: put it back.
      const onNode = (snapshot) => {
        if (!left && connected && !snapshot.exists()) write();
      };
      onValue(connectedRef, onConnected);
      onValue(nodeRef, onNode);
      stopWatching = () => {
        off(connectedRef, 'value', onConnected);
        off(nodeRef, 'value', onNode);
      };
    })
    .catch(() => {});
  return {
    leave: async () => {
      left = true;
      stopWatching();
      if (!nodeRef) return;
      try {
        await remove(nodeRef);
      } catch {
        /* offline or already removed */
      }
    },
  };
}

/**
 * Subscribe to live presence count.
 * @param {(count:number) => void} callback
 * @returns {() => void} unsubscribe
 */
export function subscribeToPresenceCount(callback) {
  if (!isFirebaseConfigured) {
    callback(0);
    return () => {};
  }
  const presenceRef = ref(realtimeDb, PRESENCE_PATH);
  const handler = (snapshot) => {
    const val = snapshot.val();
    callback(val ? Object.keys(val).filter((k) => UID_RE.test(k)).length : 0);
  };
  onValue(presenceRef, handler);
  return () => off(presenceRef, 'value', handler);
}
