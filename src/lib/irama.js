/**
 * Irama Eli — pure rules, shared by the page and tests (docs/irama-eli.md).
 *
 * Charts are never stored. Each one is made from the song's own audio when
 * it loads (Apple's 30-second preview, decoded in the browser), so neither
 * a song file nor a hand-made chart lives in this public repo:
 *   1. analyse(): mono samples → every 10 ms the onset strength (spectral
 *      flux), brightness and loudness, and the melody: the sung line (or
 *      the leading instrument where no one sings), its pitch, and where
 *      its notes start;
 *   2. findBeat(): the beat (period and phase) that best fits the onsets;
 *   3. makeChart(): notes on that beat grid that follow the singing, with
 *      the band filling the gaps, as many as the difficulty allows; a note
 *      sung long is a hold, and the lanes go up and down with the melody.
 * The same audio gives the same chart. A browser decodes the same file at
 * a hair's different gain from one visit to the next, so the clip is scaled
 * to a fixed loudness first, ranked values are rounded and exact ties on
 * the grid always fall the same way. Another browser's decoder may still
 * differ slightly, so scores stay in this browser.
 */

export const LANES = 4;
export const HOP_MS = 10;

/** Speed 1–10 → how long a note takes from the top to the hit line. */
export const SPEED_MIN = 1;
export const SPEED_MAX = 10;
export const approachMs = (speed) => Math.round(2300 - 170 * (clamp(Math.round(speed), SPEED_MIN, SPEED_MAX) - 1));

/** Manual timing shift (Bluetooth earphones are often 100–250 ms late). */
export const OFFSET_LIMIT = 250;

export const DIFFICULTIES = [
  // finest: 1 = notes only on beats, 2 = eighths too, 4 = sixteenths too.
  // sungFinest: the same for notes of the melody, which fall off the beat
  // more often. holdBeats: a sung note held at least this long is a hold.
  { id: 'mudah', name: 'Mudah', perSecond: 1.3, finest: 1, sungFinest: 2, minGapMs: 400, holdBeats: 1, chords: 0, sameLaneGapMs: 600 },
  { id: 'normal', name: 'Normal', perSecond: 2.4, finest: 2, sungFinest: 4, minGapMs: 200, holdBeats: 0.75, chords: 0, sameLaneGapMs: 280 },
  { id: 'sulit', name: 'Sulit', perSecond: 4, finest: 4, sungFinest: 4, minGapMs: 120, holdBeats: 0.75, chords: 0.1, sameLaneGapMs: 200 },
];
export const DEFAULT_DIFFICULTY = 'normal';
export const difficultyById = (id) => DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES.find((d) => d.id === DEFAULT_DIFFICULTY);

/**
 * ± ms around a note. A late press inside `miss` but outside `good` uses the
 * note up as a miss; an earlier press than `good` is ignored, so a stray tap
 * (a key bounce, a finger landing early) doesn't spend the next note.
 */
export const WINDOWS = { perfect: 45, great: 90, good: 135, miss: 180 };
/** A hold released this close to its end still counts as held to the end. */
export const HOLD_GRACE_MS = 120;

export const JUDGEMENTS = {
  perfect: { label: 'Sempurna', weight: 1, color: '#f3c969' },
  great: { label: 'Bagus', weight: 0.7, color: '#f4b6c2' },
  good: { label: 'Lumayan', weight: 0.4, color: '#fff4e6' },
  miss: { label: 'Meleset', weight: 0, color: '#a8998f' },
};
export const JUDGEMENT_ORDER = ['perfect', 'great', 'good', 'miss'];

export const MAX_SCORE = 1_000_000;

export const GRADES = [
  { id: 'S', min: 0.95 },
  { id: 'A', min: 0.9 },
  { id: 'B', min: 0.8 },
  { id: 'C', min: 0.7 },
  { id: 'D', min: 0 },
];

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// ---------------------------------------------------------------------------
// FFT (radix 2, in place)

const fftTables = new Map();
function tablesFor(n) {
  let t = fftTables.get(n);
  if (t) return t;
  const bits = Math.log2(n);
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0, x = i; b < bits; b++, x >>= 1) r = (r << 1) | (x & 1);
    rev[i] = r;
  }
  const cos = new Float64Array(n / 2);
  const sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / n);
    sin[i] = Math.sin((2 * Math.PI * i) / n);
  }
  t = { rev, cos, sin };
  fftTables.set(n, t);
  return t;
}

/** In-place FFT of (re, im); their length must be a power of two. */
export function fft(re, im) {
  const n = re.length;
  const { rev, cos, sin } = tablesFor(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) {
      let tmp = re[i];
      re[i] = re[j];
      re[j] = tmp;
      tmp = im[i];
      im[i] = im[j];
      im[j] = tmp;
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const step = n / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const wr = cos[k * step];
        const wi = -sin[k * step];
        const a = start + k;
        const b = a + half;
        const xr = re[b] * wr - im[b] * wi;
        const xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
      }
    }
  }
}

/**
 * Two real frames through one complex FFT (a in `re`, b in `im`): after
 * it, magA[k] = |A[k]| and magB[k] = |B[k]| for k0 ≤ k ≤ k1. Half the work
 * of two transforms, for the same spectra.
 */
function pairMagnitudes(re, im, k0, k1, magA, magB) {
  const n = re.length;
  fft(re, im);
  for (let k = k0; k <= k1; k++) {
    const j = (n - k) % n;
    const ar = re[k] + re[j];
    const ai = im[k] - im[j];
    const br = im[k] + im[j];
    const bi = re[j] - re[k];
    magA[k] = 0.5 * Math.sqrt(ar * ar + ai * ai);
    magB[k] = 0.5 * Math.sqrt(br * br + bi * bi);
  }
}

// ---------------------------------------------------------------------------
// 1. Analysis

/**
 * A frame stands for the moment at its window's centre, plus this shift:
 * the flux of an attack peaks just before the attack itself (measured with
 * synthetic hits in the tests).
 */
const ONSET_SHIFT_MS = 1;
/** Bands for the flux: about a quarter octave each from 30 Hz to 11 kHz, so a kick counts as much as a cymbal. */
const BANDS = 40;
const BAND_LOW_HZ = 30;
const BAND_HIGH_HZ = 11000;
/** Bands below this make the `low` curve (kick and bass), which finds where the beat falls. */
const LOW_HZ = 200;
/** Every clip is analysed at this loudness (RMS of the samples). */
const TARGET_RMS = 0.1;

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = Float32Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

const round3 = (v) => Math.round(v * 1000) / 1000;

// ---------------------------------------------------------------------------
// 1b. Melody: the sung line, or the leading instrument where no one sings

