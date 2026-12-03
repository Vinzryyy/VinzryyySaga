import { describe, expect, it } from 'vitest';
import { CHUNK_BYTES, createPhotoReceiver, photoHeader, sendPhoto, splitChunks } from '../photostripTransfer';

const photo = (size) => Uint8Array.from({ length: size }, (_, i) => (i * 7) % 251);

// A DataChannel stand-in: records what is sent; bufferedAmount drains as time passes.
function fakeChannel({ buffered = [] } = {}) {
  const sent = [];
  return {
    sent,
    readyState: 'open',
    get bufferedAmount() {
      return buffered.length ? buffered.shift() : 0;
    },
    send(message) {
      sent.push(typeof message === 'string' ? message : Uint8Array.from(message));
    },
  };
}

describe('photo transfer', () => {
  it('splits a photo into 16 KiB pieces, the last one shorter', () => {
    const chunks = splitChunks(photo(CHUNK_BYTES * 2 + 5));
    expect(chunks.map((c) => c.length)).toEqual([CHUNK_BYTES, CHUNK_BYTES, 5]);
  });

  it('puts a sent photo back together, byte for byte', async () => {
    const bytes = photo(CHUNK_BYTES * 3 + 123);
    const channel = fakeChannel();
    expect(await sendPhoto(channel, 4, bytes)).toBe(true);
    expect(channel.sent[0]).toBe(photoHeader(4, bytes.length));

    const receiver = createPhotoReceiver();
    const results = channel.sent.map((m) => receiver.push(typeof m === 'string' ? m : m.buffer));
    expect(results.slice(0, -1).every((r) => r === null)).toBe(true);
    expect(results.at(-1).round).toBe(4);
    expect(results.at(-1).bytes).toEqual(bytes);
    expect(receiver.busy).toBe(false);
  });

  it('takes two photos in a row on one channel', () => {
    const receiver = createPhotoReceiver();
    const first = photo(10);
    const second = photo(CHUNK_BYTES + 1);
    receiver.push(photoHeader(1, first.length));
    expect(receiver.push(first).bytes).toEqual(first);
    receiver.push(photoHeader(2, second.length));
    expect(receiver.push(second.subarray(0, CHUNK_BYTES))).toBeNull();
    expect(receiver.push(second.subarray(CHUNK_BYTES)).round).toBe(2);
  });

  it('ignores what another browser should not send', () => {
    const receiver = createPhotoReceiver({ maxBytes: 1000 });
    expect(receiver.push(photo(10))).toBeNull(); // a piece with no header
    receiver.push(photoHeader(1, 5000)); // too big
    expect(receiver.busy).toBe(false);
    receiver.push('{"t":"photo","round":0,"size":10}'); // round 0
    receiver.push('not json');
    receiver.push(JSON.stringify({ t: 'other', round: 1, size: 10 }));
    expect(receiver.busy).toBe(false);
    receiver.push(photoHeader(1, 10));
    expect(receiver.push(photo(4))).toBeNull(); // the wrong length drops the photo
    expect(receiver.busy).toBe(false);
    expect(receiver.push(photo(10))).toBeNull(); // and what follows has no header
  });

  it('a new header replaces a photo that was never finished', () => {
    const receiver = createPhotoReceiver();
    receiver.push(photoHeader(1, CHUNK_BYTES + 10));
    receiver.push(photo(CHUNK_BYTES));
    receiver.push(photoHeader(2, 3));
    expect(receiver.push(photo(3))).toEqual({ round: 2, bytes: photo(3) });
  });

  it('waits while the channel is full, and stops when it closes', async () => {
    const waiting = fakeChannel({ buffered: [5_000_000, 5_000_000, 0] });
    expect(await sendPhoto(waiting, 1, photo(100), { pollMs: 1 })).toBe(true);
    expect(waiting.sent).toHaveLength(2);

    const closing = fakeChannel({ buffered: [5_000_000] });
    const pending = sendPhoto(closing, 1, photo(100), { pollMs: 1 });
    closing.readyState = 'closed';
    expect(await pending).toBe(false);
    expect(await sendPhoto(closing, 1, photo(100))).toBe(false);
  });
});
