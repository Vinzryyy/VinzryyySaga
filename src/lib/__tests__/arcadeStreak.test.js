import { beforeEach, describe, expect, it } from 'vitest';
import {
  STREAK_FREEZE_COST,
  STREAK_FREEZE_MAX,
  STREAK_REPAIR_COST,
  STREAK_REPAIR_DAYS,
  ackMilestone,
  buyFreeze,
  dayDiff,
  loadStreak,
  markDayDone,
  repairStreak,
  settle,
  streakStatus,
} from '../arcadeStreak';
import { addBuah, getBuah } from '../petikanStorage';

// Noon WIB on a given day, so the WIB date is unambiguous.
const at = (day) => new Date(`${day}T05:00:00Z`);

const doDays = (days) => days.forEach((d) => markDayDone(at(d)));

beforeEach(() => localStorage.clear());

describe('arcade streak', () => {
  it('counts consecutive WIB days once each', () => {
    expect(markDayDone(at('2026-12-01')).current).toBe(1);
    expect(markDayDone(at('2026-12-01')).current).toBe(1);
    expect(markDayDone(at('2026-12-02')).current).toBe(2);
    const s = streakStatus(at('2026-12-02'));
    expect(s).toMatchObject({ current: 2, best: 2, doneToday: true });
  });

  it('uses the WIB day, not UTC', () => {
    // 2026-12-01 18:00 UTC is already 2 Dec 01:00 WIB.
    markDayDone(new Date('2026-12-01T03:00:00Z'));
    expect(markDayDone(new Date('2026-12-01T18:00:00Z')).current).toBe(2);
  });

  it('a missed day breaks the streak gently and keeps it repairable', () => {
    doDays(['2026-12-01', '2026-12-02', '2026-12-03']);
    const s = streakStatus(at('2026-12-05'));
    expect(s.current).toBe(0);
    expect(s.best).toBe(3);
    expect(s.canRepair).toBe(true);
    expect(s.brokenLength).toBe(3);
    expect(streakStatus(at(`2026-12-0${5 + STREAK_REPAIR_DAYS + 1}`)).canRepair).toBe(false);
  });

  it('freezes cover missed days automatically, and only when there are enough', () => {
    addBuah(30);
    doDays(['2026-12-01', '2026-12-02']);
    expect(buyFreeze()).toBe(true);
    expect(buyFreeze()).toBe(true);
    expect(buyFreeze()).toBe(false); // at most STREAK_FREEZE_MAX
    expect(getBuah()).toBe(30 - 2 * STREAK_FREEZE_COST);
    expect(loadStreak().freezes).toBe(STREAK_FREEZE_MAX);
    // Two missed days (3rd, 4th), back on the 5th: both freezes used.
    const s = streakStatus(at('2026-12-05'));
    expect(s).toMatchObject({ current: 2, freezes: 0, froze: 2 });
    expect(markDayDone(at('2026-12-05')).current).toBe(3);
  });

  it('three missed days with two freezes still break it, and keep the freezes', () => {
    const s = settle({ last: '2026-12-01', current: 5, best: 5, freezes: 2, broken: null, seen: [], froze: null }, '2026-12-05');
    expect(s.current).toBe(0);
    expect(s.freezes).toBe(2);
    expect(s.broken).toEqual({ length: 5, last: '2026-12-01', on: '2026-12-05' });
  });

  it('a freeze needs buah', () => {
    expect(buyFreeze()).toBe(false);
  });

  it('repair brings the old length back and adds the days since', () => {
    addBuah(30);
    doDays(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
    markDayDone(at('2026-12-06')); // the 5th was missed: broken, then day 1
    expect(streakStatus(at('2026-12-06')).current).toBe(1);
    expect(repairStreak(at('2026-12-06'))).toBe(5);
    expect(getBuah()).toBe(30 - STREAK_REPAIR_COST);
    expect(markDayDone(at('2026-12-07')).current).toBe(6);
    expect(streakStatus(at('2026-12-07')).canRepair).toBe(false);
  });

  it('repair with nothing done since lets today continue the streak', () => {
    addBuah(30);
    doDays(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(repairStreak(at('2026-12-06'))).toBe(3);
    expect(markDayDone(at('2026-12-06')).current).toBe(4);
  });

  it('celebrates 7, 30 and 100 once per run', () => {
    const days = Array.from({ length: 7 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
    let last;
    days.forEach((d) => { last = markDayDone(at(d)); });
    expect(last.milestone).toBe(7);
    expect(streakStatus(at('2026-12-07')).milestone).toBe(7);
    ackMilestone(7);
    expect(streakStatus(at('2026-12-07')).milestone).toBe(null);
  });

  it('survives garbage in storage', () => {
    localStorage.setItem('armeniaca_streak_v1', '{not json');
    expect(streakStatus(at('2026-12-01')).current).toBe(0);
    localStorage.setItem('armeniaca_streak_v1', JSON.stringify({ last: 'x', current: 'y', freezes: 99 }));
    expect(loadStreak()).toMatchObject({ last: null, current: 0, freezes: STREAK_FREEZE_MAX });
  });

  it('dayDiff counts calendar days', () => {
    expect(dayDiff('2026-12-31', '2027-01-01')).toBe(1);
    expect(dayDiff('2026-02-28', '2026-03-01')).toBe(1);
  });
});
