/**
 * trainSfx — suara kereta Kereta Kenangan, disintesis dengan Web Audio
 * (tanpa aset), satu AudioContext dengan townSfx.
 *
 * Tiap bunyi diberi letak dunia: keras-pelannya mengikuti jarak ke kamera
 * dan kiri-kanannya mengikuti arah (StereoPanner), jadi kereta yang jauh
 * nyaris tak terdengar. Halus seperti SFX lain (puncak ≈ 0,02–0,05) dan
 * ikut mati bila suara kota dimatikan.
 *
 *   playTrainSfx(name, level, pan)
 *   name ∈ chuff | clack | whistle | hiss | bell | door | boom
 *   level 0..1 (sudah termasuk jarak), pan -1..1
 */
import { readEnabled } from './townAudioBus';
import { sfxContext } from './townSfx';

let noise = null;
function noiseBuffer(ctx) {
  if (noise && noise.sampleRate === ctx.sampleRate) return noise;
  const len = Math.floor(ctx.sampleRate * 2);
  noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

function out(ctx, pan) {
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (p) {
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(ctx.destination);
    return p;
  }
  return ctx.destination;
}

function burst(ctx, dest, t0, dur, peak, type, freq, q = 0.8, attack = 0.006) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t0, Math.random() * 1.5);
  src.stop(t0 + dur + 0.05);
}

function tone(ctx, dest, t0, freq, peak, attack, dur, type = 'sine', glide = 1) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq * glide, t0);
  if (glide !== 1) o.frequency.exponentialRampToValueAtTime(freq, t0 + 0.09);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + attack);
  g.gain.setValueAtTime(peak, t0 + Math.max(attack, dur - 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function strike(ctx, dest, t0, base, peak) {
  // Lonceng kuningan kecil: parsial tidak harmonis, peluruhan panjang.
  [
    [1, 1, 1.6],
    [2.76, 0.45, 0.9],
    [5.4, 0.22, 0.5],
    [8.93, 0.1, 0.3],
  ].forEach(([r, a, d]) => {
    const o = ctx.createOscillator();
    o.frequency.value = base * r;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak * a, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(dest);
    o.start(t0);
    o.stop(t0 + d + 0.05);
  });
}

const RECIPES = {
  // Hembusan uap dari cerobong, empat kali tiap putaran roda.
  chuff: (ctx, d, l) => {
    const t = ctx.currentTime;
    burst(ctx, d, t, 0.2, 0.05 * l, 'bandpass', 520 + Math.random() * 160, 0.7, 0.01);
    burst(ctx, d, t, 0.09, 0.018 * l, 'highpass', 2600, 0.5);
  },
  // Roda melewati sambungan rel: dua ketukan (dua bogie).
  clack: (ctx, d, l) => {
    const t = ctx.currentTime;
    burst(ctx, d, t, 0.035, 0.02 * l, 'bandpass', 1900, 2.5, 0.002);
    burst(ctx, d, t + 0.11, 0.035, 0.016 * l, 'bandpass', 1700, 2.5, 0.002);
  },
  // Peluit uap: akor tiga nada dengan desis napas, sebelum berangkat.
  whistle: (ctx, d, l) => {
    const t = ctx.currentTime;
    for (const [f, a] of [
      [587, 1],
      [740, 0.8],
      [880, 0.55],
    ]) {
      tone(ctx, d, t, f, 0.012 * a * l, 0.05, 1.15, 'triangle', 0.96);
    }
    burst(ctx, d, t, 1.15, 0.01 * l, 'bandpass', 2200, 1.2, 0.05);
  },
  // Desis rem/uap saat berhenti.
  hiss: (ctx, d, l) => {
    burst(ctx, d, ctx.currentTime, 1.3, 0.024 * l, 'highpass', 3200, 0.4, 0.05);
  },
  // Lonceng peron: ting-ting saat kereta tiba.
  bell: (ctx, d, l) => {
    const t = ctx.currentTime;
    strike(ctx, d, t, 1180, 0.035 * l);
    strike(ctx, d, t + 0.38, 1180, 0.03 * l);
  },
  // Pintu geser kayu.
  door: (ctx, d, l) => {
    burst(ctx, d, ctx.currentTime, 0.4, 0.018 * l, 'bandpass', 380, 1.1, 0.04);
  },
  // Kembang api jauh di atas laut: dentum rendah lalu gemeretak halus.
  boom: (ctx, d, l) => {
    const t = ctx.currentTime;
    tone(ctx, d, t, 52, 0.05 * l, 0.012, 0.7, 'sine', 1.9);
    burst(ctx, d, t, 0.8, 0.05 * l, 'lowpass', 240, 0.6, 0.01);
    for (let i = 0; i < 7; i++) burst(ctx, d, t + 0.35 + Math.random() * 1.1, 0.05, 0.006 * l, 'highpass', 3000, 0.5, 0.002);
  },
};

export function playTrainSfx(name, level, pan = 0) {
  if (level < 0.01 || !readEnabled()) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const recipe = RECIPES[name];
  if (!recipe) return;
  const ctx = sfxContext();
  if (!ctx || ctx.state !== 'running') return;
  try {
    recipe(ctx, out(ctx, pan), Math.min(1, level));
  } catch {
    /* Web Audio gagal: diam saja */
  }
}

/** Tingkat keras (0..1) dan pan untuk sumber di `pos` dilihat dari kamera. */
export function trainSfxSpace(camera, pos, reach = 14) {
  const dx = pos.x - camera.position.x;
  const dy = pos.y - camera.position.y;
  const dz = pos.z - camera.position.z;
  const d = Math.hypot(dx, dy, dz);
  const a = Math.max(0, 1 - d / reach);
  const e = camera.matrixWorld.elements; // sumbu kanan kamera = kolom pertama
  const pan = d > 1e-3 ? (dx * e[0] + dy * e[1] + dz * e[2]) / d : 0;
  return { level: a * a, pan: pan * 0.8 };
}
