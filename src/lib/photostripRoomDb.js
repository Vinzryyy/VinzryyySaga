/**
 * Foto Bareng rooms in the Realtime Database: making, joining, watching,
 * leaving and ending one, the host's calls (frame, shutter), and the
 * signalling messages the WebRTC mesh (photostripMesh.js) passes through it.
 *
 *   photobooth_rooms/{code}            { host, createdAt, frame, shot?, slots }
 *     slots/{0–3}                      { uid, ok? }   one per member; 0 is the host
 *     shot                             { round, at, order }   set by the host
 *   photobooth_signals/{code}/{to}/{from}   the latest offer, answer or retry
 *                                           from one slot to another
 *
 * The rules (database.rules.json) hold each visitor to their own slot and
 * messages, at most four slots, and size limits. A room is only ever read by
 * its code; the one listing allowed is of expired rooms, so anyone can delete
 * them. Photos never come here. The host deletes the room at the end.
 */

import {
  endAt, get, limitToFirst, off, onDisconnect, onValue, orderByChild, query, ref, remove, serverTimestamp, set, update,
} from 'firebase/database';
import { ensureSignedIn, realtimeDb, serverNow } from './firebase.js';
import { ROOM_TTL_MS, isRoomFresh, makeRoomCode, pickSlot } from './photostripRoom.js';

export const ROOMS = 'photobooth_rooms';
export const SIGNALS = 'photobooth_signals';

const isDenied = (err) => /permission[_ ]denied/i.test(String(err?.code || err?.message || ''));

/** Makes a room with this visitor as host, in slot 0: { code, uid, slot }. */
export async function createRoom(frameId) {
  const uid = await ensureSignedIn();
  for (let tries = 0; tries < 4; tries++) {
    const code = makeRoomCode();
    try {
      await set(ref(realtimeDb, `${ROOMS}/${code}`), {
        host: uid,
        createdAt: serverTimestamp(),
        frame: frameId,
        slots: { 0: { uid } },
      });
      return { code, uid, slot: 0 };
    } catch (err) {
      // The rules refuse a code already in use: draw another.
      if (!isDenied(err)) throw err;
    }
  }
  throw new Error('No free room code');
}

/**
 * Joins the room with this code: { code, uid, slot, room }, or { error } with
 * 'missing', 'expired' or 'full'. Clears the slot's inbox, which may still
 * hold messages for whoever had the slot before.
 */
export async function joinRoom(code) {
  const uid = await ensureSignedIn();
  for (let tries = 0; tries < 3; tries++) {
    const room = (await get(ref(realtimeDb, `${ROOMS}/${code}`))).val();
    if (!room) return { error: 'missing' };
    if (!isRoomFresh(room.createdAt, await serverNow())) return { error: 'expired' };
    const slot = pickSlot(room.slots, uid, room.host === uid);
    if (slot === null) return { error: 'full' };
    try {
      await set(ref(realtimeDb, `${ROOMS}/${code}/slots/${slot}`), { uid });
    } catch (err) {
      // Someone took that slot a moment ago: look again.
      if (isDenied(err)) continue;
      throw err;
    }
    await remove(ref(realtimeDb, `${SIGNALS}/${code}/${slot}`)).catch(() => {});
    return { code, uid, slot, room };
  }
  return { error: 'full' };
}

/** Calls back with the room (null once it is gone) whenever it changes. Returns the unsubscribe. */
export function watchRoom(code, callback) {
  const node = ref(realtimeDb, `${ROOMS}/${code}`);
  const handler = (snap) => callback(snap.val());
  onValue(node, handler, () => callback(null));
  return () => off(node, 'value', handler);
}

/**
 * Calls back with this slot's inbox ({ [fromSlot]: message }) whenever it
 * changes. Reading it is allowed only while the slot is this visitor's, so
 * when a dropped connection took the slot away the database cancels the
 * listener; this listens again until keepSlot has put the slot back.
 */
export function watchInbox(code, slot, callback, { retryMs = 2000 } = {}) {
  const node = ref(realtimeDb, `${SIGNALS}/${code}/${slot}`);
  const handler = (snap) => callback(snap.val());
  let stopped = false;
  let retryId = null;
  const listen = () => {
    onValue(node, handler, () => {
      if (!stopped) retryId = setTimeout(listen, retryMs);
    });
  };
  listen();
  return () => {
    stopped = true;
    clearTimeout(retryId);
    off(node, 'value', handler);
  };
}

