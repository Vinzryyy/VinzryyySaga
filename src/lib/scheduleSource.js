/**
 * scheduleSource — one loader for Eli's schedule, merging these sources:
 *
 *   /data/eli-schedule.json         scraped from jkt48.com by GH Actions
 *   /data/eli-schedule.jkt48connect.json  Eli's shows from the JKT48Connect API
 *                                   (scripts/fetch-jkt48connect-schedule.mjs)
 *   RTDB /eli_schedule              entries saved from /admin/jadwal (docs/admin-jadwal.md)
 *   /data/eli-schedule.manual.json  hand-written entries (see docs/manual-schedule.md)
 *
 * Manual entries are normalized to the scraped event shape so every
 * consumer (status hero, /schedule list + calendar, setlist counts,
 * Town almanak) treats them the same. When the scraper later finds the
 * same event (same WIB day + start time + type), the scraped copy wins
 * because it carries cast lists, quotas and the exact jkt48.com URL;
 * after that, admin-page entries win over the JSON file.
 *
 * The admin entries are read through the RTDB REST endpoint (a plain
 * fetch of /eli_schedule.json) so public pages don't pull in the
 * Firebase SDK just to show the schedule.
 *
 * No browser-only APIs here — scripts/check-manual-schedule.js imports
 * this module in Node to validate the manual file.
 */

import { dayKeyWIB, eventType } from '../utils/calendar.js';
import { isStale } from '../utils/freshness.js';

export const SCHEDULE_URL = '/data/eli-schedule.json';
export const MANUAL_SCHEDULE_URL = '/data/eli-schedule.manual.json';
export const CONNECT_SCHEDULE_URL = '/data/eli-schedule.jkt48connect.json';
export const ADMIN_SCHEDULE_PATH = 'eli_schedule';
/** The official schedule, for when ours may be missing shows. */
export const OFFICIAL_SCHEDULE_URL = 'https://jkt48.com/schedule';
/**
 * Days without an answer from an official source before the site says its
 * schedule may be incomplete. The bots stamp their files at least daily, so
 * this leaves room for a few late or failed runs.
 */
export const BOTS_STOPPED_DAYS = 3;

// import.meta.env is undefined when this module runs in Node (scripts/).
const databaseUrl = () => import.meta.env?.VITE_FIREBASE_DATABASE_URL?.replace(/\/+$/, '') || null;

const KINDS = new Set(['SHOW', 'EXCLUSIVE', 'EVENT', 'GENERAL']);
const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const defaultVenue = (kind, isVideoCall) => {
  if (kind === 'SHOW') return 'JKT48 Theater';
  if (kind === 'EXCLUSIVE') return 'JKT48 Personal M&G Festival';
  if (kind === 'EVENT') return isVideoCall ? 'Video Call (online)' : 'JKT48 Event';
  return 'JKT48 Off-site Event';
};

/**
 * Validate + normalize one manual entry.
 * Returns { event } on success or { error } describing what's wrong.
 *
 * Minimal entry: { "title": "Aitakatta", "date": "2026-11-21", "start_time": "19:00" }
 * `date` may also be a full ISO timestamp with offset.
 */
export const normalizeManualEvent = (raw, source = 'manual') => {
  if (!raw || typeof raw !== 'object') return { error: 'entry is not an object' };
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) return { error: 'missing "title"' };

  const kind = raw.kind ? String(raw.kind).toUpperCase() : 'SHOW';
  if (!KINDS.has(kind)) {
    return { error: `"kind" must be one of ${[...KINDS].join(', ')} (got "${raw.kind}")` };
  }

  const start = raw.start_time ? String(raw.start_time) : null;
  if (start && !TIME_RE.test(start)) return { error: `"start_time" must be HH:MM (got "${start}")` };
  const end = raw.end_time ? String(raw.end_time) : null;
  if (end && !TIME_RE.test(end)) return { error: `"end_time" must be HH:MM (got "${end}")` };

  if (!raw.date) return { error: 'missing "date"' };
  const dateStr = String(raw.date);
  // Date-only values are WIB wall-clock dates; anchor them to +07:00 so
  // the event lands on the same day for every viewer.
  const iso = DATE_ONLY_RE.test(dateStr) ? `${dateStr}T${start || '00:00'}:00+07:00` : dateStr;
  if (Number.isNaN(new Date(iso).getTime())) return { error: `invalid "date" (got "${dateStr}")` };

  const isVideoCall = raw.is_video_call === true;
  return {
    event: {
      kind,
      code: raw.code || `manual-${dayKeyWIB(iso)}-${start || 'allday'}-${kind.toLowerCase()}`,
      title,
      date: iso,
      start_time: start,
      end_time: end,
      category: raw.category || null,
      team: raw.team || (kind === 'SHOW' ? 'DREAM' : null),
      venue: raw.venue || defaultVenue(kind, isVideoCall),
      members: Array.isArray(raw.members) ? raw.members : [],
      eli_jalur: Array.isArray(raw.eli_jalur) ? raw.eli_jalur : undefined,
      sold_out: raw.sold_out === true,
      remaining_total: Number.isFinite(raw.remaining_total) ? raw.remaining_total : undefined,
      is_birthday_show: raw.is_birthday_show === true,
      is_video_call: isVideoCall,
      url: raw.url || 'https://jkt48.com/schedule',
      unit_song: raw.unit_song || undefined,
      position: raw.position || undefined,
      partner: raw.partner || undefined,
      note: raw.note || undefined,
      source,
      id: raw.id || undefined,
      updatedAt: Number.isFinite(raw.updatedAt) ? new Date(raw.updatedAt).toISOString() : undefined,
    },
  };
};

