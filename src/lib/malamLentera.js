/**
 * Malam Lentera logic: the event's phase, its fifteen milestones, the count
 * that freezes at the end, and the lantern numbers this browser lit.
 *
 * Pure apart from the small localStorage pair at the bottom (the same shape
 * as treeCountCache), and free of Firebase, so the tree on /26 and the page
 * can both import it cheaply. Tunables live in src/data/malamLentera.js;
 * every function takes the config as its last argument (default: the real
 * one), so tests can feed their own.
 */

import {
  ELI_JOINED,
  FINAL_COUNT,
  JKT48_DEBUT,
  LANTERN_STEP,
  LENTERA_ENDS,
  LENTERA_LIGHTS_UP,
  LENTERA_STARTS,
  MILESTONES,
  START_COUNT,
} from '../data/malamLentera.js';

/** The data file in numbers: instants in ms, each milestone with its threshold (one step above the last). */
export const buildLentera = ({ starts, lightsUp, ends, startCount, step, finalCount, milestones }) => ({
  startsAt: Date.parse(starts),
  lightsUpAt: Date.parse(lightsUp),
  endsAt: Date.parse(ends),
  startCount,
  step,
  finalCount: Number.isSafeInteger(finalCount) && finalCount >= 0 ? finalCount : null,
  milestones: milestones.map((m, i) => ({
    number: i + 1,
    at: startCount + (i + 1) * step,
    moment: m.moment,
    notBefore: m.notBefore ? Date.parse(m.notBefore) : null,
  })),
});

export const LENTERA = buildLentera({
  starts: LENTERA_STARTS,
  lightsUp: LENTERA_LIGHTS_UP,
  ends: LENTERA_ENDS,
  startCount: START_COUNT,
  step: LANTERN_STEP,
  finalCount: FINAL_COUNT,
  milestones: MILESTONES,
});

/** 'before' | 'running' | 'ended' at `now` (ms). */
export const lenteraPhase = (now, cfg = LENTERA) => {
  if (now < cfg.startsAt) return 'before';
  return now < cfg.endsAt ? 'running' : 'ended';
};

/** The anniversary night has come: the scene is lit, and stays lit. */
export const isLitUp = (now, cfg = LENTERA) => now >= cfg.lightsUpAt;

/** The next instant something changes on its own (phase, light, a waiting milestone), or null. */
export const nextLenteraChange = (now, cfg = LENTERA) => {
  const ahead = [cfg.startsAt, cfg.lightsUpAt, cfg.endsAt, ...cfg.milestones.map((m) => m.notBefore)]
    .filter((t) => Number.isFinite(t) && t > now);
  return ahead.length ? Math.min(...ahead) : null;
};

/** After the end with FINAL_COUNT filled in: the page no longer needs the live count. */
export const isFrozen = (now, cfg = LENTERA) => lenteraPhase(now, cfg) === 'ended' && cfg.finalCount != null;

/**
 * The event's lantern total: the tree's total while it runs, then
 * FINAL_COUNT once that's filled in (the live total until then).
 * null while the live total is still unknown.
 */
export const lanternTotal = (live, now, cfg = LENTERA) => {
  if (isFrozen(now, cfg)) return cfg.finalCount;
  return Number.isSafeInteger(live) && live >= 0 ? live : null;
};

/**
 * Every milestone at `count` and `now`:
 *   lit       count reached, the event has started, and its night (if any) has come
 *   waiting   count reached, but it waits for its night (notBefore)
 *   remaining lanterns still to go (0 once reached), null while the count is unknown
 */
export const milestoneStates = (count, now, cfg = LENTERA) =>
  cfg.milestones.map((m) => {
    const known = Number.isSafeInteger(count);
    const reached = known && count >= m.at && now >= cfg.startsAt;
    const nightOk = m.notBefore == null || now >= m.notBefore;
    return {
      ...m,
      lit: reached && nightOk,
      waiting: reached && !nightOk,
      remaining: known ? Math.max(0, m.at - count) : null,
    };
  });

export const litCount = (states) => states.filter((s) => s.lit).length;

/**
 * The next milestone to light, with `progress` (0–1) from the threshold
 * before it (the start count, for the first), or null when every milestone
 * is lit or waiting.
 */
export const nextMilestone = (states, count, cfg = LENTERA) => {
  if (!Number.isSafeInteger(count)) return null;
  const i = states.findIndex((s) => !s.lit && !s.waiting);
  if (i < 0) return null;
  const next = states[i];
  const from = i > 0 ? states[i - 1].at : next.at - cfg.step;
  const span = Math.max(1, next.at - from);
  return { ...next, progress: Math.min(1, Math.max(0, (count - from) / span)) };
};

