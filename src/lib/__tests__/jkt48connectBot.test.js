// @vitest-environment node
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HEARTBEAT_HOURS, OUTAGE_HOURS, hoursSince } from '../jkt48connect';

// The bot as GitHub Actions runs it, against a stand-in API: what it writes
// and how it exits. In Dec 2026 it failed for 12 days with a green check.

const SCRIPT = fileURLToPath(new URL('../../../scripts/fetch-jkt48connect-schedule.mjs', import.meta.url));
const FILES = ['eli-schedule.jkt48connect.json', 'eli-sales.jkt48connect.json'];
const NO_NEWS = { status: 200, type: 'application/json', body: JSON.stringify({ theater: [], exclusives: [] }) };
const DOWN = { status: 503, type: 'text/plain; charset=utf-8', body: 'Validasi API key sementara tidak tersedia.' };

let dir;
const read = () => FILES.map((f) => readFileSync(join(dir, f), 'utf8'));
const seed = (hoursAgo) => {
  const fetchedAt = new Date(Date.now() - hoursAgo * 3_600_000).toISOString();
  writeFileSync(join(dir, FILES[0]), JSON.stringify({ events: [], closedProducts: [], fetchedAt }));
  writeFileSync(join(dir, FILES[1]), JSON.stringify({ sales: [], fetchedAt }));
  return read();
};

/** Runs the bot with `answer` (JS source: url => Response) as its API. */
const runWith = (answer) =>
  new Promise((done) => {
    const api = `const answer = ${answer}; globalThis.fetch = async (url) => answer(new URL(url));`;
    execFile(
      process.execPath,
      ['--import', `data:text/javascript,${encodeURIComponent(api)}`, SCRIPT],
      { env: { ...process.env, JKT48CONNECT_API_KEY: 'kunci-tes', JKT48CONNECT_OUT_DIR: dir } },
      (err, out) => done({ code: err?.code ?? 0, out }),
    );
  });
const run = ({ status, type, body }) =>
  runWith(`() => new Response(${JSON.stringify(body)}, { status: ${status}, headers: { 'content-type': '${type}' } })`);
/** An API with these shows, 20 to a page, and no exclusives. */
const runWithShows = (shows) =>
  runWith(`(url) => {
    const page = Number(url.searchParams.get('page')), shows = ${JSON.stringify(shows)};
    return Response.json(url.pathname.endsWith('/theater') ? { theater: shows.slice((page - 1) * 20, page * 20) } : { exclusives: [] });
  }`);

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'jkt48connect-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('JKT48Connect bot when the API fails', () => {
  it('only warns about a short hiccup', async () => {
    const before = seed(OUTAGE_HOURS - 1);
    const { code, out } = await run(DOWN);
    expect(code).toBe(0);
    expect(out).toContain('::warning::');
    expect(read()).toEqual(before);
  });

  it("fails the run once the last answer is too old, with the API's own words, and keeps the old files", async () => {
    const before = seed(OUTAGE_HOURS + 1);
    const { code, out } = await run(DOWN);
    expect(code).toBe(1);
    expect(out).toContain('::error');
    expect(out).toContain('HTTP 503 (Validasi API key sementara tidak tersedia.)');
    expect(read()).toEqual(before);
  });

  it('fails when it never had an answer, and leaves an HTML error page and the key out of the log', async () => {
    expect((await run(DOWN)).code).toBe(1);
    const page = await run({ status: 403, type: 'text/html', body: '<title>Just a moment...</title>' });
    expect(page.out).toContain('HTTP 403.');
    expect(page.out).not.toContain('Just a moment');
    const echo = await run({ status: 401, type: 'text/plain', body: 'Bad key kunci-tes' });
    expect(echo.out).toContain('Bad key ***');
    expect(echo.out).not.toContain('kunci-tes');
  });
});

describe('JKT48Connect bot when nothing changed', () => {
  it('leaves recent files alone', async () => {
    const before = seed(HEARTBEAT_HOURS - 1);
    expect((await run(NO_NEWS)).code).toBe(0);
    expect(read()).toEqual(before);
  });

  it('re-stamps both files once a day, so their age says whether the API still answers', async () => {
    seed(HEARTBEAT_HOURS + 1);
    expect((await run(NO_NEWS)).code).toBe(0);
    const [schedule, sales] = read().map((s) => JSON.parse(s));
    expect(hoursSince(schedule.fetchedAt, Date.now())).toBeLessThan(0.1);
    expect(hoursSince(sales.fetchedAt, Date.now())).toBeLessThan(0.1);
    expect(schedule.events).toEqual([]);
  });
});

describe('JKT48Connect bot and the show counter', () => {
  it("keeps every show the show log doesn't have yet, so Eli's total can't go down", async () => {
    const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
    seed(HEARTBEAT_HOURS + 1);
    const show = (code, n) => ({ kind: 'SHOW', code, title: code, date: daysAgo(n) });
    const events = [show('logged', 50), show('not-logged', 40), show('recent', 10)];
    writeFileSync(join(dir, FILES[0]), JSON.stringify({ events, closedProducts: [], fetchedAt: daysAgo(1) }));
    const kept = async () => {
      expect((await run(NO_NEWS)).code).toBe(0);
      return JSON.parse(read()[0]).events.map((e) => e.code);
    };
    writeFileSync(join(dir, 'eli-show-log.json'), JSON.stringify({ totalShows: 417, asOfDate: daysAgo(45).slice(0, 10) }));
    expect(await kept()).toEqual(['not-logged', 'recent']);
    // Once the log includes them, only the usual month stays.
    writeFileSync(join(dir, 'eli-show-log.json'), JSON.stringify({ totalShows: 418, asOfDate: daysAgo(5).slice(0, 10) }));
    expect(await kept()).toEqual(['recent']);
  });

  it('catches up on the shows it missed during an outage', async () => {
    const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
    seed(25 * 24);
    // Two JKT48 shows a day for 30 days, newest first; Eli is in every tenth.
    const shows = Array.from({ length: 60 }, (_, i) => ({
      id: `S${i}`, title: `S${i}`, team: 'DREAM', start_date: daysAgo(i / 2 + 0.1), end_date: daysAgo(i / 2),
      members: i % 10 === 0 ? [{ id: '112', name: 'Helisma Putri', url_key: 'helisma-putri' }] : [],
    }));
    expect((await runWithShows(shows)).code).toBe(0);
    expect(JSON.parse(read()[0]).events.map((e) => e.code)).toEqual(['S50', 'S40', 'S30', 'S20', 'S10', 'S0']);
  });
});

describe('hoursSince', () => {
  it('is Infinity without a valid time', () => {
    const now = Date.parse('2026-12-22T00:00:00Z');
    expect(hoursSince('2026-12-20T00:00:00Z', now)).toBe(48);
    for (const none of [undefined, null, '', 'nope']) expect(hoursSince(none, now)).toBe(Infinity);
  });
});
