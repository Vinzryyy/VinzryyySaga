import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeRng } from '../memoryGame';
import { pageUrl } from '../pageMeta';
import {
  STORAGE_KEY,
  TOP_LAGU_PATH,
  TOP_N,
  buildSongPool,
  clearProgress,
  loadProgress,
  poolKey,
  posterLayout,
  rankingEntries,
  readTopLaguStatus,
  saveProgress,
  shareText,
  songFact,
  songId,
  songYears,
  sorterState,
  worstCase,
} from '../songSorter';

const LOG = JSON.parse(readFileSync(resolve(cwd(), 'public/data/eli-show-log.json'), 'utf8'));
const URL_ = pageUrl(TOP_LAGU_PATH); // follows the canonical host
const ids = (n) => Array.from({ length: n }, (_, i) => `s${String(i + 1).padStart(2, '0')}`);

/** Answer every question from hidden scores (equal → tie) until done. */
const play = (songs, seed, score, opts) => {
  let picks = '';
  let s = sorterState(songs, seed, picks, opts);
  const steps = [];
  while (!s.done) {
    steps.push(s);
    const [a, b] = s.pending;
    const d = score(a) - score(b);
    picks += d > 0 ? 'a' : d < 0 ? 'b' : 't';
    s = sorterState(songs, seed, picks, opts);
  }
  return { final: s, steps, picks };
};

const fullSortMin = (n) => Math.ceil(Array.from({ length: n }, (_, i) => Math.log2(i + 1)).reduce((a, b) => a + b, 0));
const mergeSortWorst = (n) => n * Math.ceil(Math.log2(n)) - 2 ** Math.ceil(Math.log2(n)) + 1;

/**
 * The bracket's worst case, found by an adversary rather than the formula:
 * the sorter's heap-shaped tree (internal nodes 0…n−2, leaf j at n−1+j),
 * n − 1 questions to build it, then for each place the adversary picks which
 * song wins (any order of the top k is a possible taste) and the replay
 * costs one question per ancestor with songs left on both sides.
 * → { worst, witness: leaf indexes in the order that costs the most }.
 */
const adversary = (n, k) => {
  const first = n - 1;
  const under = new Array(2 * n - 1).fill(0);
  for (let j = 0; j < n; j += 1) under[first + j] = 1 << j;
  for (let v = first - 1; v >= 0; v -= 1) under[v] = under[2 * v + 1] | under[2 * v + 2];
  const full = 2 ** n - 1;
  const cost = (leaf, removed) => {
    const alive = full & ~removed & ~(1 << leaf);
    let c = 0;
    for (let x = first + leaf; x > 0; x = (x - 1) >> 1) {
      const p = (x - 1) >> 1;
      if (under[2 * p + 1] & alive && under[2 * p + 2] & alive) c += 1;
    }
    return c;
  };
  const memo = new Map();
  const best = (removed, placed) => {
    if (placed >= k - 1) return 0; // the last place needs no replay
    if (memo.has(removed)) return memo.get(removed);
    let top = 0;
    for (let l = 0; l < n; l += 1) {
      if (removed & (1 << l)) continue;
      top = Math.max(top, cost(l, removed) + best(removed | (1 << l), placed + 1));
    }
    memo.set(removed, top);
    return top;
  };
  const witness = [];
  let removed = 0;
  for (let placed = 0; placed < k; placed += 1) {
    let pick = -1;
    for (let l = 0; l < n && pick < 0; l += 1) {
      if (removed & (1 << l)) continue;
      const rest = placed >= k - 1 ? 0 : cost(l, removed) + best(removed | (1 << l), placed + 1);
      if (rest === best(removed, placed)) pick = l;
    }
    witness.push(pick);
    removed |= 1 << pick;
  }
  return { worst: n - 1 + best(0, 0), witness };
};