/** The line is followed from C3 to C6 in 20-cent steps (refined between steps). */
const MELODY_LOW_HZ = 130.81;
const MELODY_CENTS = 20;
const MELODY_BINS = 181;
/** Spectral peaks up to this frequency, the strongest MELODY_PEAKS of them, within 40 dB of the frame's loudest. */
const MELODY_TOP_HZ = 5000;
const MELODY_PEAKS = 24;
const PEAK_RANGE = 0.01;
/** A peak adds to the pitches it could be harmonic 1–8 of, each harmonic counting 0.8 of the one below. */
const MELODY_HARMONICS = 8;
const HARMONIC_BINS = Array.from({ length: MELODY_HARMONICS + 1 }, (_, h) => (h ? (1200 * Math.log2(h)) / MELODY_CENTS : 0));
const HARMONIC_WEIGHT = Array.from({ length: MELODY_HARMONICS + 1 }, (_, h) => (h ? 0.8 ** (h - 1) : 0));
/** A peak spreads over ±1 semitone (cos²), looked up in 1/160-semitone steps. */
const SPREAD = Array.from({ length: 161 }, (_, i) => Math.cos((Math.PI / 2) * (i / 160)) ** 2);
const SPREAD_BINS = 100 / MELODY_CENTS;
/**
 * The path through the pitches: a jump costs this much per semitone (so the
 * path stays on one voice instead of hopping between the notes of a chord),
 * starting or stopping costs VOICE_COST, and no pitch scores SILENT_SCORE.
 */
const JUMP_COST = (0.08 * MELODY_CENTS) / 100;
const VOICE_COST = 0.4;
const SILENT_SCORE = 0.25;
/**
 * Levels are compared as log(magnitude + this), in the units of a clip at
 * TARGET_RMS: about 35 dB under a clear sung harmonic, so the flicker of
 * near-silent bins (a decaying kick between the harmonics) isn't a rise.
 */
const LEVEL_FLOOR = 1;
/** Harmonics compared with the gaps between them, to tell a held note from noise. */
const CHECK_HARMONICS = 8;
/**
 * The melody's onset curve is scaled by at least this (a clear syllable's
 * rise, about the 99th percentile in sung songs; a drum-only clip stays
 * under a third of it).
 */
const MELODY_ONSET_SCALE = 0.4;
/** A line moving less than this in 20 ms slides (the same sound); more is a jump. */
const SLIDE_CENTS = 100;
/** Harmonicity (1 = the song's clearest notes) from which a frame has a pitch. */
const VOICED = 0.45;

/** Bass below ~150 Hz and air above ~5 kHz count less: the melody sits between. */
const melodyWeight = (hz) => 1 / (1 + (150 / hz) ** 4) / (1 + (hz / 5000) ** 2);

