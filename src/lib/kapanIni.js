/**
 * Kapan Ini? — the daily photo puzzle at /mini-games/kapan-ini.
 *
 * Every WIB day everyone gets the same archive photo, first as a coarse
 * mosaic of the whole frame (never a crop of the face or body). Guess the
 * month and year in up to six tries: each miss says "lebih awal" or "lebih
 * lambat", marks "dekat" within three months, and sharpens the mosaic.
 * After the date round there's an optional bonus: pick the event out of four.
 *
 * Pure logic only (no React, no canvas): which photo a day gets, judging
 * guesses, the mosaic's cell colours, the share line, and the little this
 * browser keeps. The page (src/pages/KapanIni.jsx) draws and wires it.
 *
 * The answers can be worked out from the public JSON, like Wordle's word
 * list once was. With no leaderboard and no prize that's fine; a ranked
 * version would need the server-checked pattern of Pasangkan Momen.
 */

import { hashSeed, makeRng, poolForDay, shuffle } from './memoryGame';
import { dayKeyWIB } from '../utils/calendar';

/** Puzzle #1, a WIB date. Every number after it is one day later. */
export const KAPAN_EPOCH = '2026-12-03';
export const KAPAN_PATH = '/mini-games/kapan-ini';
export const MAX_GUESSES = 6;
/** A miss this many months away or less counts as "dekat". */
export const NEAR_MONTHS = 3;
/** An event (or a day of photos) doesn't come back within this many puzzles. */
export const EVENT_GAP = 30;
/** After every photo has had its turn, a photo rests this many puzzles before it repeats. */
export const PHOTO_REST = 180;
/**
 * Mosaic cells across the frame's short side, one stage per try. The first
 * shows little more than the colours of the stage and costume; the last is
 * close to readable for anyone who was there.
 */
export const MOSAIC_CELLS = [6, 9, 13, 19, 28, 40];
export const BONUS_OPTIONS = 4;
export const KAPAN_KEY = 'armeniaca_kapan_v1';

export const MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ── Days ──────────────────────────────────────────────────────────────

const DAY_MS = 86400000;
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

/** 'YYYY-MM-DD' + n days. UTC arithmetic, so no time zone can shift it. */
export const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** Whole days from a to b (b later → positive). */
export const dayDiff = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);

/** The puzzle number of a WIB date; 0 or less before #1. */
export const puzzleNumber = (wibDate) => dayDiff(KAPAN_EPOCH, wibDate) + 1;

/** The WIB date of puzzle n. */
export const puzzleDate = (n) => addDays(KAPAN_EPOCH, n - 1);

/** Milliseconds until the next puzzle (midnight WIB). */
export const msToNextPuzzle = (now = new Date()) => {
  const today = dayKeyWIB(now);
  return Math.max(0, Date.parse(`${addDays(today, 1)}T00:00:00+07:00`) - now.getTime());
};

// ── Months ────────────────────────────────────────────────────────────
// Guesses and answers are month numbers: year * 12 + month (0-based), so
// "how far off" is a plain subtraction across year boundaries.

/** 'YYYY-MM-DD' → month number. */
export const monthIndex = (iso) => {
  const [y, m] = String(iso).split('-').map(Number);
  return y * 12 + (m - 1);
};

export const monthYear = (mi) => ({ year: Math.floor(mi / 12), month: ((mi % 12) + 12) % 12 });

/** 'Jun 2024', or 'Juni 2024' with long = true. */
export const monthLabel = (mi, long = false) => {
  const { year, month } = monthYear(mi);
  return `${(long ? MONTHS_LONG : MONTHS_SHORT)[month]} ${year}`;
};

// ── Event names ───────────────────────────────────────────────────────
// The pool's `event` is the first line of an @armeniaca15 caption. Most are
// real labels ("071225 || SCTV Awards 2026" → "SCTV Awards 2026"), but about
// a third are captions ("Thank you Bali !!", "Outfit hari ini"). Those make a
// silly bonus question, and their date is usually the day the post went up,
// not the day the photo was taken (a throwback or a weekly recap can be a
// month off), which is the one thing this game must get right. So only
// photos whose event reads like an event take part.

