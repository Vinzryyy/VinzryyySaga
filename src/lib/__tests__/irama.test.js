import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, it } from 'vitest';
import { IRAMA_IN_HUB, IRAMA_SONGS, PREVIEW_HOST } from '../../data/irama';
import { LEMARI_SETS } from '../../data/lemari';
import { PAGES } from '../pageMeta';
import {
  DIFFICULTIES,
  HOLD_GRACE_MS,
  LANES,
  MAX_SCORE,
  WINDOWS,
  analyse,
  approachMs,
  cleanOptions,
  fft,
  findBeat,
  judge,
  judgeRelease,
  judgementCount,
  makeChart,
  openBest,
  playableSpan,
  recordBest,
  sealBest,
  seededRandom,
  summarise,
  sustainedNotes,
  timingHint,
} from '../irama';

const SR = 22050;

/** Deterministic noise, so the test audio is the same every run. */
const noise = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s / 2 ** 32) * 2 - 1;
  };
};

/**
 * A synthetic song: a kick on every beat (louder on the downbeat), a hi-hat
 * on every off-beat and a quiet pad. Returns the samples and the kick times.
 */
function song({ bpm, offsetMs, seconds = 30, hats = true, sr = SR }) {
  const out = new Float32Array(Math.round(sr * seconds));
  const rnd = noise(7);
  const period = 60000 / bpm;
  const kicks = [];
  let last = 0;
  const add = (tMs, amp, type) => {
    const start = Math.round((tMs / 1000) * sr);
    for (let i = 0; i < sr * 0.12 && start + i < out.length; i++) {
      const t = i / sr;
      let v;
      if (type === 'kick') v = Math.sin(2 * Math.PI * (60 + 90 * Math.exp(-t * 30)) * t) * Math.exp(-t * 18);
      else {
        const x = rnd();
        v = (x - last) * 0.5 * Math.exp(-t * 60);
        last = x;
      }
      out[start + i] += amp * v;
    }
  };
  for (let k = 0; offsetMs + k * period < seconds * 1000 - 200; k++) {
    const t = offsetMs + k * period;
    kicks.push(t);
    add(t, k % 4 === 0 ? 0.8 : 0.55, 'kick');
    if (hats) add(t + period / 2, 0.3, 'hat');
  }
  for (let i = 0; i < out.length; i++) out[i] += 0.03 * Math.sin((2 * Math.PI * 220 * i) / sr);
  return { samples: out, kicks, period };
}

/**
 * The same drums with a voice singing over them: a harmonic tone with an
 * attack and a release on every syllable, vibrato on the long notes. A
 * two-bar phrase repeats, [beat, length in beats, semitones above A4]: up
 * and down in steps of two at most (four lanes can follow that), one
 * syllable on a sixteenth, a long note ending each bar, and fewer notes a
 * second than Normal allows.
 */
const PHRASE = [
  [0, 0.4, 0],
  [0.5, 0.4, 4],
  [1, 0.4, 7],
  [1.75, 0.4, 4],
  [2.5, 1.5, 0],
  [4, 0.4, 5],
  [4.5, 0.4, 9],
  [5, 0.4, 4],
  [6, 1.5, 7],
];
function sungSong({ bpm = 120, offsetMs = 400, seconds = 30, sr = SR } = {}) {
  const drums = song({ bpm, offsetMs, seconds, sr });
  const out = drums.samples;
  const period = 60000 / bpm;
  const notes = [];
  for (let bar = 0; offsetMs + (bar + 8) * period < seconds * 1000 - 300; bar += 8) {
    for (const [at, len, semi] of PHRASE) notes.push({ t: offsetMs + (bar + at) * period, dur: len * period, semi });
  }
  for (const note of notes) {
    const start = Math.round((note.t / 1000) * sr);
    const length = Math.round((note.dur / 1000) * sr);
    let phase = 0;
    for (let i = 0; i < length && start + i < out.length; i++) {
      const t = i / sr;
      const envelope = Math.min(1, t / 0.02) * Math.min(1, (length - i) / sr / 0.03);
      const vibrato = note.dur >= period ? 0.3 * Math.sin(2 * Math.PI * 5.5 * t) : 0;
      phase += (2 * Math.PI * 440 * 2 ** ((note.semi + vibrato) / 12)) / sr;
      let v = 0;
      for (let h = 1; h <= 8; h++) v += Math.sin(h * phase) / h;
      out[start + i] += 0.12 * envelope * v;
    }
  }
  return { samples: out, notes, period };
}

