/**
 * Omikuji Lembayung — the draw, the storage and the share text. Pure
 * apart from localStorage, so it's easy to test.
 *
 * One slip per visitor per WIB day. Each visitor walks the 100 numbered
 * slips in their own shuffled order (seeded by a random id kept in this
 * browser), so the Buku Omikuji fills up in 100 days without repeats.
 * The day after a 末吉 is never another 末吉 (Animal Crossing's "the day
 * after a bad fortune is good"): it's built into that order, so the
 * promise needs no stored history.
 *
 * Every day also has one superstition (data/omikujiOmens.js), the same for
 * everyone. The rank of the visitor's paper decides how it ends, and its
 * ceramic figure then moves to their shelf: thirty figures in thirty days.
 *
 * Clearing the browser gives a new draw; preventing that would need
 * fingerprinting, and this is a free toy with no prizes.
 *
 * Stored (key armeniaca_omikuji_v1):
 *   { id, days: { 'YYYY-MM-DD': { no, action: null|'tied'|'kept' } },
 *     book: [no…], facts: [itemId…], tied: n,
 *     omens: { [omenId]: { [end 0-2]: 'YYYY-MM-DD', the first time } } }
 */

import {
  BADGES, EDITIONS, FIRST_OF_YEAR, ITEMS, ITEM_SPECIAL, LINES, LIVE_HOURS, OMIKUJI_LAUNCH, PANTUN, PANTUN_SPECIAL,
  RARE_SONG_MAX, SLIPS, SONGS, TIERS,
} from '../data/omikuji';
import { OMENS, OMEN_DAYS, SAYERS } from '../data/omikujiOmens';
import { hashSeed, makeRng } from './memoryGame';
import { getJakartaDate } from './petikanStorage';

const KEY = 'armeniaca_omikuji_v1';
const DAY_MS = 86400000;
const BY_NO = new Map(SLIPS.map((s) => [s.no, s]));
const KEEP_DAYS = 120;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isLive = (wibDate) => wibDate >= OMIKUJI_LAUNCH;

/** Whole days from the launch to `wibDate` (can be negative before launch). */
export const dayIndex = (wibDate) =>
  Math.round((Date.parse(`${wibDate}T00:00:00Z`) - Date.parse(`${OMIKUJI_LAUNCH}T00:00:00Z`)) / DAY_MS);

/** "Omikuji Lembayung #1" is the launch day, like a daily puzzle number. */
export const dayNumber = (wibDate) => dayIndex(wibDate) + 1;

