import { describe, expect, it } from 'vitest';
import { writeMp4 } from '../mp4';

const boxes = (b, from = 0, to = b.length) => {
  const v = new DataView(b.buffer, b.byteOffset);
  const out = [];
  for (let at = from; at < to;) {
    const size = v.getUint32(at);
    out.push({ type: String.fromCharCode(...b.subarray(at + 4, at + 8)), at, size });
    at += size;
  }
  return out;
};
const video = (frames) => ({
  width: 1080, height: 1920, fps: 30, description: Uint8Array.of(1, 100, 0, 40), colour: { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false },
  samples: frames.map((frame, i) => ({ frame, key: i === 0, data: Uint8Array.of(9, i) })),
});

describe('writeMp4', () => {
  it('puts the index before the pictures and points at them', () => {
    const f = writeMp4({ video: video([0, 1, 2]), audio: { rate: 48000, channels: 2, bitrate: 128000, description: Uint8Array.of(0x11, 0x90), samples: [Uint8Array.of(7, 7, 7)] } });
    expect(boxes(f).map((b) => b.type)).toEqual(['ftyp', 'moov', 'mdat']);
    expect(boxes(f).reduce((n, b) => n + b.size, 0)).toBe(f.length);
    const moov = boxes(f)[1];
    const tracks = boxes(f, moov.at + 8, moov.at + moov.size).filter((b) => b.type === 'trak');
    expect(tracks).toHaveLength(2);
    const mdat = boxes(f)[2];
    const offsets = tracks.map((t) => {
      const inside = (from, type) => boxes(f, from.at + 8, from.at + from.size).find((b) => b.type === type);
      const stco = ['mdia', 'minf', 'stbl', 'stco'].reduce(inside, t);
      return new DataView(f.buffer).getUint32(stco.at + 16);
    });
    expect(offsets).toEqual([mdat.at + 8, mdat.at + 8 + 6]);
    expect([...f.subarray(offsets[1], offsets[1] + 3)]).toEqual([7, 7, 7]);
  });
  it('keeps the order of pictures that arrive out of order', () => {
    const plain = new TextDecoder('latin1').decode(writeMp4({ video: video([0, 1, 2]) }));
    expect(plain).not.toContain('ctts');
    const mixed = new TextDecoder('latin1').decode(writeMp4({ video: video([0, 2, 1]) }));
    expect(mixed).toContain('ctts');
    expect(mixed).toContain('elst');
  });
});
