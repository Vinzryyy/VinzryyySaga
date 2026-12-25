/**
 * Keberuntungan 2027 — one paper for the whole year (/mini-games/omikuji/2027).
 *
 * Like a shrine's box, the number is the paper: slip 37 is the same for
 * everyone, so a shared link needs nothing but that number. Which number a
 * visitor gets comes from the id the daily game already keeps in this
 * browser, and stays the same all year.
 *
 * Stored (key armeniaca_omikuji_2027): { opened: 'YYYY-MM-DD', tied: true? }
 */

import {
  BLOOMS, BUD, FULL, HALF, MONTHS, MONTH_DATES, TIPS, YEAR, YEAR_ARME, YEAR_UNTIL,
} from '../data/omikujiTahun';
import { OMENS, SAYERS, WEATHER } from '../data/omikujiOmens';
import { RARE_SONG_MAX, SONGS } from '../data/omikuji';
import { hashSeed, makeRng, shuffle } from './memoryGame';
import { keyWords, tierOfNo, visitorId } from './omikuji';
import { getJakartaDate } from './petikanStorage';

const KEY = `armeniaca_omikuji_${YEAR}`;
const COUNT = 100;

/** The visitor's number for the year. */
export const yearNoFor = (id) => 1 + Math.floor(makeRng(hashSeed(`omikuji-${YEAR}:${id}`))() * COUNT);

/** Twelve blossoms for a rank, from January. */
const bloomsFor = (tier, rng) => {
  const more = () => Math.floor(rng() * 3) - 1; // one fewer, as many, one more
  let [full, half] = BLOOMS[tier];
  if (tier === 'sue') {
    full += more();
    half += more();
  }
  if (tier === 'chu') {
    // taking turns, all year round
    const turn = rng() < 0.5 ? [FULL, HALF, BUD] : [FULL, BUD, HALF];
    const start = Math.floor(rng() * 3);
    return MONTHS.map((_, m) => turn[(m + start) % 3]);
  }
  const buds = Array(12 - full - half).fill(BUD);
  const blooms = [...buds, ...Array(half).fill(HALF), ...Array(full).fill(FULL)];
  return tier === 'sue' ? blooms : shuffle(blooms, rng);
};

/** Twelve superstitions, one per month. Thirteen belongs in August: the year's only Friday the 13th. */
const omensFor = (rng) => {
  const all = shuffle(Object.keys(OMENS), rng);
  const weather = all.find((id) => WEATHER.includes(id));
  const ids = all.filter((id) => id === weather || !WEATHER.includes(id)).slice(0, 12);
  const at = ids.indexOf('thirteen');
  if (at >= 0) [ids[at], ids[7]] = [ids[7], ids[at]];
  return ids;
};

/**
 * Paper `no` of the year, always the same:
 * { no, tier, months: [{ name, bloom, omen, sign, belief, end, date }], best: month index or null,
 *   star: the month that speaks for the paper (the best one, if there is one),
 *   arme, tips: { ward, taboo }, song: { title, count, rare } }
 */
export const yearSlip = (no) => {
  const tier = tierOfNo(no);
  if (!tier) return null;
  const rng = makeRng(hashSeed(`kertas-${YEAR}:${no}`));
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const blooms = bloomsFor(tier.id, rng);
  const full = blooms.flatMap((b, m) => (b === FULL ? [m] : []));
  const omens = omensFor(rng);
  const months = blooms.map((bloom, m) => {
    const { name: sign, by, says, ends } = OMENS[omens[m]];
    return { name: MONTHS[m], bloom, omen: omens[m], sign, belief: `${SAYERS[by]}, ${says}.`, end: ends[bloom], date: MONTH_DATES[m] || null };
  });
  const arme = pick(YEAR_ARME[tier.id]);
  // no tip repeats a telling word of Arme's line or of the other tip
  const used = new Set(keyWords(arme));
  const tips = Object.fromEntries(Object.entries(TIPS).map(([k, pool]) => {
    const fresh = pool.filter((t) => !keyWords(t).some((w) => used.has(w)));
    const t = pick(fresh.length ? fresh : pool);
    keyWords(t).forEach((w) => used.add(w));
    return [k, t];
  }));
  const song = pick(SONGS);
  // The best month: the search starts elsewhere for each number. These two figures spread it most evenly: every month is the best on 5 to 12 papers.
  const from = (no * 11 + 10) % 12;
  const best = full.length && full.length < 12 ? full.find((m) => m >= from) ?? full[0] : null;
  return {
    no, tier, months, best, star: best ?? from, arme, tips, song: { ...song, rare: song.count <= RARE_SONG_MAX },
  };
};