/** Normalize the whole manual file. Returns { events, errors[] }. */
export const normalizeManualFile = (data, source = 'manual') => {
  const list = Array.isArray(data?.events) ? data.events : [];
  const events = [];
  const errors = [];
  list.forEach((raw, i) => {
    const { event, error } = normalizeManualEvent(raw, source);
    if (event) events.push(event);
    else errors.push({ index: i, title: raw?.title, error });
  });
  return { events, errors };
};

/**
 * RTDB REST payload ({ [pushId]: entry } or null) → { events } in the
 * manual-file shape. Cancelled entries are dropped.
 */
export const adminPayloadToManual = (payload) => ({
  events: Object.entries(payload && typeof payload === 'object' ? payload : {})
    .filter(([, v]) => v && v.status !== 'cancelled')
    .map(([id, v]) => ({ ...v, id })),
});

const dedupeKey = (e) => `${dayKeyWIB(e.date)}|${e.start_time || ''}|${eventType(e)}`;

const latestIso = (...values) =>
  values
    .filter((v) => v && !Number.isNaN(new Date(v).getTime()))
    .sort((a, b) => new Date(b) - new Date(a))[0] || null;

/**
 * Merge scraped + manual payloads into the shape consumers already use:
 * { events, fetchedAt, botFetchedAt, ... }. Either side may be null.
 * fetchedAt is the newest change from any source, hand-written ones too;
 * botFetchedAt is the last time a bot got an answer (see botsStopped).
 */
export const mergeSchedules = (scraped, manual, admin = null, connect = null) => {
  const scrapedEvents = Array.isArray(scraped?.events) ? scraped.events : [];
  const connectEvents = Array.isArray(connect?.events) ? connect.events : [];
  const { events: adminEvents } = normalizeManualFile(adminPayloadToManual(admin), 'admin');
  const { events: manualEvents } = normalizeManualFile(manual);
  const taken = new Set(scrapedEvents.map(dedupeKey));
  // JKT48Connect shows are already in the scraped shape (with cast lists),
  // so they rank right after jkt48.com itself.
  const fromConnect = [];
  connectEvents.forEach((e) => {
    const key = dedupeKey(e);
    if (taken.has(key)) return;
    taken.add(key);
    fromConnect.push(e);
  });
  // Priority: scraped > JKT48Connect > admin page > JSON file.
  const extra = [];
  [...adminEvents, ...manualEvents].forEach((e) => {
    const key = dedupeKey(e);
    if (taken.has(key)) return;
    taken.add(key);
    extra.push(e);
  });
  const events = [...scrapedEvents, ...fromConnect, ...extra].sort(
    (a, b) => new Date(a.date) - new Date(b.date),
  );
  return {
    ...(scraped || {}),
    events,
    eventCount: events.length,
    connectCount: fromConnect.length,
    manualCount: extra.length,
    botFetchedAt: latestIso(scraped?.fetchedAt, connect?.fetchedAt),
    fetchedAt: latestIso(
      scraped?.fetchedAt,
      connect?.fetchedAt,
      manual?.updatedAt,
      ...adminEvents.map((e) => e.updatedAt).filter(Boolean),
    ),
  };
};

/**
 * True when no bot has had an answer for BOTS_STOPPED_DAYS: an empty list
 * then means "we don't know", not "nothing scheduled". False while the
 * schedule is still loading.
 */
export const botsStopped = (schedule, now = Date.now()) =>
  Boolean(schedule) && isStale(schedule.botFetchedAt, BOTS_STOPPED_DAYS, now);

const fetchJson = (url) =>
  fetch(url, { cache: 'no-cache' }).then((r) =>
    r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)),
  );

let cachedPromise = null;

/**
 * Cached loader (one network round per page load). Rejects only when
 * EVERY source fails — any one alone is enough to render something.
 */
export const loadSchedule = () => {
  if (!cachedPromise) {
    const dbUrl = databaseUrl();
    const adminFetch = dbUrl
      ? fetchJson(`${dbUrl}/${ADMIN_SCHEDULE_PATH}.json`)
      : Promise.reject(new Error('Firebase not configured'));
    cachedPromise = Promise.allSettled([
      fetchJson(SCHEDULE_URL),
      fetchJson(MANUAL_SCHEDULE_URL),
      adminFetch,
      fetchJson(CONNECT_SCHEDULE_URL),
    ])
      .then(([scraped, manual, admin, connect]) => {
        if ([scraped, manual, admin, connect].every((r) => r.status === 'rejected')) {
          throw scraped.reason;
        }
        const value = (r) => (r.status === 'fulfilled' ? r.value : null);
        return mergeSchedules(value(scraped), value(manual), value(admin), value(connect));
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }
  return cachedPromise;
};

/** Test hook — clears the module cache between tests. */
export const __resetScheduleCache = () => {
  cachedPromise = null;
};
