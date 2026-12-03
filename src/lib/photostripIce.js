/**
 * The ICE servers Foto Bareng's WebRTC connections use to find a way between
 * two phones. Every connection asks getIceServers(), so this is the one place
 * to change.
 *
 * For now: public STUN only. STUN tells a phone its public address, which is
 * enough on the same Wi-Fi and on most home connections. It is not enough
 * behind carrier-grade NAT, common on Indonesian mobile data; those phones
 * need a TURN server to relay between them, and the page tells them to try
 * Wi-Fi instead. Using STUN shows the STUN provider the phone's IP address,
 * as with any WebRTC call.
 *
 * Adding TURN later:
 *   1. Add api/turn-credentials.js, which mints short-lived credentials with
 *      a secret kept on the server (Cloudflare Realtime TURN, Twilio, or an
 *      own coturn) and returns { iceServers: [...], ttl } as JSON.
 *   2. Here, fetch('/api/turn-credentials') (same origin: the CSP's
 *      connect-src 'self' already allows it), cache the answer until shortly
 *      before its ttl, and return [...PUBLIC_STUN, ...iceServers]. On any
 *      failure return PUBLIC_STUN, so Wi-Fi still works when TURN is down.
 */

export const PUBLIC_STUN = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

/** The ICE servers for a new RTCPeerConnection. Async so it can fetch TURN credentials later. */
export async function getIceServers() {
  return PUBLIC_STUN;
}
