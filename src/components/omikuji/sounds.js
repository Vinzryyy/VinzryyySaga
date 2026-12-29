/**
 * Sounds of the omikuji table, all made here with Web Audio: bamboo sticks in
 * a wooden box, a drawer, paper, a cord, a few koto notes when the slip opens
 * and a very soft sea. Quiet by design. They follow the arcade's one sound
 * switch (lib/gameSfx), which also covers vibration.
 */

import { readSoundOn, soundContext, subscribeSound } from '../../lib/gameSfx';

let noiseBuffer = null;
const whiteNoise = (c) => {
  if (noiseBuffer?.sampleRate === c.sampleRate) return noiseBuffer;
  noiseBuffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = noiseBuffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuffer;
};

/** A shaped burst of noise through one filter. `points`: [seconds, level] pairs. */
const breath = (c, out, { at = 0, type = 'bandpass', freq, to = freq, q = 1, points }) => {
  const t = c.currentTime + at;
  const end = points[points.length - 1][0];
  const src = c.createBufferSource();
  src.buffer = whiteNoise(c);
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(to, t + end);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  points.forEach(([s, v]) => g.gain.linearRampToValueAtTime(v, t + s));
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 1.5);
  src.stop(t + end + 0.02);
};

const tock = (c, out, { at = 0, freq, to = freq, dur, gain, type = 'sine' }) => {
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
};

const click = (freq, q, level, dur) => ({ freq, q, points: [[0.001, level], [dur * 0.35, level * 0.35], [dur, 0]] });

/** One plucked string (Karplus-Strong), kept per note. */
const strings = new Map();
const pluck = (c, out, freq, at, gain) => {
  const key = `${c.sampleRate}:${freq}`;
  if (!strings.has(key)) {
    const n = Math.floor(c.sampleRate * 1.9);
    const b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    const p = Math.round(c.sampleRate / freq);
    let low = 0;
    const line = new Float32Array(p).map(() => (low += (Math.random() * 2 - 1 - low) * 0.42));
    for (let i = 0; i < n; i++) {
      const a = line[i % p];
      line[i % p] = (a * 0.5 + line[(i + 1) % p] * 0.5) * 0.9965;
      d[i] = a * Math.min(1, (n - i) / (c.sampleRate * 0.25));
    }
    strings.set(key, b);
  }
  const src = c.createBufferSource();
  src.buffer = strings.get(key);
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(g).connect(out);
  src.start(c.currentTime + at);
};

const D4 = 293.66, E4 = 329.63, G4 = 392, A4 = 440, B4 = 493.88, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880;
/** The rarer the slip, the longer the phrase. */
const PHRASES = {
  daidai: [D4, A4, D5, E5, G5, A5],
  dai: [G4, B4, D5, G5],
  kichi: [A4, D5, E5],
  chu: [G4, B4, D5],
  sho: [G4, A4, D5],
  sue: [E4, G4, A4],
  mibun: [D4, E5, B4],
};

/** The branch of 2027: one string per month, up to the middle of the year and home again. Any choice of them sounds together. */
const MONTHS = [G4, A4, B4, D5, E5, G5, A5, G5, E5, D5, B4, G4];

/** A small ceramic figure put down on wood, `k` times as loud as beside the string of a blossom. */
const putDown = (c, o, at, k) => {
  tock(c, o, { at, freq: 1840, to: 1780, dur: 0.075, gain: 0.014 * k });
  tock(c, o, { at, freq: 3110, to: 3060, dur: 0.045, gain: 0.006 * k });
  breath(c, o, { at, type: 'lowpass', freq: 640, to: 240, points: [[0.002, 0.035 * k], [0.05, 0]] });
};

