import { beforeEach, describe, expect, it, vi } from 'vitest';

// What each Foto Bareng write sends, and where: the rules (database.rules.json)
// allow each only at its own path, so a wrong path is a refused write.
const h = vi.hoisted(() => ({
  UID: 'AbCdEfGhIjKlMnOpQrStUvWxYz12',
  now: Date.UTC(2026, 11, 2, 7),
  data: {},            // path → value, for get()
  sets: [],            // [path, value]
  updates: [],         // update() values
  removes: [],
  denyNext: 0,         // how many coming set()s the "rules" refuse
  listeners: {},       // path → value handlers from onValue
  cancels: {},         // path → cancel callbacks from onValue
  disconnects: [],     // [path, 'remove' | 'cancel']
  queries: [],
}));

const denied = () => Object.assign(new Error('PERMISSION_DENIED: Permission denied'), { code: 'PERMISSION_DENIED' });

vi.mock('firebase/database', () => ({
  ref: (_db, path = '') => ({ path }),
  get: async (node) => {
    if (node.query) {
      h.queries.push(node.query);
      const rows = h.data[node.path] ?? {};
      return { forEach: (fn) => Object.keys(rows).forEach((key) => fn({ key })) };
    }
    return { val: () => h.data[node.path] ?? null };
  },
  set: async (node, value) => {
    if (h.denyNext > 0) {
      h.denyNext -= 1;
      throw denied();
    }
    h.sets.push([node.path, value]);
  },
  update: async (_root, values) => {
    h.updates.push(values);
  },
  remove: async (node) => {
    h.removes.push(node.path);
  },
  onValue: (node, handler, cancel) => {
    (h.listeners[node.path] ??= []).push(handler);
    (h.cancels[node.path] ??= []).push(cancel);
  },
  off: (node, _type, handler) => {
    h.listeners[node.path] = (h.listeners[node.path] ?? []).filter((fn) => fn !== handler);
  },
  onDisconnect: (node) => ({
    remove: async () => h.disconnects.push([node.path, 'remove']),
    cancel: async () => h.disconnects.push([node.path, 'cancel']),
  }),
  serverTimestamp: () => ({ '.sv': 'timestamp' }),
  query: (node, ...parts) => ({ ...node, query: parts }),
  orderByChild: (key) => ({ orderByChild: key }),
  endAt: (value) => ({ endAt: value }),
  limitToFirst: (n) => ({ limitToFirst: n }),
  forceWebSockets: vi.fn(),
  getDatabase: vi.fn(),
}));

vi.mock('../firebase.js', () => ({
  realtimeDb: {},
  isFirebaseConfigured: true,
  ensureSignedIn: async () => h.UID,
  serverNow: async () => h.now,
}));

const emit = (path, value) => (h.listeners[path] ?? []).forEach((fn) => fn({ val: () => value }));
const TS = { '.sv': 'timestamp' };

beforeEach(() => {
  Object.assign(h, { data: {}, sets: [], updates: [], removes: [], denyNext: 0, listeners: {}, cancels: {}, disconnects: [], queries: [] });
});

