import { describe, expect, it } from 'vitest';
import { nextShowLine } from '../useEliSchedule';

const at = (day, hour) => new Date(2026, 11, day, hour).getTime();
const show = (day, title = 'Pertaruhan Cinta') => ({ title, date: new Date(2026, 11, day, 19).toISOString() });

describe('nextShowLine', () => {
  it('counts whole days, from midnight to midnight', () => {
    const schedule = { events: [show(28)] };
    expect(nextShowLine(schedule, at(24, 23))).toEqual({ title: 'Pertaruhan Cinta', when: '4 hari lagi' });
    expect(nextShowLine(schedule, at(26, 1)).when).toBe('2 hari lagi');
    expect(nextShowLine(schedule, at(27, 23)).when).toBe('besok');
    expect(nextShowLine(schedule, at(28, 1)).when).toBe('hari ini');
  });

  it('names the nearest show, whatever the order', () => {
    expect(nextShowLine({ events: [show(30, 'Ramune'), show(26), show(1, 'Lewat')] }, at(24, 12)).title).toBe('Pertaruhan Cinta');
  });

  it('is silent without a show in the coming 30 days', () => {
    expect(nextShowLine(null, at(24, 12))).toBeNull();
    expect(nextShowLine({ events: [] }, at(24, 12))).toBeNull();
    expect(nextShowLine({ events: [show(24 + 31)] }, at(24, 12))).toBeNull();
  });
});