const SOUNDS = {
  // bamboo sticks turning over in the box
  knock: (c, o, v = 0.6) => {
    const r = 0.88 + Math.random() * 0.28;
    breath(c, o, click(1180 * r, 7, 0.34 * v, 0.055));
    breath(c, o, { at: 0.012 + Math.random() * 0.018, ...click(1720 * r, 9, 0.24 * v, 0.045) });
    breath(c, o, { at: 0.03 + Math.random() * 0.03, ...click(2350 * r, 8, 0.12 * v, 0.035) });
    tock(c, o, { freq: 245 * r, to: 165, dur: 0.06, gain: 0.030 * v });
  },
  thud: (c, o, v = 0.6) => {
    tock(c, o, { freq: 128, to: 74, dur: 0.15, gain: 0.07 * v });
    breath(c, o, { type: 'lowpass', freq: 620, to: 200, points: [[0.002, 0.06 * v], [0.09, 0]] });
  },
  lift: (c, o) => breath(c, o, { type: 'lowpass', freq: 380, to: 900, points: [[0.12, 0.012], [0.4, 0]] }),
  stick: (c, o) => {
    breath(c, o, { freq: 1500, to: 3100, q: 1.6, points: [[0.04, 0.034], [0.16, 0.026], [0.2, 0]] });
    breath(c, o, { at: 0.2, ...click(1950, 9, 0.26, 0.05) });
    tock(c, o, { at: 0.2, freq: 330, to: 240, dur: 0.07, gain: 0.03 });
  },
  glide: (c, o) => breath(c, o, { type: 'lowpass', freq: 260, to: 620, points: [[0.35, 0.012], [0.7, 0.010], [1.15, 0]] }),
  slide: (c, o) => {
    breath(c, o, { freq: 420, to: 640, q: 1.4, points: [[0.03, 0.075], [0.2, 0.05], [0.4, 0.03], [0.46, 0]] });
    breath(c, o, { freq: 1300, to: 900, q: 2.2, points: [[0.03, 0.018], [0.38, 0.010], [0.45, 0]] });
    tock(c, o, { at: 0.42, freq: 190, to: 120, dur: 0.1, gain: 0.05 });
  },
  paper: (c, o, v = 1) => {
    for (let i = 0; i < 6; i++) breath(c, o, { at: i * 0.055 + Math.random() * 0.03, type: 'highpass', freq: 2300 + Math.random() * 2200, q: 0.7, points: [[0.008, 0.020 * v * (0.5 + Math.random() * 0.5)], [0.05 + Math.random() * 0.05, 0]] });
  },
  tie: (c, o) => {
    SOUNDS.paper(c, o, 1.1);
    breath(c, o, { at: 0.16, freq: 900, to: 1700, q: 3, points: [[0.05, 0.030], [0.13, 0]] });
    tock(c, o, { at: 0.26, freq: 210, to: 150, dur: 0.12, gain: 0.03 });
  },
  page: (c, o) => {
    breath(c, o, { type: 'highpass', freq: 1500, to: 3600, q: 0.6, points: [[0.12, 0.020], [0.3, 0]] });
    SOUNDS.paper(c, o, 0.5);
  },
  close: (c, o) => {
    tock(c, o, { freq: 150, to: 95, dur: 0.12, gain: 0.05 });
    breath(c, o, { type: 'lowpass', freq: 1700, to: 500, points: [[0.004, 0.045], [0.07, 0]] });
  },
  phrase: (c, o, tier) => (PHRASES[tier] || PHRASES.kichi).forEach((f, i) => pluck(c, o, f, 0.02 + i * 0.125, 0.15)),
  china: (c, o, at = 0) => putDown(c, o, at, 1.9),
  // one month: a bud is silent paper, the further open the clearer the string; then its figure is put down (omikuji.css omk-put)
  bloom: (c, o, [month, bloom]) => {
    if (bloom) pluck(c, o, MONTHS[month], 0, bloom > 1 ? 0.13 : 0.06);
    else SOUNDS.paper(c, o, 0.4);
    putDown(c, o, 0.17, 1);
  },
  // the bell on the cat's collar
  bell: (c, o) => [0, 0.07, 0.17].forEach((at, i) => {
    const v = 0.011 / (1 + i * 0.7);
    tock(c, o, { at, freq: 2960, to: 2950, dur: 0.28, gain: v });
    tock(c, o, { at, freq: 4410, to: 4400, dur: 0.16, gain: v * 0.45 });
  }),
  // the whole year, in step with the blossoms opening (omikuji.css .omk-branch.is-opening)
  branch: (c, o, blooms) => blooms.forEach((b, m) => b && pluck(c, o, MONTHS[m], 0.95 + m * 0.095, b > 1 ? 0.11 : 0.045)),
};
const BUZZ = { knock: 9, thud: 14, stick: [20, 40, 24], slide: 12, tie: [10, 60, 16], close: 14, phrase: 18 };