/** The milestone a lantern number landed on exactly, or null. */
export const milestoneOpenedBy = (n, cfg = LENTERA) => cfg.milestones.find((m) => m.at === n) ?? null;

/** 28512 → '28.512' */
export const fmtLantern = (n) => Number(n).toLocaleString('id-ID');

/**
 * The line under the number on a card: the moment the lantern opened when
 * it landed on a milestone, else how many lanterns this visitor lit.
 * `titleOf(momentId)` gives a moment's title.
 */
export const lanternCardNote = (n, mineCount, titleOf = () => null, cfg = LENTERA) => {
  const opened = milestoneOpenedBy(n, cfg);
  const title = opened ? titleOf(opened.moment) : null;
  if (title) return `Lentera ini membuka momen ke-${opened.number}: ${title}`;
  if (mineCount > 1) return `Satu dari ${fmtLantern(mineCount)} lentera yang kunyalakan di Pohon untuk Eli`;
  return 'di Pohon untuk Eli, bersama para Helismiley';
};

/** Year `iso` falls in, counted from `fromIso` ('YYYY-MM-DD' both): the first year is 1. */
export const yearOrdinal = (fromIso, iso) => {
  const [fy, fm, fd] = String(fromIso).split('-').map(Number);
  const [y, m, d] = String(iso).split('-').map(Number);
  const beforeAnniversary = m < fm || (m === fm && d < fd);
  return y - fy - (beforeAnniversary ? 1 : 0) + 1;
};

/** Whole years from `fromIso` to `iso`: 15 for JKT48 on 17 Dec 2026. */
export const yearsSince = (fromIso, iso) => yearOrdinal(fromIso, iso) - 1;

/** "Tahun ke-7 JKT48 · tahun ke-1 Eli" for a moment's date. */
export const momentYears = (iso) => ({ jkt48: yearOrdinal(JKT48_DEBUT, iso), eli: yearOrdinal(ELI_JOINED, iso) });

/** The first sentence of `text`, shortened at a word boundary past `max` characters. */
export const firstSentence = (text, max = 180) => {
  const s = String(text || '').trim();
  const match = s.match(/^.+?[.!?](?=\s+["“(]?[A-Z0-9]|$)/);
  let out = match ? match[0] : s;
  if (out.length > max) {
    const cut = out.lastIndexOf(' ', max - 1);
    out = `${out.slice(0, cut > 0 ? cut : max).replace(/[\s,;:]+$/, '')}…`;
  }
  return out;
};

/** Each milestone state paired with its ELI_TIMELINE entry (null if the id is missing). */
export const withMoments = (states, timeline) => {
  const byId = new Map((timeline || []).map((e) => [e.id, e]));
  return states.map((s) => ({ ...s, entry: byId.get(s.moment) ?? null }));
};

const dayFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' });

/** '6 Desember', '17 Desember', and the last day ('19 Desember', since the end is exclusive). */
export const lenteraDates = (cfg = LENTERA) => ({
  starts: dayFmt.format(cfg.startsAt),
  lightsUp: dayFmt.format(cfg.lightsUpAt),
  lastDay: dayFmt.format(cfg.endsAt - 1),
});

const longFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

/** '17 Desember 2011 – 17 Desember 2026': JKT48's debut to the anniversary night. */
export const anniversaryLine = (cfg = LENTERA) =>
  `${longFmt.format(Date.parse(`${JKT48_DEBUT}T12:00:00+07:00`))} – ${longFmt.format(cfg.lightsUpAt)}`;

// ── The lantern numbers this browser lit ────────────────────────────────
// Only the numbers, only on this device: enough for the card, nothing
// about the visitor. Five a day for two weeks is 70, so the cap never bites
// in practice; it just keeps a tampered entry small.

/** The localStorage key, for pages that follow other tabs (storage events). */
export const MY_LANTERNS_KEY = 'armeniaca-lentera';
const MINE_CAP = 100;

const cleanMine = (list) =>
  [...new Set((Array.isArray(list) ? list : []).filter((n) => Number.isSafeInteger(n) && n > 0))]
    .sort((a, b) => a - b)
    .slice(-MINE_CAP);

/** The lantern numbers lit from this browser, ascending; empty when none or storage is blocked. */
export function readMyLanterns() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(MY_LANTERNS_KEY) || 'null');
    return cleanMine(raw?.mine);
  } catch {
    return [];
  }
}

/** Remember one more lantern number; returns the updated list. */
export function addMyLantern(n) {
  const current = readMyLanterns();
  if (!Number.isSafeInteger(n) || n <= 0) return current;
  const next = cleanMine([...current, n]);
  try {
    window.localStorage.setItem(MY_LANTERNS_KEY, JSON.stringify({ mine: next }));
  } catch {
    // Storage full or blocked: this lantern still counts, the card just isn't kept.
  }
  return next;
}