/** Calls back with this browser's clock offset from the database server (ms), now and whenever it changes. */
export function watchClockOffset(callback) {
  const node = ref(realtimeDb, '.info/serverTimeOffset');
  const handler = (snap) => callback(Number(snap.val()) || 0);
  onValue(node, handler);
  return () => off(node, 'value', handler);
}

/** Puts a signalling message into another member's inbox. */
export const sendSignal = (code, fromSlot, uid, toSlot, message) =>
  set(ref(realtimeDb, `${SIGNALS}/${code}/${toSlot}/${fromSlot}`), { ...message, from: uid });

/** Which slots this member has an open connection with, e.g. '013'. */
export const publishOk = (code, slot, ok) => set(ref(realtimeDb, `${ROOMS}/${code}/slots/${slot}/ok`), ok);

/** The host's frame choice. */
export const setRoomFrame = (code, frameId) => set(ref(realtimeDb, `${ROOMS}/${code}/frame`), frameId);

/** The host's shutter call: { round, at (server ms), order ('013', slots in strip order) }. */
export const callShot = (code, shot) => set(ref(realtimeDb, `${ROOMS}/${code}/shot`), shot);

/**
 * Keeps this member's slot while the page is open: the database removes it
 * when the connection drops (so a closed tab doesn't hold a place), and this
 * puts it back when the connection returns. `okNow()` gives the current ok
 * string to write back with it; `onLost()` is called if someone else took the
 * slot in between. Returns stop(), which also cancels the removal.
 */
export function keepSlot(code, slot, uid, okNow, onLost) {
  const slotRef = ref(realtimeDb, `${ROOMS}/${code}/slots/${slot}`);
  const connectedRef = ref(realtimeDb, '.info/connected');
  let connected = false;
  let stopped = false;
  const onConnected = (snap) => {
    connected = snap.val() === true;
    // The removal belongs to a connection, so it is set again on every one.
    if (!stopped && connected) onDisconnect(slotRef).remove().catch(() => {});
  };
  const onSlot = (snap) => {
    if (stopped || !connected) return;
    const value = snap.val();
    if (!value) set(slotRef, { uid, ok: okNow() }).catch(() => {}); // the rules refuse it once the room is gone
    else if (value.uid !== uid) onLost();
  };
  onValue(connectedRef, onConnected);
  onValue(slotRef, onSlot);
  return async () => {
    stopped = true;
    off(connectedRef, 'value', onConnected);
    off(slotRef, 'value', onSlot);
    await onDisconnect(slotRef).cancel().catch(() => {});
  };
}

/** Leaves the room: this member's slot, inbox and sent messages go, in one write. */
export function leaveRoom(code, slot) {
  const updates = {
    [`${ROOMS}/${code}/slots/${slot}`]: null,
    [`${SIGNALS}/${code}/${slot}`]: null,
  };
  for (const other of [0, 1, 2, 3]) if (other !== slot) updates[`${SIGNALS}/${code}/${other}/${slot}`] = null;
  return update(ref(realtimeDb), updates);
}

/** The host ends the session: the room and all its messages are deleted. */
export const endRoom = (code) => update(ref(realtimeDb), { [`${ROOMS}/${code}`]: null, [`${SIGNALS}/${code}`]: null });

/**
 * Deletes a few rooms that expired without being ended (a host who closed the
 * tab). Run after making a room; failures don't matter, the next run tries
 * again. A minute of slack keeps the query inside what the rules allow even
 * when this clock's offset is a little off.
 */
export async function sweepExpiredRooms() {
  const cutoff = (await serverNow()) - ROOM_TTL_MS - 60_000;
  const snap = await get(query(ref(realtimeDb, ROOMS), orderByChild('createdAt'), endAt(cutoff), limitToFirst(10)));
  const codes = [];
  snap.forEach((child) => {
    codes.push(child.key);
  });
  // One write per room: a room someone else deleted meanwhile would fail a combined write.
  await Promise.all(codes.map((code) => endRoom(code).catch(() => {})));
  return codes.length;
}
