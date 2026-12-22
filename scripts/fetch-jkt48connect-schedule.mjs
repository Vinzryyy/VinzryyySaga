#!/usr/bin/env node
/**
 * Bot: Eli's schedule and M&G sales from JKT48Connect.
 *
 *   JKT48CONNECT_API_KEY=… node scripts/fetch-jkt48connect-schedule.mjs
 *
 * Writes when the content changes, and once a day when it doesn't, so
 * fetchedAt is the last time the API answered (most runs commit nothing):
 *   public/data/eli-schedule.jkt48connect.json  theater shows + M&G / 2-Shot /
 *                                               Video Call sessions (last 30 days + upcoming)
 *   public/data/eli-sales.jkt48connect.json     products on sale where Eli still has a
 *                                               session, with sold-out status per session
 *
 * The free plan has 1,000 requests a month, so a run asks only for what
 * can have changed: shows from two days ago on (older ones come from the
 * last file), the product list, and the products that are not closed yet.
 * It never spends more than its share of what is left this month
 * (requestBudget). See docs/jkt48connect.md.
 *
 * When the API fails the old files stay. The run only warns at first, and
 * fails once the last answer is OUTAGE_HOURS old, so the owner hears of it.
 *
 * Runs in GitHub Actions (.github/workflows/refresh-jkt48connect.yml).
 * Without a key it exits quietly so the site keeps using the other
 * sources. Locally the key is read from .env.local when it isn't in the
 * environment; JKT48CONNECT_OUT_DIR writes somewhere else for a test.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  API_BASE, HEARTBEAT_HOURS, OUTAGE_HOURS, carriedOver, closedProducts, detailsToRead, eliEvents,
  exclusiveEvents, exclusiveSale, hoursSince, readQuota, requestBudget, salesCarriedOver, toWIB,
} from '../src/lib/jkt48connect.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = resolve(process.env.JKT48CONNECT_OUT_DIR || resolve(ROOT, 'public/data'));
const SCHEDULE_OUT = resolve(OUT_DIR, 'eli-schedule.jkt48connect.json');
const SALES_OUT = resolve(OUT_DIR, 'eli-sales.jkt48connect.json');
const SHOW_LOG = resolve(OUT_DIR, 'eli-show-log.json'); // read only: the counter's baseline
const SOURCE = 'https://jkt48connect.com';
const DAY = 86_400_000;
const PER_PAGE = 20;
const MAX_PAGES = 10;
const KEEP_DAYS = 30; // recent past events stay listed for a month; shows not in the log yet stay longer
const REFRESH_DAYS = 2; // shows older than this at the last answer are taken from the last file
const LISTED = 15; // newest products; older ones closed long ago
const RESERVE = 100; // requests a month left for manual runs
// Hours between scheduled runs; keep it equal to the workflow's cron.
const RUN_HOURS = Number(process.env.JKT48CONNECT_RUN_HOURS) || 6;

const keyFromEnvFile = () => {
  const file = resolve(ROOT, '.env.local');
  if (!existsSync(file)) return '';
  const line = readFileSync(file, 'utf8').split('\n').find((l) => l.startsWith('JKT48CONNECT_API_KEY='));
  return line ? line.slice('JKT48CONNECT_API_KEY='.length).trim() : '';
};

const key = process.env.JKT48CONNECT_API_KEY || keyFromEnvFile();
if (!key) {
  console.log('::notice::JKT48CONNECT_API_KEY not set; skipping JKT48Connect.');
  process.exit(0);
}

let quota = null; // from the latest response's headers
let used = 0;

/** The API's own words for an error, ' (…)', or '' when it sent an HTML page or nothing. */
const errorText = async (res) => {
  if (/html/i.test(res.headers.get('content-type') || '')) return '';
  const text = (await res.text().catch(() => '')).replaceAll(key, '***').replace(/\s+/g, ' ').trim();
  return text ? ` (${text.slice(0, 160)})` : '';
};

