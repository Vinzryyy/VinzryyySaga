/**
 * songSorter — pure logic for "Top 10 Lagu Eli" (/mini-games/top-lagu).
 *
 * The year-end layer of idea #4 ("Request Hour Eli") in
 * reports/Ide mini game baru: the visitor picks one of two unit songs Eli
 * performed in theater until their own Top 10 is known, then shares a
 * poster. Songs, never members: ranking members can hurt, ranking songs is
 * the fun. Titles only, no audio and no lyrics.
 *
 * The pool is every distinct `unitSong` in the theater show log
 * (public/data/eli-show-log.json). "2026" is the edition, not a filter:
 * only five of the songs were performed in 2026.
 *
 * No React, no DOM: the page wires this to the UI and draws the poster
 * from posterLayout()'s list of shapes.
 */

import { hashSeed, makeRng, shuffle } from './memoryGame';
import { formatDateId } from './rekap';
import { STORY_H, STORY_W, wrapLines } from './storyCard';

export const TOP_N = 10;
export const EDITION = 2026;
export const TOP_LAGU_PATH = '/mini-games/top-lagu';
export const SHOW_LOG_URL = '/data/eli-show-log.json';
export const STORAGE_KEY = 'armeniaca_top_lagu_v1';

// ── Songs ─────────────────────────────────────────────────────────────

const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;
const clean = (v) => (typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ') : null);
const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);
/** The most frequent key; the first one seen wins a tie. */
const commonest = (map) => {
  let best = null;
  let n = 0;
  for (const [key, count] of map) {
    if (count > n) {
      best = key;
      n = count;
    }
  }
  return best;
};

/**
 * 'Kagami no Naka no Jeanne d'Arc' → 'kagami-no-naka-no-jeanne-darc'. Case
 * and accents don't count, because the log spells one song two ways
 * ('Ame no Pianist' 10×, 'Ame No Pianist' 4×).
 */