/** Play one sound, if the visitor has sound on. */
export const play = (name, value) => {
  // before the first touch a browser refuses sound anyway
  if (!readSoundOn() || navigator.userActivation?.hasBeenActive === false) return;
  try {
    const c = soundContext();
    if (c) SOUNDS[name]?.(c, c.destination, value);
  } catch {
    /* a missed sound is no reason to stop the game */
  }
  if (BUZZ[name] && (name !== 'knock' || value > 0.3)) {
    try {
      navigator.vibrate?.(BUZZ[name]);
    } catch {
      /* not supported */
    }
  }
};

/** The sea behind the table: two slow swells of soft noise. Returns a way to stop it. */
export const startSea = () => {
  let nodes = null;
  const stop = () => {
    if (!nodes) return;
    const { c, out, all } = nodes;
    nodes = null;
    out.gain.cancelScheduledValues(c.currentTime);
    out.gain.setTargetAtTime(0, c.currentTime, 0.25);
    setTimeout(() => all.forEach((n) => { try { n.stop(); } catch { /* already */ } }), 1200);
  };
  const start = () => {
    if (nodes || !readSoundOn() || document.hidden) return;
    try {
      const c = soundContext();
      if (!c) return;
      const out = c.createGain();
      out.gain.setValueAtTime(0, c.currentTime);
      out.gain.setTargetAtTime(1, c.currentTime, 1.6);
      out.connect(c.destination);
      const all = [];
      [[430, 0.0105, 0.115, 0], [820, 0.0055, 0.083, 1.7]].forEach(([freq, level, rate, offset]) => {
        const src = c.createBufferSource();
        src.buffer = whiteNoise(c);
        src.loop = true;
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = freq;
        const g = c.createGain();
        g.gain.value = level;
        const lfo = c.createOscillator();
        lfo.frequency.value = rate;
        const deep = c.createGain();
        deep.gain.value = level * 0.72;
        lfo.connect(deep).connect(g.gain);
        src.connect(f).connect(g).connect(out);
        src.start(0, offset * 0.9);
        lfo.start();
        all.push(src, lfo);
      });
      nodes = { c, out, all };
    } catch {
      nodes = null;
    }
  };
  const seen = () => (document.hidden ? stop() : start());
  start();
  document.addEventListener('visibilitychange', seen);
  const off = subscribeSound((on) => (on ? start() : stop()));
  return () => {
    document.removeEventListener('visibilitychange', seen);
    off();
    stop();
  };
};

/** The same sounds for a film, as samples: `events` are [seconds, name, value]. → AudioBuffer, or null. */
export const renderSounds = async (events, seconds, sampleRate = 48000) => {
  if (typeof OfflineAudioContext === 'undefined') return null;
  const c = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
  const all = c.createGain();
  all.connect(c.destination);
  const sea = c.createBufferSource();
  sea.buffer = whiteNoise(c);
  sea.loop = true;
  const low = c.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 520;
  const level = c.createGain();
  level.gain.setValueAtTime(0, 0);
  level.gain.linearRampToValueAtTime(0.012, 0.5);
  level.gain.setValueAtTime(0.012, seconds - 0.7);
  level.gain.linearRampToValueAtTime(0, seconds);
  sea.connect(low).connect(level).connect(all);
  sea.start();
  events.forEach(([at, name, value]) => {
    // every sound starts "now", so each gets a clock of its own
    const then = { currentTime: at, sampleRate };
    ['createBuffer', 'createBufferSource', 'createBiquadFilter', 'createGain', 'createOscillator'].forEach((k) => { then[k] = (...a) => c[k](...a); });
    if (at < seconds) SOUNDS[name]?.(then, all, value);
  });
  const buffer = await c.startRendering();
  // quiet by design at the table; a film is played among louder ones
  let peak = 0;
  for (let ch = 0; ch < 2; ch++) for (const v of buffer.getChannelData(ch)) peak = Math.max(peak, Math.abs(v));
  const k = peak > 0 ? Math.min(12, 1.9 / peak) : 1; // the knocks are rounded off, so the strings come up
  for (let ch = 0; ch < 2; ch++) buffer.getChannelData(ch).forEach((v, i, d) => { d[i] = 0.72 * Math.tanh(v * k); });
  return buffer;
};

/** For the tests: every sound, played into any context. */
export const _render = (c, name, value) => SOUNDS[name](c, c.destination, value);
export const SOUND_NAMES = Object.keys(SOUNDS);
