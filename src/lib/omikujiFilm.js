/**
 * The visitor's own slip as a short film (9:16, about eight seconds): the box
 * is shaken, the drawer with their number opens, the slip and the photo land.
 *
 * Made in the browser, nothing is sent anywhere. The 3D table plays the same
 * steps as on the page, one frame at a time, so a slow phone makes it slower
 * but never jerky. Pictures and sound go through WebCodecs into an MP4
 * (lib/mp4.js); without an AAC encoder the film is silent. The last part is
 * the story card's own layers (lib/omikujiCard.js).
 */

import { STORY_H, STORY_W } from './storyCard';
import { FPS } from './filmFormat';
import { writeMp4 } from './mp4';
import { createStage } from '../components/omikuji/stage/stage';
import { renderSounds } from '../components/omikuji/sounds';

const RATE = 48000;
const POUR = 1.3; // shaken this long
const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';

const clamp = (v) => Math.min(1, Math.max(0, v));
const out = (k) => 1 - (1 - clamp(k)) ** 3;
const back = (k) => 1 + 2.2 * (clamp(k) - 1) ** 3 + 1.2 * (clamp(k) - 1) ** 2;
/** Lets promises and the encoder have their turn; unlike a timer it is not slowed down in a tab behind another. */
const breathe = () => new Promise((done) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    done();
  };
  port2.postMessage(0);
});

/** → { samples, description, … } for writeMp4, or null where AAC can't be written. */
const encodeSound = async (buffer) => {
  if (!buffer || typeof AudioEncoder === 'undefined') return null;
  const config = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 128000 };
  try {
    if (!(await AudioEncoder.isConfigSupported(config)).supported) return null;
    const samples = [];
    // AAC-LC, 48 kHz, stereo. Not the encoder's own description: Safari hands over a whole ES descriptor there.
    const description = Uint8Array.of(0x11, 0x90);
    let failed = null;
    const enc = new AudioEncoder({
      output: (chunk) => {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        samples.push(data);
      },
      error: (e) => { failed = e; },
    });
    enc.configure(config);
    for (let at = 0; at < buffer.length; at += 4800) {
      const n = Math.min(4800, buffer.length - at);
      const data = new Float32Array(n * 2);
      data.set(buffer.getChannelData(0).subarray(at, at + n), 0);
      data.set(buffer.getChannelData(1).subarray(at, at + n), n);
      const part = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((at / RATE) * 1e6), data });
      enc.encode(part);
      part.close();
    }
    await enc.flush();
    enc.close();
    return failed || !samples.length ? null : { samples, description, rate: RATE, channels: 2, bitrate: config.bitrate };
  } catch {
    return null;
  }
};

/** Words over the table, upper left, where the page has its title. */
const words = (x, title, line, alpha, under = 1) => {
  if (alpha <= 0) return;
  x.save();
  x.globalAlpha = alpha;
  x.fillStyle = '#fdf6e3';
  x.shadowColor = 'rgba(40, 10, 30, 0.75)';
  x.shadowBlur = 26;
  let size = 92;
  const fits = () => {
    x.font = `640 ${size}px ${SERIF}`;
    const lines = [];
    title.split(' ').forEach((w) => {
      const next = lines.length ? `${lines[lines.length - 1]} ${w}` : w;
      if (lines.length && x.measureText(next).width <= 880) lines[lines.length - 1] = next;
      else lines.push(w);
    });
    return lines;
  };
  let lines = fits();
  while (lines.length > 2 && size > 60) {
    size -= 6;
    lines = fits();
  }
  lines.forEach((l, i) => x.fillText(l, 84, 270 + i * size * 1.1));
  if (line && under > 0) {
    x.globalAlpha = alpha * under;
    x.font = `600 44px ${SANS}`;
    x.fillText(line, 86, 270 + (lines.length - 1) * size * 1.1 + 74);
  }
  x.restore();
};

/**
 * no, tier, ribbon, hour, guest, tied: as for the table. title, line: over the first seconds.
 * stay: seconds the slip is shown for reading.
 * layers: a promise of omikujiCardLayers or yearCardLayers. look: eliLook.js, or null.
 * → an MP4 Blob, or null when `signal` stopped it.
 */
