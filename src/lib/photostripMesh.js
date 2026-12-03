/**
 * Foto Bareng's WebRTC mesh: every phone in a room connects straight to every
 * other, with one DataChannel per pair, used only to send the photos. No
 * video or sound goes over it; each phone takes its own photo.
 *
 * WHO CALLS WHOM. For each pair, the phone in the higher slot makes the offer
 * and the other answers (isOfferer in photostripRoom.js), so two phones never
 * offer to each other at once.
 *
 * SIGNALLING goes through the room in the database (photostripRoomDb.js):
 * one node per pair and direction, holding the latest message. A message
 * says who sent it (`sid`, this page's session, and `n`, counting what this
 * page sent that peer) so the same message isn't handled twice and one from
 * before a reload isn't taken for a new one. An answer names the offer it
 * answers (`re`). Each description carries its own ICE candidates: we wait
 * up to ICE_GATHER_MS for the browser to gather them, instead of trickling
 * them one by one, so a connection takes two writes.
 *
 * GIVING UP. A connection that isn't open after CONNECT_TIMEOUT_MS is
 * reported 'failed', so the page can say so and suggest Wi-Fi instead of
 * waiting forever. retry(slot) starts the pair again: the offering phone
 * with a new offer, the answering one by asking for one. When an open
 * connection drops, the offering phone offers again by itself and the other
 * waits for it. (If both asked, each new connection replacing the last would
 * look like another drop to the answering phone, and they'd go round forever.)
 *
 * RTCPeerConnection and the timers are passed in, so the tests run two
 * meshes against each other without a browser.
 */

import { isOfferer } from './photostripRoom.js';
import { createPhotoReceiver, sendPhoto } from './photostripTransfer.js';

export const CONNECT_TIMEOUT_MS = 15_000;
export const ICE_GATHER_MS = 3_000;
const CHANNEL_LABEL = 'foto';

const browserTimer = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id),
};

const newSessionId = () => Math.random().toString(36).slice(2, 12);

/**
 * @param selfSlot, selfUid   this phone's slot and uid
 * @param sendSignal          (toSlot, message) => Promise — writes into that member's inbox
 * @param getIceServers       () => Promise<RTCIceServer[]>
 * @param onPeerState         (slot, state) — 'connecting' | 'open' | 'failed' | 'gone'
 * @param onPhoto             (slot, { round, bytes })
 */
