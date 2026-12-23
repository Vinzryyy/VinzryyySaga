/**
 * Suara penonton, disintesis: gumam di balik tirai dan tepuk tangan. Mengikuti
 * sakelar suara kota; tidak ada rekaman maupun lagu.
 */
import { sfxContext } from '../../../lib/townSfx';
import { readEnabled } from '../../../lib/townAudioBus';

const derau = new WeakMap();
function bufferDerau(ctx) {
  if (derau.has(ctx)) return derau.get(ctx);
  const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  derau.set(ctx, b);
  return b;
}

/** Gumam penonton yang berulang; kembalikan { atur(0..1), henti() } atau null bila suara mati. */
export function mulaiGumam() {
  if (!readEnabled()) return null;
  const ctx = sfxContext();
  if (!ctx) return null;
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  const akhir = [];
  // Tiga pita suara orang, masing-masing naik turun sendiri.
  for (const [f, q, l, v] of [[280, 1.4, 0.5, 0.23], [520, 2, 0.32, 0.37], [980, 2.6, 0.12, 0.61]]) {
    const src = ctx.createBufferSource();
    src.buffer = bufferDerau(ctx);
    src.loop = true;
    const pita = ctx.createBiquadFilter();
    pita.type = 'bandpass';
    pita.frequency.value = f;
    pita.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = l;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = v;
    const dalam = ctx.createGain();
    dalam.gain.value = l * 0.45;
    lfo.connect(dalam).connect(g.gain);
    src.connect(pita).connect(g).connect(out);
    src.start(0, Math.random() * 2);
    lfo.start();
    akhir.push(src, lfo);
  }
  return {
    atur: (k) => out.gain.setTargetAtTime((readEnabled() ? 0.055 : 0) * k, ctx.currentTime, 0.5),
    henti: () => {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      akhir.forEach((n) => n.stop(ctx.currentTime + 1.2));
      setTimeout(() => out.disconnect(), 1500);
    },
  };
}

/** Tepuk tangan selama `lama` detik; level 0..1. */
export function tepuk(level = 1, lama = 2) {
  if (!readEnabled()) return;
  const ctx = sfxContext();
  if (!ctx) return;
  const n = Math.round(lama * 34);
  const out = ctx.createGain();
  out.gain.value = 0.05 * level;
  out.connect(ctx.destination);
  for (let i = 0; i < n; i++) {
    const u = Math.random();
    const t = ctx.currentTime + u * lama;
    const src = ctx.createBufferSource();
    src.buffer = bufferDerau(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900 + Math.random() * 1500;
    f.Q.value = 1.1;
    const g = ctx.createGain();
    const puncak = (0.3 + 0.7 * Math.random()) * Math.min(1, u * 6, (1 - u) * 2.2 + 0.05);
    g.gain.setValueAtTime(puncak, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05 + Math.random() * 0.03);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 2.5, 0.1);
  }
  setTimeout(() => out.disconnect(), (lama + 0.6) * 1000);
}
