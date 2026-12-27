/**
 * trainSfx — suara kereta Kereta Kenangan, disintesis dengan Web Audio
 * (tanpa aset), satu AudioContext dengan townSfx.
 *
 * Tiap bunyi diberi letak dunia: keras-pelannya mengikuti jarak ke kamera
 * dan kiri-kanannya mengikuti arah (StereoPanner), jadi kereta yang jauh
 * nyaris tak terdengar. Halus seperti SFX lain (puncak ≈ 0,02–0,05) dan
 * ikut mati bila suara kota dimatikan.
 *
 *   playTrainSfx(name, level, pan, note)
 *   name ∈ chuff | clack | whistle | hiss | bell | door | boom | angklung | klakson | kendang | gong | piringan | tin | tit | tuang | petik | tok
 *   note: frekuensi (Hz) angklung dan piringan, atau pukulan kendang (dang | dut | pak)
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
  // Hanabi naik: siulan bergetar yang meninggi lalu habis (note = lama naiknya).
  hyuu: (ctx, d, l, lama = 1.6) => {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const getar = ctx.createOscillator();
    const lebar = ctx.createGain();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(620, t);
    o.frequency.exponentialRampToValueAtTime(1750, t + lama * 0.95);
    getar.frequency.value = 17;
    lebar.gain.value = 45;
    getar.connect(lebar).connect(o.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.012 * l, t + lama * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    o.connect(g).connect(d);
    for (const n of [o, getar]) {
      n.start(t);
      n.stop(t + lama + 0.05);
    }
  },
  // Hanabi besar pecah: dentum dalam, gemanya di teluk, lalu gemeretak (note 1 = panjang).
  dor: (ctx, d, l, panjang = 0) => {
    const t = ctx.currentTime;
    tone(ctx, d, t, 44, 0.1 * l, 0.008, 1, 'sine', 2.2);
    burst(ctx, d, t, 1.1, 0.1 * l, 'lowpass', 190, 0.6, 0.006);
    burst(ctx, d, t, 0.12, 0.02 * l, 'bandpass', 900, 0.6, 0.002);
    burst(ctx, d, t + 0.42, 1.4, 0.026 * l, 'lowpass', 140, 0.6, 0.08);
    for (let i = 0; i < (panjang ? 26 : 9); i++) burst(ctx, d, t + 0.5 + Math.random() * (panjang ? 2.6 : 1.2), 0.05, 0.007 * l, 'highpass', 2600 + Math.random() * 1800, 0.5, 0.002);
  },
  // Kembang api jauh di atas laut: dentum rendah lalu gemeretak halus.
  boom: (ctx, d, l) => {
    const t = ctx.currentTime;
    tone(ctx, d, t, 52, 0.05 * l, 0.012, 0.7, 'sine', 1.9);
    burst(ctx, d, t, 0.8, 0.05 * l, 'lowpass', 240, 0.6, 0.01);
    for (let i = 0; i < 7; i++) burst(ctx, d, t + 0.35 + Math.random() * 1.1, 0.05, 0.006 * l, 'highpass', 3000, 0.5, 0.002);
  },
  // Angklung digoyang: tabung bambu dipukul berulang cepat, nada dan oktafnya.
  angklung: (ctx, d, l, f = 523.25) => {
    const t = ctx.currentTime;
    for (let i = 0; i < 11; i++) {
      const at = t + i * 0.075 + Math.random() * 0.012;
      const a = l * Math.sin((Math.PI * (i + 1.5)) / 13);
      tone(ctx, d, at, f, 0.022 * a, 0.004, 0.3);
      tone(ctx, d, at + 0.018, f * 2, 0.012 * a, 0.003, 0.27);
      burst(ctx, d, at, 0.03, 0.007 * a, 'bandpass', f * 3.2, 3, 0.002);
    }
  },
  // Kendang Sunda: kulit besar (dang, nadanya ditekan naik), dut, dan tepak tinggi.
  kendang: (ctx, d, l, hit = 'dang') => {
    const t = ctx.currentTime;
    if (hit === 'pak') {
      tone(ctx, d, t, 410, 0.02 * l, 0.002, 0.27, 'triangle', 1.25);
      burst(ctx, d, t, 0.05, 0.03 * l, 'bandpass', 1900, 1.2, 0.001);
      return;
    }
    const f = hit === 'dut' ? 82 : 128;
    tone(ctx, d, t, f, 0.06 * l, 0.004, hit === 'dut' ? 0.42 : 0.34, 'sine', hit === 'dut' ? 1.5 : 0.72);
    burst(ctx, d, t, 0.04, 0.014 * l, 'lowpass', 700, 0.7, 0.002);
  },
  // Piringan hitam: nada tua yang sedikit bergoyang, dengan kresek tipis.
  piringan: (ctx, d, l, f = 440) => {
    const t = ctx.currentTime;
    tone(ctx, d, t, f, 0.03 * l, 0.012, 0.75, 'triangle');
    tone(ctx, d, t, f * 1.004, 0.014 * l, 0.02, 0.7);
    tone(ctx, d, t, f / 2, 0.014 * l, 0.012, 0.6);
    for (let i = 0; i < 3; i++) burst(ctx, d, t + Math.random() * 0.4, 0.012, 0.004 * l, 'highpass', 3500, 0.6, 0.001);
  },
  // Senar gitar dipetik (note = Hz): terang di awal, lalu bulat dan pelan.
  petik: (ctx, d, l, f = 330) => {
    const t = ctx.currentTime;
    tone(ctx, d, t, f, 0.026 * l, 0.004, 1.1, 'triangle');
    tone(ctx, d, t, f * 2, 0.009 * l, 0.003, 0.5);
    tone(ctx, d, t, f * 3.01, 0.004 * l, 0.002, 0.28);
    burst(ctx, d, t, 0.02, 0.006 * l, 'bandpass', 2400, 1, 0.001);
  },
  // Kentongan tukang cuanki: dua ketuk bambu.
  tok: (ctx, d, l) => {
    const t = ctx.currentTime;
    for (const at of [0, 0.17]) {
      tone(ctx, d, t + at, 860, 0.022 * l, 0.001, 0.26, 'triangle', 0.92);
      burst(ctx, d, t + at, 0.02, 0.012 * l, 'bandpass', 1500, 2, 0.001);
    }
  },
  gong: (ctx, d, l) => {
    const t = ctx.currentTime;
    tone(ctx, d, t, 65, 0.05 * l, 0.02, 2.6);
    tone(ctx, d, t, 131.5, 0.02 * l, 0.02, 1.8);
    strike(ctx, d, t, 196, 0.012 * l);
  },
  // Klakson motor bebek: satu nada tipis, dua kali.
  tin: (ctx, d, l) => {
    const t = ctx.currentTime;
    for (const at of [0, 0.19]) tone(ctx, d, t + at, 620, 0.02 * l, 0.008, 0.13 + at * 0.6, 'square');
  },
  // Bunyi mundur bus.
  tit: (ctx, d, l) => tone(ctx, d, ctx.currentTime, 1050, 0.014 * l, 0.01, 0.34, 'sine'),
  // Kuah dituang ke mangkuk.
  tuang: (ctx, d, l) => {
    const t = ctx.currentTime;
    burst(ctx, d, t, 1.1, 0.03 * l, 'bandpass', 900, 1.4, 0.12);
    for (let i = 0; i < 6; i++) tone(ctx, d, t + 0.15 + i * 0.13, 420 + 70 * i, 0.006 * l, 0.01, 0.12);
    strike(ctx, d, t + 1.15, 1900, 0.01 * l);
  },
  // Klakson angkot: dua kali pendek.
  klakson: (ctx, d, l) => {
    const t = ctx.currentTime;
    for (const [at, dur] of [
      [0, 0.32],
      [0.38, 0.42],
    ]) {
      tone(ctx, d, t + at, 392, 0.014 * l, 0.012, dur, 'triangle');
      tone(ctx, d, t + at, 494, 0.012 * l, 0.012, dur, 'triangle');
    }
  },
};

export function playTrainSfx(name, level, pan = 0, note = undefined) {
  if (level < 0.01 || !readEnabled()) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const recipe = RECIPES[name];
  if (!recipe) return;
  const ctx = sfxContext();
  if (!ctx || ctx.state !== 'running') return;
  try {
    recipe(ctx, out(ctx, pan), Math.min(1, level), note);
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
