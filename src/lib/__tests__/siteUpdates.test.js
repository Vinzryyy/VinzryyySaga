import { beforeEach, describe, expect, it } from 'vitest';
import { isNewSince, latestDate, markSeen, readLastSeen } from '../siteUpdates';
import { ELI_PROJECTS } from '../../data/eliProfile';
import { SITE_UPDATES, revoiceUpdate } from '../../data/siteUpdates';

describe('siteUpdates', () => {
  beforeEach(() => localStorage.clear());

  it('marks nothing new on a first visit, then only newer updates', () => {
    const u = { date: '2026-11-24' };
    expect(isNewSince(u, null)).toBe(false);
    expect(isNewSince(u, '2026-11-23')).toBe(true);
    expect(isNewSince(u, '2026-11-24')).toBe(false);
  });

  it('remembers the last visit in this browser', () => {
    expect(readLastSeen()).toBe(null);
    markSeen('2026-11-24');
    expect(readLastSeen()).toBe('2026-11-24');
  });

  it('data is newest first with valid dates and internal links', () => {
    const dates = SITE_UPDATES.map((u) => u.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    for (const u of SITE_UPDATES) {
      expect(u.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(u.to.startsWith('/')).toBe(true);
      expect(u.title && u.text && u.icon).toBeTruthy();
    }
    expect(latestDate(SITE_UPDATES)).toBe(dates[0]);
  });

  it("REVOICE has one line, for Eli's newest episode, and a newer episode replaces it", () => {
    const lines = SITE_UPDATES.filter((u) => u.title.startsWith('REVOICE'));
    expect(lines).toEqual([revoiceUpdate()]);
    const project = ELI_PROJECTS.find((p) => p.id === 'revoice');
    const newest = project.episodes.at(-1);
    expect(lines[0]).toMatchObject({ date: newest.date, title: `REVOICE: ${newest.song}`, to: '/profile#project-revoice' });

    const ep = (song, date) => ({ song, date, url: 'https://www.youtube.com/watch?v=xxxxxxxxxxx', members: ['Helisma Putri'] });
    const one = revoiceUpdate([{ ...project, episodes: [ep('Lagu A', '2026-08-10')] }]);
    expect(one).toMatchObject({ date: '2026-08-10', title: 'REVOICE: Lagu A', text: 'Episode pertama Eli di JKT48 Vocal Project "REVOICE", tayang 10 Agustus.' });
    const two = revoiceUpdate([{ ...project, episodes: [ep('Lagu A', '2026-08-10'), ep('Lagu B', '2026-12-14')] }]);
    expect(two).toMatchObject({ date: '2026-12-14', title: 'REVOICE: Lagu B' });
    expect(two.text).toBe('Episode kedua Eli di JKT48 Vocal Project "REVOICE", tayang 14 Desember. Tonton bersama episode sebelumnya di Diskografi.');
    expect(revoiceUpdate([{ ...project, episodes: [] }])).toBeNull();
  });
});
