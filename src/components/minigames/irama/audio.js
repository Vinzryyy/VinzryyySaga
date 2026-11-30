/**
 * Irama Eli — audio in the browser (docs/irama-eli.md).
 *
 * The song is Apple's own preview file, fetched only when a round starts
 * (Apple serves it with CORS, and vercel.json's connect-src allows the
 * host). It is decoded with Web Audio, which gives the game an exact clock
 * and the samples to make notes from. Nothing is saved: the decoded song
 * is kept in memory for the visit, so "Main lagi" doesn't fetch it again.
 */
import { analyse, findBeat } from '../../../lib/irama';

let context = null;

export const audioSupported = () => typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);

/** The page's one AudioContext. Call unlockAudio() from a tap before playing. */
export function audioContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    context = new AC({ latencyHint: 'interactive' });
  }
  return context;
}

/**
 * Must run inside a tap or key press: browsers only let sound start from
 * one. On iPhone the round also plays through the silent switch, like a
 * music app (releaseAudio() gives that back afterwards). Returns
 * { ctx, ready }: `ready` resolves once the sound may play, or after a
 * moment if the browser still holds it (the play screen then asks for one
 * more tap).
 */
export function unlockAudio() {
  const ctx = audioContext();
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {
    // Not supported: Web Audio still plays, but follows the silent switch.
  }
  // Asked even when it says 'running': a suspend from releaseAudio() may still be on its way.
  const resumed = Promise.resolve(ctx.resume?.());
  const blip = ctx.createBufferSource();
  blip.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  blip.connect(ctx.destination);
  blip.start(0);
  return {
    ctx,
    ready: Promise.race([resumed.catch(() => {}), new Promise((resolve) => setTimeout(resolve, 1500))]),
  };
}

/**
 * Between rounds (the result, the song list, leaving the page): the audio
 * session goes back to 'auto', so the site's other sounds follow the silent
 * switch and stop interrupting other apps again, and the context is
 * suspended so it stops working in the background. The next unlockAudio()
 * wakes it.
 */
export function releaseAudio() {
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'auto') navigator.audioSession.type = 'auto';
  } catch {
    // Not supported.
  }
  if (context && context.state === 'running') context.suspend().catch(() => {});
}

const decode = (ctx, data) =>
  new Promise((resolve, reject) => {
    // Older Safari only has the callback form.
    const p = ctx.decodeAudioData(data, resolve, reject);
    if (p && typeof p.then === 'function') p.then(resolve, reject);
  });

const mono = (buffer) => {
  const out = new Float32Array(buffer.length);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i] += ch[i] / buffer.numberOfChannels;
  }
  return out;
};

const songs = new Map();
/** Decoded songs kept at once (each is about 11 MB in memory: phones have little to spare). */
const KEEP = 2;
/** A preview (about 1 MB) that hasn't arrived by then won't: weak signal or a captive portal. */
const FETCH_TIMEOUT_MS = 20000;

/**
 * Fetch, decode and analyse a song once per visit:
 * resolves to { buffer, analysis, beat }. A failure isn't kept, so trying
 * again fetches again. Errors carry `reason`: 'network', 'decode' or
 * 'empty' (no notes could be made from it).
 */
export function loadSong(song) {
  let job = songs.get(song.id);
  if (job) {
    songs.delete(song.id); // most recent last
  } else {
    job = (async () => {
      let data;
      const abort = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = abort ? setTimeout(() => abort.abort(), FETCH_TIMEOUT_MS) : 0;
      try {
        const res = await fetch(song.preview, { mode: 'cors', credentials: 'omit', signal: abort?.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.arrayBuffer();
      } catch (err) {
        throw Object.assign(new Error(err?.message || 'network'), { reason: 'network' });
      } finally {
        clearTimeout(timer);
      }
      let buffer;
      try {
        buffer = await decode(audioContext(), data);
      } catch (err) {
        throw Object.assign(new Error(err?.message || 'decode'), { reason: 'decode' });
      }
      try {
        const analysis = analyse(mono(buffer), buffer.sampleRate);
        return { buffer, analysis, beat: findBeat(analysis) };
      } catch (err) {
        throw Object.assign(new Error(err?.message || 'analyse'), { reason: 'empty' });
      }
    })();
    job.catch(() => songs.get(song.id) === job && songs.delete(song.id));
  }
  songs.set(song.id, job);
  while (songs.size > KEEP) songs.delete(songs.keys().next().value);
  return job;
}