const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')}${names.length > 2 ? ',' : ''} dan ${names.at(-1)}`);
const inBloom = (r) => r.months.filter((m) => m.bloom === FULL);

/** What the branch says, in two lines: [headline, the rest]. `whose`: "mu", or "ku" on a card. */
export const branchWords = (r, whose = 'mu') => {
  const full = inBloom(r);
  if (full.length === 12) return [`Semua bulan${whose} mujur`, 'Dua belas bunga di satu ranting.'];
  if (!full.length) return ['Semua bulan masih kuncup', whose === 'mu' ? 'Kamu yang tentukan mana yang mekar duluan.' : 'Aku yang tentukan mana yang mekar duluan.'];
  const rest = full.filter((m) => m.name !== MONTHS[r.best]).map((m) => m.name);
  return [`Bulan mujur${whose} ${MONTHS[r.best]}`, `Mujur juga di ${list(rest)}.`];
};

/** Two papers side by side: which months bloom for both. */
export const together = (a, b) => {
  if (a.no === b.no) return 'Nomor kembar! Rantingnya sama persis.';
  const both = a.months.filter((m, i) => m.bloom === FULL && b.months[i].bloom === FULL).map((m) => m.name);
  if (both.length === 12) return 'Dua-duanya mujur setahun penuh. Langka banget.';
  if (both.length) return `Sama-sama mujur di ${list(both)}. Cocok buat nobar.`;
  return 'Mujurnya gantian, jadi bisa saling traktir.';
};

// ── Storage ─────────────────────────────────────────────────────────

const load = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v.opened) ? { opened: v.opened, tied: Boolean(v.tied) } : null;
  } catch {
    return null;
  }
};
const save = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* private mode: the paper still shows, it just isn't remembered */
  }
};

/** This visitor's paper: { no, opened: WIB day or null, tied }. */
export const yearState = (id = visitorId()) => ({ no: yearNoFor(id), opened: null, tied: false, ...load() });

export const recordYearOpened = (now = new Date()) => {
  if (!load()) save({ opened: getJakartaDate(now), tied: false });
};

/** Tie it on the cord, once. */
export const recordYearTied = () => {
  const s = load();
  if (!s || s.tied) return false;
  save({ ...s, tied: true });
  return true;
};

/** Should the site invite this visitor to it? Until the end of January, and only while the paper is unopened. */
export const yearInvites = (now = new Date()) => getJakartaDate(now) <= YEAR_UNTIL && !load();

/** The Mini Games card until the end of January: { no, tier }, both null while the paper is closed; null afterwards. */
export const yearCard = (now = new Date()) => {
  if (getJakartaDate(now) > YEAR_UNTIL) return null;
  const no = load() ? yearNoFor(visitorId()) : null;
  return { no, tier: no && tierOfNo(no) };
};

// ── Sharing ─────────────────────────────────────────────────────────

/** The link carries the number, nothing about the visitor. */
export const yearShareUrl = (r, base) => `${base}?dari=${r.no}`;

/** "?dari=37" → that paper, or null. */
export const parseYearFriend = (value) => (/^[1-9]\d{0,2}$/.test(String(value ?? '')) ? yearSlip(Number(value)) : null);

const lowerFirst = (t) => t[0].toLowerCase() + t.slice(1);
/** What to say about one month: "Kejatuhan cicak. Kata Arme, “…”" */
const omenWords = ({ sign, end }) => `${sign}. Kata Arme, “${end}”`;

export const yearShareLine = (r, url) => {
  const [head] = branchWords(r, 'ku');
  const star = r.months[r.star];
  return `Keberuntunganku di ${YEAR} menurut takhayul: ${r.tier.kanji} ${r.tier.name} 🌸\n${head}${r.best === null ? `. ${star.name}` : ''}: ${lowerFirst(omenWords(star))}\nCek punyamu: ${url}`;
};
