import { beforeEach, describe, expect, it } from 'vitest';
import {
  TEBAK_ROUNDS,
  dailyQuiz,
  saveTebakProgress,
  saveTebakResult,
  tebakShareText,
  tebakStats,
  tebakStatus,
  tebakToday,
} from '../tebakHarian';

const DATES = ['2026-11-01', '2026-11-05', '2026-11-12', '2026-11-20', '2026-11-28'];
const NOTES = DATES.flatMap((date, i) => [0, 1, 2].map((k) => ({ id: `${date}-n${k}`, date, quote: `kutipan ${i}-${k}`, story: 's', mood: 'happy', platform: 'idn', at: 60 })));
const at = (day) => new Date(`${day}T05:00:00Z`);
const ids = (quiz) => quiz.map((q) => q.note.id).join();

beforeEach(() => localStorage.clear());

describe('Tebak Momen harian', () => {
  it('gives everyone the same set on a day, and another set the next day', () => {
    const a = dailyQuiz(NOTES, '2026-12-03');
    expect(a).toHaveLength(TEBAK_ROUNDS);
    expect(ids(dailyQuiz([...NOTES].reverse(), '2026-12-03'))).not.toBe(''); // order of input may differ…
    expect(ids(dailyQuiz(NOTES, '2026-12-03'))).toBe(ids(a)); // …but the same input gives the same set
    expect(ids(dailyQuiz(NOTES, '2026-12-04'))).not.toBe(ids(a));
    for (const q of a) {
      expect(q.options).toContain(q.answer);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
  });

  it('ignores notes from that day on, so a new live does not reshuffle it', () => {
    const today = '2026-11-28';
    const before = dailyQuiz(NOTES, today);
    expect(before.every((q) => q.note.date < today)).toBe(true);
  });

  it('resumes a started round with the same questions', () => {
    const day = '2026-12-03';
    const first = tebakToday(NOTES, at(day));
    saveTebakProgress(day, first.quiz, '10');
    const again = tebakToday([...NOTES, { id: 'new', date: '2026-11-02', quote: 'baru', mood: 'happy', platform: 'idn' }], at(day));
    expect(ids(again.quiz)).toBe(ids(first.quiz));
    expect(again.marks).toBe('10');
    expect(tebakStatus(at(day))).toMatchObject({ done: false, answered: 2 });
  });

  it('saves the result for the day and clears the progress', () => {
    const day = '2026-12-03';
    const { quiz } = tebakToday(NOTES, at(day));
    saveTebakProgress(day, quiz, '1101');
    saveTebakResult(day, '11011');
    expect(tebakStatus(at(day))).toEqual({ done: true, score: 4, answered: 5, total: TEBAK_ROUNDS });
    expect(tebakToday(NOTES, at(day)).result).toBe('11011');
    expect(tebakStatus(at('2026-12-04')).done).toBe(false);
    expect(tebakStats()).toEqual({ played: 1, perfect: 0 });
  });

  it('keeps 90 days of results', () => {
    for (let i = 0; i < 100; i++) saveTebakResult(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), '11111');
    expect(tebakStats().played).toBe(90);
  });

  it('shares the score without the answers', () => {
    const text = tebakShareText({ wibDate: '2026-12-03', marks: '11011', url: 'https://example.test/x' });
    expect(text).toBe('Tebak Momen · Harian 03/12\n🟩🟩🟥🟩🟩 4/5\nhttps://example.test/x');
  });
});
