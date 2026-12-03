/**
 * A photo from one phone to another over a WebRTC DataChannel (Foto Bareng).
 * No WebRTC here, only the messages, so it is tested under Node.
 *
 * The channel is ordered and reliable, so a photo is a header and then its
 * bytes in pieces, which arrive in the order they were sent:
 *
 *   {"t":"photo","round":3,"size":183245}   then ceil(size / CHUNK_BYTES) binary messages
 *
 * Pieces are 16 KiB, a size every browser's DataChannel takes in one message.
 * What arrives comes from another browser, so the receiver checks it: a header
 * for a photo over MAX_PHOTO_BYTES is ignored, a piece of the wrong length
 * drops the photo it belonged to, and a piece with no header before it is
 * ignored. A new header replaces a photo that was never finished.
 */

export const CHUNK_BYTES = 16 * 1024;
/** No real photo comes near this: a 1280 px JPEG is 100–300 KB. */
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
/** Above this much queued in the channel, the sender waits for it to drain. */
export const HIGH_WATER_BYTES = 1024 * 1024;

/** The message that announces a photo of `size` bytes for shot round `round`. */
export const photoHeader = (round, size) => JSON.stringify({ t: 'photo', round, size });

/** `bytes` (a Uint8Array) in CHUNK_BYTES pieces; views onto it, not copies. */
export function splitChunks(bytes) {
  const chunks = [];
  for (let at = 0; at < bytes.length; at += CHUNK_BYTES) chunks.push(bytes.subarray(at, Math.min(bytes.length, at + CHUNK_BYTES)));
  return chunks;
}

const asBytes = (data) => {
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return null;
};

function readHeader(text, maxBytes) {
  if (typeof text !== 'string' || text.length > 200) return null;
  let message;
  try {
    message = JSON.parse(text);
  } catch {
    return null;
  }
  const { t, round, size } = message ?? {};
  if (t !== 'photo' || !Number.isInteger(round) || round < 1 || !Number.isInteger(size) || size < 1 || size > maxBytes) return null;
  return { round, size };
}

/**
 * Puts one peer's photos back together. push(message) takes each message as
 * it arrives (a string or binary data) and returns { round, bytes } when that
 * message finished a photo, else null.
 */
export function createPhotoReceiver({ maxBytes = MAX_PHOTO_BYTES } = {}) {
  let current = null; // { round, size, bytes, got }
  return {
    push(message) {
      if (typeof message === 'string') {
        const header = readHeader(message, maxBytes);
        current = header ? { ...header, bytes: new Uint8Array(header.size), got: 0 } : current;
        return null;
      }
      const piece = asBytes(message);
      if (!piece || !current) return null;
      const expected = Math.min(CHUNK_BYTES, current.size - current.got);
      if (piece.length !== expected) {
        current = null; // not a piece of this photo: the photo is lost, the next header starts afresh
        return null;
      }
      current.bytes.set(piece, current.got);
      current.got += piece.length;
      if (current.got < current.size) return null;
      const done = { round: current.round, bytes: current.bytes };
      current = null;
      return done;
    },
    /** Is a photo half-received? */
    get busy() {
      return current !== null;
    },
  };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends a photo over an open RTCDataChannel (or anything with send,
 * bufferedAmount and readyState). Waits whenever more than HIGH_WATER_BYTES
 * is queued. Resolves true when every piece is queued, false if the channel
 * closed first. Callers send one photo at a time per channel, so pieces of
 * two photos never mix.
 */
export async function sendPhoto(channel, round, bytes, { highWater = HIGH_WATER_BYTES, pollMs = 100 } = {}) {
  if (channel.readyState !== 'open') return false;
  channel.send(photoHeader(round, bytes.length));
  for (const chunk of splitChunks(bytes)) {
    while (channel.bufferedAmount > highWater) {
      if (channel.readyState !== 'open') return false;
      await wait(pollMs);
    }
    if (channel.readyState !== 'open') return false;
    channel.send(chunk);
  }
  return true;
}