const QUOTES = '"“”\'‘’「」『』';
// Pictographs, flag letters, and the joiners/selectors that glue emoji together.
const EMOJI = /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u{FE0F}|\u{200D}|\u{20E3}/gu;

/** A caption's first line, tidied for display: no emoji, no leftover date code, no stray quotes. */
export const cleanEventName = (raw) => {
  let s = String(raw || '').normalize('NFKC').replace(EMOJI, '').replace(/\s+/g, ' ').trim();
  // A date code the caption parser left in ("12072025 || JKT48 ALL IN TOUR 2025").
  s = s.replace(/^\d{6,8}\s*[|,\-:./]*\s*/, '');
  // Leading punctuation that isn't a quote (".Welcome to…", "— Prambanan…").
  s = s.replace(/^[^\p{L}\p{N}"“”'‘’「『]+/u, '');
  const first = s.charAt(0);
  const last = s.charAt(s.length - 1);
  const quotesIn = (t) => [...t].filter((c) => QUOTES.includes(c)).length;
  if (s.length > 1 && QUOTES.includes(first) && QUOTES.includes(last)) s = s.slice(1, -1);
  else if (QUOTES.includes(first) && quotesIn(s) === 1) s = s.slice(1);
  // Close a title quote the caption left open ("Event “Psychology Project: Team Dream").
  if ((s.match(/“/g) || []).length > (s.match(/”/g) || []).length) s = `${s.replace(/\s+$/, '')}”`;
  return s
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/[\s|,\-:/]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * One key per event for "don't repeat it within EVENT_GAP": lower case,
 * letters and digits only, years dropped, so "Vidio Sports Festival 2026"
 * and "vidio sports festival" (the next day) are the same event.
 */
export const eventKey = (raw) =>
  cleanEventName(raw)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/(^|\D)(?:19|20)\d{2}(?=\D|$)/g, '$1')
    .replace(/[^a-z0-9]+/g, '');

const CAPTION_START = /^(thank|thanks|tft\b|welcome|waiting|can.?t wait|we are|we're|happy|hello|have fun|good morning|safe|arrived|see (you|u)\b|cee u|sampai jumpa|semangat|fighting|outfit|rating|our last|it.?s been|a week|really|dearest|recap|pict\b|alone|glad|siapa|ohayo|first\b|last\b|today\b)/i;
const EVENT_WORD = /(fest|award|konser|concert|tour\b|airport|bandara|bandar udara|meet|greet|show\b|fair\b|cup\b|event|teater|theater|theatre|\bhut\b|matsuri|jazz|anniversary|celebration|activation|party|takeover|reunion|sport|ceremony|final|season|selebrasi|kilau raya|indosiar|rcti|sctv|gtv|mnc|nobar|photocard|pemilu|jilid|\bvs\b|vol\.?\s?\d|(^|\D)(19|20)\d{2}(\D|$))/i;

/**
 * Does this caption line read like an event label? A word games, shows and
 * trips are named with, or a year; and not the start of a caption.
 */
export const looksLikeEvent = (raw) => {
  const s = cleanEventName(raw);
  if ((s.match(/\p{L}/gu) || []).length < 3) return false;
  // Korean or Japanese lines are captions, never the event label.
  if (/[^\p{Script=Latin}\p{N}\p{P}\p{S}\p{Zs}]/u.test(s)) return false;
  if (CAPTION_START.test(s)) return false;
  return EVENT_WORD.test(s);
};

const bigrams = (s) => {
  const t = cleanEventName(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const out = [];
  for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
  return out;
};

/** Dice similarity of two names (0–1), on letter pairs. */
export const nameSimilarity = (a, b) => {
  const x = bigrams(a);
  const y = bigrams(b);
  if (!x.length || !y.length) return x.join() === y.join() ? 1 : 0;
  const counts = new Map();
  for (const g of x) counts.set(g, (counts.get(g) || 0) + 1);
  let common = 0;
  for (const g of y) {
    const n = counts.get(g);
    if (n) {
      common++;
      counts.set(g, n - 1);
    }
  }
  return (2 * common) / (x.length + y.length);
};

/** Two bonus options this alike would confuse more than test ("Gema Fest Makassar" / "GemaFest Samarinda"). */
export const SIMILAR_NAMES = 0.6;

// Two airports, or two meet & greets, look the same as a mosaic whatever
// their names say, so a bonus question never offers two of a kind.
const KINDS = [/airport|bandara|bandar udara/i, /meet\s*(&|and)\s*gre|\bmng\b/i];

/** Would these two names make a confusing pair of bonus options? */
export const tooAlike = (a, b) => nameSimilarity(a, b) >= SIMILAR_NAMES || KINDS.some((k) => k.test(a) && k.test(b));

// ── The photos ────────────────────────────────────────────────────────

/** Photos that can be a puzzle: a real date and an event label. Adds mi (month), key and name. */
export const puzzlePool = (items) =>
  (items || [])
    .filter((p) => p && p.id && isDay(p.date) && looksLikeEvent(p.event))
    .map((p) => ({ ...p, mi: monthIndex(p.date), key: eventKey(p.event), name: cleanEventName(p.event) }));

const pools = new WeakMap();
/** puzzlePool, once per loaded items array. */
const poolOf = (items) => {
  if (!Array.isArray(items)) return [];
  let p = pools.get(items);
  if (!p) {
    p = puzzlePool(items);
    pools.set(items, p);
  }
  return p;
};

/** First and last month a photo can be from: the picker's range. null when there are none. */
export const monthRange = (items) => {
  const pool = poolOf(items);
  if (!pool.length) return null;
  let min = Infinity;
  let max = -Infinity;
  for (const p of pool) {
    if (p.mi < min) min = p.mi;
    if (p.mi > max) max = p.mi;
  }
  return { min, max };
};

// ── Which photo a day gets ────────────────────────────────────────────

export const daySeed = (wibDate) => hashSeed(`kapan-ini:${wibDate}`);

/** A stable random number for `key` on a day: the same on every device. */
const score = (seed, key) => makeRng((seed ^ hashSeed(key)) >>> 0)();

/** The key with the lowest score (ties, which never really happen, go to the smaller key). */
const pickKey = (keys, seed, prefix) => {
  let best = null;
  let bestScore = Infinity;
  for (const k of keys) {
    const s = score(seed, `${prefix}${k}`);
    if (s < bestScore || (s === bestScore && String(k) < String(best))) {
      best = k;
      bestScore = s;
    }
  }
  return best;
};

/**
 * Month first, then an event in it, then a photo of that event. Picking a
 * month first spreads the answers over the whole timeline, where picking a
 * photo would follow the archive (a fifth of it is June 2024) and "Jun 2024"
 * would become everyone's opening guess. Each step scores its options on
 * their own (rendezvous hashing), so adding or removing one photo only
 * changes the days that would have picked it.
 */
const pickPhoto = (cands, seed) => {
  const month = pickKey(new Set(cands.map((p) => p.mi)), seed, 'm:');
  const inMonth = cands.filter((p) => p.mi === month);
  const key = pickKey(new Set(inMonth.map((p) => p.key)), seed, 'e:');
  const inEvent = inMonth.filter((p) => p.key === key);
  const id = pickKey(inEvent.map((p) => p.id), seed, 'p:');
  return inEvent.find((p) => p.id === id);
};

/**
 * Every puzzle from #1 to `untilDate`: [{ number, date, photo }] (photo is
 * null only if the archive is empty). Each day picks from photos added
 * before it (poolForDay), so a new import never changes today's or an old
 * puzzle. Rules, loosest last, each tried only when the stricter one finds
 * nothing:
 *   1. an event that hasn't been a puzzle yet, a photo never used
 *   2. a photo never used, from an event not seen in the last EVENT_GAP puzzles
 *   3. a photo not used in the last PHOTO_REST puzzles, same event rule
 *   4. any photo, same event rule
 *   5. any photo
 * The event rule also keeps out photos from a day already used in the
 * last EVENT_GAP puzzles (two names for one event happen).
 */
export const buildSchedule = (items, untilDate) => {
  const all = poolOf(items);
  const last = isDay(untilDate) ? puzzleNumber(untilDate) : 0;
  const out = [];
  const lastUsed = new Map(); // photo id → puzzle number
  const usedEvents = new Set();
  for (let n = 1; n <= last; n++) {
    const date = puzzleDate(n);
    const pool = poolForDay(all, date);
    const recent = out.slice(-EVENT_GAP).filter((x) => x.photo);
    const recentKeys = new Set(recent.map((x) => x.photo.key));
    const recentDays = new Set(recent.map((x) => x.photo.date));
    const rested = (p) => !recentKeys.has(p.key) && !recentDays.has(p.date);
    const tiers = [
      (p) => rested(p) && !lastUsed.has(p.id) && !usedEvents.has(p.key),
      (p) => rested(p) && !lastUsed.has(p.id),
      (p) => rested(p) && n - lastUsed.get(p.id) > PHOTO_REST,
      rested,
      () => true,
    ];
    let cands = [];
    for (const tier of tiers) {
      cands = pool.filter(tier);
      if (cands.length) break;
    }
    const photo = cands.length ? pickPhoto(cands, daySeed(date)) : null;
    if (photo) {
      lastUsed.set(photo.id, n);
      usedEvents.add(photo.key);
    }
    out.push({ number: n, date, photo });
  }
  return out;
};

/**
 * The bonus question: the photo's event and three others, the ones closest
 * in time to it (the date is known by then, so far-off events would give it
 * away), minus any too alike (tooAlike). → { options, answer }.
 */
export const bonusOptions = (items, entry) => {
  const photo = entry?.photo;
  if (!photo) return { options: [], answer: null };
  const seed = daySeed(entry.date);
  const nearest = new Map(); // event key → { p, gap }
  for (const p of poolForDay(poolOf(items), entry.date)) {
    if (p.key === photo.key) continue;
    const gap = Math.abs(dayDiff(p.date, photo.date));
    const cur = nearest.get(p.key);
    if (!cur || gap < cur.gap || (gap === cur.gap && p.id < cur.p.id)) nearest.set(p.key, { p, gap });
  }
  const order = [...nearest.values()].sort((a, b) => a.gap - b.gap || score(seed, `b:${a.p.key}`) - score(seed, `b:${b.p.key}`));
  const picked = [photo];
  for (const { p } of order) {
    if (picked.length >= BONUS_OPTIONS) break;
    if (picked.some((q) => tooAlike(q.name, p.name))) continue;
    picked.push(p);
  }
  return { options: shuffle(picked.map((p) => p.name), makeRng(seed ^ 0x9e3779b9)), answer: photo.name };
};

// ── Guesses ───────────────────────────────────────────────────────────

/** later: the photo is later than the guess ("lebih lambat"); near: within NEAR_MONTHS. */
export const judgeGuess = (guess, answer) => {
  const diff = answer - guess;
  return { guess, diff, correct: diff === 0, later: diff > 0, near: diff !== 0 && Math.abs(diff) <= NEAR_MONTHS };
};

/**
 * Where a round stands. Guesses after the right one or past MAX_GUESSES are
 * ignored. stage = mosaic stage to show (one sharper per miss).
 */
export const roundOf = (guesses, answer) => {
  const judged = [];
  for (const g of (guesses || []).slice(0, MAX_GUESSES)) {
    const j = judgeGuess(g, answer);
    judged.push(j);
    if (j.correct) break;
  }
  const solved = judged.some((j) => j.correct);
  const misses = judged.filter((j) => !j.correct).length;
  return {
    judged,
    solved,
    over: solved || judged.length >= MAX_GUESSES,
    misses,
    stage: Math.min(misses, MOSAIC_CELLS.length - 1),
    score: solved ? judged.length : null,
  };
};

/**
 * The months still possible after these answers, inside `range`. A far miss
 * also rules out the three months next to it, a near one everything beyond.
 */
export const feasibleRange = (judged, range) => {
  let { min, max } = range;
  for (const j of judged) {
    if (j.correct) return { min: j.guess, max: j.guess };
    if (j.later) {
      min = Math.max(min, j.guess + (j.near ? 1 : NEAR_MONTHS + 1));
      if (j.near) max = Math.min(max, j.guess + NEAR_MONTHS);
    } else {
      max = Math.min(max, j.guess - (j.near ? 1 : NEAR_MONTHS + 1));
      if (j.near) min = Math.max(min, j.guess - NEAR_MONTHS);
    }
  }
  return { min, max };
};

// ── Mosaic ────────────────────────────────────────────────────────────

/** Columns and rows for a mosaic `cells` wide on the short side of a w×h frame (square-ish cells). */
export const mosaicGrid = (w, h, cells) => {
  const size = Math.min(w, h) / cells;
  return { cols: Math.max(1, Math.round(w / size)), rows: Math.max(1, Math.round(h / size)) };
};

const LINEAR = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const toSrgb = (v) => {
  const c = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, c)) * 255);
};

/**
 * The average colour of each cell, cols × rows over the whole w×h frame
 * (rgba = ImageData.data). Averaged in linear light, so a bright stage light
 * stays bright instead of going muddy. → [r, g, b, r, g, b, …] row by row.
 */
export const mosaicColors = (rgba, w, h, cols, rows) => {
  const sums = new Float64Array(cols * rows * 4);
  for (let y = 0; y < h; y++) {
    const row = Math.min(rows - 1, Math.floor((y * rows) / h)) * cols;
    for (let x = 0; x < w; x++) {
      const c = (row + Math.min(cols - 1, Math.floor((x * cols) / w))) * 4;
      const i = (y * w + x) * 4;
      sums[c] += LINEAR[rgba[i]];
      sums[c + 1] += LINEAR[rgba[i + 1]];
      sums[c + 2] += LINEAR[rgba[i + 2]];
      sums[c + 3] += 1;
    }
  }
  const out = new Uint8ClampedArray(cols * rows * 3);
  for (let k = 0; k < cols * rows; k++) {
    const n = sums[k * 4 + 3] || 1;
    out[k * 3] = toSrgb(sums[k * 4] / n);
    out[k * 3 + 1] = toSrgb(sums[k * 4 + 1] / n);
    out[k * 3 + 2] = toSrgb(sums[k * 4 + 2] / n);
  }
  return out;
};

// ── Share ─────────────────────────────────────────────────────────────

/** One mark per guess: ⏪/◀️ the photo is (a bit) earlier, ▶️/⏩ (a bit) later, ✅ right. No answer in it. */
export const shareMark = (j) => {
  if (j.correct) return '✅';
  if (j.later) return j.near ? '▶️' : '⏩';
  return j.near ? '◀️' : '⏪';
};

/** "Kapan Ini? #12 · 3/6 ⭐\n⏪◀️✅\n<url>"; X/6 when not solved, ⭐ for the bonus. */
export const kapanShareText = ({ number, judged, solved, bonus, url }) =>
  `Kapan Ini? #${number} · ${solved ? judged.length : 'X'}/${MAX_GUESSES}${bonus === 'right' ? ' ⭐' : ''}\n${judged.map(shareMark).join('')}\n${url}`;

// ── This browser ──────────────────────────────────────────────────────
// Only what the game needs (key armeniaca_kapan_v1):
//   day:   today's round, so a reload resumes it
//          { date, n, id, guesses: [month…], done, solved, bonus: null | 'right' | 'wrong' | 'skip' }
//   stats: { played, wins, dist: [six counts], streak, best, lastWin, lastPlayed }
// Practice rounds are never written here.

const BONUS_VALUES = [null, 'right', 'wrong', 'skip'];
const emptyStats = () => ({ played: 0, wins: 0, dist: [0, 0, 0, 0, 0, 0], streak: 0, best: 0, lastWin: null, lastPlayed: null });
const count = (v) => Math.max(0, Math.floor(Number(v)) || 0);

const cleanDay = (d) => {
  if (!d || typeof d !== 'object' || !isDay(d.date) || typeof d.id !== 'string') return null;
  const guesses = Array.isArray(d.guesses) ? d.guesses.filter(Number.isInteger).slice(0, MAX_GUESSES) : [];
  return {
    date: d.date,
    n: count(d.n),
    id: d.id,
    guesses,
    done: d.done === true,
    solved: d.solved === true,
    bonus: BONUS_VALUES.includes(d.bonus) ? d.bonus : null,
  };
};

const cleanStats = (s) => {
  const base = emptyStats();
  if (!s || typeof s !== 'object') return base;
  const dist = Array.isArray(s.dist) ? base.dist.map((_, i) => count(s.dist[i])) : base.dist;
  return {
    played: count(s.played),
    wins: count(s.wins),
    dist,
    streak: count(s.streak),
    best: count(s.best),
    lastWin: isDay(s.lastWin) ? s.lastWin : null,
    lastPlayed: isDay(s.lastPlayed) ? s.lastPlayed : null,
  };
};

export const loadKapan = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KAPAN_KEY));
    return { day: cleanDay(v?.day), stats: cleanStats(v?.stats) };
  } catch {
    return { day: null, stats: emptyStats() };
  }
};

