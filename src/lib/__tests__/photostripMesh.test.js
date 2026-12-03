import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONNECT_TIMEOUT_MS, createMesh } from '../photostripMesh';

// ── A pretend WebRTC: two FakePeerConnections that exchanged an offer and an
// answer get a pair of linked DataChannels, unless the "network" blocks them.
const net = { blocked: false, bySdp: new Map(), count: 0 };

class FakeChannel {
  constructor(label) {
    this.label = label;
    this.readyState = 'connecting';
    this.bufferedAmount = 0;
    this.partner = null;
  }
  open() {
    this.readyState = 'open';
    this.onopen?.();
  }
  send(data) {
    if (this.readyState !== 'open') throw new Error('not open');
    const copy = typeof data === 'string' ? data : Uint8Array.from(data).buffer;
    queueMicrotask(() => this.partner?.onmessage?.({ data: copy }));
  }
  // The network between the two ends goes: both see the channel close.
  breakLink() {
    for (const end of [this, this.partner]) {
      if (end && end.readyState !== 'closed') {
        end.readyState = 'closed';
        end.onclose?.();
      }
    }
  }
  close() {
    if (this.readyState === 'closed') return;
    this.readyState = 'closed';
    const { partner } = this;
    if (partner && partner.readyState !== 'closed') {
      partner.readyState = 'closed';
      partner.onclose?.();
    }
  }
}

class FakePeerConnection {
  constructor(config) {
    this.config = config;
    this.id = ++net.count;
    this.signalingState = 'stable';
    this.iceGatheringState = 'complete';
    this.connectionState = 'new';
    this.channel = null;
    this.closed = false;
  }
  addEventListener() {}
  removeEventListener() {}
  createDataChannel(label) {
    this.channel = new FakeChannel(label);
    return this.channel;
  }
  async createOffer() {
    return { type: 'offer', sdp: `offer-${this.id}` };
  }
  async createAnswer() {
    return { type: 'answer', sdp: `answer-${this.id}` };
  }
  async setLocalDescription(desc) {
    this.localDescription = desc;
    this.signalingState = desc.type === 'offer' ? 'have-local-offer' : 'stable';
    net.bySdp.set(desc.sdp, this);
  }
  async setRemoteDescription(desc) {
    this.remoteDescription = desc;
    if (desc.type === 'offer') {
      this.signalingState = 'have-remote-offer';
      return;
    }
    this.signalingState = 'stable';
    const answerer = net.bySdp.get(desc.sdp);
    if (net.blocked || !answerer || answerer.closed || this.closed) return; // no route between them
    const remote = new FakeChannel(this.channel.label);
    this.channel.partner = remote;
    remote.partner = this.channel;
    answerer.ondatachannel?.({ channel: remote });
    queueMicrotask(() => {
      this.channel.open();
      remote.open();
    });
  }
  close() {
    this.closed = true;
    this.channel?.close();
  }
}

// Two (or more) phones whose sendSignal writes into each other's inboxes, as the database does.
function room(people) {
  const inboxes = {};
  const states = {};
  const photos = [];
  const signals = [];
  const meshes = {};
  for (const { slot, uid } of people) {
    states[slot] = {};
    inboxes[slot] = {};
    meshes[slot] = createMesh({
      selfSlot: slot,
      selfUid: uid,
      getIceServers: async () => [{ urls: 'stun:stun.example.com:3478' }],
      RTCPeerConnectionImpl: FakePeerConnection,
      sessionId: `s${slot}`,
      sendSignal: async (toSlot, message) => {
        signals.push({ from: slot, to: toSlot, type: message.type });
        inboxes[toSlot][slot] = { ...message, from: uid };
        const snapshot = { ...inboxes[toSlot] };
        queueMicrotask(() => meshes[toSlot]?.handleSignals(snapshot));
      },
      onPeerState: (peer, state) => {
        states[slot][peer] = state;
      },
      onPhoto: (peer, photo) => photos.push({ at: slot, from: peer, ...photo }),
    });
  }
  const members = people.map(({ slot, uid }) => ({ slot, uid }));
  return { meshes, states, photos, signals, inboxes, members, sync: () => people.forEach(({ slot }) => meshes[slot].syncMembers(members)) };
}

const HOST = { slot: 0, uid: 'host-uid' };
const BOB = { slot: 1, uid: 'bob-uid' };
const CICI = { slot: 2, uid: 'cici-uid' };