function melodySetup(sampleRate, count) {
  const n = 2 ** Math.round(Math.log2(sampleRate * 0.0464)); // 2048 at 44.1 and 48 kHz
  const binHz = sampleRate / n;
  const kHi = Math.min(n / 2 - 2, Math.ceil(MELODY_TOP_HZ / binHz));
  const win = new Float64Array(n);
  for (let i = 0; i < n; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  return {
    n,
    binHz,
    kLo: Math.max(2, Math.floor(80 / binHz)),
    kHi,
    lb: kHi + 2,
    win,
    count,
    re: new Float64Array(n),
    im: new Float64Array(n),
    magA: new Float64Array(kHi + 2),
    magB: new Float64Array(kHi + 2),
    peakHz: new Float64Array(kHi + 1),
    peakAmp: new Float64Array(kHi + 1),
    top: new Int32Array(MELODY_PEAKS),
    logmag: new Float32Array(count * (kHi + 2)),
    sal: new Float32Array(count * MELODY_BINS),
  };
}

/**
 * One frame: a window twice as long as the onset one, centred on the same
 * moment. Frames go through the FFT in pairs (an even frame brings the odd
 * one after it along). Keeps the log spectrum and adds the pitch salience.
 */
function melodyFrame(mel, samples, centre, hop, norm, f) {
  const { n, re, im, win, magA, magB, kHi } = mel;
  if (f % 2 === 0) {
    const start = centre - n / 2;
    const next = f + 1 < mel.count;
    for (let i = 0; i < n; i++) {
      const j = start + i;
      re[i] = j >= 0 && j < samples.length ? samples[j] * norm * win[i] : 0;
      im[i] = next && j + hop >= 0 && j + hop < samples.length ? samples[j + hop] * norm * win[i] : 0;
    }
    pairMagnitudes(re, im, 0, kHi + 1, magA, magB);
  }
  melodyBins(mel, f % 2 === 0 ? magA : magB, f);
}

function melodyBins(mel, mag, f) {
  const { kLo, kHi, binHz, lb, peakHz, peakAmp, top, sal } = mel;
  let loudest = 0;
  for (let k = kLo; k <= kHi; k++) if (mag[k] > loudest) loudest = mag[k];
  const row = f * lb;
  for (let k = 0; k < lb; k++) mel.logmag[row + k] = Math.log(mag[k] + LEVEL_FLOOR);
  // The strongest MELODY_PEAKS peaks, kept in a list sorted by amplitude
  // (ties: lower frequency first).
  let kept = 0;
  const floor = loudest * PEAK_RANGE;
  for (let k = kLo; k <= kHi; k++) {
    const m = mag[k];
    if (m <= floor || m <= mag[k - 1] || m < mag[k + 1]) continue;
    const a = Math.log(mag[k - 1] + 1e-12);
    const b = Math.log(m + 1e-12);
    const c = Math.log(mag[k + 1] + 1e-12);
    const d = a - 2 * b + c;
    const p = d < 0 ? clamp((0.5 * (a - c)) / d, -0.5, 0.5) : 0;
    const hz = (k + p) * binHz;
    const amp = Math.exp(b - 0.25 * (a - c) * p) * melodyWeight(hz);
    if (kept === MELODY_PEAKS && amp <= peakAmp[top[kept - 1]]) continue;
    peakHz[k] = hz;
    peakAmp[k] = amp;
    let at = kept < MELODY_PEAKS ? kept++ : kept - 1;
    while (at > 0 && peakAmp[top[at - 1]] < amp) {
      top[at] = top[at - 1];
      at--;
    }
    top[at] = k;
  }
  const srow = f * MELODY_BINS;
  for (let j = 0; j < kept; j++) {
    const i = top[j];
    const c1 = (1200 * Math.log2(peakHz[i] / MELODY_LOW_HZ)) / MELODY_CENTS;
    for (let h = 1; h <= MELODY_HARMONICS; h++) {
      const c0 = c1 - HARMONIC_BINS[h];
      if (c0 < -SPREAD_BINS) break;
      if (c0 > MELODY_BINS - 1 + SPREAD_BINS) continue;
      const amp = peakAmp[i] * HARMONIC_WEIGHT[h];
      const b1 = Math.min(MELODY_BINS - 1, Math.floor(c0 + SPREAD_BINS));
      for (let bin = Math.max(0, Math.ceil(c0 - SPREAD_BINS)); bin <= b1; bin++) sal[srow + bin] += amp * SPREAD[Math.round((Math.abs(bin - c0) * 160) / SPREAD_BINS)];
    }
  }
}

/**
 * The melody's path, then per frame: `pitch` (cents above C3, NaN where no
 * clear note sounds), `harm` (how clearly harmonic the sound at that pitch
 * is, 1 for the song's clearest notes) and `onset`: where a new note of the
 * melody starts (a new syllable, or a change of pitch), scaled like the
 * onset curve. A drum hit lifts the harmonics and the gaps between them
 * alike, so it doesn't count as a melody note.
 */
function melodyFinish(mel, hopMs) {
  const { count, sal, lb, logmag, binHz } = mel;
  const B = MELODY_BINS;
  const pitch = new Float32Array(count).fill(NaN);
  const harm = new Float32Array(count);
  if (!count) return { pitch, line: new Float32Array(0), harm, onset: new Float32Array(0) };
  const tops = new Float32Array(count);
  for (let f = 0; f < count; f++) {
    let top = 0;
    for (let b = 0; b < B; b++) if (sal[f * B + b] > top) top = sal[f * B + b];
    tops[f] = top;
  }
  const scale = percentile(tops, 0.95) || 1;
  // Rounded, so float noise from one decoding to the next can't turn the path.
  const score = (f, b) => Math.round(Math.min(1.5, sal[f * B + b] / scale) * 4096) / 4096;

  // Viterbi over the pitch bins plus "no pitch". A jump's cost grows with its
  // size, so the best previous bin for every bin comes from two sweeps.
  const back = new Int16Array(count * B);
  const backSilent = new Int16Array(count);
  let prev = new Float64Array(B);
  let next = new Float64Array(B);
  const sweepVal = new Float64Array(B);
  const sweepArg = new Int16Array(B);
  for (let b = 0; b < B; b++) {
    prev[b] = score(0, b) - VOICE_COST;
    back[b] = -1;
  }
  let silent = SILENT_SCORE;
  backSilent[0] = -1;
  for (let f = 1; f < count; f++) {
    sweepVal[0] = prev[0];
    sweepArg[0] = 0;
    for (let b = 1; b < B; b++) {
      const moved = sweepVal[b - 1] - JUMP_COST;
      if (prev[b] >= moved) {
        sweepVal[b] = prev[b];
        sweepArg[b] = b;
      } else {
        sweepVal[b] = moved;
        sweepArg[b] = sweepArg[b - 1];
      }
    }
    for (let b = B - 2; b >= 0; b--) {
      const moved = sweepVal[b + 1] - JUMP_COST;
      if (moved > sweepVal[b]) {
        sweepVal[b] = moved;
        sweepArg[b] = sweepArg[b + 1];
      }
    }
    let best = -Infinity;
    let bestBin = 0;
    for (let b = 0; b < B; b++) if (prev[b] > best) {
      best = prev[b];
      bestBin = b;
    }
    const fromSilent = silent - VOICE_COST;
    const row = f * B;
    for (let b = 0; b < B; b++) {
      if (sweepVal[b] >= fromSilent) {
        next[b] = sweepVal[b] + score(f, b);
        back[row + b] = sweepArg[b];
      } else {
        next[b] = fromSilent + score(f, b);
        back[row + b] = -1;
      }
    }
    if (silent >= best - VOICE_COST) backSilent[f] = -1;
    else {
      silent = best - VOICE_COST;
      backSilent[f] = bestBin;
    }
    silent += SILENT_SCORE;
    [prev, next] = [next, prev];
  }
  const path = new Int16Array(count);
  let state = -1;
  let best = silent;
  for (let b = 0; b < B; b++) if (prev[b] > best) {
    best = prev[b];
    state = b;
  }
  for (let f = count - 1; f >= 0; f--) {
    path[f] = state;
    state = state < 0 ? backSilent[f] : back[f * B + state];
  }

  // Pitch between bins, and the harmonics' rise against the gaps' rise.
  const cents = new Float32Array(count).fill(NaN);
  for (let f = 0; f < count; f++) {
    const b = path[f];
    if (b < 0) continue;
    const y0 = sal[f * B + Math.max(0, b - 1)];
    const y1 = sal[f * B + b];
    const y2 = sal[f * B + Math.min(B - 1, b + 1)];
    const d = y0 - 2 * y1 + y2;
    cents[f] = Math.round((b + (d < 0 ? clamp((0.5 * (y0 - y2)) / d, -0.5, 0.5) : 0)) * MELODY_CENTS);
  }
  const level = (f, hz) => {
    const x = hz / binHz;
    const k = Math.floor(x);
    if (k < 1 || k >= lb - 1) return NaN;
    const v0 = logmag[f * lb + k];
    return v0 + (logmag[f * lb + k + 1] - v0) * (x - k);
  };
  // Per frame, at the frame's own pitch: the level of the harmonics and of
  // the gaps between them. A syllable lifts the harmonics after a dip; a
  // slide into a note moves them without lifting them; a drum lifts the
  // gaps as much as the harmonics.
  const peaks = new Float32Array(count).fill(NaN);
  const gaps = new Float32Array(count).fill(NaN);
  const sides = (f, hz) => {
    let on = 0;
    let off = 0;
    let terms = 0;
    for (let h = 1; h <= CHECK_HARMONICS; h++) {
      const a = level(f, h * hz);
      const b = level(f, (h + 0.5) * hz);
      if (!Number.isFinite(a) || !Number.isFinite(b)) break;
      on += a;
      off += b;
      terms++;
    }
    return terms ? [on / terms, off / terms] : [NaN, NaN];
  };
  const hzOf = (f) => MELODY_LOW_HZ * 2 ** (cents[f] / 1200);
  for (let f = 0; f < count; f++) {
    if (!Number.isFinite(cents[f])) continue;
    [peaks[f], gaps[f]] = sides(f, hzOf(f));
    if (Number.isFinite(peaks[f])) harm[f] = Math.max(0, peaks[f] - gaps[f]);
  }
  const rise = new Float32Array(count);
  for (let f = 2; f < count; f++) {
    if (!Number.isFinite(peaks[f])) continue;
    // Before: at the line's own pitch while it slides (the same sound,
    // moved); after a jump or a silence, at this pitch (was this sound
    // already there? A line switching to a pad that was playing all along
    // starts no note).
    const slid = Number.isFinite(peaks[f - 2]) && Math.abs(cents[f] - cents[f - 2]) <= SLIDE_CENTS;
    const [p0, g0] = slid ? [peaks[f - 2], gaps[f - 2]] : sides(f - 2, hzOf(f));
    if (!Number.isFinite(p0)) continue;
    rise[f] = Math.max(0, peaks[f] - p0 - Math.max(0, gaps[f] - g0));
  }
  const harmRef = percentile(Array.from(harm).filter((v) => v > 0), 0.9) || 1;
  for (let f = 0; f < count; f++) harm[f] = round3(harm[f] / harmRef);
  // A new note counts when a clear note follows it within 50 ms.
  for (let f = 0; f < count; f++) {
    let ahead = 0;
    for (let k = f; k <= Math.min(count - 1, f + 5); k++) ahead = Math.max(ahead, harm[k]);
    rise[f] *= clamp((ahead - 0.3) / 0.3, 0, 1);
  }
  for (let f = 0; f < count; f++) {
    let sum = 0;
    let n = 0;
    for (let k = Math.max(0, f - 2); k <= Math.min(count - 1, f + 2); k++, n++) sum += harm[k];
    if (Number.isFinite(cents[f]) && sum / n >= VOICED) pitch[f] = cents[f];
  }
  return { pitch, line: cents, harm, onset: onsetCurve(rise, hopMs, MELODY_ONSET_SCALE) };
}

/**
 * Mono samples → { hopMs, startMs, durationMs, curve, low, bright, level }.
 * Frame f stands for the moment startMs + f · hopMs. `curve` is the onset
 * strength over all bands (about 1 for the song's clear hits), `low` the
 * same for kick and bass only, `bright` the spectral centroid in Hz and
 * `level` the frame's loudness.
 */
export function analyse(samples, sampleRate) {
  const hop = Math.round((sampleRate * HOP_MS) / 1000);
  const n = 2 ** Math.round(Math.log2(sampleRate * 0.0232)); // 1024 at 44.1 and 48 kHz
  const count = samples.length >= n ? Math.floor((samples.length - n) / hop) + 1 : 0;
  const win = new Float64Array(n);
  for (let i = 0; i < n; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const binHz = sampleRate / n;
  const lo = Math.max(1, Math.round(BAND_LOW_HZ / binHz));
  const hi = Math.min(n / 2, Math.round(BAND_HIGH_HZ / binHz));
  const bandOf = new Int16Array(hi + 1);
  const binsIn = new Float64Array(BANDS);
  const span = Math.log(BAND_HIGH_HZ / BAND_LOW_HZ);
  for (let k = lo; k <= hi; k++) {
    bandOf[k] = clamp(Math.floor((BANDS * Math.log((k * binHz) / BAND_LOW_HZ)) / span), 0, BANDS - 1);
    binsIn[bandOf[k]]++;
  }
  const lowBands = Math.max(1, Math.ceil((BANDS * Math.log(LOW_HZ / BAND_LOW_HZ)) / span));
  // Loudness doesn't count, only its shape: the clip is scaled to a fixed
  // RMS first. Browsers decode the same AAC file at a hair's different gain
  // from one visit to the next (about 0.05%), and without this a borderline
  // note, hold or lane could change between visits.
  let squares = 0;
  for (let i = 0; i < samples.length; i++) squares += samples[i] * samples[i];
  const rms = Math.sqrt(squares / (samples.length || 1));
  const norm = rms > 1e-9 ? TARGET_RMS / rms : 1;
  const gain = 400 / n;
  const band = new Float64Array(BANDS);
  const prev = new Float64Array(BANDS);
  const flux = new Float32Array(count);
  const lowFlux = new Float32Array(count);
  const bright = new Float32Array(count);
  const level = new Float32Array(count);
  const mel = melodySetup(sampleRate, count);
  const magA = new Float64Array(hi + 1);
  const magB = new Float64Array(hi + 1);
  for (let f = 0; f < count; f++) {
    const at = f * hop;
    // Frames go through the FFT in pairs: an even frame brings the next along.
    if (f % 2 === 0) {
      const next = f + 1 < count;
      for (let i = 0; i < n; i++) {
        re[i] = samples[at + i] * norm * win[i];
        im[i] = next ? samples[at + hop + i] * norm * win[i] : 0;
      }
      pairMagnitudes(re, im, lo, hi, magA, magB);
    }
    const mags = f % 2 === 0 ? magA : magB;
    band.fill(0);
    let sum = 0;
    let weighted = 0;
    let energy = 0;
    for (let k = lo; k <= hi; k++) {
      const mag = mags[k];
      band[bandOf[k]] += mag;
      sum += mag;
      weighted += mag * k;
      energy += mag * mag;
    }
    let rise = 0;
    let lowRise = 0;
    for (let b = 0; b < BANDS; b++) {
      if (!binsIn[b]) continue;
      const v = Math.log1p((gain * band[b]) / binsIn[b]);
      if (f > 0 && v > prev[b]) {
        rise += v - prev[b];
        if (b < lowBands) lowRise += v - prev[b];
      }
      prev[b] = v;
    }
    flux[f] = rise;
    lowFlux[f] = lowRise;
    bright[f] = sum > 0 ? (weighted / sum) * binHz : 0;
    level[f] = Math.sqrt(energy / (hi - lo + 1));
    melodyFrame(mel, samples, at + n / 2, hop, norm, f);
  }
  const hopMs = (hop / sampleRate) * 1000;
  const melody = melodyFinish(mel, hopMs);
  return {
    hopMs,
    startMs: (n / 2 / sampleRate) * 1000 + ONSET_SHIFT_MS,
    durationMs: (samples.length / sampleRate) * 1000,
    curve: onsetCurve(flux, hopMs),
    low: onsetCurve(lowFlux, hopMs),
    bright,
    level,
    pitch: melody.pitch,
    line: melody.line,
    harm: melody.harm,
    melody: melody.onset,
  };
}

/**
 * Flux above its local mean (±100 ms), scaled so the song's clear hits
 * reach about 1. The scale is the 99th percentile of all frames: it moves
 * smoothly with the audio, so a hair's difference in decoding can't jump it.
 * `minScale` keeps a clip with no such hits (no melody) from blowing its
 * flicker up to that size.
 */
export function onsetCurve(flux, hopMs, minScale = 0) {
  const n = flux.length;
  const r = Math.max(1, Math.round(100 / hopMs));
  const sums = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sums[i + 1] = sums[i] + flux[i];
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - r);
    const b = Math.min(n, i + r + 1);
    out[i] = Math.max(0, flux[i] - (sums[b] - sums[a]) / (b - a));
  }
  const scale = Math.max(minScale, percentile(out, 0.99)) || 1;
  for (let i = 0; i < n; i++) out[i] = Math.min(3, out[i] / scale);
  return out;
}