describe('songId / buildSongPool', () => {
  it('keys a song by its title, ignoring case, accents and apostrophes', () => {
    expect(songId('Ame No Pianist')).toBe(songId('Ame no Pianist'));
    expect(songId("Kagami no Naka no Jeanne d'Arc")).toBe('kagami-no-naka-no-jeanne-darc');
    expect(songId('  ')).toBe('');
  });

  it('counts each song, its dates, setlist and how Eli stood in it', () => {
    const show = (date, unitSong, extra = {}) => ({ date, unitSong, setlist: 'Ramune no Nomikata', position: null, partner: null, lineup: null, ...extra });
    const pool = buildSongPool({
      shows: [
        show('2024-10-02', 'Manazashi Sayonara', { position: 'Duo (1st)' }),
        show('2025-03-01', 'Manazashi Sayonara', { position: 'Duo' }),
        show('2026-01-17', 'manazashi sayonara', { position: 'Duo' }),
        show('2020-11-15', 'Usotsuki na Dachou', { position: 'Center' }),
        show('2026-02-16', 'Usotsuki na Dachou'),
        show('2019-12-15', 'Himawari', { setlist: 'Romansa Sang Gadis' }),
        show('2019-12-16', null),
        show('2019-12-17', '  '),
      ],
    });
    expect(pool.map((s) => s.id)).toEqual(['manazashi-sayonara', 'usotsuki-na-dachou', 'himawari']);
    expect(pool[0]).toMatchObject({ title: 'Manazashi Sayonara', count: 3, firstDate: '2024-10-02', lastDate: '2026-01-17', duet: 3, editionCount: 1 });
    expect(pool[1]).toMatchObject({ center: 1, editionCount: 1 });
    expect(pool[2]).toMatchObject({ setlist: 'Romansa Sang Gadis', count: 1 });
  });

  it('reads the real show log into one entry per song', () => {
    const pool = buildSongPool(LOG);
    const rows = LOG.shows.filter((s) => typeof s.unitSong === 'string' && s.unitSong.trim());
    expect(pool.reduce((sum, s) => sum + s.count, 0)).toBe(rows.length);
    expect(new Set(pool.map((s) => s.id)).size).toBe(pool.length);
    expect(new Set(pool.map((s) => s.title.toLowerCase())).size).toBe(pool.length);
    // The log spells one song two ways; it is one song, under the commoner spelling.
    const pianist = pool.filter((s) => s.id === 'ame-no-pianist');
    expect(pianist).toHaveLength(1);
    expect(pianist[0].title).toBe('Ame no Pianist');
    expect(pianist[0].count).toBe(rows.filter((s) => s.unitSong.toLowerCase() === 'ame no pianist').length);
    for (const s of pool) expect(s.firstDate <= s.lastDate).toBe(true);
    expect(pool.length).toBeGreaterThanOrEqual(TOP_N);
  });
});

describe('songFact / songYears', () => {
  const song = (extra) => ({ count: 2, firstDate: '2019-08-07', lastDate: '2020-11-13', center: 0, duet: 0, solo: 0, ...extra });

  it('says how often and when, with "sejak" only for songs still performed in the edition year', () => {
    expect(songFact(song({ count: 74 }))).toBe('Dibawakan 74 kali, 2019–2020');
    expect(songFact(song({ count: 52, firstDate: '2020-11-15', lastDate: '2026-02-16', center: 12 }))).toBe('Dibawakan 52 kali sejak 2020 · 12× center');
    expect(songFact(song({ count: 9, firstDate: '2024-02-11', lastDate: '2024-12-21', solo: 9 }))).toBe('Dibawakan 9 kali sepanjang 2024 · solo');
    expect(songFact(song({ count: 8, firstDate: '2025-10-12', lastDate: '2026-04-04', duet: 5 }))).toBe('Dibawakan 8 kali sejak 2025 · 5× duet');
    expect(songFact(song({ count: 1, firstDate: '2019-12-15', lastDate: '2019-12-15' }))).toBe('Dibawakan sekali, 15 Des 2019');
    expect(songFact(song({ count: 1, firstDate: '2026-04-18', lastDate: '2026-04-18', duet: 1 }))).toBe('Dibawakan sekali, 18 Apr 2026 · duet');
  });

  it('gives the year span for the cards', () => {
    expect(songYears(song())).toBe('2019–2020');
    expect(songYears(song({ lastDate: '2019-09-01' }))).toBe('2019');
    expect(songYears({})).toBe('');
  });
});

