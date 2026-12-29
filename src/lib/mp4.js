/**
 * Writes an MP4 from what WebCodecs hands over: one H.264 track and, where
 * the browser can make it, one AAC track. The index stands before the
 * pictures, so the file plays while it is still loading.
 */

const u8 = (...n) => Uint8Array.from(n);
const u16 = (...n) => u8(...n.flatMap((v) => [(v >> 8) & 255, v & 255]));
const u32 = (...n) => u8(...n.flatMap((v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]));
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const join = (list) => {
  const out = new Uint8Array(list.reduce((n, a) => n + a.length, 0));
  let at = 0;
  list.forEach((a) => {
    out.set(a, at);
    at += a.length;
  });
  return out;
};
const box = (type, ...parts) => {
  const body = join(parts);
  return join([u32(body.length + 8), ascii(type), body]);
};
const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

/** Equal neighbours as [count, value]. */
const runs = (values) => {
  const out = [];
  values.forEach((v) => {
    const last = out[out.length - 1];
    if (last && last[1] === v) last[0]++;
    else out.push([1, v]);
  });
  return out;
};

const PRIMARIES = { bt709: 1, bt470bg: 5, smpte170m: 6 };
const TRANSFER = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 };
const COEFFS = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 };

// Always marked as video range: Safari writes video range too, but calls it full, which would look washed out.
const visual = ({ width, height, description, colour }) => {
  const c = colour && [PRIMARIES[colour.primaries], TRANSFER[colour.transfer], COEFFS[colour.matrix]];
  return box('avc1',
    new Uint8Array(6), u16(1), new Uint8Array(16), u16(width, height), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff),
    box('avcC', description),
    c && c.every((v) => v !== undefined) ? box('colr', ascii('nclx'), u16(...c), u8(0)) : u8());
};
const audible = ({ rate, channels, description, bitrate }) => {
  const tag = (id, ...parts) => {
    const body = join(parts);
    return join([u8(id, 128, 128, 128, body.length), body]);
  };
  const es = tag(3, u16(1), u8(0), tag(4, u8(0x40, 0x15, 0, 0, 0), u32(bitrate, bitrate), tag(5, description)), tag(6, u8(2)));
  return box('mp4a', new Uint8Array(6), u16(1), new Uint8Array(8), u16(channels, 16, 0, 0), u32(rate * 65536), full('esds', 0, es));
};

/**
 * video: { width, height, fps, description, colour, samples: [{ data, key, frame }] } in decoding order, `frame` = when it is shown
 * audio: { rate, channels, bitrate, description, samples: [Uint8Array] } or null, 1024 samples each
 * → Uint8Array
 */
export const writeMp4 = ({ video, audio = null }) => {
  const TICK = 1000;
  const late = Math.max(0, ...video.samples.map((s, i) => i - s.frame)); // pictures shown out of order need a head start
  const tracks = [{
    kind: 'vide', name: 'Gambar', scale: video.fps, delta: 1, entry: visual(video), sizes: [video.width, video.height], late,
    data: video.samples.map((s) => s.data),
    keys: video.samples.flatMap((s, i) => (s.key ? [i + 1] : [])),
    shifts: video.samples.map((s, i) => s.frame - i + late),
  }];
  if (audio?.samples.length) {
    tracks.push({ kind: 'soun', name: 'Suara', scale: audio.rate, delta: 1024, entry: audible(audio), sizes: [0, 0], late: 0, data: audio.samples });
  }
  const seconds = (t) => (t.data.length * t.delta) / t.scale;
  const moov = (offsets) => box('moov',
    full('mvhd', 0, u32(0, 0, TICK, Math.round(Math.max(...tracks.map(seconds)) * TICK), 0x10000), u16(0x100), new Uint8Array(10), MATRIX, new Uint8Array(24), u32(tracks.length + 1)),
    ...tracks.map((t, n) => {
      const length = Math.round(seconds(t) * TICK);
      return box('trak',
        full('tkhd', 3, u32(0, 0, n + 1, 0, length, 0, 0), u16(0, 0, t.kind === 'soun' ? 0x100 : 0, 0), MATRIX, u32(t.sizes[0] * 65536, t.sizes[1] * 65536)),
        t.late ? box('edts', full('elst', 0, u32(1, length, t.late), u16(1, 0))) : u8(),
        box('mdia',
          full('mdhd', 0, u32(0, 0, t.scale, t.data.length * t.delta), u16(0x55c4, 0)),
          full('hdlr', 0, u32(0), ascii(t.kind), new Uint8Array(12), ascii(`${t.name}\0`)),
          box('minf',
            t.kind === 'vide' ? full('vmhd', 1, new Uint8Array(8)) : full('smhd', 0, new Uint8Array(4)),
            box('dinf', full('dref', 0, u32(1), full('url ', 1))),
            box('stbl',
              full('stsd', 0, u32(1), t.entry),
              full('stts', 0, u32(1, t.data.length, t.delta)),
              t.shifts?.some(Boolean) ? full('ctts', 0, u32(runs(t.shifts).length, ...runs(t.shifts).flat())) : u8(),
              t.keys ? full('stss', 0, u32(t.keys.length, ...t.keys)) : u8(),
              full('stsc', 0, u32(1, 1, t.data.length, 1)), // each track lies in one piece
              full('stsz', 0, u32(0, t.data.length, ...t.data.map((d) => d.length))),
              full('stco', 0, u32(1, offsets[n]))))));
    }));
  const head = box('ftyp', ascii('isom'), u32(0x200), ascii('isomiso2avc1mp41'));
  const body = tracks.map((t) => join(t.data));
  const start = head.length + moov(tracks.map(() => 0)).length + 8;
  return join([head, moov(body.map((_, i) => start + body.slice(0, i).reduce((n, b) => n + b.length, 0))), u32(body.reduce((n, b) => n + b.length, 8)), ascii('mdat'), ...body]);
};