const nearest = (times, t) => times.reduce((m, x) => Math.min(m, Math.abs(x - t)), Infinity);

describe('fft', () => {
  it('finds a sine in its own bin', () => {
    const n = 256;
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = Math.sin((2 * Math.PI * 12 * i) / n);
    fft(re, im);
    const mags = Array.from({ length: n / 2 }, (_, k) => Math.hypot(re[k], im[k]));
    expect(mags.indexOf(Math.max(...mags))).toBe(12);
    expect(mags[12]).toBeCloseTo(n / 2, 6);
  });
});

describe('analyse', () => {
  it('times onsets within a few ms of the hits, at any sample rate', () => {
    for (const sr of [22050, 44100, 48000]) {
      const { samples, kicks } = song({ bpm: 120, offsetMs: 333, seconds: 8, hats: false, sr });
      const a = analyse(samples, sr);
      expect(a.hopMs).toBeCloseTo(10, 0);
      const errors = kicks.slice(1, -1).map((k) => {
        let best = -1;
        let at = 0;
        for (let f = 0; f < a.curve.length; f++) {
          const t = a.startMs + f * a.hopMs;
          if (Math.abs(t - k) <= 60 && a.curve[f] > best) {
            best = a.curve[f];
            at = t;
          }
        }
        return at - k;
      });
      const mean = errors.reduce((s, e) => s + e, 0) / errors.length;
      expect(Math.abs(mean), `mean error at ${sr} Hz`).toBeLessThan(4);
      expect(Math.max(...errors.map(Math.abs)), `worst error at ${sr} Hz`).toBeLessThanOrEqual(8);
    }
  });

  it('gives silence no onsets', () => {
    const a = analyse(new Float32Array(SR * 5), SR);
    expect(Math.max(...a.curve)).toBe(0);
  });
});

describe('findBeat', () => {
  it.each([
    [128, 370],
    [172, 50],
    [100, 610],
    [150, 233],
  ])('finds %i BPM and lands on the kicks, not the hi-hats', (bpm, offsetMs) => {
    const { samples, kicks } = song({ bpm, offsetMs });
    const beat = findBeat(analyse(samples, SR));
    expect(beat.bpm).toBeCloseTo(bpm, 0);
    for (const k of kicks.filter((t) => t > 1000 && t < 28000)) {
      const j = Math.round((k - beat.phaseMs) / beat.periodMs);
      expect(Math.abs(k - (beat.phaseMs + j * beat.periodMs))).toBeLessThan(6);
    }
  });

  it('folds a slow song into 90–180 BPM, on a grid that still holds every beat', () => {
    const { samples, kicks } = song({ bpm: 80, offsetMs: 120 });
    const beat = findBeat(analyse(samples, SR));
    expect(beat.bpm).toBeCloseTo(160, 0);
    for (const k of kicks.filter((t) => t > 1000 && t < 28000)) {
      const j = Math.round((k - beat.phaseMs) / beat.periodMs);
      expect(Math.abs(k - (beat.phaseMs + j * beat.periodMs))).toBeLessThan(6);
    }
  });
});

