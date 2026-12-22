/**
 * useTheaterTotal — Eli's live theater-show total and the round shows behind
 * her (lib/showMilestone), for the home page. A show counts from the day
 * after it airs, the same rule as LiveCounter on /schedule.
 */

import { useEffect, useMemo, useState } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import { liveTheaterTotal, passedMilestones } from '../lib/showMilestone';

// One request for every component that asks; a failed one is tried again.
let request = null;
const loadShowLog = () => {
  request ??= fetch('/data/eli-show-log.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => {
      request = null;
      return null;
    });
  return request;
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** → { total, lastShow, milestones, ... } from the merged schedule's `events`. */
export const useTheaterTotal = (events) => {
  const [showLog, setShowLog] = useState(null);
  const [todayMs] = useState(startOfToday);
  useEffect(() => {
    let cancelled = false;
    loadShowLog().then((d) => {
      if (!cancelled) setShowLog(d);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return useMemo(() => {
    const live = liveTheaterTotal({ events, careerStats: SITE_CONFIG.eli.careerStats, showLog, nowMs: todayMs });
    return { ...live, milestones: passedMilestones(showLog?.shows, live.total) };
  }, [events, showLog, todayMs]);
};