describe('Foto Bareng rooms in the database', () => {
  it('makes a room with the visitor as host in slot 0, drawing another code if one is taken', async () => {
    const { createRoom } = await import('../photostripRoomDb');
    h.denyNext = 1;
    const made = await createRoom('krem');
    expect(made.uid).toBe(h.UID);
    expect(made.slot).toBe(0);
    expect(made.code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    expect(h.sets).toEqual([[`photobooth_rooms/${made.code}`, { host: h.UID, createdAt: TS, frame: 'krem', slots: { 0: { uid: h.UID } } }]]);
  });

  it('turns a missing, expired or full room away', async () => {
    const { joinRoom } = await import('../photostripRoomDb');
    expect(await joinRoom('ABCD2345')).toEqual({ error: 'missing' });
    h.data['photobooth_rooms/ABCD2345'] = { host: 'x', createdAt: h.now - 2 * 3600_000 - 1, slots: { 0: { uid: 'x' } } };
    expect(await joinRoom('ABCD2345')).toEqual({ error: 'expired' });
    h.data['photobooth_rooms/ABCD2345'] = {
      host: 'x', createdAt: h.now - 60_000,
      slots: { 0: { uid: 'x' }, 1: { uid: 'b' }, 2: { uid: 'c' }, 3: { uid: 'd' } },
    };
    expect(await joinRoom('ABCD2345')).toEqual({ error: 'full' });
    expect(h.sets).toEqual([]);
  });

  it('takes the lowest free slot, looks again when someone took it first, and clears its inbox', async () => {
    const { joinRoom } = await import('../photostripRoomDb');
    h.data['photobooth_rooms/ABCD2345'] = { host: 'x', createdAt: h.now - 60_000, slots: { 0: { uid: 'x' }, 2: { uid: 'c' } } };
    h.denyNext = 1;
    const joined = await joinRoom('ABCD2345');
    expect(joined).toMatchObject({ code: 'ABCD2345', uid: h.UID, slot: 1 });
    expect(h.sets).toEqual([['photobooth_rooms/ABCD2345/slots/1', { uid: h.UID }]]);
    expect(h.removes).toEqual(['photobooth_signals/ABCD2345/1']);
  });

  it('writes signals, ok, frame and the shot where the rules allow them', async () => {
    const { callShot, publishOk, sendSignal, setRoomFrame } = await import('../photostripRoomDb');
    await sendSignal('ABCD2345', 1, h.UID, 0, { type: 'offer', sdp: 'v=0', to: 'host', sid: 's', n: 1 });
    await publishOk('ABCD2345', 1, '02');
    await setRoomFrame('ABCD2345', 'film');
    await callShot('ABCD2345', { round: 2, at: h.now + 4500, order: '012' });
    expect(h.sets).toEqual([
      ['photobooth_signals/ABCD2345/0/1', { type: 'offer', sdp: 'v=0', to: 'host', sid: 's', n: 1, from: h.UID }],
      ['photobooth_rooms/ABCD2345/slots/1/ok', '02'],
      ['photobooth_rooms/ABCD2345/frame', 'film'],
      ['photobooth_rooms/ABCD2345/shot', { round: 2, at: h.now + 4500, order: '012' }],
    ]);
  });

  it('leaves with its slot, inbox and sent messages in one write; the host deletes everything', async () => {
    const { endRoom, leaveRoom } = await import('../photostripRoomDb');
    await leaveRoom('ABCD2345', 2);
    await endRoom('ABCD2345');
    expect(h.updates).toEqual([
      {
        'photobooth_rooms/ABCD2345/slots/2': null,
        'photobooth_signals/ABCD2345/2': null,
        'photobooth_signals/ABCD2345/0/2': null,
        'photobooth_signals/ABCD2345/1/2': null,
        'photobooth_signals/ABCD2345/3/2': null,
      },
      { 'photobooth_rooms/ABCD2345': null, 'photobooth_signals/ABCD2345': null },
    ]);
  });

  it('keeps the slot: removed on disconnect, written back after a reconnect, given up if someone else has it', async () => {
    const { keepSlot } = await import('../photostripRoomDb');
    const lost = vi.fn();
    const stop = keepSlot('ABCD2345', 1, h.UID, () => '0', lost);
    const slotPath = 'photobooth_rooms/ABCD2345/slots/1';
    emit('.info/connected', true);
    expect(h.disconnects).toEqual([[slotPath, 'remove']]);
    emit(slotPath, { uid: h.UID });
    expect(h.sets).toEqual([]);
    emit(slotPath, null); // the old connection's removal ran
    expect(h.sets).toEqual([[slotPath, { uid: h.UID, ok: '0' }]]);
    emit(slotPath, { uid: 'someone-else' });
    expect(lost).toHaveBeenCalledTimes(1);
    await stop();
    expect(h.disconnects.at(-1)).toEqual([slotPath, 'cancel']);
    emit(slotPath, null);
    expect(h.sets).toHaveLength(1); // stopped: nothing written back
  });

  it('listens to the inbox again after the database cancelled it (slot briefly gone)', async () => {
    vi.useFakeTimers();
    try {
      const { watchInbox } = await import('../photostripRoomDb');
      const seen = [];
      const path = 'photobooth_signals/ABCD2345/1';
      const stop = watchInbox('ABCD2345', 1, (inbox) => seen.push(inbox), { retryMs: 50 });
      emit(path, { 0: { type: 'offer' } });
      h.listeners[path] = []; // the database dropped the listener…
      h.cancels[path][0](new Error('permission_denied')); // …and said why
      await vi.advanceTimersByTimeAsync(60);
      emit(path, { 0: { type: 'offer', n: 2 } });
      expect(seen).toEqual([{ 0: { type: 'offer' } }, { 0: { type: 'offer', n: 2 } }]);
      stop();
      h.cancels[path][1](new Error('permission_denied'));
      await vi.advanceTimersByTimeAsync(200);
      expect(h.cancels[path]).toHaveLength(2); // stopped: no new listener
    } finally {
      vi.useRealTimers();
    }
  });

  it('sweeps expired rooms, one write each', async () => {
    const { sweepExpiredRooms } = await import('../photostripRoomDb');
    h.data.photobooth_rooms = { OLDROOM2: {}, OLDROOM3: {} };
    expect(await sweepExpiredRooms()).toBe(2);
    expect(h.queries[0]).toEqual([{ orderByChild: 'createdAt' }, { endAt: h.now - 2 * 3600_000 - 60_000 }, { limitToFirst: 10 }]);
    expect(h.updates).toEqual([
      { 'photobooth_rooms/OLDROOM2': null, 'photobooth_signals/OLDROOM2': null },
      { 'photobooth_rooms/OLDROOM3': null, 'photobooth_signals/OLDROOM3': null },
    ]);
  });
});
