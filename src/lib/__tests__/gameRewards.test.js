import { beforeEach, describe, expect, it } from 'vitest';
import { GAME_BUAH_PER_DAY, claimGameBuah, gameBuahToday } from '../gameRewards';
import { BUAH_CAP, addBuah, getBuah, spendBuah } from '../petikanStorage';

const at = (day) => new Date(`${day}T05:00:00Z`);

beforeEach(() => localStorage.clear());

describe('arcade buah', () => {
  it('pays each game once a day', () => {
    expect(claimGameBuah('memory', 2, at('2026-12-02'))).toEqual({ added: 2, reason: 'ok' });
    expect(claimGameBuah('memory', 2, at('2026-12-02'))).toEqual({ added: 0, reason: 'already' });
    expect(getBuah()).toBe(2);
    expect(claimGameBuah('memory', 1, at('2026-12-03'))).toEqual({ added: 1, reason: 'ok' });
  });

  it('stops at the daily total', () => {
    const d = at('2026-12-02');
    claimGameBuah('memory', 2, d);
    claimGameBuah('tebak', 2, d);
    claimGameBuah('kapan', 2, d);
    expect(claimGameBuah('irama', 2, d)).toEqual({ added: 1, reason: 'partial' });
    expect(claimGameBuah('sorter', 1, d)).toEqual({ added: 0, reason: 'daily-max' });
    expect(gameBuahToday(d)).toMatchObject({ total: GAME_BUAH_PER_DAY, max: GAME_BUAH_PER_DAY });
  });

  it('keeps today\'s slot when the wallet is full', () => {
    const d = at('2026-12-02');
    addBuah(BUAH_CAP);
    expect(claimGameBuah('memory', 2, d)).toEqual({ added: 0, reason: 'full' });
    spendBuah(5);
    expect(claimGameBuah('memory', 2, d)).toEqual({ added: 2, reason: 'ok' });
  });

  it('fills a nearly full wallet only up to the cap', () => {
    addBuah(BUAH_CAP - 1);
    expect(claimGameBuah('memory', 2, at('2026-12-02'))).toEqual({ added: 1, reason: 'partial' });
    expect(getBuah()).toBe(BUAH_CAP);
  });

  it('ignores games outside the table', () => {
    expect(claimGameBuah('armepack', 5, at('2026-12-02')).reason).toBe('unknown');
    expect(getBuah()).toBe(0);
  });
});