describe('sorterState', () => {
  it('finds the true Top 10 in order, for any taste and any bracket', () => {
    const songs = ids(19);
    for (let seed = 1; seed <= 40; seed += 1) {
      const rng = makeRng(seed * 31);
      const taste = new Map(songs.map((id) => [id, rng()]));
      const { final } = play(songs, seed, (id) => taste.get(id));
      const truth = [...songs].sort((a, b) => taste.get(b) - taste.get(a)).slice(0, TOP_N);
      expect(final.ranking.map((r) => r.id)).toEqual(truth);
      expect(final.ranking.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(final.cut).toEqual([]);
    }
  });

  it('places tied songs at one shared rank, and lists the tie that did not fit', () => {
    const songs = ids(19);
    // Taste in tiers: s01–s02 tied first, s03 alone, s04–s06 tied, … s09–s12 tied around place 10.
    const tier = (id) => {
      const i = Number(id.slice(1));
      if (i <= 2) return 9;
      if (i === 3) return 8;
      if (i <= 6) return 7;
      if (i <= 8) return 6;
      if (i <= 12) return 5;
      return 0;
    };
    const byId = (a, b) => a.localeCompare(b);
    for (let seed = 1; seed <= 25; seed += 1) {
      const { final } = play(songs, seed, tier, { tiebreak: byId });
      expect(final.ranking).toEqual([
        { id: 's01', rank: 1, tied: true },
        { id: 's02', rank: 1, tied: true },
        { id: 's03', rank: 3, tied: false },
        { id: 's04', rank: 4, tied: true },
        { id: 's05', rank: 4, tied: true },
        { id: 's06', rank: 4, tied: true },
        { id: 's07', rank: 7, tied: true },
        { id: 's08', rank: 7, tied: true },
        { id: 's09', rank: 9, tied: true },
        { id: 's10', rank: 9, tied: true },
      ]);
      expect(final.cut).toEqual(['s11', 's12']);
    }
  });

  it('shows a joined pair as one entry with both songs', () => {
    const songs = ids(8);
    // Everyone ties with everyone: pairs, then fours, meet higher up the bracket.
    let picks = '';
    let s = sorterState(songs, 3, picks);
    let sawPair = false;
    while (!s.done) {
      s.pendingGroups.forEach((g, i) => expect(g[0]).toBe(s.pending[i]));
      if (s.pendingGroups.some((g) => g.length >= 2)) sawPair = true;
      picks += 't';
      s = sorterState(songs, 3, picks);
    }
    expect(sawPair).toBe(true);
    expect(s.ranking.every((r) => r.rank === 1)).toBe(true);
    expect(s.answered).toBe(songs.length - 1);
  });

  it('undoes by dropping the last answer, and replays the same way every time', () => {
    const songs = ids(19);
    const taste = new Map(songs.map((id, i) => [id, (i * 7) % 19]));
    const { steps, picks } = play(songs, 11, (id) => taste.get(id));
    for (let i = 1; i < picks.length; i += 1) {
      expect(sorterState(songs, 11, picks.slice(0, i)).pending).toEqual(steps[i].pending);
    }
    expect(sorterState(songs, 11, `${picks.slice(0, 5)}x${picks.slice(5)}`).answered).toBe(5);
    expect(sorterState([...songs].reverse(), 11, picks).ranking).toEqual(sorterState(songs, 11, picks).ranking);
  });

  it('handles tiny pools', () => {
    expect(sorterState([], 1).ranking).toEqual([]);
    expect(sorterState(['a'], 1).ranking).toEqual([{ id: 'a', rank: 1, tied: false }]);
    const two = sorterState(['a', 'b'], 1, 'a');
    expect(two.done).toBe(true);
    expect(two.ranking).toHaveLength(2);
  });

  it('never lets the progress bar go back, and never promises fewer questions than are left', () => {
    const songs = ids(19);
    for (let seed = 1; seed <= 60; seed += 1) {
      const rng = makeRng(seed);
      // Every fourth run mixes in ties.
      const taste = new Map(songs.map((id) => [id, seed % 4 ? rng() : Math.floor(rng() * 6)]));
      const { final, steps } = play(songs, seed, (id) => taste.get(id));
      steps.forEach((s, i) => {
        expect(s.left).toBeGreaterThanOrEqual(final.answered - s.answered);
        expect(s.total).toBe(s.answered + s.left);
        if (i > 0) {
          expect(s.total).toBeLessThanOrEqual(steps[i - 1].total);
          expect(s.progress).toBeGreaterThan(steps[i - 1].progress);
        }
      });
      expect(final.progress).toBe(1);
      expect(final.left).toBe(0);
    }
  });
});

describe('worst case', () => {
  // 19 songs today; the edition was planned around 20. Any full sort needs
  // ⌈lg n!⌉ answers at least (57 / 62), and charasort's merge sort up to 64 / 69.
  it.each([
    [19, 48, 57, 64],
    [20, 50, 62, 69],
  ])('%i songs: at most %i questions, where a full sort needs %i (merge sort %i)', (n, worst, sortMin, merge) => {
    expect(worstCase(n)).toBe(worst);
    expect(fullSortMin(n)).toBe(sortMin);
    expect(mergeSortWorst(n)).toBe(merge);
    expect(sortMin - worst).toBeGreaterThanOrEqual(9);
  });

  it('matches what an adversary choosing every answer can force', () => {
    for (const n of [5, 12, 16, 19, 20]) expect(adversary(n, Math.min(TOP_N, n)).worst).toBe(worstCase(n));
  });

  it('is reached by the real sorter on the adversary’s taste', () => {
    const songs = ids(19);
    const { witness } = adversary(19, TOP_N);
    for (const seed of [1, 2, 3]) {
      const { order } = sorterState(songs, seed);
      const taste = new Map(order.map((id) => [id, -1]));
      witness.forEach((leaf, place) => taste.set(order[leaf], 100 - place));
      // Below the Top 10 any order will do; keep it strict.
      order.forEach((id, j) => taste.get(id) < 0 && taste.set(id, -1 - j));
      expect(play(songs, seed, (id) => taste.get(id)).final.answered).toBe(48);
    }
  });

  it('is never passed, with or without ties', () => {
    const songs = ids(19);
    for (let seed = 1; seed <= 300; seed += 1) {
      const rng = makeRng(seed * 977);
      let picks = '';
      let s = sorterState(songs, seed, picks);
      while (!s.done) {
        const x = rng();
        picks += seed % 2 && x < 0.2 ? 't' : x < 0.6 ? 'a' : 'b';
        s = sorterState(songs, seed, picks);
      }
      expect(s.answered).toBeLessThanOrEqual(worstCase(19));
    }
  });

  it('stays below a full sort for the real pool', () => {
    const n = buildSongPool(LOG).length;
    expect(worstCase(n)).toBeLessThan(fullSortMin(n));
  });
});

describe('saved progress', () => {
  beforeEach(() => localStorage.clear());
  const pool = poolKey(ids(19));

  it('resumes only the same pool, and refuses anything hand-edited', () => {
    expect(loadProgress(pool)).toBeNull();
    saveProgress({ pool, seed: 1234, picks: 'abt' });
    expect(loadProgress(pool)).toEqual({ seed: 1234, picks: 'abt' });
    expect(loadProgress(poolKey(ids(20)))).toBeNull();
    for (const bad of ['{', '{"v":1,"seed":-1,"picks":""}', `{"v":1,"pool":"${pool}","seed":1,"picks":"abx"}`, `{"v":2,"pool":"${pool}","seed":1,"picks":""}`]) {
      localStorage.setItem(STORAGE_KEY, bad);
      expect(loadProgress(pool)).toBeNull();
    }
    clearProgress();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('keys the pool by its songs, not their order', () => {
    expect(poolKey(['b', 'a'])).toBe(poolKey(['a', 'b']));
    expect(poolKey(['a', 'b'])).not.toBe(poolKey(['a', 'c']));
  });

  it('tells the hub card where the visitor stands', () => {
    expect(readTopLaguStatus()).toEqual({ started: false, done: false, top: null });
    saveProgress({ pool, seed: 1, picks: 'ab' });
    expect(readTopLaguStatus()).toEqual({ started: true, done: false, top: null });
    saveProgress({ pool, seed: 1, picks: 'ab', top: 'Ai no Iro' });
    expect(readTopLaguStatus()).toEqual({ started: true, done: true, top: 'Ai no Iro' });
  });
});

describe('rankingEntries / shareText', () => {
  const songs = buildSongPool(LOG);
  const byId = new Map(songs.map((s) => [s.id, s]));
  const songIds = songs.map((s) => s.id);
  const { final } = play(songIds, 5, (id) => byId.get(id).count + byId.get(id).title.length / 100);
  const entries = rankingEntries(final, byId);

  it('gives every place its title and fact line', () => {
    expect(entries).toHaveLength(TOP_N);
    expect(entries[0]).toMatchObject({ rank: 1, title: songs[0].title, fact: songFact(songs[0]) });
    expect(entries.every((e) => e.fact.startsWith('Dibawakan'))).toBe(true);
  });

  it('shares the top three with the link, short enough for a post on X', () => {
    const text = shareText(entries, URL_);
    expect(text).toContain(URL_);
    expect(text).toContain(`1. ${entries[0].title}`);
    expect(text).toContain(`3. ${entries[2].title}`);
    expect(text).not.toContain(`4. ${entries[3].title}`);
    const long = entries.map((e) => ({ ...e, title: "Kagami no Naka no Jeanne d'Arc" }));
    expect(shareText(long, URL_).length).toBeLessThanOrEqual(280);
    expect(shareText(entries.slice(0, 2), URL_)).not.toContain('lagu lagi');
  });
});

describe('posterLayout', () => {
  // Wider than the real fonts on purpose: if it fits here, it fits on the canvas.
  const measure = (text, font) => [...text].length * Number(font.match(/(\d+)px/)[1]) * 0.62;
  const span = (op) => (op.align === 'center' ? [op.x - op.w / 2, op.x + op.w / 2] : op.align === 'right' ? [op.x - op.w, op.x] : [op.x, op.x + op.w]);
  const entry = (rank, title) => ({ rank, title, fact: 'Dibawakan 49 kali, 2021–2025 · 18× center', setlist: 'Renai Kinshi Jourei' });
  const ten = ["Kagami no Naka no Jeanne d'Arc", 'Manatsu no Christmas Rose', 'Wimbledon e Tsureiteitte', 'Onna no Ko no Dairokkan', 'Usotsuki na Dachou', 'Renai Kinshi Jourei', 'Temodemo no Namida', 'Kinjirareta Futari', 'Manazashi Sayonara', 'Kareha no Station'].map((t, i) => entry(i + 1, t));

  const check = (entries) => {
    const { width, height, ops } = posterLayout({ entries, url: URL_, asOf: '2026-11-12', poolSize: 19 }, measure);
    expect([width, height]).toEqual([1080, 1920]);
    const texts = ops.filter((o) => o.type === 'text');
    for (const op of texts) {
      const [l, r] = span(op);
      const inPanel = op.y > 490 && op.y < 1650;
      expect(l, op.text).toBeGreaterThanOrEqual(inPanel ? 124 : 60);
      expect(r, op.text).toBeLessThanOrEqual(inPanel ? 956 : 1020);
      expect(op.y).toBeLessThan(1860);
    }
    return texts;
  };

  it('fits ten long titles inside the panel and prints the link and the fan-made line', () => {
    const texts = check(ten);
    const values = texts.map((o) => o.text);
    expect(values).toContain(URL_.replace(/^https?:\/\//, ''));
    expect(values).toContain('Karya penggemar · bukan resmi JKT48');
    expect(values).toContain('Fakta dari show log teater Armeniaca, per 12 Nov 2026');
    const rows = texts.filter((o) => o.x === 250 && o.font.includes('Fraunces'));
    expect(rows).toHaveLength(9);
    rows.slice(1).forEach((o, i) => expect(o.y - rows[i].y).toBeGreaterThanOrEqual(80));
  });

  it('wraps an overlong #1 title onto two lines instead of dropping words', () => {
    const title = 'Kagami no Naka no Jeanne d’Arc dan Lagu yang Sangat Panjang Sekali';
    const texts = check([entry(1, title), ...ten.slice(1)]);
    const hero = texts.filter((o) => o.x === 300 && o.font.startsWith('900'));
    expect(hero).toHaveLength(2);
    expect(hero[0].text.startsWith('Kagami')).toBe(true);
  });

  it('copes with a short list', () => {
    expect(check(ten.slice(0, 1)).filter((o) => o.x === 250)).toHaveLength(0);
    check([]);
  });
});