const addDays = (wibDate, n) => new Date(Date.parse(`${wibDate}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** The dated edition running on a WIB day, or null. */
export const editionFor = (wibDate) => EDITIONS.find((e) => wibDate >= e.from && wibDate <= e.to) || null;

export const tierOfNo = (no) => TIERS[BY_NO.get(no)?.tier] || null;
export const tierBySlug = (slug) => Object.values(TIERS).find((t) => t.slug === slug) || null;

// ── The superstition of the day ─────────────────────────────────────

/** Which one a WIB day has. */
export const omenOn = (wibDate) => {
  const n = OMEN_DAYS.length;
  return OMEN_DAYS[((dayIndex(wibDate) % n) + n) % n];
};
/** How it ends for a rank: 2 well, 1 so-so (also when nothing is decided yet), 0 badly. */
export const endFor = (tier) => (tier.up ? 2 : tier.id === 'sue' ? 0 : 1);

const omenText = (id) => {
  const { name, by, says } = OMENS[id];
  return { id, sign: name, inline: name[0].toLowerCase() + name.slice(1), belief: `${SAYERS[by]}, ${says}` };
};
/** The superstition of a WIB day: { id, sign, inline (the sign within a sentence), belief }, and with a rank also how it ends: end. */
export const omenOf = (wibDate, tier = null) => {
  const text = omenText(omenOn(wibDate));
  return tier ? { ...text, end: OMENS[text.id].ends[endFor(tier)] } : text;
};

// ── Storage ─────────────────────────────────────────────────────────

const empty = () => ({ id: null, days: {}, book: [], facts: [], tied: 0, omens: {} });

const load = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (!v || typeof v !== 'object') return empty();
    return {
      id: typeof v.id === 'string' && v.id.length <= 64 ? v.id : null,
      days: v.days && typeof v.days === 'object' ? v.days : {},
      book: Array.isArray(v.book) ? v.book.filter((n) => BY_NO.has(n)) : [],
      facts: Array.isArray(v.facts) ? v.facts.filter((f) => typeof f === 'string') : [],
      tied: Math.max(0, Number(v.tied) || 0),
      omens: v.omens && typeof v.omens === 'object' ? v.omens : {},
    };
  } catch {
    return empty();
  }
};

const save = (s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: today's slip still shows, it just isn't remembered */
  }
};

const newId = () => {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  } catch {
    /* fall through */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

/** This browser's id for the draw order (created on first use). */
export const visitorId = () => {
  const s = load();
  if (s.id) return s.id;
  const id = newId();
  save({ ...s, id });
  return id;
};

// ── The draw ────────────────────────────────────────────────────────

const shuffled = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const orderCache = new Map();
/**
 * The visitor's own walk through slips 1–100. The 末吉 slips are dropped
 * into distinct gaps after the other slips, so no two 末吉 days ever follow
 * each other (not even across the wrap from slip 100 back to the start).
 */
export const slipOrder = (id) => {
  if (orderCache.has(id)) return orderCache.get(id);
  const rng = makeRng(hashSeed(`omikuji-order:${id}`));
  const sue = shuffled(SLIPS.filter((s) => s.tier === 'sue').map((s) => s.no), rng);
  const rest = shuffled(SLIPS.filter((s) => s.tier !== 'sue').map((s) => s.no), rng);
  const gaps = new Set(shuffled([...rest.keys()], rng).slice(0, sue.length));
  const order = [];
  let si = 0;
  rest.forEach((no, g) => {
    order.push(no);
    if (gaps.has(g)) order.push(sue[si++]);
  });
  orderCache.set(id, order);
  return order;
};

/** Slip number for a visitor on a WIB day. */
export const slipNoFor = (id, wibDate) => {
  const order = slipOrder(id);
  const n = order.length;
  const d = dayIndex(wibDate);
  return order[((d % n) + n) % n];
};

const weighted = (list, weight, rng) => {
  const total = list.reduce((a, x) => a + weight(x), 0);
  let r = rng() * total;
  for (const x of list) {
    r -= weight(x);
    if (r < 0) return x;
  }
  return list[list.length - 1];
};

const songWeight = (s) => (s.count <= RARE_SONG_MAX ? 0.6 : Math.sqrt(s.count));

// Words that may repeat across one slip without it reading like an echo.
const COMMON = new Set([
  'kertas', 'kamu', 'juga', 'dulu', 'nanti', 'yang', 'sedikit', 'boleh', 'bareng', 'hari', 'buat', 'lagi', 'satu', 'sama',
  'biar', 'baru', 'udah', 'bisa', 'jadi', 'ikut', 'pakai', 'kalau', 'tapi', 'aja', 'cukup', 'yuk',
]);
/** The telling words of a line: four letters or more, minus the common ones. */
export const keyWords = (text) => (text.toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !COMMON.has(w));
const echoes = (text, used) => keyWords(text).some((w) => used.has(w));

/**
 * One slip, filled in: slip `no` as `id` sees it on `wibDate` (the same
 * inputs always give the same slip, so a slip from the book can be
 * opened again).
 * { no, date, slip, tier, lines: [tiket, nonton, oshi], pantun: [a, b],
 *   item: { id, name, src }, song: { title, count, rare }, hour: { h, n, late },
 *   omen: { id, sign, inline, belief, end } }
 */
export const composeSlip = (no, id, wibDate) => {
  const slip = BY_NO.get(no);
  const tier = TIERS[slip.tier];
  const rng = makeRng(hashSeed(`omikuji:${id}:${wibDate}`));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const tone = tier.up ? 'up' : 'soft';
  // No line repeats a telling word of a line already on the slip ("Lagu
  // nyangkut?" twice reads like a misprint), as long as the pool allows;
  // an echo of Arme's own line is the one to avoid first.
  const armeWords = new Set(keyWords(slip.arme));
  const used = new Set(armeWords);
  const fresh = (pool, text) => {
    const clean = pool.filter((x) => !echoes(text(x), used));
    const armeClean = pool.filter((x) => !echoes(text(x), armeWords));
    const chosen = pick(clean.length ? clean : armeClean.length ? armeClean : pool);
    keyWords(text(chosen)).forEach((w) => used.add(w));
    return chosen;
  };
  const lines = ['tiket', 'nonton', 'oshi'].map((k) => fresh(LINES[k].filter((l) => l.tone === 'any' || l.tone === tone), (l) => l.t).t);
  const pantun = (slip.special && PANTUN_SPECIAL[slip.special]) || fresh(PANTUN[slip.tier], (p) => p.join(' '));
  const item = (slip.special && ITEM_SPECIAL[slip.special]) || fresh(ITEMS, (i) => i.name);
  const song = weighted(SONGS, songWeight, rng);
  const hour = weighted(LIVE_HOURS, (h) => h.n, rng);
  return { no, date: wibDate, slip, tier, lines, pantun, item, song: { ...song, rare: song.count <= RARE_SONG_MAX }, hour, omen: omenOf(wibDate, tier) };
};

/** Today's slip for a visitor, plus its day number and edition. */
export const drawFor = (id, wibDate) => ({
  ...composeSlip(slipNoFor(id, wibDate), id, wibDate),
  day: dayNumber(wibDate),
  edition: editionFor(wibDate),
});

// ── Today, the book, the rope ───────────────────────────────────────

/** Today's state: { date, live, opened, action, no } (no only once opened). */
export const todayState = (now = new Date()) => {
  const date = getJakartaDate(now);
  const d = load().days[date];
  return { date, live: isLive(date), opened: Boolean(d), action: d?.action || null, no: d?.no ?? null };
};

/** Every figure this visitor has found, and when each of its endings came first. The remembered days count too: they are older than the shelf. */
const omensIn = (s) => {
  const got = {};
  const add = (id, end, date) => {
    if (!OMENS[id]?.ends[end] || !DATE_RE.test(date)) return;
    const ends = (got[id] ??= {});
    if (!ends[end] || date < ends[end]) ends[end] = date;
  };
  Object.entries(s.omens).forEach(([id, ends]) => Object.entries(ends || {}).forEach(([end, date]) => add(id, end, date)));
  Object.entries(s.days).forEach(([date, d]) => {
    if (BY_NO.has(d?.no) && DATE_RE.test(date) && isLive(date)) add(omenOn(date), endFor(tierOfNo(d.no)), date);
  });
  return got;
};

/** The shelf, in the order the figures came: { id, sign, belief, date, ends: [{ text, date }] }, the newest ending first. */
export const omenShelf = () =>
  Object.entries(omensIn(load()))
    .map(([id, got]) => {
      const ends = Object.entries(got).map(([end, date]) => ({ text: OMENS[id].ends[end], date })).sort((a, b) => b.date.localeCompare(a.date));
      return { ...omenText(id), date: ends.at(-1).date, ends };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

/** The slip was opened: remember the day, the number, its fact and the figure. */
export const recordOpened = (result) => {
  const s = load();
  if (!s.days[result.date]) s.days[result.date] = { no: result.no, action: null };
  if (!s.book.includes(result.no)) s.book.push(result.no);
  if (!s.facts.includes(result.item.id)) s.facts.push(result.item.id);
  s.omens = omensIn(s);
  const keep = Object.keys(s.days).sort().slice(-KEEP_DAYS);
  s.days = Object.fromEntries(keep.map((k) => [k, s.days[k]]));
  save(s);
  return { book: s.book.length, facts: s.facts.length };
};

/** Tie the slip on the rope, or keep it. Once a day. */
export const recordAction = (date, action) => {
  const s = load();
  const d = s.days[date];
  if (!d || d.action) return false;
  d.action = action === 'tied' ? 'tied' : 'kept';
  if (d.action === 'tied') s.tied += 1;
  save(s);
  return true;
};

/** Buku Omikuji: numbers collected, the Eli facts they carried, slips tied. */
export const bookStats = () => {
  const s = load();
  return { book: s.book.length, facts: s.facts.length, factIds: [...s.facts], tied: s.tied };
};

/**
 * Every number in the book, in slip order: { no, tier, date } with the
 * last day it came up when that day is still remembered (else null).
 */
export const bookEntries = () => {
  const s = load();
  const lastDay = {};
  Object.entries(s.days).forEach(([date, d]) => {
    if (BY_NO.has(d?.no) && (!lastDay[d.no] || date > lastDay[d.no])) lastDay[d.no] = date;
  });
  return [...s.book].sort((a, b) => a - b).map((no) => ({ no, tier: tierOfNo(no), date: lastDay[no] || null }));
};

/** Which badges the book has found: BADGES with `got`. */
export const badgeStatus = (book = load().book) =>
  BADGES.map((b) => ({ ...b, got: book.some((no) => (b.no ? no === b.no : BY_NO.get(no)?.tier === b.tier)) }));

/** Yesterday's remembered slip ({ no, action, tier }) or null. */
export const yesterdaySlip = (wibDate) => {
  const d = load().days[addDays(wibDate, -1)];
  return d && BY_NO.has(d.no) ? { no: d.no, action: d.action || null, tier: BY_NO.get(d.no).tier } : null;
};

/**
 * The pita lembayung: yesterday's slip was a 末吉 and was tied on the rope,
 * so today's slip carries Arme's ribbon (cosmetic only).
 */
export const hasRibbon = (wibDate) => {
  const y = yesterdaySlip(wibDate);
  return Boolean(y && y.action === 'tied' && y.tier === 'sue');
};

/** True when `wibDate` is (or would be) this visitor's first slip of 2027. */
export const isFirstOfYear = (wibDate) => {
  if (wibDate < FIRST_OF_YEAR) return false;
  return !Object.keys(load().days).some((d) => d >= FIRST_OF_YEAR && d < wibDate);
};

/** For the hub's "Hari ini": { live, done, no, kanji, omen } (no and kanji once opened; omen as omenOf gives it). */
export const omikujiStatus = (now = new Date()) => {
  const t = todayState(now);
  const tier = t.no ? tierOfNo(t.no) : null;
  return { live: t.live, done: t.opened, no: t.no, kanji: tier?.kanji || null, omen: omenOf(t.date) };
};

/** Milliseconds until the next slip (midnight WIB). */
export const msToNextSlip = (now = new Date()) => DAY_MS - ((now.getTime() + 7 * 3600000) % DAY_MS);

// ── Sharing and "Tarik bareng" ──────────────────────────────────────

/**
 * The link a slip is shared with: the rank's own page (so the link
 * preview shows the rank) carrying only the date and the slip number,
 * never the visitor's id. `base` is the game page's full URL.
 */
export const shareUrl = (result, base) => `${base}/${result.tier.slug}?dari=${result.date}.${result.no}`;

/** "?dari=2026-12-17.92" → { date, no, slip, tier, omen }, or null when malformed. */
export const parseFriend = (value) => {
  const m = /^(\d{4}-\d{2}-\d{2})\.(\d{1,3})$/.exec(String(value || ''));
  if (!m || !DATE_RE.test(m[1]) || Number.isNaN(Date.parse(`${m[1]}T00:00:00Z`)) || m[1] < OMIKUJI_LAUNCH) return null;
  const no = Number(m[2]);
  const slip = BY_NO.get(no);
  return slip ? { date: m[1], no, slip, tier: TIERS[slip.tier], omen: omenOf(m[1], TIERS[slip.tier]) } : null;
};

/** "Omikuji Lembayung #10 · No. 37 · 大吉 Keberuntungan besar ✨ / Takhayul hari ini: kejatuhan cicak. Kata Arme, “…” / link": what everyone has in common that day, and how it ended for you. */
export const shareLine = (result, url) => {
  const edition = result.edition ? ` · ${result.edition.name}` : '';
  return `Omikuji Lembayung #${result.day}${edition} · No. ${result.no} · ${result.tier.kanji} ${result.tier.name} ✨\nTakhayul hari ini: ${result.omen.inline}. Kata Arme, “${result.omen.end}”\nTarik kertasmu, lalu bandingkan: ${url}`;
};

/** 37 → "三十七", for the "第三十七番" label. */
export const kanjiNumber = (n) => {
  const d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n === 100) return '百';
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return (tens ? (tens > 1 ? d[tens] : '') + '十' : '') + d[ones];
};
