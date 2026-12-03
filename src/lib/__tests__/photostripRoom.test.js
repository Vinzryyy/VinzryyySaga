import { describe, expect, it } from 'vitest';
import { FRAMES } from '../../data/photostripFrames';
import {
  CODE_ALPHABET, CODE_RE, ROOM_TTL_MS, countdownShows, formatRoomCode, isOfferer, isRoomCode, isRoomFresh, makeRoomCode,
  meshReady, missingLinks, nextTickIn, normalizeRoomCode, parseOrder, pickSlot, roomFrame, roomLink, roomMembers, slotString,
} from '../photostripRoom';
import { pageUrl } from '../pageMeta';

const NOW = Date.UTC(2026, 11, 2, 7);

describe('room codes', () => {
  it('are 8 characters with no look-alikes (I, L, O, 0, 1)', () => {
    expect(CODE_ALPHABET).toHaveLength(31);
    expect(CODE_ALPHABET).not.toMatch(/[ILO01]/);
    for (let i = 0; i < 200; i++) expect(makeRoomCode()).toMatch(CODE_RE);
  });

  it('use every symbol equally: bytes past the last whole run of 31 are skipped', () => {
    // 248 = 8 × 31: byte 248 and up would favour the first symbols.
    const bytes = [248, 255, 0, 30, 31, 247, 62, 93, 124, 155, 186, 217, 1, 2, 3, 4];
    expect(makeRoomCode(() => new Uint8Array(bytes))).toBe('A9A9AAAA');
  });

  it('read what people type or paste', () => {
    expect(normalizeRoomCode(' abcd-2345 ')).toBe('ABCD2345');
    expect(normalizeRoomCode('abcd 2345 extra')).toBe('ABCD2345');
    expect(normalizeRoomCode(null)).toBe('');
    expect(isRoomCode('ABCD2345')).toBe(true);
    expect(isRoomCode('ABCD2O45')).toBe(false); // the letter O isn't in codes
    expect(isRoomCode('ABC2345')).toBe(false);
    expect(formatRoomCode('ABCD2345')).toBe('ABCD-2345');
  });

  it('make a join link on the canonical host', () => {
    expect(roomLink('ABCD2345')).toBe(`${pageUrl('/photostrip/bareng')}?kode=ABCD2345`);
  });
});

describe('rooms', () => {
  it('expire two hours after they were made', () => {
    expect(isRoomFresh(NOW - ROOM_TTL_MS + 1000, NOW)).toBe(true);
    expect(isRoomFresh(NOW - ROOM_TTL_MS, NOW)).toBe(false);
    expect(isRoomFresh(undefined, NOW)).toBe(false);
    expect(isRoomFresh(NOW + 5 * 60_000, NOW)).toBe(false); // not from the future either
  });

  it('list members in slot order from what the database gives (object or array)', () => {
    const slots = { 2: { uid: 'carol', ok: '01' }, 0: { uid: 'host', ok: '2' }, 1: { uid: '' }, x: { uid: 'junk' } };
    expect(roomMembers(slots)).toEqual([
      { slot: 0, uid: 'host', ok: [2] },
      { slot: 2, uid: 'carol', ok: [0, 1] },
    ]);
    expect(roomMembers([{ uid: 'host' }, undefined, { uid: 'carol', ok: '9a0' }])).toEqual([
      { slot: 0, uid: 'host', ok: [] },
      { slot: 2, uid: 'carol', ok: [0] },
    ]);
    expect(roomMembers(null)).toEqual([]);
  });

  it('give a joiner their own slot back, the host slot 0, others the lowest free slot', () => {
    const slots = { 0: { uid: 'host' }, 2: { uid: 'carol' } };
    expect(pickSlot(slots, 'carol', false)).toBe(2);
    expect(pickSlot(slots, 'dina', false)).toBe(1);
    expect(pickSlot({ 1: { uid: 'bob' } }, 'host', true)).toBe(0);
    expect(pickSlot({ 0: { uid: 'host' }, 1: {}, 2: { uid: 'c' }, 3: { uid: 'd' } }, 'e', false)).toBe(1);
    expect(pickSlot({ 0: { uid: 'host' }, 1: { uid: 'b' }, 2: { uid: 'c' }, 3: { uid: 'd' } }, 'e', false)).toBeNull();
  });

  it('let the higher slot make the offer', () => {
    expect(isOfferer(2, 0)).toBe(true);
    expect(isOfferer(0, 2)).toBe(false);
  });

  it('can start once every pair is connected both ways', () => {
    const members = roomMembers({ 0: { uid: 'a', ok: '12' }, 1: { uid: 'b', ok: '0' }, 2: { uid: 'c', ok: '0' } });
    expect(missingLinks(members)).toEqual([[1, 2]]);
    expect(meshReady(members)).toBe(false);
    const linked = roomMembers({ 0: { uid: 'a', ok: '12' }, 1: { uid: 'b', ok: '02' }, 2: { uid: 'c', ok: '01' } });
    expect(meshReady(linked)).toBe(true);
    expect(meshReady(roomMembers({ 0: { uid: 'a', ok: '' } }))).toBe(false); // alone
  });

  it('write and read slot lists', () => {
    expect(slotString([3, 0, 1, 1])).toBe('013');
    expect(parseOrder('013')).toEqual([0, 1, 3]);
    expect(parseOrder('0145')).toEqual([]);
    expect(parseOrder(undefined)).toEqual([]);
  });

  it('agree on the frame: the host choice when it fits the number of people, else the first that does', () => {
    expect(roomFrame(FRAMES, 'aprikot', 3).id).toBe('aprikot');
    expect(roomFrame(FRAMES, 'aprikot', 4).id).toBe('krem');
    expect(roomFrame(FRAMES, 'film', 2).id).toBe('film');
    expect(roomFrame(FRAMES, null, 2).id).toBe('krem');
    expect(roomFrame(FRAMES, 'krem', 5)).toBeNull();
  });
});

describe('countdown', () => {
  it('says "ready", then 3, 2, 1, then shoots', () => {
    expect(countdownShows(4500)).toBe('ready');
    expect(countdownShows(3000)).toBe(3);
    expect(countdownShows(2001)).toBe(3);
    expect(countdownShows(2000)).toBe(2);
    expect(countdownShows(1)).toBe(1);
    expect(countdownShows(0)).toBe('shoot');
    expect(countdownShows(-200)).toBe('shoot');
  });

  it('ticks on whole seconds before the shutter, and on the shutter itself', () => {
    expect(nextTickIn(4500)).toBe(500);
    expect(nextTickIn(3000)).toBe(1000);
    expect(nextTickIn(700)).toBe(700);
    expect(nextTickIn(-5)).toBe(0);
  });
});
