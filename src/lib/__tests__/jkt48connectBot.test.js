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

const run = ({ status, type, body }) =>
  new Promise((done) => {
    const api = `globalThis.fetch = async () => new Response(${JSON.stringify(body)}, { status: ${status}, headers: { 'content-type': '${type}' } });`;
    execFile(
      process.execPath,
      ['--import', `data:text/javascript,${encodeURIComponent(api)}`, SCRIPT],
      { env: { ...process.env, JKT48CONNECT_API_KEY: 'kunci-tes', JKT48CONNECT_OUT_DIR: dir } },
      (err, out) => done({ code: err?.code ?? 0, out }),
    );
  });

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

describe('hoursSince', () => {
  it('is Infinity without a valid time', () => {
    const now = Date.parse('2026-12-22T00:00:00Z');
    expect(hoursSince('2026-12-20T00:00:00Z', now)).toBe(48);
    for (const none of [undefined, null, '', 'nope']) expect(hoursSince(none, now)).toBe(Infinity);
  });
});