export const makeFilm = async ({ format, no, tier, ribbon, hour, guest, tied, title, line, stay = 3.2, layers, look = null, signal, onProgress }) => {
  const { width, height } = format;
  const canvas = document.createElement('canvas');
  const events = [];
  let clock = -1; // before the film starts nothing is heard
  let there = !guest;
  let failed = null;
  let stage = null;
  let encoder = null;
  const check = () => {
    if (failed) throw failed;
    if (signal?.aborted) throw new DOMException('stopped', 'AbortError');
  };
  try {
    const [card, made] = await Promise.all([
      layers,
      createStage({
        canvas, width, height, no, ribbon, hour, guest, tied, film: true, signal,
        on: {
          sound: (name, v) => clock >= 0 && events.push([clock, name, v]),
          guest: () => { there = true; },
          lost: () => { failed = new Error('omikuji: the picture was lost'); },
        },
      }),
      document.fonts?.load(`640 92px ${SERIF}`).catch(() => {}),
      document.fonts?.load(`600 44px ${SANS}`).catch(() => {}),
    ]);
    check();
    stage = made;
    if (!stage || !(await stage.cabinetReady)) throw new Error('omikuji: no table');
    if (look) stage.dress(look);
    // before the first picture: she gets dressed, the figure of the day hops in
    const began = performance.now();
    for (let i = 0; i < 48 || (!there && i < 150 && performance.now() - began < 6000); i++) {
      stage.frame(1 / FPS, true);
      await breathe();
    }
    for (let i = 0; i < 36; i++) { // it settles
      stage.frame(1 / FPS, true);
      await breathe();
    }
    check();

    // what comes after the table, each on its own sheet
    const sheet = (...paints) => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const y = c.getContext('2d');
      y.scale(width / STORY_W, height / STORY_H);
      paints.forEach((p) => p(y));
      return c;
    };
    const ground = sheet(card.back, card.sign);
    const things = card.things.map((p) => sheet(p));

    const video = { width, height, fps: FPS, samples: [], description: null, colour: null };
    encoder = new VideoEncoder({
      output: (chunk, meta) => {
        const c = meta?.decoderConfig;
        if (c?.description) {
          const d = c.description;
          video.description = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));
          video.colour = c.colorSpace || null;
        }
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        video.samples.push({ data, key: chunk.type === 'key', frame: Math.round((chunk.timestamp * FPS) / 1e6) });
      },
      error: (e) => { failed = e; },
    });
    encoder.configure(format);

    const film = sheet();
    const x = film.getContext('2d');
    let landed = 0; // when the slip takes over from the table
    let numbered = 0;
    let done = false;
    const story = (async () => {
      await stage.pour();
      numbered = clock;
      await stage.toDrawer();
      stage.cheer(tier === 'sue' ? 'low' : 'good');
      await stage.takePaper();
      landed = clock;
      events.push([clock + 0.1, 'phrase', tier]);
      if (things.length > 1) events.push([clock + 0.42, 'paper', 0.8]);
    });
    const taps = [0.05, 0.32, 0.6, 0.88];
    let telling = null;
    const guess = POUR + 3.7 + stay;
    for (let n = 0; !done; n++) {
      const t = n / FPS;
      clock = t;
      if (taps.length && t >= taps[0]) {
        taps.shift();
        stage.tap(0.8);
      }
      if (!telling && t >= POUR) telling = story().catch((e) => { failed = e; });
      if (!landed || t < landed + 0.5) {
        stage.frame(1 / FPS);
        x.drawImage(canvas, 0, 0, STORY_W, STORY_H);
        const turn = numbered ? clamp((t - numbered) / 0.18) : 0;
        words(x, title, line, clamp(t / 0.2 + 0.4) * (1 - turn), 1 - clamp((t - POUR) / 0.22)); // the box is lifted up to the second line
        if (numbered) words(x, `Nomor ${no}`, '', landed ? 1 - clamp((t - landed) / 0.2) : clamp((t - numbered - 0.2) / 0.3));
      }
      if (landed) {
        const s = t - landed;
        x.globalAlpha = clamp(s / 0.45);
        x.drawImage(ground, 0, 0, STORY_W, STORY_H);
        things.forEach((c, i) => {
          const k = (s - 0.06 - i * 0.34) / (i ? 0.42 : 0.5);
          if (k <= 0) return;
          const size = i === 2 || (i === 1 && things.length === 2 && card.things.length === 2) ? 0.9 + 0.1 * back(k) : 0.86 + 0.14 * out(k);
          x.globalAlpha = clamp(k * 3);
          x.drawImage(c, (STORY_W * (1 - size)) / 2, (STORY_H * (1 - size)) / 2 + 240 * (1 - out(k)), STORY_W * size, STORY_H * size);
        });
        x.globalAlpha = 1;
        done = s >= stay;
      }
      const picture = new VideoFrame(film, { timestamp: Math.round((n * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      encoder.encode(picture, { keyFrame: n % 60 === 0 });
      picture.close();
      onProgress?.(Math.min(0.97, t / guess));
      do await breathe(); while (encoder.state === 'configured' && encoder.encodeQueueSize > 6);
      check();
      if (t > 15) throw new Error('omikuji: the film did not end');
    }
    await encoder.flush();
    check();
    if (!video.description || !video.samples.length) throw new Error('omikuji: no pictures');
    const audio = await encodeSound(await renderSounds(events, video.samples.length / FPS, RATE).catch(() => null));
    check();
    onProgress?.(1);
    return new Blob([writeMp4({ video, audio })], { type: 'video/mp4' });
  } catch (e) {
    if (e?.name === 'AbortError' || signal?.aborted) return null;
    throw e;
  } finally {
    stage?.dispose();
    if (encoder && encoder.state !== 'closed') encoder.close();
  }
};