const get = async (path, params = {}) => {
  const url = new URL(`${API_BASE}/${path}`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  used += 1;
  const res = await fetch(url, { headers: { accept: 'application/json', 'x-api-key': key } });
  quota = readQuota(res.headers) || quota;
  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(`monthly quota used up (${body.used ?? '?'} of ${body.limit ?? '?'}), resets ${body.resets_at || 'on the 1st'}`);
    err.quota = true;
    throw err;
  }
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}${await errorText(res)}`);
  return res.json();
};

const readJson = (file) => {
  try {
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  } catch {
    return null;
  }
};

/** Write `body` (plus fetchedAt) if one of `keys` differs from what's on disk, or if `restamp`. Returns what it did. */
const writeIfChanged = (file, previous, keys, body, restamp) => {
  const same = previous && keys.every((k) => JSON.stringify(previous[k] ?? null) === JSON.stringify(body[k] ?? null));
  if (same && !restamp) return 'No change';
  writeFileSync(file, `${JSON.stringify({ ...body, fetchedAt: new Date().toISOString() }, null, 2)}\n`);
  return same ? 'No change, re-stamped' : 'Wrote';
};

const main = async () => {
  const previousSchedule = readJson(SCHEDULE_OUT);
  const previousSales = readJson(SALES_OUT);
  const now = Date.now();
  const since = now - KEEP_DAYS * DAY;
  const today = toWIB(new Date(now).toISOString()).day;
  // The show counter still needs every show the log doesn't have.
  const logged = Date.parse(readJson(SHOW_LOG)?.asOfDate ?? '');
  const showsSince = Number.isNaN(logged) ? since : Math.min(since, logged);

  // Requests this run may still make after the first one (set once the
  // first response has told us the quota).
  let budget = Infinity;
  const take = () => {
    if (budget <= 0) return false;
    budget -= 1;
    return true;
  };

  // Shows, newest first: back to two days before the last answer, so the
  // first run after an outage also reads the shows it missed. The whole
  // window when there is no earlier file to take the older ones from.
  const answered = Date.parse(previousSchedule?.fetchedAt ?? '');
  const refreshFrom = Number.isNaN(answered) ? showsSince : Math.max(showsSince, answered - REFRESH_DAYS * DAY);
  const shows = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    if (page > 1 && !take()) break;
    const batch = (await get('theater', { page, perpage: PER_PAGE }))?.theater || [];
    if (page === 1) budget = requestBudget(quota, now, RUN_HOURS, RESERVE);
    shows.push(...batch);
    const oldest = batch.at(-1);
    if (batch.length < PER_PAGE || !oldest || new Date(oldest.start_date).getTime() < refreshFrom) break;
  }

  // Products: the newest LISTED, reading only those not closed yet.
  const closedBefore = new Set(previousSchedule?.closedProducts || []);
  const onSale = new Set((previousSales?.sales || []).map((s) => s.code));
  let listed = null;
  if (take()) {
    const list = (await get('exclusives', { page: 1, perpage: LISTED }))?.exclusives || [];
    listed = list.map((item) => item.code).filter(Boolean).slice(0, LISTED);
  }
  const queue = listed ? detailsToRead(listed, closedBefore, onSale) : [];
  const details = [];
  let skipped = 0;
  for (const [i, code] of queue.entries()) {
    if (!take()) {
      skipped = queue.length - i;
      break;
    }
    try {
      details.push(await get(`exclusives/${encodeURIComponent(code)}`));
    } catch (err) {
      console.log(`::warning::exclusive ${code}: ${err.message}`);
      if (err.quota) {
        budget = 0;
        skipped = queue.length - i - 1;
        break;
      }
    }
  }

  const read = new Set(details.map((d) => d.code));
  const closed = listed ? closedProducts(listed, closedBefore, details) : [...closedBefore].sort();

  const events = [
    ...eliEvents(shows, showsSince),
    ...details.flatMap((d) => exclusiveEvents(d, since)),
    ...carriedOver(previousSchedule?.events, shows, read, since, showsSince),
  ].sort((a, b) => new Date(a.date) - new Date(b.date));
  const sales = [
    ...details.map((d) => exclusiveSale(d, today)).filter(Boolean),
    ...salesCarriedOver(previousSales?.sales, read, new Set(closed), now, today),
  ].sort((a, b) => a.soonestSessionDate.localeCompare(b.soonestSessionDate));

  // Both files at once, so the daily re-stamp is one commit.
  const restamp = [previousSchedule, previousSales].some((f) => f && hoursSince(f.fetchedAt, now) >= HEARTBEAT_HOURS);
  const wroteSchedule = writeIfChanged(SCHEDULE_OUT, previousSchedule, ['events', 'closedProducts'], {
    source: SOURCE,
    sourceNote: `Eli (Helisma Putri): theater shows and M&G / 2-Shot / Video Call sessions from the last ${KEEP_DAYS} days and upcoming, plus older shows not in eli-show-log.json yet. closedProducts: sales over, not read again.`,
    eventCount: events.length,
    events,
    closedProducts: closed,
  }, restamp);
  const wroteSales = writeIfChanged(SALES_OUT, previousSales, ['sales'], {
    source: SOURCE,
    sourceNote: 'Exclusive products on sale where Eli still has a session; sold-out status per session.',
    salesCount: sales.length,
    sales,
  }, restamp);

  console.log(`Checked ${shows.length} shows; ${listed ? listed.length : 0} products listed, ${details.length} read, ${closed.length} closed (not read)${skipped ? `, ${skipped} left for a later run` : ''}.`);
  console.log(`${wroteSchedule}: ${events.length} Eli event(s).`);
  for (const e of events) console.log(`  ${e.date}  ${e.kind}  ${e.title}${e.kind === 'EXCLUSIVE' ? `  ${e.eli_jalur} ${e.sold_out ? 'SOLD OUT' : 'tersedia'}` : ''}`);
  console.log(`${wroteSales}: ${sales.length} product(s) on sale with Eli.`);
  for (const s of sales) console.log(`  ${s.code}  ${s.title}  ${s.eliSessions.map((x) => `${x.sessionDate} ${x.sessionLabel} ${x.jalur} ${x.soldOut ? 'SOLD OUT' : 'tersedia'}`).join('; ')}`);

  const left = quota ? ` Quota: ${quota.remaining}${quota.limit ? ` of ${quota.limit}` : ''} left${quota.resetMs ? ` until ${new Date(quota.resetMs).toISOString()}` : ''}.` : '';
  console.log(`Requests this run: ${used}.${left}`);
  if (quota?.limit && quota.remaining < quota.limit * 0.2) {
    console.log(`::warning::JKT48Connect quota low: ${quota.remaining} of ${quota.limit} requests left this month.`);
  }
};

main().catch((err) => {
  // The old files stay either way. An error turns the run red in Actions,
  // which is how the owner finds out: 24 runs failed unseen in Dec 2026
  // because this always ended in success.
  const reason = `JKT48Connect fetch failed after ${used} request(s): ${err.message}`;
  const last = readJson(SCHEDULE_OUT)?.fetchedAt;
  if (hoursSince(last, Date.now()) < OUTAGE_HOURS) {
    console.log(`::warning::${reason}`);
    process.exit(0);
  }
  console.log(`::error title=Jadwal Eli tidak terbarui::${reason}. Jawaban terakhir dari API: ${last || 'belum pernah'}. Situs memakai data lama; tambahkan show lewat /admin/jadwal.`);
  process.exit(1);
});