export const songId = (title) =>
  String(title || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Every unit song in the show log, most performed first:
 *   { id, title, count, firstDate, lastDate, setlist,
 *     center, duet, solo, editionCount }
 * `title` is the spelling the log uses most; `setlist` the setlist Eli
 * performed it in most. center / duet / solo count shows by `position`
 * ("Center", "Duo", "Duo (1st)", "Solo"). `lineup` is empty for every unit
 * song row and `partner` is mostly the full unit, so neither is used; that
 * also keeps the facts about the song, not about who stood beside Eli.
 */
export function buildSongPool(showLog, edition = EDITION) {
  const shows = Array.isArray(showLog?.shows) ? showLog.shows : [];
  const byId = new Map();
  for (const show of shows) {
    const title = clean(show?.unitSong);
    const id = title && songId(title);
    if (!id) continue;
    let s = byId.get(id);
    if (!s) {
      s = { id, spellings: new Map(), setlists: new Map(), count: 0, first: null, last: null, center: 0, duet: 0, solo: 0, inEdition: 0 };
      byId.set(id, s);
    }
    s.count += 1;
    bump(s.spellings, title);
    const setlist = clean(show.setlist);
    if (setlist) bump(s.setlists, setlist);
    const date = typeof show.date === 'string' && ISO_DATE.test(show.date) ? show.date.slice(0, 10) : null;
    if (date) {
      if (!s.first || date < s.first) s.first = date;
      if (!s.last || date > s.last) s.last = date;
      if (date.startsWith(`${edition}-`)) s.inEdition += 1;
    }
    const pos = (clean(show.position) || '').toLowerCase();
    if (pos.startsWith('center')) s.center += 1;
    else if (pos.startsWith('duo')) s.duet += 1;
    else if (pos.startsWith('solo')) s.solo += 1;
  }
  return [...byId.values()]
    .map((s) => ({
      id: s.id,
      title: commonest(s.spellings),
      count: s.count,
      firstDate: s.first,
      lastDate: s.last,
      setlist: commonest(s.setlists),
      center: s.center,
      duet: s.duet,
      solo: s.solo,
      editionCount: s.inEdition,
    }))
    .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
}

const yearOf = (iso) => (iso ? Number(iso.slice(0, 4)) : null);

/** '2019–2020', '2024', or '' without dates. */
export const songYears = (song) => {
  const a = yearOf(song?.firstDate);
  const b = yearOf(song?.lastDate);
  if (!a) return '';
  return !b || a === b ? String(a) : `${a}–${b}`;
};

/**
 * One line of facts for the result and the poster:
 *   'Dibawakan 74 kali, 2019–2020'
 *   'Dibawakan 52 kali sejak 2020 · 12× center'   (still performed in the edition year)
 *   'Dibawakan 9 kali sepanjang 2024 · solo'
 *   'Dibawakan sekali, 15 Des 2019'
 * The tag after "·" is how Eli stood in it: solo, duet, or how often center.
 */
export const songFact = (song, edition = EDITION) => {
  const first = yearOf(song.firstDate);
  const last = yearOf(song.lastDate);
  let base;
  if (song.count === 1) base = song.firstDate ? `Dibawakan sekali, ${formatDateId(song.firstDate)}` : 'Dibawakan sekali';
  else if (!first) base = `Dibawakan ${song.count} kali`;
  else if (first === last) base = `Dibawakan ${song.count} kali sepanjang ${first}`;
  else if (last >= edition) base = `Dibawakan ${song.count} kali sejak ${first}`;
  else base = `Dibawakan ${song.count} kali, ${first}–${last}`;
  let tag = null;
  if (song.solo > 0 && song.solo === song.count) tag = 'solo';
  else if (song.duet > 0) tag = song.duet === song.count ? 'duet' : `${song.duet}× duet`;
  else if (song.center > 0) tag = `${song.center}× center`;
  return tag ? `${base} · ${tag}` : base;
};

/** Short key of the pool's songs: saved progress only resumes on the same pool. */
export const poolKey = (ids) => hashSeed([...ids].sort().join('|')).toString(36);

// ── The sorter ────────────────────────────────────────────────────────
//
// A knockout tournament over a complete binary tree, the classic way to find
// the top k without ordering the rest (Knuth, TAOCP vol. 3, 5.3.3). The
// bracket asks n − 1 questions and crowns #1; each next place only replays
// the path the last winner left behind, at most ⌈lg n⌉ − 1 questions. It
// stops once k songs are placed, so songs that can't reach the Top 10 are
// never ordered among themselves.
//
// Worst case, worstCase(): n − k + Σ ⌈lg j⌉ over n − k + 1 < j ≤ n questions:
// 48 for 19 songs, 50 for 20. Any full sort needs at least ⌈lg n!⌉ = 57 / 62
// (charasort's merge sort up to 64 / 69). The test re-derives 48 and 50 by
// letting an adversary choose every answer.
//
// "Dua-duanya suka" (a tie) joins the two songs into one entry that moves on
// through the bracket together and is placed at one shared rank (1, 2, 2, 4).
// It never adds questions: a tie is still one answer, and a joined pair
// leaves the bracket with one replay instead of two.
//
// The state is a pure function of (songs, seed, picks), where picks is the
// answer string: 'a' first song, 'b' second, 't' tie. Undo drops the last
// letter; resume replays what localStorage kept. Replaying ~50 answers costs
// nothing next to a render.

/** ⌈log₂ j⌉, exact at powers of two. */
const ceilLog2 = (j) => (j <= 1 ? 0 : 32 - Math.clz32(j - 1));

/** Most questions the sorter can ask for n songs. */
export const worstCase = (n, k = TOP_N) => {
  if (n <= 1) return 0;
  const t = Math.min(k, n);
  let total = n - t;
  for (let j = n - t + 2; j <= n; j += 1) total += ceilLog2(j);
  return total;
};

/** Questions a replay could cost after `leaf` leaves the bracket: ancestors with songs on both sides. */
const pathCost = (leaf, alive) => {
  let cost = 0;
  for (let c = leaf; c > 0; c = (c - 1) >> 1) {
    const sibling = c % 2 ? c + 1 : c - 1;
    if (alive[c] - 1 > 0 && alive[sibling] > 0) cost += 1;
  }
  return cost;
};

/**
 * Where a sort stands after `picks`:
 *   order      song ids in bracket order (leaf j is node n − 1 + j)
 *   answered   picks used; extra letters after the end are ignored
 *   pending    [idA, idB] to ask next, or null when done; each is the
 *              entry's first song, pendingGroups has all its songs
 *   done       true once the Top k is known
 *   ranking    [{ id, rank, tied }], exactly min(k, n) songs, when done
 *   cut        songs tied with the last shown rank that didn't fit
 *   left       at most this many questions to go
 *   total      answered + left; never grows, so `progress` only rises
 * `tiebreak(a, b)` orders songs inside one tie (display only).
 */
export function sorterState(ids, seed, picks = '', { k = TOP_N, tiebreak = null } = {}) {
  const order = shuffle([...new Set(ids)].sort(), makeRng(seed >>> 0));
  const n = order.length;
  const limit = Math.min(k, n);
  const firstLeaf = n - 1;
  const size = Math.max(0, 2 * n - 1);
  const win = new Array(size).fill(null); // each node's winner (any song of its entry), null = empty
  const alive = new Array(size).fill(0); // songs still in each subtree
  const leafOf = new Map();
  order.forEach((id, j) => {
    win[firstLeaf + j] = id;
    alive[firstLeaf + j] = 1;
    leafOf.set(id, firstLeaf + j);
  });
  for (let v = firstLeaf - 1; v >= 0; v -= 1) alive[v] = alive[2 * v + 1] + alive[2 * v + 2];

  // Ties: union-find over songs; members[root] lists the entry's songs.
  const up = new Map(order.map((id) => [id, id]));
  const members = new Map(order.map((id) => [id, [id]]));
  const find = (id) => {
    let r = id;
    while (up.get(r) !== r) r = up.get(r);
    return r;
  };

  const raw = typeof picks === 'string' ? picks : '';
  const bad = raw.search(/[^abt]/);
  const answers = bad === -1 ? raw : raw.slice(0, bad);

  const dirty = new Set(); // nodes to (re)compute, children first
  for (let v = 0; v < firstLeaf; v += 1) dirty.add(v);
  const groups = [];
  let placed = 0;
  let used = 0;
  let pending = null;

  while (placed < limit) {
    if (dirty.size === 0) {
      // The bracket is settled: its winner takes the next place.
      const group = members.get(find(win[0]));
      groups.push(group);
      placed += group.length;
      if (placed >= limit) break;
      for (const id of group) {
        let v = leafOf.get(id);
        win[v] = null;
        alive[v] = 0;
        while (v > 0) {
          v = (v - 1) >> 1;
          alive[v] -= 1;
          dirty.add(v);
        }
      }
      continue;
    }
    const v = Math.max(...dirty);
    const a = win[2 * v + 1];
    const b = win[2 * v + 2];
    if (a == null || b == null || find(a) === find(b)) {
      win[v] = a ?? b; // a bye: no question
      dirty.delete(v);
      continue;
    }
    const ga = find(a);
    const gb = find(b);
    if (used >= answers.length) {
      pending = [ga, gb];
      break;
    }
    const answer = answers[used];
    used += 1;
    if (answer === 't') {
      up.set(gb, ga);
      members.set(ga, [...members.get(ga), ...members.get(gb)]);
      members.delete(gb);
      win[v] = ga;
    } else {
      win[v] = answer === 'a' ? ga : gb;
    }
    dirty.delete(v);
  }

  const done = pending == null;
  let left = 0;
  if (!done) {
    // This round's questions, plus every later place costing at most the
    // dearest replay left in the bracket. Both only shrink as answers come.
    let round = 0;
    for (const v of dirty) if (alive[2 * v + 1] > 0 && alive[2 * v + 2] > 0) round += 1;
    let replay = 0;
    for (const leaf of leafOf.values()) if (alive[leaf]) replay = Math.max(replay, pathCost(leaf, alive));
    // A question is waiting, so at least one is left whatever the bounds say.
    left = Math.max(1, Math.min(round + Math.max(0, limit - placed - 1) * replay, worstCase(n, k) - used));
  }

  let ranking = null;
  const cut = [];
  if (done) {
    ranking = [];
    let rank = 1;
    for (const group of groups) {
      const inOrder = tiebreak ? [...group].sort(tiebreak) : group;
      for (const id of inOrder) {
        if (ranking.length < limit) ranking.push({ id, rank, tied: group.length > 1 });
        else cut.push(id);
      }
      rank += group.length;
    }
  }

  const total = used + left;
  return {
    order,
    answered: used,
    pending,
    pendingGroups: pending ? pending.map((g) => [...members.get(g)]) : null,
    done,
    ranking,
    cut,
    left,
    total,
    progress: done ? 1 : total > 0 ? used / total : 0,
  };
}

/** The ranking with what the page and poster show: { id, rank, tied, title, fact, setlist, inEdition }. */
export const rankingEntries = (state, songsById, edition = EDITION) =>
  (state?.ranking || []).map(({ id, rank, tied }) => {
    const song = songsById.get(id);
    return {
      id,
      rank,
      tied,
      title: song?.title || id,
      fact: song ? songFact(song, edition) : '',
      setlist: song?.setlist || null,
      inEdition: (song?.editionCount || 0) > 0,
    };
  });

/** Text + link for "Bagikan": the top three, and the poster holds the rest. */
export const shareText = (entries, url, edition = EDITION) => {
  const top = entries.slice(0, 3).map((e) => `${e.rank}. ${e.title}`);
  const more = entries.length > 3 ? `…dan ${entries.length - 3} lagu lagi. ` : '';
  return [`Top 10 Lagu Eli versiku · edisi ${edition}`, ...top, `${more}Bikin versimu: ${url}`].join('\n');
};

// ── Saved progress ────────────────────────────────────────────────────
//
// Only what a replay needs: { v, pool, seed, picks }, plus `top` (the #1
// song's title) once a Top 10 is done, for the hub card. Nothing leaves the
// browser.

const MAX_PICKS = 200;

const readRaw = () => {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? 'null');
    if (!v || v.v !== 1 || !Number.isInteger(v.seed) || v.seed < 0 || v.seed > 0xffffffff) return null;
    if (typeof v.picks !== 'string' || v.picks.length > MAX_PICKS || /[^abt]/.test(v.picks)) return null;
    return v;
  } catch {
    return null;
  }
};

