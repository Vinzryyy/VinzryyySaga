/**
 * useEliSchedule — shared loader for Eli's schedule (scraped
 * /data/eli-schedule.json merged with /data/eli-schedule.manual.json,
 * see src/lib/scheduleSource.js).
 *
 * EliStatusHero (full status section) and the home page's first screen (one
 * line, nextShowLine) both need the same data. Module-level promise cache
 * dedupes the HTTP request so mounting both components only fetches once.
 *
 * Exports `deriveLiveState` so each consumer can reuse the same
 * idle/upcoming/imminent/live classification logic.
 */

import { useEffect, useState } from 'react';
import { loadSchedule } from '../lib/scheduleSource';

export const IMMINENT_MS = 24 * 60 * 60 * 1000;
export const UPCOMING_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const ONGOING_GRACE_MS = 2 * 60 * 60 * 1000;

export const useEliSchedule = () => {
  const [schedule, setSchedule] = useState(null);
  useEffect(() => {
    let cancelled = false;
    loadSchedule()
      .then((data) => { if (!cancelled) setSchedule(data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  return schedule;
};

export const pickNextEvent = (schedule, nowMs) => {
  const events = schedule?.events || [];
  return (
    events
      .filter((e) => {
        const t = new Date(e.date).getTime();
        if (Number.isNaN(t)) return false;
        return t >= nowMs - ONGOING_GRACE_MS;
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date))[0] || null
  );
};

export const deriveLiveState = ({ schedule, idnLive, showroomLive, now }) => {
  const isIdnLive = !!idnLive?.isLive;
  const isShowroomLive = !!showroomLive?.isLive;
  const anyLive = isIdnLive || isShowroomLive;
  const nextEvent = pickNextEvent(schedule, now);
  const diffToNext = nextEvent ? new Date(nextEvent.date).getTime() - now : null;
  let state = 'idle';
  if (anyLive) state = 'live';
  else if (diffToNext != null && diffToNext <= IMMINENT_MS) state = 'imminent';
  else if (diffToNext != null && diffToNext <= UPCOMING_WINDOW_MS) state = 'upcoming';
  return { state, nextEvent, diffToNext, isIdnLive, isShowroomLive };
};

/**
 * Eli's next show for one line of text, or null when nothing is planned within
 * the upcoming window: { title, when: 'hari ini' | 'besok' | 'N hari lagi' }.
 */
export const nextShowLine = (schedule, now) => {
  const event = pickNextEvent(schedule, now);
  if (!event?.title || new Date(event.date).getTime() - now > UPCOMING_WINDOW_MS) return null;
  const midnight = (date) => new Date(date).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(event.date) - midnight(now)) / (24 * 60 * 60 * 1000));
  return { title: event.title, when: days > 1 ? `${days} hari lagi` : days === 1 ? 'besok' : 'hari ini' };
};
