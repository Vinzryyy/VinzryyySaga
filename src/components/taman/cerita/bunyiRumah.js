/**
 * Bunyi kecil di Rumah Nenek, semuanya disintesis: detak jam bandul, jangkrik
 * malam atau burung siang, dan siaran radio saat didengarkan. Ikut tombol suara kota.
 */
import { readEnabled } from '../../../lib/townAudioBus';
import { sfxContext } from '../../../lib/townSfx';

function nada(ctx, f0, f1, t, lama, kuat, bentuk = 'sine') {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = bentuk;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + lama);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(kuat, t + Math.min(0.012, lama / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + lama + 0.02);
}

/** Jam burung: “kuk-ku” pelan, tiga kali. */
export function kukuk() {
  const ctx = readEnabled() && sfxContext();
  if (!ctx) return;
  for (let i = 0; i < 3; i++) {
    const t = ctx.currentTime + 0.25 + i * 0.85;
    nada(ctx, 698, 690, t, 0.24, 0.045);
    nada(ctx, 554, 548, t + 0.3, 0.3, 0.045);
  }
}

/** `jamLain` = jumlah jam lain yang detaknya tidak serempak; null = tidak ada jam.
 * Mulai bunyi latar; mengembalikan fungsi untuk menghentikannya. */
export function bunyiRumah(malam, jamLain = 0) {
  let ctx = null;
  let n = 0;
  let lagi = 3;
  // Browser baru mengizinkan suara sesudah sentuhan pertama.
  const bangun = () => {
    ctx ??= sfxContext();
  };
  window.addEventListener('pointerdown', bangun);
  window.addEventListener('keydown', bangun);
  const id = setInterval(() => {
    if (!ctx || ctx.state !== 'running' || document.hidden || !readEnabled()) return;
    const t = ctx.currentTime + 0.02;
    n += 1;
    if (jamLain !== null) nada(ctx, n % 2 ? 1250 : 930, n % 2 ? 700 : 560, t, 0.045, 0.011, 'triangle');
    for (let i = 1; i <= jamLain; i++) nada(ctx, 1500 + i * 330, 900 + i * 120, t + i * 0.23 + ((n * i) % 5) * 0.02, 0.035, 0.007, 'triangle');
    if (--lagi > 0) return;
    if (malam) {
      lagi = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < 5; i++) nada(ctx, 4300, 4180, t + 0.3 + i * 0.055, 0.04, 0.0045);
    } else {
      lagi = 5 + Math.floor(Math.random() * 6);
      const f = 2300 + Math.random() * 700;
      for (let i = 0; i < 3; i++) nada(ctx, f, f * (i % 2 ? 0.8 : 1.25), t + 0.2 + i * 0.13, 0.09, 0.0065);
    }
  }, 1000);
  return () => {
    clearInterval(id);
    window.removeEventListener('pointerdown', bangun);
    window.removeEventListener('keydown', bangun);
  };
}

/** Siaran radio tua: desis tipis dan lagu pendek dari pengeras suara kecil. */
export function siaranRadio() {
  if (!readEnabled()) return;
  const ctx = sfxContext();
  if (!ctx) return;
  const t = ctx.currentTime + 0.05;
  const corong = ctx.createBiquadFilter();
  corong.type = 'bandpass';
  corong.frequency.value = 1100;
  corong.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 0.4);
  g.gain.setValueAtTime(1, t + 5);
  g.gain.linearRampToValueAtTime(0, t + 6);
  corong.connect(g).connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const desis = ctx.createBufferSource();
  desis.buffer = buf;
  desis.loop = true;
  const gd = ctx.createGain();
  gd.gain.value = 0.011;
  desis.connect(gd).connect(corong);
  desis.start(t);
  desis.stop(t + 6.1);
  // Petikan bergantian, pelan, nada C mayor.
  const melodi = [392, 330, 392, 440, 523, 440, 392, 330, 294, 330, 392, 330, 294, 262];
  melodi.forEach((f, i) => {
    for (const [k, v] of [[1, 0.05], [2, 0.016]]) {
      const o = ctx.createOscillator();
      const e = ctx.createGain();
      const s = t + 0.5 + i * 0.36 + (i % 2 ? 0.04 : 0);
      o.type = 'triangle';
      o.frequency.value = f * k;
      e.gain.setValueAtTime(0.0001, s);
      e.gain.linearRampToValueAtTime(v, s + 0.008);
      e.gain.exponentialRampToValueAtTime(0.0001, s + 0.55);
      o.connect(e).connect(corong);
      o.start(s);
      o.stop(s + 0.6);
    }
  });
}

/** Satu letupan kecil di panci selai. */
export function letup() {
  const ctx = readEnabled() && sfxContext();
  if (!ctx) return;
  const f = 170 + Math.random() * 150;
  nada(ctx, f, f * 2.1, ctx.currentTime + 0.01, 0.07, 0.035);
}

const NADA_LONCENG = [1174.7, 1318.5, 1568, 1760, 2093];
/** Satu denting lonceng kaca ke-`i` (0–4); keras 0..1. */
export function denting(i, keras = 1) {
  const ctx = readEnabled() && sfxContext();
  if (!ctx) return;
  const f = NADA_LONCENG[i];
  const t = ctx.currentTime + 0.01;
  nada(ctx, f, f * 0.998, t, 1.5, 0.055 * keras);
  nada(ctx, f * 2.76, f * 2.75, t, 0.5, 0.016 * keras);
}