/** { seed, picks } saved for this pool, or null. */
export const loadProgress = (pool) => {
  const v = readRaw();
  return v && v.pool === pool ? { seed: v.seed, picks: v.picks } : null;
};

export const saveProgress = ({ pool, seed, picks, top = null }) => {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify({ v: 1, pool, seed, picks, ...(top ? { top: String(top).slice(0, 80) } : {}) }));
  } catch {
    // Private mode or storage full: the sort still works, it just won't resume.
  }
};

export const clearProgress = () => {
  try {
    globalThis.localStorage?.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to clear */
  }
};

/** For the hub card, without loading the show log: { started, done, top }. */
export const readTopLaguStatus = () => {
  const v = readRaw();
  if (!v) return { started: false, done: false, top: null };
  const top = typeof v.top === 'string' && v.top ? v.top : null;
  return { started: true, done: Boolean(top), top };
};

// ── Poster ────────────────────────────────────────────────────────────
//
// The 9:16 poster as a list of shapes, so a test can check that every line
// fits without a real canvas. Same family as lib/storyCard's cards: burgundy
// with a thin gold frame and a cream panel, the page URL and the "Karya
// penggemar" line printed at the foot (stories drop links).

export const POSTER_W = STORY_W;
export const POSTER_H = STORY_H;
export const POSTER_SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
export const POSTER_SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';

