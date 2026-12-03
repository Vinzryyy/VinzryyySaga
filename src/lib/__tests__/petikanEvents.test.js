import { beforeEach, describe, expect, it } from 'vitest';
import { EVENT_CARDS } from '../../data/petikanEventCards';
import { eventNotices, eventPhase, grantEventCardsOnPluck, loadEventCards } from '../petikanEvents';

const card = EVENT_CARDS.find((c) => c.id === 'edisi-15-tahun-jkt48');

beforeEach(() => localStorage.clear());

describe('ArmePack event cards', () => {
  it('the 15 Tahun window is 17–19 Dec 2026, inclusive', () => {
    expect(eventPhase(card, '2026-12-16')).toBe('soon');
    expect(eventPhase(card, '2026-12-17')).toBe('open');
    expect(eventPhase(card, '2026-12-19')).toBe('open');
    expect(eventPhase(card, '2026-12-20')).toBe('over');
  });

  it('a pluck inside the window wins the card once', () => {
    expect(grantEventCardsOnPluck('2026-12-16')).toEqual([]);
    expect(grantEventCardsOnPluck('2026-12-18').map((c) => c.id)).toEqual([card.id]);
    expect(grantEventCardsOnPluck('2026-12-19')).toEqual([]);
    expect(loadEventCards()[card.id]).toEqual({ at: '2026-12-18' });
  });

  it('after the window it can no longer be won', () => {
    expect(grantEventCardsOnPluck('2026-12-20')).toEqual([]);
    expect(loadEventCards()).toEqual({});
  });

  it('teases two weeks ahead, invites while open, and goes quiet once won or over', () => {
    expect(eventNotices('2026-12-01')).toEqual([]);
    expect(eventNotices('2026-12-05')).toEqual([{ card, phase: 'soon', days: 12 }]);
    expect(eventNotices('2026-12-17')).toEqual([{ card, phase: 'open', days: 0 }]);
    grantEventCardsOnPluck('2026-12-17');
    expect(eventNotices('2026-12-18')).toEqual([]);
    localStorage.clear();
    expect(eventNotices('2026-12-21')).toEqual([]);
  });

  it('ignores unknown or broken entries in storage', () => {
    localStorage.setItem('aprikot_event_cards', JSON.stringify({ nope: { at: '2026-01-01' }, [card.id]: 5 }));
    expect(loadEventCards()).toEqual({});
  });
});