describe('makeChart', () => {
  const { samples, kicks, period } = song({ bpm: 128, offsetMs: 370 });
  const a = analyse(samples, SR);
  const beat = findBeat(a);
  const hits = [...kicks, ...kicks.map((k) => k + period / 2)];
  const charts = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, makeChart(a, beat, d.id, 'song-a')]));

  it('puts every note on a sound in the song', () => {
    for (const [id, chart] of Object.entries(charts)) {
      expect(chart.notes.length, id).toBeGreaterThan(20);
      for (const n of chart.notes) expect(nearest(hits, n.t), `${id} @${n.t}`).toBeLessThanOrEqual(6);
    }
  });

  it('keeps Mudah on the beat', () => {
    for (const n of charts.mudah.notes) expect(nearest(kicks, n.t)).toBeLessThanOrEqual(6);
  });

  it('gets busier with each difficulty, within its own spacing', () => {
    expect(charts.mudah.notes.length).toBeLessThan(charts.normal.notes.length);
    expect(charts.normal.notes.length).toBeLessThan(charts.sulit.notes.length);
    for (const d of DIFFICULTIES) {
      const times = [...new Set(charts[d.id].notes.map((n) => n.t))];
      for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1], d.id).toBeGreaterThanOrEqual(d.minGapMs - 1);
    }
  });

  it('stays clear of the fade-in and fade-out', () => {
    for (const chart of Object.values(charts)) {
      expect(chart.notes[0].t).toBeGreaterThanOrEqual(700);
      for (const n of chart.notes) expect(n.t + n.dur).toBeLessThanOrEqual(a.durationMs - 1600);
    }
  });

  it('uses all four lanes and never puts a note inside a hold', () => {
    for (const [id, chart] of Object.entries(charts)) {
      const lanes = new Set(chart.notes.map((n) => n.lane));
      expect([...lanes].every((l) => Number.isInteger(l) && l >= 0 && l < LANES), id).toBe(true);
      expect(lanes.size, id).toBe(LANES);
      for (const hold of chart.notes.filter((n) => n.dur > 0)) {
        const inside = chart.notes.filter((n) => n !== hold && n.lane === hold.lane && n.t >= hold.t && n.t <= hold.t + hold.dur);
        expect(inside, `${id} hold @${hold.t}`).toEqual([]);
      }
    }
  });

  it('never repeats a lane right away when notes come quickly, nor three times in a row', () => {
    for (const d of DIFFICULTIES) {
      const groups = [];
      for (const n of charts[d.id].notes) {
        if (groups.length && groups.at(-1).t === n.t) groups.at(-1).lanes.push(n.lane);
        else groups.push({ t: n.t, lanes: [n.lane] });
      }
      for (let i = 1; i < groups.length; i++) {
        const shared = groups[i].lanes.filter((l) => groups[i - 1].lanes.includes(l));
        if (groups[i].t - groups[i - 1].t < d.sameLaneGapMs) expect(shared, `${d.id} @${groups[i].t}`).toEqual([]);
        if (i >= 2) {
          const thrice = shared.filter((l) => groups[i - 2].lanes.includes(l));
          expect(thrice, `${d.id} @${groups[i].t}`).toEqual([]);
        }
      }
    }
  });

  it('counts a hold as two judgements', () => {
    for (const chart of Object.values(charts)) expect(chart.total).toBe(judgementCount(chart.notes));
    expect(judgementCount([{ t: 0, lane: 0, dur: 0 }, { t: 500, lane: 1, dur: 800 }])).toBe(3);
  });

  it('holds only what is sung long (drums alone get none), and gives Sulit chords', () => {
    const sparse = song({ bpm: 90, offsetMs: 200, hats: false });
    const sa = analyse(sparse.samples, SR);
    for (const d of DIFFICULTIES) expect(makeChart(sa, findBeat(sa), d.id, 'x').notes.filter((n) => n.dur > 0), d.id).toEqual([]);
    const times = charts.sulit.notes.map((n) => n.t);
    expect(times.length).toBeGreaterThan(new Set(times).size);
  });

  it('is the same every time for the same song, and only the lanes change with the seed', () => {
    expect(makeChart(a, beat, 'normal', 'song-a')).toEqual(charts.normal);
    const other = makeChart(a, beat, 'normal', 'song-b');
    expect(other.notes.map((n) => n.t)).toEqual(charts.normal.notes.map((n) => n.t));
    expect(other.notes.map((n) => n.lane)).not.toEqual(charts.normal.notes.map((n) => n.lane));
  });

  it('gives the same chart for a louder or quieter copy of the song', () => {
    // Browsers decode the same file at a hair's different gain between visits.
    for (const gain of [1.0005, 0.5, 2]) {
      const scaled = samples.map((v) => v * gain);
      const sa = analyse(scaled, SR);
      expect(makeChart(sa, findBeat(sa), 'sulit', 'song-a'), `gain ${gain}`).toEqual(charts.sulit);
    }
  });

  it('makes no notes from silence', () => {
    const silent = analyse(new Float32Array(SR * 30), SR);
    expect(makeChart(silent, findBeat(silent), 'sulit', 'x').notes).toEqual([]);
  });
});