describe('photostrip mesh', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    net.blocked = false;
    net.bySdp.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('connects every pair, the higher slot making each offer', async () => {
    const r = room([HOST, BOB, CICI]);
    r.sync();
    await vi.advanceTimersByTimeAsync(10);
    expect(r.states[0]).toEqual({ 1: 'open', 2: 'open' });
    expect(r.states[1]).toEqual({ 0: 'open', 2: 'open' });
    expect(r.states[2]).toEqual({ 0: 'open', 1: 'open' });
    const offers = r.signals.filter((s) => s.type === 'offer').map((s) => `${s.from}→${s.to}`).sort();
    expect(offers).toEqual(['1→0', '2→0', '2→1']);
    expect(r.meshes[0].openSlots().sort()).toEqual([1, 2]);
  });

  it('sends a photo whole, to whoever it is for', async () => {
    const r = room([HOST, BOB]);
    r.sync();
    await vi.advanceTimersByTimeAsync(10);
    const bytes = Uint8Array.from({ length: 40_000 }, (_, i) => i % 256);
    expect(await r.meshes[1].sendPhotoTo(0, 3, bytes)).toBe(true);
    await vi.advanceTimersByTimeAsync(10);
    expect(r.photos).toHaveLength(1);
    expect(r.photos[0]).toMatchObject({ at: 0, from: 1, round: 3 });
    expect(r.photos[0].bytes).toEqual(bytes);
  });

  it('says "failed" after 15 s without a connection, and connects on retry', async () => {
    net.blocked = true;
    const r = room([HOST, BOB]);
    r.sync();
    await vi.advanceTimersByTimeAsync(CONNECT_TIMEOUT_MS - 100);
    expect(r.states[0][1]).toBe('connecting');
    await vi.advanceTimersByTimeAsync(200);
    expect(r.states[0][1]).toBe('failed');
    expect(r.states[1][0]).toBe('failed');

    net.blocked = false;
    r.meshes[0].retry(1); // the answering phone asks for a new offer
    await vi.advanceTimersByTimeAsync(10);
    expect(r.signals.map((s) => s.type)).toEqual(['offer', 'answer', 'retry', 'offer', 'answer']);
    expect(r.states[0][1]).toBe('open');
    expect(r.states[1][0]).toBe('open');
  });

  it('ignores messages meant for an earlier member of a slot, or seen before', async () => {
    const r = room([HOST, BOB]);
    r.meshes[0].syncMembers(r.members);
    r.meshes[0].handleSignals({ 1: { type: 'offer', sdp: 'x', from: 'someone-else', to: 'host-uid', sid: 'z', n: 1 } });
    r.meshes[0].handleSignals({ 1: { type: 'offer', sdp: 'x', from: 'bob-uid', to: 'old-host', sid: 'z', n: 1 } });
    await vi.advanceTimersByTimeAsync(10);
    expect(r.signals).toEqual([]);

    const offer = { type: 'offer', sdp: 'offer-x', from: 'bob-uid', to: 'host-uid', sid: 'z', n: 1 };
    r.meshes[0].handleSignals({ 1: offer });
    r.meshes[0].handleSignals({ 1: offer });
    await vi.advanceTimersByTimeAsync(10);
    expect(r.signals.filter((s) => s.type === 'answer')).toHaveLength(1);
  });

  it('reconnects by itself when an open connection drops, and drops a member who left', async () => {
    const r = room([HOST, BOB]);
    r.sync();
    await vi.advanceTimersByTimeAsync(10);
    const sentBefore = r.signals.length;

    // The connection drops: Bob (the offering side) offers again, the host waits for it.
    net.bySdp.get(r.inboxes[0][1].sdp).channel.breakLink();
    await vi.advanceTimersByTimeAsync(10);
    expect(r.signals.slice(sentBefore).map((s) => `${s.type} ${s.from}→${s.to}`)).toEqual(['offer 1→0', 'answer 0→1']);
    expect(r.states[0][1]).toBe('open');
    expect(r.states[1][0]).toBe('open');

    // Replacing a connection is not taken for another drop: no loop.
    r.meshes[1].retry(0);
    await vi.advanceTimersByTimeAsync(CONNECT_TIMEOUT_MS * 2);
    expect(r.signals.slice(sentBefore + 2).map((s) => s.type)).toEqual(['offer', 'answer']);
    expect(r.states[0][1]).toBe('open');

    r.meshes[0].syncMembers([HOST]);
    expect(r.states[0][1]).toBe('gone');
    expect(r.meshes[0].openSlots()).toEqual([]);
  });

  it('stops for good on close()', async () => {
    const r = room([HOST, BOB]);
    r.sync();
    await vi.advanceTimersByTimeAsync(10);
    r.meshes[0].close();
    r.meshes[0].syncMembers(r.members);
    expect(r.meshes[0].openSlots()).toEqual([]);
    expect(await r.meshes[0].sendPhotoTo(1, 1, new Uint8Array(3))).toBe(false);
  });
});
