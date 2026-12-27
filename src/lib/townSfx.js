/**
 * townSfx — interaction SFX synthesizer untuk armeniacaTown.
 *
 * Pakai Web Audio API murni, no asset (mirror pattern playBellStrike di
 * r4/utils.js). Module-level singleton AudioContext — reuse, gak leak
 * (browser cap ~5-6 contexts per origin).
 *
 * SFX subtle by design — peak gain 0.03-0.05, decay 0.08-0.5s. Tidak
 * scale dengan music volume slider (independen). Yang gate cuma flag
 * `enabled` dari townAudioBus — kalau user mute via icon, SFX juga mati.
 *
 * Throttle: same-name SFX dalam 50ms diabaikan supaya rapid-tap gak
 * bikin overlap-explode.
 *
 * Public API:
 *   playSfx(name) — fire-and-forget. name ∈ keys(RECIPES).
 *
 * Available recipes:
 *   - chime       — wind-chime ting (discovery click)
 *   - tap         — wooden short tap (petak/UI click)
 *   - paperSlide  — soft noise burst (modal close)
 *   - splash      — water bend + noise (air mancur)
 *   - meow        — cat vocalize w/ vibrato (TanTan klik)
 *   - pageTurn    — paper rustle (petak preview open)
 */

import { readEnabled } from './townAudioBus';

let ctxRef = null;
const lastFireMap = {};
const THROTTLE_MS = 50;

const ensureCtx = () => {
  if (ctxRef && ctxRef.state !== 'closed') return ctxRef;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctxRef = new Ctx();
    return ctxRef;
  } catch {
    return null;
  }
};

// === HELPERS ===

// Single oscillator dengan attack/decay envelope. Linear attack (cepat),
// exponential decay (alami kerasa). Default sine; pakai triangle/square
// kalau butuh karakter beda.
const playToneEnvelope = (
  ctx,
  freq,
  peakGain,
  attack,
  decay,
  type = 'sine',
) => {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + attack + decay + 0.05);
};

// White noise buffer dengan duration tertentu. Dipake untuk paperSlide,
// splash — texture organik tanpa asset.
const playNoiseBurst = (ctx, durationS, peakGain, filterFreq, filterQ = 1) => {
  const now = ctx.currentTime;
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(durationS * sampleRate));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = filterQ;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationS);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);
  source.stop(now + durationS + 0.02);
};

// Oscillator dengan pitch glide (slide). Dipake untuk splash + meow.
const playPitchSlide = (
  ctx,
  fromFreq,
  toFreq,
  peakGain,
  duration,
  type = 'sine',
) => {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fromFreq, now);
  osc.frequency.exponentialRampToValueAtTime(toFreq, now + duration);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.05);
};

// === RECIPES ===

// chime — wind-chime ting, 2 harmonics, cepat decay
const playChime = (ctx) => {
  playToneEnvelope(ctx, 1320, 0.04, 0.005, 0.5);
  playToneEnvelope(ctx, 2640, 0.018, 0.005, 0.32);
};

// tap — wooden short percussive, triangle wave bikin "knock" rasa
const playTap = (ctx) => {
  playToneEnvelope(ctx, 380, 0.05, 0.003, 0.09, 'triangle');
  playToneEnvelope(ctx, 190, 0.03, 0.003, 0.13);
};

// paperSlide — short filtered noise, kerasa kertas kena angin
const playPaperSlide = (ctx) => {
  playNoiseBurst(ctx, 0.18, 0.04, 2400, 1.4);
};

// splash — water drop: pitch slide low + thin noise tail
const playSplash = (ctx) => {
  playPitchSlide(ctx, 480, 140, 0.045, 0.22);
  playNoiseBurst(ctx, 0.15, 0.022, 3200, 2);
};

// meow — cat vocalize: triangle wave 320Hz dengan slight upward then
// down slide, satu burst pendek. Cat-like timbre via triangle (lebih
// nasal dari sine).
const playMeow = (ctx) => {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
  osc.frequency.exponentialRampToValueAtTime(280, now + 0.32);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.05, now + 0.04);
  gain.gain.setValueAtTime(0.05, now + 0.22);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.4);
};

// pageTurn — slightly longer noise dengan mid-band filter, kerasa rustle
const playPageTurn = (ctx) => {
  playNoiseBurst(ctx, 0.28, 0.035, 1600, 1.2);
};

// Cap stasiun: hentakan karet di kertas (dum rendah + gesekan pendek).
/** Rana kamera: dua ketukan pendek. */
const playJepret = (ctx) => {
  playNoiseBurst(ctx, 0.035, 0.16, 2600, 1.2);
  setTimeout(() => playNoiseBurst(ctx, 0.05, 0.12, 1700, 1.2), 90);
};

const playStamp = (ctx) => {
  playToneEnvelope(ctx, 120, 0.09, 0.002, 0.12);
  playToneEnvelope(ctx, 70, 0.06, 0.002, 0.16, 'triangle');
  playNoiseBurst(ctx, 0.07, 0.04, 900, 0.8);
};

// Desau panjang: naik pelan, turun pelan (angin penuntun, laut di dalam kerang).
const desau = (ctx, dur, puncak, dari, ke) => {
  const now = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.floor(dur * ctx.sampleRate), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 0.8;
  f.frequency.setValueAtTime(dari, now);
  f.frequency.linearRampToValueAtTime(ke, now + dur * 0.45);
  f.frequency.linearRampToValueAtTime(dari, now + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(puncak, now + dur * 0.4);
  g.gain.linearRampToValueAtTime(0, now + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(now);
};
const playAngin = (ctx) => desau(ctx, 3.2, 0.05, 320, 900);
const playLaut = (ctx) => {
  desau(ctx, 3.4, 0.06, 240, 620);
  setTimeout(() => desau(ctx, 3.4, 0.045, 220, 560), 2600);
};
// Lonceng angin kaca: beberapa denting kecil, tidak serempak.
const playLonceng = (ctx) => {
  [1760, 2093, 2349, 1568, 2637].forEach((f, i) => setTimeout(() => playToneEnvelope(ctx, f, 0.022, 0.004, 0.9), i * 130 + (i % 2) * 60));
};

const RECIPES = {
  chime: playChime,
  stamp: playStamp,
  tap: playTap,
  paperSlide: playPaperSlide,
  splash: playSplash,
  meow: playMeow,
  pageTurn: playPageTurn,
  jepret: playJepret,
  angin: playAngin,
  laut: playLaut,
  lonceng: playLonceng,
};

// === PUBLIC API ===

/** AudioContext bersama (dibangunkan bila perlu) untuk modul suara lain, mis. trainSfx. */
export const sfxContext = () => {
  const ctx = ensureCtx();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
};

export const playSfx = (name) => {
  if (!readEnabled()) return;
  const recipe = RECIPES[name];
  if (!recipe) return;

  const now = Date.now();
  if (lastFireMap[name] && now - lastFireMap[name] < THROTTLE_MS) return;
  lastFireMap[name] = now;

  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});

  try {
    recipe(ctx);
  } catch {
    /* WebAudio error — gak penting, fail silent */
  }
};