export function createMesh({
  selfSlot,
  selfUid,
  sendSignal,
  getIceServers,
  onPeerState = () => {},
  onPhoto = () => {},
  RTCPeerConnectionImpl = globalThis.RTCPeerConnection,
  timer = browserTimer,
  sessionId = newSessionId(),
}) {
  const peers = new Map(); // slot → peer
  let closed = false;

  const isCurrent = (peer) => !closed && peers.get(peer.slot) === peer;

  function setState(peer, state) {
    if (peer.state === state) return;
    peer.state = state;
    if (isCurrent(peer)) onPeerState(peer.slot, state);
  }

  function armTimeout(peer) {
    timer.clearTimeout(peer.timeoutId);
    peer.timeoutId = timer.setTimeout(() => {
      if (isCurrent(peer) && peer.state !== 'open') setState(peer, 'failed');
    }, CONNECT_TIMEOUT_MS);
  }

  function dropConnection(peer) {
    timer.clearTimeout(peer.timeoutId);
    const { pc, channel } = peer;
    peer.pc = null;
    peer.channel = null;
    peer.receiver = createPhotoReceiver();
    if (channel) {
      channel.onopen = channel.onclose = channel.onmessage = null;
      try { channel.close(); } catch { /* already closed */ }
    }
    if (pc) {
      pc.onconnectionstatechange = pc.ondatachannel = null;
      try { pc.close(); } catch { /* already closed */ }
    }
  }

  function message(peer, fields) {
    peer.sent += 1;
    return { ...fields, to: peer.uid, sid: sessionId, n: peer.sent };
  }

  // Resolves once the browser has gathered its ICE candidates, or after ICE_GATHER_MS with what it has.
  function gathered(pc) {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        timer.clearTimeout(id);
        pc.removeEventListener('icegatheringstatechange', check);
        resolve();
      };
      const check = () => {
        if (pc.iceGatheringState === 'complete') done();
      };
      const id = timer.setTimeout(done, ICE_GATHER_MS);
      pc.addEventListener('icegatheringstatechange', check);
    });
  }

  // An open connection that dropped: the offering side offers again at once,
  // the answering side waits for that offer. One that never opened waits for retry().
  function lost(peer, pc) {
    if (!isCurrent(peer) || peer.pc !== pc) return;
    const wasOpen = peer.state === 'open';
    dropConnection(peer);
    if (!wasOpen) {
      setState(peer, 'failed');
    } else if (isOfferer(selfSlot, peer.slot)) {
      offer(peer);
    } else {
      setState(peer, 'connecting');
      armTimeout(peer);
    }
  }

  async function newConnection(peer) {
    const pc = new RTCPeerConnectionImpl({ iceServers: await getIceServers() });
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') lost(peer, pc);
    };
    return pc;
  }

  function attachChannel(peer, pc, channel) {
    if (!isCurrent(peer) || peer.pc !== pc) return;
    peer.channel = channel;
    channel.binaryType = 'arraybuffer';
    channel.onopen = () => {
      if (peer.channel !== channel) return;
      timer.clearTimeout(peer.timeoutId);
      setState(peer, 'open');
    };
    channel.onclose = () => {
      if (peer.channel === channel) lost(peer, pc);
    };
    channel.onmessage = (event) => {
      if (peer.channel !== channel) return;
      const photo = peer.receiver.push(event.data);
      if (photo) onPhoto(peer.slot, photo);
    };
    if (channel.readyState === 'open') channel.onopen();
  }

  async function offer(peer) {
    dropConnection(peer);
    const attempt = (peer.attempt += 1);
    const stillThisAttempt = (pc) => isCurrent(peer) && peer.attempt === attempt && peer.pc === pc;
    setState(peer, 'connecting');
    armTimeout(peer);
    try {
      const pc = await newConnection(peer);
      if (!isCurrent(peer) || peer.attempt !== attempt) {
        pc.close();
        return;
      }
      peer.pc = pc;
      attachChannel(peer, pc, pc.createDataChannel(CHANNEL_LABEL, { ordered: true }));
      await pc.setLocalDescription(await pc.createOffer());
      await gathered(pc);
      if (!stillThisAttempt(pc)) return;
      const sent = message(peer, { type: 'offer', sdp: pc.localDescription.sdp });
      peer.offerId = `${sessionId}:${sent.n}`;
      await sendSignal(peer.slot, sent);
    } catch {
      if (isCurrent(peer) && peer.attempt === attempt) setState(peer, 'failed');
    }
  }

  async function answer(peer, incoming) {
    dropConnection(peer);
    const attempt = (peer.attempt += 1);
    const stillThisAttempt = (pc) => isCurrent(peer) && peer.attempt === attempt && peer.pc === pc;
    setState(peer, 'connecting');
    armTimeout(peer);
    try {
      const pc = await newConnection(peer);
      if (!isCurrent(peer) || peer.attempt !== attempt) {
        pc.close();
        return;
      }
      peer.pc = pc;
      pc.ondatachannel = (event) => attachChannel(peer, pc, event.channel);
      await pc.setRemoteDescription({ type: 'offer', sdp: incoming.sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered(pc);
      if (!stillThisAttempt(pc)) return;
      await sendSignal(peer.slot, message(peer, { type: 'answer', sdp: pc.localDescription.sdp, re: `${incoming.sid}:${incoming.n}` }));
    } catch {
      if (isCurrent(peer) && peer.attempt === attempt) setState(peer, 'failed');
    }
  }

  function addPeer(slot, uid) {
    const peer = {
      slot, uid, pc: null, channel: null, state: null, timeoutId: null,
      attempt: 0, sent: 0, offerId: null, lastSeen: null,
      receiver: createPhotoReceiver(), sending: Promise.resolve(),
    };
    peers.set(slot, peer);
    if (isOfferer(selfSlot, slot)) {
      offer(peer);
    } else {
      // Waiting for their offer; the same 15 s apply.
      setState(peer, 'connecting');
      armTimeout(peer);
    }
  }

  /** Follows the room's members ([{ slot, uid }], self included or not): connects to new ones, drops those who left. */
  function syncMembers(members) {
    if (closed) return;
    const wanted = new Map(members.filter((m) => m.slot !== selfSlot).map((m) => [m.slot, m.uid]));
    for (const [slot, peer] of peers) {
      if (wanted.get(slot) === peer.uid) continue;
      dropConnection(peer);
      peers.delete(slot);
      onPeerState(slot, 'gone');
    }
    for (const [slot, uid] of wanted) if (!peers.has(slot)) addPeer(slot, uid);
  }

  /** Handles this phone's inbox as the database gives it: { [fromSlot]: message }, or an array. */
  function handleSignals(inbox) {
    if (closed || !inbox || typeof inbox !== 'object') return;
    for (const [key, msg] of Object.entries(inbox)) {
      const peer = peers.get(Number(key));
      if (!peer || !msg || msg.from !== peer.uid || msg.to !== selfUid) continue; // for an earlier member of a slot
      const seen = `${msg.sid}:${msg.n}`;
      if (peer.lastSeen === seen) continue;
      peer.lastSeen = seen;
      if (isOfferer(selfSlot, peer.slot)) {
        if (msg.type === 'answer' && msg.re === peer.offerId && peer.pc?.signalingState === 'have-local-offer') {
          const { pc } = peer;
          pc.setRemoteDescription({ type: 'answer', sdp: msg.sdp }).catch(() => {
            if (peer.pc === pc) setState(peer, 'failed');
          });
        } else if (msg.type === 'retry') {
          offer(peer);
        }
      } else if (msg.type === 'offer' && typeof msg.sdp === 'string') {
        answer(peer, msg);
      }
    }
  }

  /** Starts a pair again after it failed (the "Coba lagi" button). */
  function retry(slot) {
    const peer = peers.get(slot);
    if (!peer || closed) return;
    if (isOfferer(selfSlot, slot)) {
      offer(peer);
      return;
    }
    dropConnection(peer);
    setState(peer, 'connecting');
    armTimeout(peer);
    sendSignal(slot, message(peer, { type: 'retry', sdp: '' })).catch(() => {
      if (isCurrent(peer)) setState(peer, 'failed');
    });
  }

  /** Sends a photo to one peer, after any photo still going to it. Resolves true once all of it is queued. */
  function sendPhotoTo(slot, round, bytes) {
    const peer = peers.get(slot);
    if (!peer) return Promise.resolve(false);
    const job = peer.sending
      .then(() => (peer.channel?.readyState === 'open' ? sendPhoto(peer.channel, round, bytes) : false))
      .catch(() => false);
    peer.sending = job;
    return job;
  }

  return {
    syncMembers,
    handleSignals,
    retry,
    /** retry() for every pair that failed, e.g. when the page is shown again after the phone slept. */
    retryFailed: () => [...peers.values()].filter((p) => p.state === 'failed').forEach((p) => retry(p.slot)),
    sendPhotoTo,
    /** The slots this phone has an open channel with. */
    openSlots: () => [...peers.values()].filter((p) => p.state === 'open').map((p) => p.slot),
    stateOf: (slot) => peers.get(slot)?.state ?? null,
    close() {
      closed = true;
      for (const peer of peers.values()) dropConnection(peer);
      peers.clear();
    },
  };
}