const frameOf = (a, t) => (t - a.startMs) / a.hopMs;

/** The curve at time t (ms), linearly interpolated. */
function valueAt(curve, a, t) {
  const x = frameOf(a, t);
  const i = Math.floor(x);
  if (i < 0 || i >= curve.length - 1) return 0;
  return curve[i] + (curve[i + 1] - curve[i]) * (x - i);
}

/** Largest curve value within ± radius ms of t. */
function peakNear(curve, a, t, radius) {
  const from = Math.max(0, Math.ceil(frameOf(a, t - radius)));
  const to = Math.min(curve.length - 1, Math.floor(frameOf(a, t + radius)));
  let best = 0;
  for (let i = from; i <= to; i++) if (curve[i] > best) best = curve[i];
  return best;
}

function smooth(curve, sigma) {
  const r = Math.ceil(sigma * 3);
  const kernel = [];
  for (let i = -r; i <= r; i++) kernel.push(Math.exp(-(i * i) / (2 * sigma * sigma)));
  const total = kernel.reduce((s, v) => s + v, 0);
  const out = new Float32Array(curve.length);
  for (let i = 0; i < curve.length; i++) {
    let v = 0;
    for (let k = -r; k <= r; k++) {
      const j = i + k;
      if (j >= 0 && j < curve.length) v += curve[j] * kernel[k + r];
    }
    out[i] = v / total;
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2. Beat

/** Beats per minute are folded into [BPM_LOW, 2 · BPM_LOW): half or double tempo charts the same grid. */
const BPM_LOW = 90;

/**
 * The beat that best fits the onsets: { periodMs, phaseMs, bpm }. Tempo
 * comes from the curve's autocorrelation; then period and phase are fitted
 * finely, so the grid stays on the music across the whole clip.
 */
export function findBeat(a) {
  const { curve, hopMs } = a;
  const n = curve.length;
  const mean = curve.reduce((s, v) => s + v, 0) / (n || 1);
  const lagMin = Math.max(2, Math.floor(60000 / 200 / hopMs));
  const lagMax = Math.min(n - 2, Math.ceil(60000 / 60 / hopMs));
  const ac = new Float64Array(lagMax + 2);
  for (let lag = lagMin - 1; lag <= lagMax + 1; lag++) {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += (curve[i] - mean) * (curve[i + lag] - mean);
    ac[lag] = s / (n - lag);
  }
  let bestLag = 0;
  for (let lag = lagMin; lag <= lagMax; lag++) if (!bestLag || ac[lag] > ac[bestLag]) bestLag = lag;
  if (!bestLag) return { periodMs: 500, phaseMs: 0, bpm: 120 };
  // Parabolic peak for a sub-frame lag.
  const y0 = ac[bestLag - 1];
  const y1 = ac[bestLag];
  const y2 = ac[bestLag + 1];
  const denom = y0 - 2 * y1 + y2;
  let period = (bestLag + (denom ? clamp((0.5 * (y0 - y2)) / denom, -0.5, 0.5) : 0)) * hopMs;
  while (60000 / period < BPM_LOW) period /= 2;
  while (60000 / period >= 2 * BPM_LOW) period *= 2;

  const g = smooth(curve, 1.5);
  const from = a.startMs;
  const to = a.startMs + (n - 1) * hopMs;
  const fit = (p, phase) => {
    let s = 0;
    let terms = 0;
    for (let t = phase; t <= to; t += p) {
      s += valueAt(g, a, t) + 0.5 * valueAt(g, a, t + p / 2);
      terms++;
    }
    return terms ? s / terms : 0;
  };
  const search = (p0, pSpan, pStep, ph0, phSpan, phStep) => {
    let best = { p: p0, phase: ph0, s: -Infinity };
    for (let p = p0 - pSpan; p <= p0 + pSpan + 1e-9; p += pStep) {
      const lo = ph0 === null ? from : ph0 - phSpan;
      const hi = ph0 === null ? from + p : ph0 + phSpan;
      for (let phase = lo; phase < hi; phase += phStep) {
        const s = fit(p, phase);
        // A near tie keeps the earlier candidate, so float noise can't move the beat.
        if (best.s === -Infinity || s > best.s + Math.abs(best.s) * 1e-6) best = { p, phase, s };
      }
    }
    return best;
  };
  let best = search(period, period * 0.015, period * 0.0005, null, 0, 4);
  best = search(best.p, period * 0.0006, period * 0.00004, best.phase, 4, 0.5);
  // Hi-hats on the off-beats can outweigh the beat in the full curve. The
  // beat is where kick and bass land: move half a beat when they clearly
  // sit on the other half.
  let phase = best.phase;
  if (a.low) {
    const lowG = smooth(a.low, 1.5);
    let on = 0;
    let off = 0;
    for (let t = phase; t <= to; t += best.p) {
      on += valueAt(lowG, a, t);
      off += valueAt(lowG, a, t + best.p / 2);
    }
    if (off > on * 1.15) phase += best.p / 2;
  }
  // Phase as the first beat at or after the analysed span's start.
  while (phase - best.p >= from) phase -= best.p;
  while (phase < from) phase += best.p;
  return { periodMs: best.p, phaseMs: phase, bpm: 60000 / best.p };
}

// ---------------------------------------------------------------------------
// 3. Chart

/** Below this the curve has no clear hit at a grid point (no note there). */
const MIN_ONSET = 0.18;
/** How much a beat, an eighth and a sixteenth count when picking notes. */
const LEVEL_WEIGHT = [1, 0.75, 0.55];
/** Sung notes fall off the beat more often, so off-beats count more for them. */
const MELODY_LEVEL_WEIGHT = [1, 0.9, 0.8];
/**
 * A hit where no melody note starts (a drum, a strum) counts this much of
 * its strength: the notes follow the singing, and the band fills the gaps.
 */
const BAND_SHARE = 0.6;
/**
 * A held note keeps its pitch within this many cents and stays at least
 * this harmonic (a note fading out is still held); a dip under 40 ms
 * doesn't end it.
 */
const HOLD_CENTS = 70;
const HOLD_HARM = 0.25;
const HOLD_DIP_FRAMES = 4;
/** A melody onset this clear, 100 ms or more into a held note, is a new syllable: the hold ends there. */
const NEW_SYLLABLE = 0.6;
const NEW_SYLLABLE_FRAMES = 10;
/** A melody onset this clear is a syllable a nearby drum hit gives way to. */
const CLEAR_SYLLABLE = 0.3;
/** A long note is placed before any other candidate. */
const LONG_NOTE_WEIGHT = 1e6;
/** Pitch lanes: a step of more than this many cents moves the next lane the same way. */
const STEP_CENTS = 60;
/** Apple's previews fade in and out; no notes there. */
const START_GUARD_MS = 700;
const END_GUARD_MS = 1600;
/** At most this share of a chart's notes are holds (a slow song sings many long notes). */
const MAX_HOLD_SHARE = 0.5;
/**
 * Notes sit on a grid, so gaps are often exactly a threshold (two beats,
 * half a beat). Float noise from one decoding to the next must not decide
 * those ties: every such comparison gives an exact tie this margin (ms).
 */
const TIE_MS = 0.001;

/** Where notes may go: past the fade-in and any silence at the start, before the fade-out. */
export function playableSpan(a) {
  const loud = percentile(Array.from(a.level), 0.5) * 0.1;
  let first = 0;
  while (first < a.level.length && a.level[first] <= loud) first++;
  let last = a.level.length - 1;
  while (last > first && a.level[last] <= loud) last--;
  return {
    from: Math.max(START_GUARD_MS, a.startMs + first * a.hopMs + 300),
    to: Math.min(a.durationMs - END_GUARD_MS, a.startMs + last * a.hopMs - 300),
  };
}

/** Small seeded PRNG (mulberry32): the same seed always lays out the same lanes. */
export function seededRandom(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const ch of String(seed)) {
    h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let s = h >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const nearestGap = (sortedTimes, t) => {
  let lo = 0;
  let hi = sortedTimes.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedTimes[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  let gap = Infinity;
  if (lo < sortedTimes.length) gap = Math.min(gap, sortedTimes[lo] - t);
  if (lo > 0) gap = Math.min(gap, t - sortedTimes[lo - 1]);
  return { gap, at: lo };
};

/**
 * Long sung notes: where the melody settles on a pitch and keeps it (within
 * HOLD_CENTS, harmonic enough, dips under 40 ms forgiven) for at least
 * minMs, until the pitch moves, the sound stops or a new syllable starts.
 * [{ t, end, cents }] in ms of the clip; t is the melody's onset just
 * before the pitch settles (a scoop or a consonant comes first).
 */
export function sustainedNotes(a, minMs) {
  const out = [];
  const n = a.line ? a.line.length : 0;
  let f = 0;
  while (f < n) {
    if (!Number.isFinite(a.pitch[f])) {
      f++;
      continue;
    }
    const values = [];
    for (let k = f; k < Math.min(n, f + 8); k++) if (Number.isFinite(a.pitch[k])) values.push(a.pitch[k]);
    values.sort((x, y) => x - y);
    const cents = values[values.length >> 1];
    let last = f;
    let dip = 0;
    for (let k = f + 1; k < n; k++) {
      if (k - f >= NEW_SYLLABLE_FRAMES && a.melody[k] >= NEW_SYLLABLE) break;
      if (a.harm[k] >= HOLD_HARM && Math.abs(a.line[k] - cents) <= HOLD_CENTS) {
        last = k;
        dip = 0;
      } else if (++dip > HOLD_DIP_FRAMES) break;
    }
    // The note starts at the strongest melody onset of its approach: up to
    // 200 ms of sound sliding into the pitch (within 3 semitones) counts.
    let start = f;
    let best = 0;
    for (let k = Math.min(n - 1, f + 3); k >= Math.max(0, f - 20); k--) {
      if (k < f && (a.harm[k] < HOLD_HARM || !(Math.abs(a.line[k] - cents) <= 300))) break;
      if (a.melody[k] >= 0.3 && a.melody[k] > best) {
        best = a.melody[k];
        start = k;
      }
    }
    if ((last - start) * a.hopMs >= minMs) out.push({ t: a.startMs + start * a.hopMs, end: a.startMs + last * a.hopMs, cents });
    f = last + 1;
  }
  return out;
}

/**
 * Notes for one difficulty: { notes: [{ t, lane, dur }], total, bpm }, t and
 * dur in ms of the clip, sorted by time. `total` counts judgements (a hold
 * is judged twice: when pressed and when let go).
 */
export function makeChart(a, beat, difficultyId, seed = '') {
  const diff = difficultyById(difficultyId);
  const span = playableSpan(a);
  const P = beat.periodMs;
  const step = P / 4;
  const levelOf = (j) => (((j % 4) + 4) % 4 === 0 ? 0 : ((j % 2) + 2) % 2 === 0 ? 1 : 2);
  const allows = (level, finest) => level === 0 || (level === 1 && finest >= 2) || (level === 2 && finest >= 4);
  let candidates = [];
  const byGrid = new Map();
  if (span.to > span.from) {
    for (let j = Math.ceil((span.from - beat.phaseMs) / step); beat.phaseMs + j * step <= span.to; j++) {
      const t = beat.phaseMs + j * step;
      const level = levelOf(j);
      if (!allows(level, diff.sungFinest)) continue;
      // Rounded, and ties go by time: float noise must not reorder the candidates.
      const sung = a.melody ? round3(peakNear(a.melody, a, t, 35)) : 0;
      const band = allows(level, diff.finest) ? round3(BAND_SHARE * peakNear(a.curve, a, t, 35)) : 0;
      const s = Math.max(sung, band);
      if (s < MIN_ONSET) continue;
      const weights = sung >= band ? MELODY_LEVEL_WEIGHT : LEVEL_WEIGHT;
      const c = { t, level, s, sung: sung >= band, long: null, w: Math.round(s * weights[level] * 1000) };
      candidates.push(c);
      byGrid.set(j, c);
    }
  }

  // Long sung notes come first: each takes the grid point nearest its start
  // (within 60 ms, at a step the difficulty allows) and becomes a hold.
  const holdFrom = Math.max(diff.holdBeats * P, 400) - TIE_MS;
  if (a.line && span.to > span.from) {
    for (const long of sustainedNotes(a, holdFrom)) {
      const j0 = Math.round((long.t - beat.phaseMs) / step);
      let j = null;
      for (const k of [j0, j0 - 1, j0 + 1]) {
        const t = beat.phaseMs + k * step;
        if (!allows(levelOf(k), diff.sungFinest) || Math.abs(t - long.t) > 60 + TIE_MS || t < span.from || t > span.to) continue;
        if (j === null || Math.abs(t - long.t) < Math.abs(beat.phaseMs + j * step - long.t) - TIE_MS) j = k;
      }
      if (j === null) continue;
      let c = byGrid.get(j);
      if (!c) {
        c = { t: beat.phaseMs + j * step, level: levelOf(j), s: MIN_ONSET, sung: true, long: null, w: 0 };
        candidates.push(c);
        byGrid.set(j, c);
      }
      Object.assign(c, { sung: true, long, w: LONG_NOTE_WEIGHT });
    }
  }

  // On Mudah and Normal a long note is all that's played while it lasts.
  const calm = diff.chords === 0;
  const room = diff.id === 'mudah' ? 200 : 100; // a hold lets go this long before the next sung note
  const longs = candidates.filter((c) => c.long);
  const underLong = (c) => !c.long && longs.some((l) => c.t > l.t + TIE_MS && c.t < l.long.end + (c.sung ? 0 : room) - TIE_MS);
  if (calm) candidates = candidates.filter((c) => !underLong(c));

  // Bar by bar, strongest first, the difficulty's notes per second (a quiet
  // bar keeps what it has), at least minGapMs apart. Long notes go first.
  // Where someone sings, the band only fills the gaps: a hit closer than
  // minGapMs to a clear syllable waits until the syllables are placed. What
  // quiet bars left unused then goes to the strongest notes still out, up
  // to half again a bar's share, so a busy line keeps more of its syllables.
  const syllables = candidates.filter((c) => c.sung && c.s >= CLEAR_SYLLABLE).map((c) => c.t);
  const waits = (c) => !c.sung && nearestGap(syllables, c.t).gap < diff.minGapMs - TIE_MS;
  const byStrength = (x, y) => y.w - x.w || x.t - y.t;
  const inOrder = (list) => [...list.filter((c) => !waits(c)).sort(byStrength), ...list.filter(waits).sort(byStrength)];
  const times = [];
  const picked = [];
  const place = (c) => {
    const { gap, at } = nearestGap(times, c.t);
    if (gap < diff.minGapMs - TIE_MS) return false;
    times.splice(at, 0, c.t);
    picked.push(c);
    return true;
  };
  const bar = 4 * P;
  const bars = [];
  let quotaSoFar = 0;
  for (let from = span.from; from < span.to - TIE_MS; from += bar) {
    const to = Math.min(span.to, from + bar);
    const upTo = Math.round((diff.perSecond * (to - span.from)) / 1000);
    const share = upTo - quotaSoFar;
    quotaSoFar = upTo;
    const entry = { share, count: 0, candidates: candidates.filter((c) => c.t >= from - TIE_MS && (c.t < to - TIE_MS || to === span.to)) };
    bars.push(entry);
    for (const c of inOrder(entry.candidates)) {
      if (entry.count >= share) break;
      if (place(c)) entry.count++;
    }
  }
  const target = quotaSoFar;
  const leftover = inOrder(bars.flatMap((b) => b.candidates.filter((c) => !picked.includes(c)).map((c) => Object.assign(c, { bar: b }))));
  for (const c of leftover) {
    if (picked.length >= target) break;
    if (c.bar.count >= Math.ceil(c.bar.share * 1.5)) continue;
    if (place(c)) c.bar.count++;
  }
  picked.sort((x, y) => x.t - y.t);

  // A sung note's pitch: the median over the 80 ms after the melody's onset
  // peak near its grid point, if at least 30 ms of it has a pitch.
  const pitchNear = (t) => {
    const from = Math.max(0, Math.ceil(frameOf(a, t - 35)));
    const to = Math.min(a.melody.length - 1, Math.floor(frameOf(a, t + 35)));
    let f0 = clamp(Math.round(frameOf(a, t)), 0, a.melody.length - 1);
    for (let f = from; f <= to; f++) if (a.melody[f] > a.melody[f0]) f0 = f;
    const values = [];
    for (let f = f0 + 1; f <= Math.min(a.pitch.length - 1, f0 + 9); f++) if (Number.isFinite(a.pitch[f])) values.push(a.pitch[f]);
    if (values.length < 3) return NaN;
    values.sort((x, y) => x - y);
    return values[values.length >> 1];
  };
  let notes = picked.map((c) => ({
    t: c.t,
    dur: 0,
    sung: c.sung,
    long: c.long,
    s: c.s,
    level: c.level,
    cents: c.long ? c.long.cents : c.sung && a.pitch ? pitchNear(c.t) : NaN,
    bright: Math.round(a.bright[clamp(Math.round(frameOf(a, c.t)), 0, a.bright.length - 1)] || 0),
  }));

  // Holds: a long note is held to where the singing lets go, on a
  // sixteenth, and let go a little before the next sung note. On Mudah and Normal
  // nothing else is played meanwhile: a drum under a held note is dropped.
  const holdLimit = Math.floor(picked.length * MAX_HOLD_SHARE);
  let holds = 0;
  for (let i = 0; i < notes.length && holds < holdLimit; i++) {
    const note = notes[i];
    if (!note.long) continue;
    let j = i + 1;
    while (j < notes.length && !notes[j].sung) j++;
    const nextSung = j < notes.length ? notes[j].t : Infinity;
    const steps = Math.floor((Math.min(note.long.end, nextSung - room, span.to, note.t + 4 * P) - note.t) / step + TIE_MS);
    if (steps * step < Math.max(diff.holdBeats * P * 0.6, 300) - TIE_MS) continue;
    note.dur = steps * step;
    holds++;
    if (calm) notes = notes.filter((n, k) => k <= i || n.sung || n.t >= note.t + note.dur + room - TIE_MS);
  }

  // Chords (Sulit): the strongest beats that stand apart get a second note.
  const chordAt = new Set();
  if (diff.chords > 0) {
    const room = notes
      .map((note, i) => ({ note, i }))
      .filter(({ note, i }) => note.level === 0 && !note.dur
        && (!notes[i - 1] || note.t - notes[i - 1].t >= P / 2 - TIE_MS)
        && (!notes[i + 1] || notes[i + 1].t - note.t >= P / 2 - TIE_MS))
      .sort((x, y) => y.note.s - x.note.s || x.note.t - y.note.t);
    for (const { i } of room.slice(0, Math.floor(notes.length * diff.chords))) chordAt.add(i);
  }

  // Lanes follow the melody: a higher note than the sung notes around it
  // (±3 s) leans right, and a step up or down moves the next lane the same
  // way. A note with no pitch (a drum) leans by brightness instead. A lane
  // used by the note before (both lanes, after a chord) isn't used again
  // when the next note comes quickly, nor a third time in a row.
  const rng = seededRandom(`${seed}|${diff.id}`);
  const busyUntil = new Array(LANES).fill(-Infinity);
  const out = [];
  const streak = new Array(LANES).fill(0); // how many notes in a row (up to the last) used each lane
  const uses = new Array(LANES).fill(0);
  let prevT = -Infinity;
  let prevSung = null; // { t, cents, lane } of the last sung note
  const free = (lane, t) => busyUntil[lane] <= t - 80 + TIE_MS;
  notes.forEach((note, i) => {
    const sung = Number.isFinite(note.cents);
    let lo = i;
    let hi = i;
    while (lo > 0 && note.t - notes[lo - 1].t <= 3000 + TIE_MS) lo--;
    while (hi < notes.length - 1 && notes[hi + 1].t - note.t <= 3000 + TIE_MS) hi++;
    let below = 0;
    let around = 0;
    for (let k = lo; k <= hi; k++) {
      if (k === i || Number.isFinite(notes[k].cents) !== sung) continue;
      around++;
      if (sung ? notes[k].cents < note.cents - 30 : notes[k].bright < note.bright) below++;
      else if (sung && Math.abs(notes[k].cents - note.cents) <= 30) below += 0.5;
    }
    const rank = around ? below / around : 0.5;
    const want = Math.min(LANES - 1, Math.floor(rank * LANES));
    // Up, down or the same note as the last sung one (close enough in time to be heard together).
    const step = sung && prevSung && note.t - prevSung.t <= 1500 + TIE_MS ? note.cents - prevSung.cents : null;
    const repeats = (l) => streak[l] > 0 && (note.t - prevT < diff.sameLaneGapMs - TIE_MS || streak[l] >= 2);
    let options = [];
    for (let l = 0; l < LANES; l++) if (free(l, note.t) && !repeats(l)) options.push(l);
    if (!options.length) for (let l = 0; l < LANES; l++) if (free(l, note.t)) options.push(l);
    if (!options.length) return;
    const turn = (l) => {
      if (step === null) return 0;
      if (step > STEP_CENTS) return l > prevSung.lane ? 0 : 1.2;
      if (step < -STEP_CENTS) return l < prevSung.lane ? 0 : 1.2;
      return l === prevSung.lane ? 0 : 0.4;
    };
    // A lane used less than its share so far is nudged forward, so every finger gets notes.
    const lane = options
      .map((l) => ({ l, cost: Math.abs(l - want) + turn(l) + rng() * (sung ? 0.5 : 0.9) + 4 * (uses[l] / (out.length + 1) - 1 / LANES) }))
      .sort((x, y) => x.cost - y.cost)[0].l;
    if (sung) prevSung = { t: note.t, cents: note.cents, lane };
    const used = [lane];
    busyUntil[lane] = note.t + note.dur;
    out.push({ t: Math.round(note.t), lane, dur: Math.round(note.dur) });
    if (chordAt.has(i)) {
      // The second note: the mirror lane if it may be used, else the farthest that may.
      const others = [];
      for (let l = 0; l < LANES; l++) if (l !== lane && free(l, note.t)) others.push(l);
      const fresh = others.filter((l) => !repeats(l));
      const pool = fresh.length ? fresh : others;
      if (pool.length) {
        const mirror = LANES - 1 - lane;
        const second = pool.includes(mirror) ? mirror : pool.sort((x, y) => Math.abs(y - lane) - Math.abs(x - lane) || x - y)[0];
        busyUntil[second] = note.t;
        out.push({ t: Math.round(note.t), lane: second, dur: 0 });
        used.push(second);
      }
    }
    for (let l = 0; l < LANES; l++) streak[l] = used.includes(l) ? streak[l] + 1 : 0;
    for (const l of used) uses[l]++;
    prevT = note.t;
  });
  out.sort((x, y) => x.t - y.t || x.lane - y.lane);
  return { notes: out, total: judgementCount(out), bpm: Math.round(beat.bpm) };
}

/** A hold is judged twice (pressed, let go), every other note once. */
export const judgementCount = (notes) => notes.reduce((n, note) => n + (note.dur > 0 ? 2 : 1), 0);

// ---------------------------------------------------------------------------
// Judging and results

/** Press time minus note time (ms) → 'perfect' | 'great' | 'good' | 'miss', or null when it doesn't count (see WINDOWS). */
export const judge = (delta) => {
  const d = Math.abs(delta);
  if (d <= WINDOWS.perfect) return 'perfect';
  if (d <= WINDOWS.great) return 'great';
  if (d <= WINDOWS.good) return 'good';
  if (delta > 0 && delta <= WINDOWS.miss) return 'miss';
  return null;
};

/** A hold let go at `releaseAt`: held to the end (within HOLD_GRACE_MS) or broken. */
export const judgeRelease = (note, releaseAt) => (releaseAt >= note.t + note.dur - HOLD_GRACE_MS ? 'perfect' : 'miss');

export const emptyCounts = () => ({ perfect: 0, great: 0, good: 0, miss: 0 });

export const accuracyOf = (counts, total) =>
  total > 0 ? JUDGEMENT_ORDER.reduce((s, k) => s + (counts[k] || 0) * JUDGEMENTS[k].weight, 0) / total : 0;

export const gradeOf = (acc) => GRADES.find((g) => acc >= g.min - 1e-9).id;

/**
 * Average timing of the hits (ms, + = late) when it is clearly off, rounded
 * to 5 ms; 0 when there are too few hits or it is close enough.
 */
export const timingHint = (deltas) => {
  if (deltas.length < 12) return 0;
  const mean = deltas.reduce((s, d) => s + d, 0) / deltas.length;
  return Math.abs(mean) >= 20 ? Math.round(mean / 5) * 5 : 0;
};

/** Everything the result screen shows. */
export const summarise = ({ counts, total, maxCombo, deltas = [] }) => {
  const acc = accuracyOf(counts, total);
  return {
    counts: { ...emptyCounts(), ...counts },
    total,
    maxCombo,
    acc,
    score: Math.round(MAX_SCORE * acc),
    grade: gradeOf(acc),
    fc: total > 0 && !counts.miss,
    ap: total > 0 && counts.perfect === total,
    lateBy: timingHint(deltas),
  };
};

// ---------------------------------------------------------------------------
// Saved in the browser

export const BEST_KEY = 'irama.best';
export const OPTIONS_KEY = 'irama.options';
export const DEFAULT_OPTIONS = { speed: 5, offset: 0, difficulty: DEFAULT_DIFFICULTY };

export const cleanOptions = (raw) => {
  const o = raw && typeof raw === 'object' ? raw : {};
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  return {
    speed: clamp(Math.round(num(o.speed, DEFAULT_OPTIONS.speed)), SPEED_MIN, SPEED_MAX),
    offset: clamp(Math.round(num(o.offset, DEFAULT_OPTIONS.offset) / 5) * 5, -OFFSET_LIMIT, OFFSET_LIMIT),
    difficulty: difficultyById(o.difficulty).id,
  };
};

/**
 * Keep a finished run if it beats the best for that song and difficulty:
 * best is { [songId]: { [difficulty]: { score, acc, grade, fc, ap } } }.
 * A full combo or all-perfect, once reached, stays.
 */
export const recordBest = (best, songId, difficulty, run) => {
  const all = best && typeof best === 'object' ? best : {};
  const prev = all[songId]?.[difficulty];
  const better = !prev || run.score > prev.score;
  const entry = better
    ? { score: run.score, acc: run.acc, grade: run.grade, fc: Boolean(run.fc || prev?.fc), ap: Boolean(run.ap || prev?.ap) }
    : { ...prev, fc: Boolean(prev.fc || run.fc), ap: Boolean(prev.ap || run.ap) };
  return { best: { ...all, [songId]: { ...all[songId], [difficulty]: entry } }, isNew: better && Boolean(prev), first: !prev };
};

export const readStored = (key, fallback) => {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null');
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

export const writeStored = (key, value) => {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or storage full: the game still plays.
  }
};

/**
 * The bests are saved sealed: { v: 1, best, check }. A value typed into
 * localStorage by hand (a score, a grade, the cheat for another rhythm game
 * going round) is dropped instead of shown, and of what is left only entries
 * a run can make are kept: score = MAX_SCORE × acc, the grade of that acc, an
 * all-perfect only at full score and with a full combo. That stops casual
 * edits, not someone who reads this file; and as the bests never leave the
 * browser (no leaderboard), a cheat only fools its maker.
 */
const SEAL = 'irama-eli/best/1';
const canonical = (v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`
    : JSON.stringify(v);
// cyrb53: a quick 53-bit string hash, enough to notice an edit
const checksum = (str) => {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
};
const checkOf = (best) => checksum(`${SEAL}:${canonical(best)}`);

/** Only the entries a finished run can make (see above); anything else is left out. */
export const cleanBest = (best) => {
  const out = {};
  if (!best || typeof best !== 'object') return out;
  for (const [songId, byDifficulty] of Object.entries(best)) {
    if (!/^[a-z0-9-]{1,64}$/.test(songId) || !byDifficulty || typeof byDifficulty !== 'object') continue;
    for (const [difficulty, entry] of Object.entries(byDifficulty)) {
      if (!DIFFICULTIES.some((d) => d.id === difficulty) || !entry || typeof entry !== 'object') continue;
      const { score, acc, grade, fc, ap } = entry;
      if (typeof acc !== 'number' || !(acc >= 0 && acc <= 1)) continue;
      if (score !== Math.round(MAX_SCORE * acc) || grade !== gradeOf(acc)) continue;
      if (typeof fc !== 'boolean' || typeof ap !== 'boolean' || (ap && (!fc || score !== MAX_SCORE))) continue;
      out[songId] = { ...out[songId], [difficulty]: { score, acc, grade, fc, ap } };
    }
  }
  return out;
};

export const sealBest = (best) => ({ v: 1, best, check: checkOf(best) });

/** What readStored(BEST_KEY) gave → the bests: {} when the seal doesn't match. Saved before the seal: cleaned. */
export const openBest = (stored) => {
  if (!stored || typeof stored !== 'object') return {};
  if (!('check' in stored)) return cleanBest(stored);
  return stored.v === 1 && stored.check === checkOf(stored.best) ? cleanBest(stored.best) : {};
};
