/**
 * Foto Bareng (/photostrip/bareng): what every phone in a room works out the
 * same way. Room codes, who is in the room and in which order, whether
 * everyone is connected to everyone, who calls whom, the frame, and the
 * synced countdown.
 *
 * A room lives in the Realtime Database (photostripRoomDb.js, and its rules
 * in database.rules.json): a host, a createdAt, the frame, up to four slots
 * (0 is the host's) and the shot the host calls. Photos never go there; they
 * go phone to phone (photostripMesh.js). Pure, so all of it is tested.
 */

import { framesFor } from './photostripLayout.js';
import { pageUrl } from './pageMeta.js';

export const MAX_MEMBERS = 4;
/** A room counts as gone this long after it was made (the database rules say the same). */
export const ROOM_TTL_MS = 2 * 60 * 60 * 1000;
/** How far ahead of "now" the host sets the shutter: time for the call to reach every phone, then 3-2-1. */
export const SHOT_LEAD_MS = 4500;
/** Seconds of 3-2-1 shown before the shutter. */
export const COUNTDOWN_SECONDS = 3;

export const CODE_LENGTH = 8;
// Letters and digits that can't be mistaken for one another when read out or
// typed: no I, L, O, 0 or 1. 31 symbols, 8 of them: 852 billion codes.
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_RE = /^[A-HJKMNP-Z2-9]{8}$/;

const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));

/** A new room code. Bytes past the last whole run of 31 are skipped, so every symbol is equally likely. */
export function makeRoomCode(random = randomBytes) {
  const limit = 256 - (256 % CODE_ALPHABET.length);
  let code = '';
  while (code.length < CODE_LENGTH) {
    for (const byte of random(16)) {
      if (byte < limit && code.length < CODE_LENGTH) code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
    }
  }
  return code;
}

/** What someone typed or pasted, as a code to look up: capitals, no spaces or dashes. */
export const normalizeRoomCode = (input) => String(input ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);

export const isRoomCode = (code) => CODE_RE.test(code);

/** 'ABCD2345' → 'ABCD-2345', easier to read out. */
export const formatRoomCode = (code) => (code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);

/** The link that opens the room's join form with the code filled in. */
export const roomLink = (code) => `${pageUrl('/photostrip/bareng')}?kode=${code}`;

/** Is a room made at `createdAt` still open at `now` (both database server time)? */
export const isRoomFresh = (createdAt, now) =>
  Number.isFinite(createdAt) && now - createdAt < ROOM_TTL_MS && createdAt - now < 60_000;

const SLOT_KEYS = ['0', '1', '2', '3'];

/**
 * The members, in slot order: [{ slot, uid, ok }], where ok lists the slots
 * that member has an open connection with. Takes the database value as it
 * comes (an object, or an array when its keys are 0, 1, 2…).
 */
export function roomMembers(slots) {
  if (!slots || typeof slots !== 'object') return [];
  return SLOT_KEYS.flatMap((key) => {
    const value = slots[key];
    if (!value || typeof value.uid !== 'string' || !value.uid) return [];
    const ok = typeof value.ok === 'string' ? [...new Set(value.ok.replace(/[^0-3]/g, ''))].map(Number) : [];
    return [{ slot: Number(key), uid: value.uid, ok }];
  });
}

/**
 * The slot to take when joining: the one this visitor already has (a second
 * tab, or a reload), else slot 0 for the host, else the lowest free one of
 * 1–3. null when the room is full.
 */
export function pickSlot(slots, uid, isHost) {
  const members = roomMembers(slots);
  const mine = members.find((m) => m.uid === uid);
  if (mine) return mine.slot;
  const taken = new Set(members.map((m) => m.slot));
  if (isHost) return taken.has(0) ? null : 0;
  return [1, 2, 3].find((slot) => !taken.has(slot)) ?? null;
}

/** For each pair, the phone in the higher slot makes the offer, so two never offer to each other at once. */
export const isOfferer = (mySlot, theirSlot) => mySlot > theirSlot;

/** The pairs of members not yet connected both ways, as [slotA, slotB] with slotA < slotB. */
export function missingLinks(members) {
  const pairs = [];
  members.forEach((a, i) => {
    members.slice(i + 1).forEach((b) => {
      if (!a.ok.includes(b.slot) || !b.ok.includes(a.slot)) pairs.push([a.slot, b.slot]);
    });
  });
  return pairs;
}

/** Can the host start: at least two members, each connected to every other? */
export const meshReady = (members) => members.length >= 2 && missingLinks(members).length === 0;

/** Slot numbers as the string a slot's ok field and a shot's order use: [3, 0, 1] → '013'. */
export const slotString = (slots) => [...new Set(slots)].filter((s) => s >= 0 && s <= 3).sort((a, b) => a - b).join('');

/** A shot's order string as slot numbers: '013' → [0, 1, 3]; [] when it isn't one. */
export const parseOrder = (order) => (/^[0-3]{1,4}$/.test(order ?? '') ? [...new Set(order)].map(Number) : []);

/**
 * The frame a room of `count` people uses: the one the host chose when it
 * takes `count` photos, else the first that does. Every phone gets the same
 * answer from the same room, so the strips match.
 */
export function roomFrame(frames, frameId, count) {
  const fitting = framesFor(frames, count);
  return fitting.find((frame) => frame.id === frameId) ?? fitting[0] ?? null;
}

/**
 * What the countdown shows `left` ms before the shutter: 'ready' while there
 * is more than the 3-2-1 to go, then 3, 2, 1, then 'shoot'.
 */
export function countdownShows(left) {
  if (left <= 0) return 'shoot';
  if (left > COUNTDOWN_SECONDS * 1000) return 'ready';
  return Math.ceil(left / 1000);
}

/** Ms until the countdown next changes: to the next whole second before the shutter, or to the shutter itself. */
export const nextTickIn = (left) => (left <= 0 ? 0 : left % 1000 || 1000);