describe('makeChart follows the singing', () => {
  const sung = sungSong();
  const a = analyse(sung.samples, SR);
  const beat = findBeat(a);
  const span = playableSpan(a);
  const P = sung.period;
  const inside = sung.notes.filter((n) => n.t >= span.from + 50 && n.t + n.dur <= span.to - 50);
  const longNotes = inside.filter((n) => n.dur >= P);
  const charts = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, makeChart(a, beat, d.id, 'sung')]));

  it('finds the long notes, and only those', () => {
    const found = sustainedNotes(a, 0.75 * P).filter((l) => l.t >= span.from && l.end <= span.to);
    for (const n of longNotes) {
      const match = found.find((l) => Math.abs(l.t - n.t) <= 30);
      expect(match, `long note @${n.t}`).toBeTruthy();
      expect(Math.abs(match.end - (n.t + n.dur)), `end of @${n.t}`).toBeLessThanOrEqual(60);
    }
    expect(found.length).toBe(longNotes.length);
  });

  it('puts a note on every syllable that fits Normal, on the beat grid', () => {
    const notes = charts.normal.notes;
    const hit = inside.filter((n) => nearest(notes.map((x) => x.t), n.t) <= 6);
    expect(hit.length / inside.length).toBeGreaterThanOrEqual(0.9);
    // The syllable on a sixteenth is followed too.
    const sixteenths = inside.filter((n) => Math.abs(((n.t - sung.notes[0].t) / P) % 1 - 0.75) < 0.01);
    expect(sixteenths.length).toBeGreaterThan(0);
    for (const n of sixteenths) expect(nearest(notes.map((x) => x.t), n.t), `@${n.t}`).toBeLessThanOrEqual(6);
  });

  it('keeps Mudah on beats and eighths', () => {
    const eighth = beat.periodMs / 2;
    for (const n of charts.mudah.notes) {
      const steps = (n.t - beat.phaseMs) / eighth;
      expect(Math.abs(steps - Math.round(steps)) * eighth, `@${n.t}`).toBeLessThanOrEqual(1);
    }
  });

  it('holds the long notes, and nothing else', () => {
    for (const d of DIFFICULTIES) {
      const holds = charts[d.id].notes.filter((n) => n.dur > 0);
      for (const n of longNotes) {
        const hold = holds.find((h) => Math.abs(h.t - n.t) <= 6);
        expect(hold, `${d.id}: long note @${n.t}`).toBeTruthy();
        expect(hold.dur, `${d.id} @${n.t}`).toBeGreaterThanOrEqual(P / 2);
        expect(hold.t + hold.dur, `${d.id} @${n.t}`).toBeLessThanOrEqual(n.t + n.dur + 1);
      }
      for (const h of holds) expect(nearest(longNotes.map((n) => n.t), h.t), `${d.id} hold @${h.t}`).toBeLessThanOrEqual(6);
    }
  });

  it('plays nothing else during a hold on Mudah and Normal', () => {
    for (const id of ['mudah', 'normal']) {
      const notes = charts[id].notes;
      for (const h of notes.filter((n) => n.dur > 0)) {
        expect(notes.filter((n) => n.t > h.t && n.t < h.t + h.dur), `${id} hold @${h.t}`).toEqual([]);
      }
    }
  });

  it('moves the lane up when the melody goes up, and down when it goes down', () => {
    for (const id of ['mudah', 'normal']) {
      const notes = charts[id].notes;
      let agree = 0;
      let steps = 0;
      for (let i = 1; i < notes.length; i++) {
        const [p, n] = [notes[i - 1], notes[i]];
        const sp = sung.notes.find((x) => Math.abs(x.t - p.t) <= 6);
        const sn = sung.notes.find((x) => Math.abs(x.t - n.t) <= 6);
        if (!sp || !sn || Math.abs(sn.semi - sp.semi) < 2 || n.t - p.t > 1500) continue;
        steps++;
        if (Math.sign(n.lane - p.lane) === Math.sign(sn.semi - sp.semi)) agree++;
      }
      expect(steps, id).toBeGreaterThan(10);
      expect(agree / steps, id).toBeGreaterThanOrEqual(0.8);
    }
  });

  it('is the same for a louder or quieter copy', () => {
    for (const gain of [1.0005, 0.5]) {
      const sa = analyse(sung.samples.map((v) => v * gain), SR);
      expect(makeChart(sa, findBeat(sa), 'normal', 'sung'), `gain ${gain}`).toEqual(charts.normal);
    }
  });
});

