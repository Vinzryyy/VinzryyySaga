/**
 * Eli's lifetime theater-show count and the round shows behind her.
 *
 * The count is a manual baseline plus the theater shows on the schedule
 * that aired after it. Two baselines exist: the per-show log
 * (public/data/eli-show-log.json) and the weekly #JumlahShowJKT48 total in
 * siteConfig.eli.careerStats; the newer one wins. Shared by LiveCounter on
 * /schedule and the home page (hooks/useTheaterTotal) so they always agree.
 */

// Theater = SHOW + in-theater EVENT (not Video Call); mirrors count-eli-shows.py.
export const isTheaterEntry = (entry) =>
  entry?.kind === 'SHOW' || (entry?.kind === 'EVENT' && !entry.is_video_call);

/**
 * The end of the baseline day in Jakarta, in ms. A date-only string parses as
 * 07:00 WIB, so that day's own evening show would be counted a second time.
 */
export const baselineEndMs = (asOfDate) =>
  asOfDate ? new Date(`${asOfDate.slice(0, 10)}T23:59:59+07:00`).getTime() : null;

/** The newer of the two baselines → { total, asOfDate }. */
export const pickBaseline = (careerStats, showLog) => {
  const logIsNewer =
    showLog?.asOfDate && (!careerStats?.asOfDate || showLog.asOfDate >= careerStats.asOfDate);
  if (logIsNewer) return { total: showLog.totalShows ?? 0, asOfDate: showLog.asOfDate };
  return {
    total: careerStats?.theater ?? showLog?.totalShows ?? 0,
    asOfDate: careerStats?.asOfDate ?? showLog?.asOfDate ?? null,
  };
};

/**
 * Baseline + theater shows dated after the baseline day and not after
 * `nowMs` (future shows don't count until they air).
 * → { total, baseline, delta, asOfDate, lastShow }
 */
export const liveTheaterTotal = ({ events, careerStats, showLog, nowMs = Date.now() }) => {
  const { total: baseline, asOfDate } = pickBaseline(careerStats, showLog);
  const asOfMs = baselineEndMs(asOfDate);
  let delta = 0;
  let lastShow = null;
  (events || []).forEach((entry) => {
    if (!isTheaterEntry(entry)) return;
    const ms = new Date(entry.date).getTime();
    if (Number.isNaN(ms) || ms > nowMs) return;
    if (asOfMs != null && ms > asOfMs) delta += 1;
    if (!lastShow || ms > new Date(lastShow.date).getTime()) lastShow = entry;
  });
  return { total: baseline + delta, baseline, delta, asOfDate, lastShow };
};

/**
 * The round shows (100, 200, …) Eli has behind her, from the per-show log,
 * with their place on a track from her first show to `total`.
 * 420 → [{ no: 100, date: '2019-12-15', pct: 23.8 }, …, { no: 400, date: '2026-07-24', pct: 95.2 }]
 */
export const passedMilestones = (shows, total, step = 100) =>
  (shows || [])
    .filter((s) => s.no > 0 && s.no % step === 0 && s.no <= total)
    .map((s) => ({ no: s.no, date: s.date, pct: (s.no / total) * 100 }));