const saveKapan = (state) => {
  try {
    localStorage.setItem(KAPAN_KEY, JSON.stringify(state));
  } catch {
    /* private mode: the round still plays, it just isn't remembered */
  }
};

/**
 * Today's round for a schedule entry: the saved one when it's for this
 * date and photo, else a fresh one.
 */
export const kapanDay = (entry) => {
  const saved = loadKapan().day;
  if (saved && saved.date === entry.date && saved.id === entry.photo?.id) return saved;
  return { date: entry.date, n: entry.number, id: entry.photo?.id || '', guesses: [], done: false, solved: false, bonus: null };
};

/** Save a guess or a bonus answer of today's round. */
export const saveKapanDay = (day) => {
  const state = loadKapan();
  saveKapan({ ...state, day: cleanDay(day) });
};

/**
 * Pure: the stats after a finished day. A day counts once (lastPlayed). The
 * streak is consecutive days won; a miss or a skipped day starts it over.
 */
export const addResult = (stats, date, { solved, guesses }) => {
  const s = cleanStats(stats);
  if (s.lastPlayed === date) return s;
  const next = { ...s, dist: [...s.dist], played: s.played + 1, lastPlayed: date };
  if (solved) {
    next.wins += 1;
    next.dist[Math.min(MAX_GUESSES, Math.max(1, guesses)) - 1] += 1;
    next.streak = s.lastWin === addDays(date, -1) ? s.streak + 1 : 1;
    next.best = Math.max(s.best, next.streak);
    next.lastWin = date;
  } else {
    next.streak = 0;
  }
  return next;
};