describe('judging', () => {
  it('maps timing to judgements on both sides of the note', () => {
    expect(judge(0)).toBe('perfect');
    expect(judge(-WINDOWS.perfect)).toBe('perfect');
    expect(judge(WINDOWS.perfect + 1)).toBe('great');
    expect(judge(-WINDOWS.great)).toBe('great');
    expect(judge(WINDOWS.good)).toBe('good');
    expect(judge(-WINDOWS.good)).toBe('good');
    expect(judge(WINDOWS.good + 1)).toBe('miss');
    expect(judge(WINDOWS.miss)).toBe('miss');
    expect(judge(WINDOWS.miss + 1)).toBeNull();
  });

  it('ignores a press earlier than Lumayan instead of spending the note', () => {
    expect(judge(-(WINDOWS.good + 1))).toBeNull();
    expect(judge(-WINDOWS.miss)).toBeNull();
    expect(judge(-(WINDOWS.miss + 1))).toBeNull();
  });

  it('counts a hold let go just before its end as held', () => {
    const note = { t: 1000, dur: 1000 };
    expect(judgeRelease(note, 2000 - HOLD_GRACE_MS)).toBe('perfect');
    expect(judgeRelease(note, 2000 - HOLD_GRACE_MS - 1)).toBe('miss');
  });

  it('scores 1,000,000 for all perfect and grades by accuracy', () => {
    const all = summarise({ counts: { perfect: 10 }, total: 10, maxCombo: 10 });
    expect(all).toMatchObject({ score: MAX_SCORE, grade: 'S', fc: true, ap: true });
    const mixed = summarise({ counts: { perfect: 6, great: 2, good: 1, miss: 1 }, total: 10, maxCombo: 7 });
    expect(mixed.acc).toBeCloseTo(0.78, 6);
    expect(mixed).toMatchObject({ score: 780000, grade: 'C', fc: false, ap: false });
    expect(summarise({ counts: { perfect: 9, great: 1 }, total: 10, maxCombo: 10 })).toMatchObject({ grade: 'S', fc: true, ap: false });
    expect(summarise({ counts: {}, total: 0, maxCombo: 0 })).toMatchObject({ score: 0, fc: false });
  });

  it('suggests a timing shift only when the hits are clearly off', () => {
    expect(timingHint(Array(20).fill(42))).toBe(40);
    expect(timingHint(Array(20).fill(-33))).toBe(-35);
    expect(timingHint(Array(20).fill(12))).toBe(0);
    expect(timingHint(Array(5).fill(90))).toBe(0);
  });
});

