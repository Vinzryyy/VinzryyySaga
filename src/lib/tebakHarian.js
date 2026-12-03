/**
 * Tebak Momen harian (P2): the same five questions for everyone each WIB
 * day, a saved score, and a share line, so the game has a daily rhythm like
 * the rest of "Hari ini". The random mode stays as "Latihan".
 *
 * The day's set comes only from notes of lives BEFORE that day, so notes
 * added from today's live don't reshuffle it halfway. A visitor's started
 * set is saved with their progress (note ids + options), so a reload never
 * changes the questions under them.
 *
 * Kept in this browser (key armeniaca_tebak_v1):
 *   { days: { 'YYYY-MM-DD': '10110' }, progress: { date, q: [{ id, options }], marks } | null }
 * '1' = right, '0' = wrong, in question order.
 */

import { buildQuiz } from './eliNotes';
import { hashSeed, makeRng } from './memoryGame';
import { getJakartaDate } from './petikanStorage';

export const TEBAK_ROUNDS = 5;
const KEY = 'armeniaca_tebak_v1';
const KEEP_DAYS = 90;

const isMarks = (v) => typeof v === 'string' && /^[01]{1,10}$/.test(v);

const load = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    const days = {};
    if (v && v.days && typeof v.days === 'object') {
      for (const [d, m] of Object.entries(v.days)) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && isMarks(m)) days[d] = m;
    }
    const p = v && v.progress;
    const progress = p && typeof p.date === 'string' && Array.isArray(p.q) && (p.marks === '' || isMarks(p.marks)) ? p : null;
    return { days, progress };
  } catch {
    return { days: {}, progress: null };
  }
};

const save = (s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: the round still plays, it just isn't remembered */
  }
};

/** The day's questions: [{ note, options, answer }]. Same for everyone. */
export const dailyQuiz = (notes, wibDate) =>
  buildQuiz((notes || []).filter((n) => n.date < wibDate), TEBAK_ROUNDS, makeRng(hashSeed(`tebak-momen:${wibDate}`)));

/** Rebuild a saved set from note ids; null when a note is gone. */
const fromSaved = (notes, q) => {
  const byId = new Map((notes || []).map((n) => [n.id, n]));
  const out = q.map(({ id, options }) => {
    const note = byId.get(id);
    return note && Array.isArray(options) && options.includes(note.date) ? { note, options, answer: note.date } : null;
  });
  return out.every(Boolean) && out.length ? out : null;
};

/**
 * Today's state for the page: { today, quiz, marks, result }.
 * result is the finished marks string, or null while still playing.
 */
export const tebakToday = (notes, now = new Date()) => {
  const today = getJakartaDate(now);
  const s = load();
  const result = s.days[today] || null;
  const saved = s.progress && s.progress.date === today ? s.progress : null;
  const quiz = (saved && fromSaved(notes, saved.q)) || dailyQuiz(notes, today);
  return { today, quiz, marks: saved && fromSaved(notes, saved.q) ? saved.marks : '', result };
};

/** Save an answer of today's round. */
export const saveTebakProgress = (today, quiz, marks) => {
  const s = load();
  s.progress = { date: today, q: quiz.map((x) => ({ id: x.note.id, options: x.options })), marks };
  save(s);
};

/** Finish today's round; keeps the last KEEP_DAYS days. */
export const saveTebakResult = (today, marks) => {
  const s = load();
  s.days[today] = marks;
  const keep = Object.keys(s.days).sort().slice(-KEEP_DAYS);
  s.days = Object.fromEntries(keep.map((d) => [d, s.days[d]]));
  s.progress = null;
  save(s);
};

const score = (marks) => [...marks].filter((c) => c === '1').length;

/** For "Hari ini": { done, score, answered, total }. */
export const tebakStatus = (now = new Date()) => {
  const today = getJakartaDate(now);
  const s = load();
  const result = s.days[today];
  const answered = result ? result.length : s.progress && s.progress.date === today ? s.progress.marks.length : 0;
  return { done: Boolean(result), score: result ? score(result) : 0, answered, total: TEBAK_ROUNDS };
};

/** Days played and perfect rounds, for the result card. */
export const tebakStats = () => {
  const { days } = load();
  const all = Object.values(days);
  return { played: all.length, perfect: all.filter((m) => score(m) === m.length).length };
};

/** "Tebak Momen · Harian 03/12\n🟩🟩🟥🟩🟩 4/5\n<url>" — never shows an answer. */
export const tebakShareText = ({ wibDate, marks, url }) => {
  const [, mm, dd] = (wibDate || '').split('-');
  const row = [...marks].map((c) => (c === '1' ? '🟩' : '🟥')).join('');
  return `Tebak Momen · Harian ${dd}/${mm}\n${row} ${score(marks)}/${marks.length}\n${url}`;
};

export { score as tebakScore };