const C = {
  burgundy: '#7C2D34',
  burgundyDeep: '#5E1F26',
  cream: '#FDF6E3',
  gold: '#DFAE42',
  goldDeep: '#C8952A',
  ink: '#3D342B',
  muted: '#756A5D',
};

/**
 * Shrink `text` from `size` toward `min` px until it fits `max` px, then cut
 * it with "…" if it still doesn't. `measure(text, font)` is the canvas's
 * measureText width; letter spacing is added on top.
 */
const fitText = (measure, text, { weight, family, size, min, max, spacing = 0 }) => {
  const font = (px) => `${weight} ${px}px ${family}`;
  const width = (t, px) => measure(t, font(px)) + spacing * Math.max(0, [...t].length - 1);
  let px = size;
  while (px > min && width(text, px) > max) px = Math.max(min, px - 2);
  let out = String(text);
  if (width(out, px) > max) {
    while (out.length > 1 && width(`${out}…`, px) > max) out = out.slice(0, -1);
    out = `${out.trimEnd()}…`;
  }
  return { text: out, font: font(px), w: width(out, px) };
};

/**
 * Shapes to paint, in order:
 *   { type: 'bg', from, to }                       vertical gradient
 *   { type: 'frame' | 'panel', x, y, w, h, r, … }  stroked / filled rounded box
 *   { type: 'line', x1, y1, x2, y2, color, width, alpha }
 *   { type: 'text', text, x, y, font, color, align, alpha, spacing, w }
 * `w` is the measured width (with spacing). Up to 10 entries: #1 large,
 * the rest one row each.
 */