/** Finish today's round: mark it done and count it in the stats (once). → the new stats. */
export const finishKapanDay = (day, { solved, guesses }) => {
  const state = loadKapan();
  const stats = addResult(state.stats, day.date, { solved, guesses });
  saveKapan({ day: cleanDay({ ...day, done: true, solved }), stats });
  return stats;
};

/** Stats for the result card. streak is 0 when the last win is older than yesterday. */
export const kapanStats = (now = new Date()) => {
  const { stats } = loadKapan();
  const today = dayKeyWIB(now);
  const alive = stats.lastWin === today || stats.lastWin === addDays(today, -1);
  return {
    played: stats.played,
    wins: stats.wins,
    winPct: stats.played ? Math.round((stats.wins / stats.played) * 100) : 0,
    dist: stats.dist,
    streak: alive ? stats.streak : 0,
    best: stats.best,
  };
};

/**
 * For the hub's "Hari ini" (arcadeStatus.todayList's `kapan`):
 * { live, number, done, solved, guesses, max }. live is false before #1.
 */
export const kapanStatus = (now = new Date()) => {
  const today = dayKeyWIB(now);
  const number = puzzleNumber(today);
  const { day } = loadKapan();
  const mine = day && day.date === today ? day : null;
  return {
    live: number >= 1,
    number,
    done: Boolean(mine?.done),
    solved: Boolean(mine?.solved),
    guesses: mine ? mine.guesses.length : 0,
    max: MAX_GUESSES,
  };
};