describe('saved in the browser', () => {
  it('keeps the better run, and a full combo once reached', () => {
    const first = recordBest({}, 'song-a', 'normal', { score: 800000, acc: 0.8, grade: 'B', fc: true, ap: false });
    expect(first).toMatchObject({ first: true, isNew: false });
    const worse = recordBest(first.best, 'song-a', 'normal', { score: 700000, acc: 0.7, grade: 'C', fc: false, ap: false });
    expect(worse.isNew).toBe(false);
    expect(worse.best['song-a'].normal).toMatchObject({ score: 800000, fc: true });
    const better = recordBest(worse.best, 'song-a', 'normal', { score: 900000, acc: 0.9, grade: 'A', fc: false, ap: false });
    expect(better.isNew).toBe(true);
    expect(better.best['song-a'].normal).toMatchObject({ score: 900000, grade: 'A', fc: true });
    expect(recordBest(better.best, 'song-a', 'sulit', { score: 1, acc: 0, grade: 'D' }).best['song-a'].normal.score).toBe(900000);
  });

  it('seals the bests, so a score typed into localStorage is dropped', () => {
    const run = summarise({ counts: { perfect: 90, great: 8, good: 2 }, total: 100, maxCombo: 100 });
    const { best } = recordBest({}, 'ntmu-isshou', 'normal', run);
    const stored = JSON.parse(JSON.stringify(sealBest(best)));
    expect(openBest(stored)).toEqual(best);
    const edited = JSON.parse(JSON.stringify(stored));
    edited.best['ntmu-isshou'].normal = { score: MAX_SCORE, acc: 1, grade: 'S', fc: true, ap: true };
    expect(openBest(edited)).toEqual({});
    expect(openBest({ ...stored, check: 'x' })).toEqual({});
    expect(openBest(null)).toEqual({});
  });

  it('keeps only bests a run can make, also from before the seal', () => {
    const ok = { score: 953000, acc: 0.953, grade: 'S', fc: false, ap: false };
    expect(openBest({ 'ntmu-isshou': { normal: ok } })).toEqual({ 'ntmu-isshou': { normal: ok } });
    expect(openBest({ 'ntmu-isshou': { normal: { ...ok, score: 853000 } } })).toEqual({});   // score not from its accuracy
    expect(openBest({ 'ntmu-isshou': { normal: { ...ok, grade: 'D' } } })).toEqual({});
    expect(openBest({ 'ntmu-isshou': { normal: { ...ok, ap: true, fc: true } } })).toEqual({});   // all-perfect below full score
    expect(openBest({ 'ntmu-isshou': { expert: ok } })).toEqual({});
    const polluted = openBest(JSON.parse('{"__proto__": {"normal": {}}}'));
    expect(polluted).toEqual({});
    expect({}.normal).toBeUndefined();
  });

  it('cleans settings from storage', () => {
    expect(cleanOptions(null)).toEqual({ speed: 5, offset: 0, difficulty: 'normal' });
    expect(cleanOptions({ speed: 99, offset: -1000, difficulty: 'nope' })).toEqual({ speed: 10, offset: -250, difficulty: 'normal' });
    expect(cleanOptions({ speed: 3.4, offset: 42, difficulty: 'sulit' })).toEqual({ speed: 3, offset: 40, difficulty: 'sulit' });
  });

  it('turns speed into fall time, faster for higher speeds', () => {
    expect(approachMs(1)).toBeGreaterThan(approachMs(5));
    expect(approachMs(5)).toBeGreaterThan(approachMs(10));
    expect(approachMs(10)).toBeGreaterThanOrEqual(600);
  });

  it('lays out the same lanes for the same seed', () => {
    const a = seededRandom('x');
    const b = seededRandom('x');
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('Irama Eli data', () => {
  it('plays every Set Panggung that has an Apple preview, with its credit', () => {
    expect(IRAMA_SONGS.length).toBe(LEMARI_SETS.filter((s) => s.listen?.preview).length);
    expect(IRAMA_SONGS.length).toBeGreaterThan(0);
    expect(new Set(IRAMA_SONGS.map((s) => s.id)).size).toBe(IRAMA_SONGS.length);
    for (const s of IRAMA_SONGS) {
      expect(s.preview.startsWith(`${PREVIEW_HOST}/`), s.id).toBe(true);
      expect(s.link, s.id).toMatch(/^https:\/\/music\.apple\.com\//);
      expect(s.album && s.year && s.title, s.id).toBeTruthy();
    }
  });

  it('may fetch the previews on the live site (vercel.json connect-src)', () => {
    const vercel = JSON.parse(readFileSync(resolve(cwd(), 'vercel.json'), 'utf8'));
    const csp = vercel.headers.flatMap((h) => h.headers).find((h) => h.key === 'Content-Security-Policy').value;
    const connect = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('connect-src'));
    expect(connect.split(/\s+/)).toContain(PREVIEW_HOST);
  });

  it('the hub card, search engines and the sitemap agree on whether the game is listed', () => {
    expect(Boolean(PAGES.irama.noindex), 'PAGES.irama.noindex').toBe(!IRAMA_IN_HUB);
    const inSitemap = readFileSync(resolve(cwd(), 'public/sitemap.xml'), 'utf8').includes('/mini-games/irama');
    expect(inSitemap, 'public/sitemap.xml').toBe(IRAMA_IN_HUB);
  });
});