export function posterLayout({ entries = [], url = '', asOf = null, poolSize = 0, edition = EDITION }, measure) {
  const W = POSTER_W;
  const H = POSTER_H;
  const ops = [];
  const text = (value, x, y, style, paint) => {
    const f = fitText(measure, value, style);
    ops.push({ type: 'text', text: f.text, font: f.font, w: f.w, x, y, align: 'left', spacing: style.spacing || 0, ...paint });
  };

  ops.push({ type: 'bg', from: C.burgundy, to: C.burgundyDeep });
  ops.push({ type: 'frame', x: 48, y: 48, w: W - 96, h: H - 96, r: 36, color: C.gold, alpha: 0.55, width: 4 });

  text(`ARMENIACA · EDISI ${edition}`, W / 2, 196, { weight: 800, family: POSTER_SANS, size: 34, min: 24, max: 820, spacing: 8 }, { color: C.gold, align: 'center' });
  text('Top 10 Lagu Eli', W / 2, 352, { weight: 900, family: POSTER_SERIF, size: 132, min: 84, max: 860 }, { color: C.cream, align: 'center' });
  text(
    poolSize ? `versiku · dari ${poolSize} lagu unit Eli di teater` : 'versiku',
    W / 2,
    430,
    { weight: 600, family: POSTER_SANS, size: 36, min: 26, max: 820 },
    { color: C.cream, alpha: 0.85, align: 'center' },
  );

  ops.push({ type: 'panel', x: 100, y: 490, w: W - 200, h: 1160, r: 48, color: C.cream });
  const [first, ...rest] = entries;
  if (first) {
    text(String(first.rank), 150, 714, { weight: 900, family: POSTER_SERIF, size: 176, min: 110, max: 136 }, { color: C.burgundy });
    // A long #1 title takes two lines rather than shrinking to a whisper.
    const big = { weight: 900, family: POSTER_SERIF, size: 60, min: 40, max: 632 };
    const ctx = { measureText: (t) => ({ width: measure(t, `900 48px ${POSTER_SERIF}`) }) };
    const wrapped = measure(first.title, `900 52px ${POSTER_SERIF}`) > big.max ? wrapLines(ctx, first.title, big.max) : [first.title];
    // Never drop words: a third line joins the second, which then shrinks or ends in "…".
    const lines = wrapped.length > 2 ? [wrapped[0], wrapped.slice(1).join(' ')] : wrapped;
    if (lines.length === 2) {
      text(lines[0], 300, 600, { ...big, size: 48 }, { color: C.ink });
      text(lines[1], 300, 652, { ...big, size: 48 }, { color: C.ink });
    } else {
      text(first.title, 300, 644, big, { color: C.ink });
    }
    text(first.fact, 300, 696, { weight: 600, family: POSTER_SANS, size: 28, min: 20, max: 632 }, { color: C.muted });
    if (first.setlist) {
      text(`SETLIST ${first.setlist.toUpperCase()}`, 300, 738, { weight: 800, family: POSTER_SANS, size: 21, min: 16, max: 632, spacing: 3 }, { color: C.burgundy });
    }
  }
  ops.push({ type: 'line', x1: 148, y1: 786, x2: W - 148, y2: 786, color: C.goldDeep, alpha: 0.7, width: 3 });

  const top0 = 806;
  const rowH = 86;
  const rows = rest.slice(0, TOP_N - 1);
  rows.forEach((e, i) => {
    const t = top0 + i * rowH;
    text(String(e.rank), 226, t + 52, { weight: 900, family: POSTER_SERIF, size: 50, min: 34, max: 76 }, { color: C.burgundy, align: 'right' });
    text(e.title, 250, t + 42, { weight: 800, family: POSTER_SERIF, size: 38, min: 26, max: 682 }, { color: C.ink });
    text(e.fact, 250, t + 72, { weight: 600, family: POSTER_SANS, size: 22, min: 16, max: 682 }, { color: C.muted });
    if (i < rows.length - 1) ops.push({ type: 'line', x1: 250, y1: t + rowH - 1, x2: W - 148, y2: t + rowH - 1, color: C.ink, alpha: 0.1, width: 2 });
  });

  const asOfLabel = asOf ? formatDateId(asOf) : null;
  text(
    asOfLabel ? `Fakta dari show log teater Armeniaca, per ${asOfLabel}` : 'Fakta dari show log teater Armeniaca',
    W / 2,
    1620,
    { weight: 600, family: POSTER_SANS, size: 20, min: 15, max: 780 },
    { color: C.muted, align: 'center' },
  );

  text(String(url).replace(/^https?:\/\//, ''), W / 2, 1748, { weight: 800, family: POSTER_SANS, size: 42, min: 26, max: 860 }, { color: C.cream, align: 'center' });
  text('Karya penggemar · bukan resmi JKT48', W / 2, 1806, { weight: 600, family: POSTER_SANS, size: 30, min: 22, max: 860 }, { color: C.cream, alpha: 0.7, align: 'center' });

  return { width: W, height: H, ops };
}
