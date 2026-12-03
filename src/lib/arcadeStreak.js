/**
 * The arcade streak: consecutive WIB days on which the visitor finished at
 * least one item of "Hari ini" (the ArmePack pluck, Kuis Helisma, Pasangkan
 * Momen harian, Tebak Momen harian, Kapan Ini?). Each of those calls
 * markDayDone() when it's finished; the hub also calls it when it sees a
 * finished item, so days done before this code shipped still count.
 *
 * The research behind it (reports/Ide mini game baru, P1): a streak tunes a
 * habit, it doesn't grow the site. So it stays gentle:
 *   - freezes bought with buah (at most 2) cover missed days automatically;
 *   - a broken streak can be repaired with buah for a few days;
 *   - 7, 30 and 100 days get a celebration with a card to share;
 *   - no red "you lost it" screen, ever.
 *
 * Kept in this browser (key armeniaca_streak_v1):
 *   { last, current, best, freezes, broken: { length, last, on } | null,
 *     seen: [7, …], froze: { days, on } | null }
 */

import { getBuah, getJakartaDate, spendBuah } from './petikanStorage';

export const STREAK_FREEZE_COST = 10;
export const STREAK_FREEZE_MAX = 2;
export const STREAK_REPAIR_COST = 20;
/** A broken streak can be repaired on the day it's noticed and this many days after. */
export const STREAK_REPAIR_DAYS = 3;
export const STREAK_MILESTONES = [7, 30, 100];

const KEY = 'armeniaca_streak_v1';
const DAY_MS = 86400000;

const EMPTY = { last: null, current: 0, best: 0, freezes: 0, broken: null, seen: [], froze: null };

/** Whole days from 'YYYY-MM-DD' a to b (b later → positive). */
export const dayDiff = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);

const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export const loadStreak = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (!v || typeof v !== 'object') return { ...EMPTY };
    return {
      last: isDay(v.last) ? v.last : null,
      current: Math.max(0, Number(v.current) || 0),
      best: Math.max(0, Number(v.best) || 0),
      freezes: Math.min(STREAK_FREEZE_MAX, Math.max(0, Number(v.freezes) || 0)),
      broken: v.broken && isDay(v.broken.on) && isDay(v.broken.last) ? { length: Math.max(0, Number(v.broken.length) || 0), last: v.broken.last, on: v.broken.on } : null,
      seen: Array.isArray(v.seen) ? v.seen.filter((n) => STREAK_MILESTONES.includes(n)) : [],
      froze: v.froze && isDay(v.froze.on) ? { days: Math.max(0, Number(v.froze.days) || 0), on: v.froze.on } : null,
    };
  } catch {
    return { ...EMPTY };
  }
};

const save = (s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: the streak lives for this visit only */
  }
};

/**
 * Bring the state up to `today`: missed days are covered by freezes when
 * there are enough of them, otherwise the streak breaks (kept in `broken`
 * so it can be repaired). Pure.
 */
export const settle = (s, today) => {
  if (!s.last || s.current === 0) return s;
  const gap = dayDiff(s.last, today);
  if (gap <= 1) return s;
  const missed = gap - 1;
  if (s.freezes >= missed) {
    return { ...s, freezes: s.freezes - missed, last: addDays(today, -1), froze: { days: missed, on: today } };
  }
  return { ...s, current: 0, broken: { length: s.current, last: s.last, on: today }, seen: [] };
};

const repairable = (s, today) => Boolean(s.broken && s.broken.length > 1 && dayDiff(s.broken.on, today) <= STREAK_REPAIR_DAYS);

/** Settle, save, and describe the streak for the UI. */
export const streakStatus = (now = new Date()) => {
  const today = getJakartaDate(now);
  const before = loadStreak();
  const s = settle(before, today);
  if (s !== before) save(s);
  const doneToday = s.last === today;
  const milestone = [...STREAK_MILESTONES].reverse().find((m) => s.current >= m && !s.seen.includes(m)) || null;
  return {
    current: s.current,
    best: s.best,
    freezes: s.freezes,
    freezeMax: STREAK_FREEZE_MAX,
    doneToday,
    canRepair: repairable(s, today),
    brokenLength: s.broken ? s.broken.length : 0,
    froze: s.froze && s.froze.on === today ? s.froze.days : 0,
    milestone,
  };
};

/** Count today. → { current, milestone } (milestone: a number just reached, or null). */
export const markDayDone = (now = new Date()) => {
  const today = getJakartaDate(now);
  const s = settle(loadStreak(), today);
  if (s.last === today) {
    save(s);
    return { current: s.current, milestone: null };
  }
  const current = s.current + 1;
  const next = { ...s, last: today, current, best: Math.max(s.best, current) };
  save(next);
  return { current, milestone: STREAK_MILESTONES.includes(current) && !next.seen.includes(current) ? current : null };
};

/** Buy one freeze for STREAK_FREEZE_COST buah. → true when bought. */
export const buyFreeze = () => {
  const s = loadStreak();
  if (s.freezes >= STREAK_FREEZE_MAX || getBuah() < STREAK_FREEZE_COST) return false;
  if (!spendBuah(STREAK_FREEZE_COST)) return false;
  save({ ...s, freezes: s.freezes + 1 });
  try {
    window.dispatchEvent(new CustomEvent('aprikot:buah'));
  } catch {
    /* no window */
  }
  return true;
};

/**
 * Repair a recently broken streak for STREAK_REPAIR_COST buah: the old
 * length comes back and the days done since the break add on top.
 * → the new length, or 0 when it couldn't be repaired.
 */
export const repairStreak = (now = new Date()) => {
  const today = getJakartaDate(now);
  const s = settle(loadStreak(), today);
  if (!repairable(s, today) || getBuah() < STREAK_REPAIR_COST) return 0;
  if (!spendBuah(STREAK_REPAIR_COST)) return 0;
  const current = s.broken.length + s.current;
  const last = s.current > 0 ? s.last : addDays(today, -1);
  save({ ...s, current, last, best: Math.max(s.best, current), broken: null, seen: STREAK_MILESTONES.filter((m) => m <= current) });
  try {
    window.dispatchEvent(new CustomEvent('aprikot:buah'));
  } catch {
    /* no window */
  }
  return current;
};

/** The celebration for `milestone` was shown. */
export const ackMilestone = (milestone) => {
  const s = loadStreak();
  if (!STREAK_MILESTONES.includes(milestone) || s.seen.includes(milestone)) return;
  save({ ...s, seen: [...s.seen, ...STREAK_MILESTONES.filter((m) => m <= milestone && !s.seen.includes(m))] });
};
